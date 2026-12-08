import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RoleScope, SchoolStatus, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import {
  AuthenticatedUser,
  JwtAccessPayload,
  JwtRefreshPayload,
} from '../../common/types/auth-user.type';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { LoginDto } from './dto/login.dto';

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto, meta: RequestMeta) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const maxAttempts = this.configService.get<number>('MAX_FAILED_LOGIN_ATTEMPTS', 5);
    const lockoutMinutes = this.configService.get<number>('LOCKOUT_MINUTES', 15);

    const authRecord = await this.tenantPrisma.runInAuthLookup(
      { email: normalizedEmail },
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { email: normalizedEmail },
          select: {
            id: true,
            email: true,
            fullName: true,
            schoolId: true,
            isPlatformUser: true,
            passwordHash: true,
            status: true,
            failedLoginAttempts: true,
            lockedUntil: true,
          },
        });
        return user;
      },
    );

    if (!authRecord) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (authRecord.lockedUntil && authRecord.lockedUntil > new Date()) {
      throw new ForbiddenException(
        `Account temporarily locked due to repeated failed attempts. Try again after ${authRecord.lockedUntil.toISOString()}`,
      );
    }

    if (authRecord.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(`User account is ${authRecord.status.toLowerCase()}`);
    }

    const passwordValid = await argon2.verify(authRecord.passwordHash, dto.password);
    if (!passwordValid) {
      await this.tenantPrisma.runInAuthLookup(
        { userId: authRecord.id, schoolId: authRecord.schoolId },
        async (tx) => {
          const nextAttempts = authRecord.failedLoginAttempts + 1;
          const shouldLock = nextAttempts >= maxAttempts;
          await tx.user.update({
            where: { id: authRecord.id },
            data: {
              failedLoginAttempts: nextAttempts,
              lockedUntil: shouldLock
                ? new Date(Date.now() + lockoutMinutes * 60 * 1000)
                : null,
            },
          });
        },
      );
      throw new UnauthorizedException('Invalid email or password');
    }

    // Complete login inside scoped context: reset failure counter, verify school status, create session
    return this.tenantPrisma.runInAuthLookup(
      { userId: authRecord.id, schoolId: authRecord.schoolId },
      async (tx) => {
        let schoolInfo: {
          id: string;
          code: string;
          name: string;
          slug: string;
          status: SchoolStatus;
          board: string;
        } | null = null;

        if (authRecord.schoolId) {
          const school = await tx.school.findUnique({
            where: { id: authRecord.schoolId },
            select: {
              id: true,
              code: true,
              name: true,
              slug: true,
              status: true,
              board: true,
            },
          });

          if (!school) {
            throw new ForbiddenException('Associated school record not found');
          }

          if (school.status === SchoolStatus.PENDING_APPROVAL) {
            throw new ForbiddenException(
              'Your school registration is pending Super Admin approval.',
            );
          }

          if (school.status !== SchoolStatus.ACTIVE) {
            throw new ForbiddenException(
              `School access is currently ${school.status.toLowerCase()}. Please contact support.`,
            );
          }

          schoolInfo = school;
        }

        await tx.user.update({
          where: { id: authRecord.id },
          data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginAt: new Date(),
          },
        });

        const userRoles = await tx.userRole.findMany({
          where: { userId: authRecord.id },
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        });

        const roles = Array.from(new Set(userRoles.map((ur) => ur.role.code)));
        const permissions = Array.from(
          new Set(
            userRoles.flatMap((ur) =>
              ur.role.rolePermissions.map((rp) => rp.permission.key),
            ),
          ),
        );

        const sessionId = randomUUID();
        const jti = randomUUID();
        const refreshDays = this.configService.get<number>('JWT_REFRESH_EXPIRES_DAYS', 7);
        const expiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);

        const tokens = await this.issueTokens({
          userId: authRecord.id,
          email: authRecord.email,
          schoolId: authRecord.schoolId,
          isPlatformUser: authRecord.isPlatformUser,
          sessionId,
          jti,
          refreshDays,
        });

        const refreshTokenHash = await argon2.hash(tokens.refreshToken, {
          type: argon2.argon2id,
        });

        await tx.userSession.create({
          data: {
            id: sessionId,
            userId: authRecord.id,
            schoolId: authRecord.schoolId,
            refreshTokenHash,
            userAgent: meta.userAgent?.slice(0, 500),
            ipAddress: meta.ipAddress?.slice(0, 64),
            expiresAt,
          },
        });

        if (authRecord.schoolId) {
          await tx.auditLog.create({
            data: {
              schoolId: authRecord.schoolId,
              actorId: authRecord.id,
              action: 'AUTH_LOGIN',
              entityType: 'user',
              entityId: authRecord.id,
              ipAddress: meta.ipAddress?.slice(0, 64),
            },
          });
        }

        const scope =
          authRecord.isPlatformUser && authRecord.schoolId === null
            ? RoleScope.PLATFORM
            : RoleScope.SCHOOL;

        return {
          ...tokens,
          user: {
            id: authRecord.id,
            email: authRecord.email,
            fullName: authRecord.fullName,
            schoolId: authRecord.schoolId,
            isPlatformUser: authRecord.isPlatformUser,
            scope,
            roles,
            permissions,
          },
          school: schoolInfo,
        };
      },
    );
  }

  async refresh(refreshToken: string, meta: RequestMeta) {
    let payload: JwtRefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtRefreshPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh' || !payload.sub || !payload.sid) {
      throw new UnauthorizedException('Malformed refresh token');
    }

    const result = await this.tenantPrisma.runInAuthLookup(
      { userId: payload.sub, schoolId: payload.schoolId },
      async (tx) => {
        const session = await tx.userSession.findUnique({
          where: { id: payload.sid },
        });

        if (!session || session.userId !== payload.sub) {
          throw new UnauthorizedException('Session not found');
        }

        // Reuse detection: mark flag and commit revocation outside the throwing tx
        if (session.revokedAt !== null) {
          await tx.userSession.updateMany({
            where: { userId: payload.sub, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          return { reuseDetected: true as const };
        }

        if (session.expiresAt <= new Date()) {
          throw new UnauthorizedException('Refresh session expired');
        }

        const validHash = await argon2.verify(session.refreshTokenHash, refreshToken);
        if (!validHash) {
          throw new UnauthorizedException('Refresh token verification failed');
        }

        const user = await tx.user.findUnique({
          where: { id: payload.sub },
          select: {
            id: true,
            email: true,
            fullName: true,
            schoolId: true,
            isPlatformUser: true,
            status: true,
          },
        });

        if (!user || user.status !== UserStatus.ACTIVE) {
          throw new UnauthorizedException('User account is inactive');
        }

        if (user.schoolId) {
          const school = await tx.school.findUnique({
            where: { id: user.schoolId },
            select: { status: true },
          });
          if (!school || school.status !== SchoolStatus.ACTIVE) {
            throw new ForbiddenException('School account is not active');
          }
        }

        const newSessionId = randomUUID();
        const jti = randomUUID();
        const refreshDays = this.configService.get<number>('JWT_REFRESH_EXPIRES_DAYS', 7);
        const expiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);

        const tokens = await this.issueTokens({
          userId: user.id,
          email: user.email,
          schoolId: user.schoolId,
          isPlatformUser: user.isPlatformUser,
          sessionId: newSessionId,
          jti,
          refreshDays,
        });

        const refreshTokenHash = await argon2.hash(tokens.refreshToken, {
          type: argon2.argon2id,
        });

        await tx.userSession.update({
          where: { id: session.id },
          data: {
            revokedAt: new Date(),
            replacedBySessionId: newSessionId,
            lastUsedAt: new Date(),
          },
        });

        await tx.userSession.create({
          data: {
            id: newSessionId,
            userId: user.id,
            schoolId: user.schoolId,
            refreshTokenHash,
            userAgent: meta.userAgent?.slice(0, 500),
            ipAddress: meta.ipAddress?.slice(0, 64),
            expiresAt,
          },
        });

        return { reuseDetected: false as const, tokens };
      },
    );

    if (result.reuseDetected) {
      throw new UnauthorizedException(
        'Refresh token reuse detected. All active sessions have been revoked.',
      );
    }

    return result.tokens;
  }

  async logout(user: AuthenticatedUser) {
    await this.tenantPrisma.runInAuthLookup(
      { userId: user.userId, schoolId: user.schoolId },
      async (tx) => {
        await tx.userSession.updateMany({
          where: { id: user.sessionId, userId: user.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      },
    );
    return { message: 'Logged out successfully' };
  }

  async getMe(user: AuthenticatedUser) {
    return this.tenantPrisma.runInAuthLookup(
      { userId: user.userId, schoolId: user.schoolId },
      async (tx) => {
        const school = user.schoolId
          ? await tx.school.findUnique({
              where: { id: user.schoolId },
              select: {
                id: true,
                code: true,
                name: true,
                slug: true,
                board: true,
                status: true,
                city: true,
                state: true,
              },
            })
          : null;

        return {
          user: {
            id: user.userId,
            email: user.email,
            fullName: user.fullName,
            schoolId: user.schoolId,
            isPlatformUser: user.isPlatformUser,
            scope: user.scope,
            roles: user.roles,
            permissions: user.permissions,
          },
          school,
        };
      },
    );
  }

  private async issueTokens(params: {
    userId: string;
    email: string;
    schoolId: string | null;
    isPlatformUser: boolean;
    sessionId: string;
    jti: string;
    refreshDays: number;
  }) {
    const accessPayload: JwtAccessPayload = {
      sub: params.userId,
      email: params.email,
      schoolId: params.schoolId,
      isPlatformUser: params.isPlatformUser,
      sid: params.sessionId,
      type: 'access',
    };

    const refreshPayload: JwtRefreshPayload = {
      sub: params.userId,
      schoolId: params.schoolId,
      sid: params.sessionId,
      jti: params.jti,
      type: 'refresh',
    };

    const accessExpiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: accessExpiresIn as never,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: `${params.refreshDays}d`,
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
