import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoleScope, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { CreateSchoolUserDto } from './dto/create-school-user.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

const ADMIN_ROLE_CODES = new Set(['SCHOOL_OWNER', 'SCHOOL_ADMIN', 'PRINCIPAL']);

@Injectable()
export class UsersService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async listUsers(schoolId: string) {
    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const users = await tx.user.findMany({
        where: { schoolId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          userRoles: {
            include: {
              role: { select: { id: true, code: true, name: true } },
            },
          },
        },
      });

      return users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        status: u.status,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
        roles: u.userRoles.map((ur) => ur.role),
      }));
    });
  }

  async createUser(
    schoolId: string,
    actorId: string,
    dto: CreateSchoolUserDto,
    ipAddress?: string,
  ) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const roleCode = dto.roleCode.trim().toUpperCase();

    const existing = await this.tenantPrisma.runInAuthLookup(
      { email: normalizedEmail },
      (tx) => tx.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } }),
    );
    if (existing) {
      throw new ConflictException('A user with this email already exists.');
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });

    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const role = await tx.role.findFirst({
        where: {
          code: roleCode,
          scope: RoleScope.SCHOOL,
          OR: [{ schoolId: null }, { schoolId }],
        },
      });

      if (!role) {
        throw new BadRequestException(`Invalid school role: ${roleCode}`);
      }

      // Enforce subscription limits on backend
      const subscription = await tx.subscription.findFirst({
        where: { schoolId },
        orderBy: { createdAt: 'desc' },
        include: { plan: true },
      });

      if (subscription && ADMIN_ROLE_CODES.has(role.code)) {
        const currentAdmins = await tx.userRole.count({
          where: {
            schoolId,
            role: { code: { in: Array.from(ADMIN_ROLE_CODES) } },
          },
        });
        if (currentAdmins >= subscription.plan.maxAdminUsers) {
          throw new ForbiddenException(
            `Plan limit reached: your ${subscription.plan.name} plan allows up to ${subscription.plan.maxAdminUsers} admin users.`,
          );
        }
      }

      if (subscription && role.code === 'TEACHER') {
        const currentTeachers = await tx.userRole.count({
          where: { schoolId, role: { code: 'TEACHER' } },
        });
        if (currentTeachers >= subscription.plan.maxTeachers) {
          throw new ForbiddenException(
            `Plan limit reached: your ${subscription.plan.name} plan allows up to ${subscription.plan.maxTeachers} teachers.`,
          );
        }
      }

      const created = await tx.user.create({
        data: {
          schoolId,
          email: normalizedEmail,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim() || null,
          passwordHash,
          isPlatformUser: false,
          status: UserStatus.ACTIVE,
        },
      });

      await tx.userRole.create({
        data: {
          userId: created.id,
          roleId: role.id,
          schoolId,
        },
      });

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId,
          action: 'SCHOOL_USER_CREATED',
          entityType: 'user',
          entityId: created.id,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: { email: created.email, roleCode: role.code },
        },
      });

      return {
        id: created.id,
        email: created.email,
        fullName: created.fullName,
        phone: created.phone,
        status: created.status,
        roles: [{ id: role.id, code: role.code, name: role.name }],
      };
    });
  }

  async updateUserStatus(
    schoolId: string,
    actorId: string,
    targetUserId: string,
    dto: UpdateUserStatusDto,
    ipAddress?: string,
  ) {
    if (actorId === targetUserId && dto.status !== UserStatus.ACTIVE) {
      throw new BadRequestException('You cannot deactivate your own account');
    }

    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const target = await tx.user.findFirst({
        where: { id: targetUserId, schoolId },
        select: { id: true, email: true, status: true },
      });

      if (!target) {
        throw new NotFoundException('User not found in your school');
      }

      const updated = await tx.user.update({
        where: { id: target.id },
        data: { status: dto.status },
        select: { id: true, email: true, fullName: true, status: true },
      });

      if (dto.status !== UserStatus.ACTIVE) {
        await tx.userSession.updateMany({
          where: { userId: target.id, schoolId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId,
          action: 'SCHOOL_USER_STATUS_UPDATED',
          entityType: 'user',
          entityId: target.id,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: { previousStatus: target.status, newStatus: dto.status },
        },
      });

      return updated;
    });
  }

  async listSchoolRoles(schoolId: string) {
    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      return tx.role.findMany({
        where: {
          scope: RoleScope.SCHOOL,
          OR: [{ schoolId: null }, { schoolId }],
        },
        orderBy: { name: 'asc' },
        include: {
          rolePermissions: {
            include: { permission: { select: { key: true, module: true } } },
          },
        },
      });
    });
  }
}
