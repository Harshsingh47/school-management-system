import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { RoleScope, UserStatus } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedUser, JwtAccessPayload } from '../../../common/types/auth-user.type';
import { TenantPrismaService } from '../../../database/tenant-prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly tenantPrisma: TenantPrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtAccessPayload): Promise<AuthenticatedUser> {
    if (payload.type !== 'access' || !payload.sub || !payload.sid) {
      throw new UnauthorizedException('Invalid access token payload');
    }

    const result = await this.tenantPrisma.runInAuthLookup(
      { userId: payload.sub, schoolId: payload.schoolId },
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: payload.sub },
          include: {
            userRoles: {
              include: {
                role: {
                  include: {
                    rolePermissions: {
                      include: { permission: true },
                    },
                  },
                },
              },
            },
          },
        });

        if (!user || user.status !== UserStatus.ACTIVE) {
          return null;
        }

        const session = await tx.userSession.findUnique({
          where: { id: payload.sid },
          select: { id: true, userId: true, revokedAt: true, expiresAt: true },
        });

        if (
          !session ||
          session.userId !== user.id ||
          session.revokedAt !== null ||
          session.expiresAt <= new Date()
        ) {
          return null;
        }

        const roles = Array.from(new Set(user.userRoles.map((ur) => ur.role.code)));
        const permissions = Array.from(
          new Set(
            user.userRoles.flatMap((ur) =>
              ur.role.rolePermissions.map((rp) => rp.permission.key),
            ),
          ),
        );

        const scope =
          user.isPlatformUser && user.schoolId === null
            ? RoleScope.PLATFORM
            : RoleScope.SCHOOL;

        return {
          userId: user.id,
          email: user.email,
          fullName: user.fullName,
          schoolId: user.schoolId,
          isPlatformUser: user.isPlatformUser,
          scope,
          sessionId: session.id,
          roles,
          permissions,
        } satisfies AuthenticatedUser;
      },
    );

    if (!result) {
      throw new UnauthorizedException('Session expired, revoked, or user inactive');
    }

    return result;
  }
}
