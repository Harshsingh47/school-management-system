import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SchoolStatus, SubscriptionStatus } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import { UpdateSchoolStatusDto } from './dto/update-school-status.dto';

@Injectable()
export class SuperAdminService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async getAnalytics() {
    return this.tenantPrisma.runAsPlatformAdmin(async (tx) => {
      const [
        totalSchools,
        activeSchools,
        pendingSchools,
        suspendedSchools,
        rejectedSchools,
        totalUsers,
        activeSubscriptions,
        trialSubscriptions,
        recentSchools,
      ] = await Promise.all([
        tx.school.count(),
        tx.school.count({ where: { status: SchoolStatus.ACTIVE } }),
        tx.school.count({ where: { status: SchoolStatus.PENDING_APPROVAL } }),
        tx.school.count({ where: { status: SchoolStatus.SUSPENDED } }),
        tx.school.count({ where: { status: SchoolStatus.REJECTED } }),
        tx.user.count({ where: { isPlatformUser: false } }),
        tx.subscription.findMany({
          where: { status: SubscriptionStatus.ACTIVE },
          include: { plan: true },
        }),
        tx.subscription.count({ where: { status: SubscriptionStatus.TRIAL } }),
        tx.school.findMany({
          orderBy: { createdAt: 'desc' },
          take: 6,
          include: {
            subscriptions: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              include: { plan: { select: { name: true, code: true } } },
            },
          },
        }),
      ]);

      const estimatedMrrInr = activeSubscriptions.reduce(
        (sum, sub) => sum + sub.plan.monthlyPriceInr,
        0,
      );

      return {
        schools: {
          total: totalSchools,
          active: activeSchools,
          pendingApproval: pendingSchools,
          suspended: suspendedSchools,
          rejected: rejectedSchools,
        },
        subscriptions: {
          active: activeSubscriptions.length,
          trial: trialSubscriptions,
          estimatedMrrInr,
        },
        totalSchoolUsers: totalUsers,
        recentSchools,
      };
    });
  }

  async listSchools(status?: SchoolStatus, search?: string) {
    return this.tenantPrisma.runAsPlatformAdmin((tx) =>
      tx.school.findMany({
        where: {
          ...(status ? { status } : {}),
          ...(search
            ? {
                OR: [
                  { name: { contains: search, mode: 'insensitive' } },
                  { code: { contains: search, mode: 'insensitive' } },
                  { city: { contains: search, mode: 'insensitive' } },
                  { email: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { users: true } },
          subscriptions: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { plan: true },
          },
        },
      }),
    );
  }

  async getSchoolById(schoolId: string) {
    return this.tenantPrisma.runAsPlatformAdmin(async (tx) => {
      const school = await tx.school.findUnique({
        where: { id: schoolId },
        include: {
          settings: true,
          academicSessions: { orderBy: { startDate: 'desc' } },
          subscriptions: {
            orderBy: { createdAt: 'desc' },
            include: { plan: true },
          },
          _count: { select: { users: true } },
        },
      });
      if (!school) {
        throw new NotFoundException('School not found');
      }
      return school;
    });
  }

  async updateSchoolStatus(
    actorId: string,
    schoolId: string,
    dto: UpdateSchoolStatusDto,
    ipAddress?: string,
  ) {
    return this.tenantPrisma.runAsPlatformAdmin(async (tx) => {
      const existing = await tx.school.findUnique({ where: { id: schoolId } });
      if (!existing) {
        throw new NotFoundException('School not found');
      }

      if (dto.status === SchoolStatus.REJECTED && !dto.reason?.trim()) {
        throw new BadRequestException('Rejection reason is required');
      }

      const updated = await tx.school.update({
        where: { id: schoolId },
        data: {
          status: dto.status,
          rejectionReason:
            dto.status === SchoolStatus.REJECTED ? dto.reason?.trim() : null,
          approvedAt:
            dto.status === SchoolStatus.ACTIVE && !existing.approvedAt
              ? new Date()
              : existing.approvedAt,
          approvedById:
            dto.status === SchoolStatus.ACTIVE && !existing.approvedById
              ? actorId
              : existing.approvedById,
        },
      });

      if (
        dto.status === SchoolStatus.SUSPENDED ||
        dto.status === SchoolStatus.REJECTED
      ) {
        await tx.userSession.updateMany({
          where: { schoolId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await tx.platformAuditLog.create({
        data: {
          actorId,
          schoolId,
          action: `SCHOOL_STATUS_${dto.status}`,
          entityType: 'school',
          entityId: schoolId,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: {
            previousStatus: existing.status,
            newStatus: dto.status,
            reason: dto.reason ?? null,
          },
        },
      });

      return updated;
    });
  }

  async listPlans() {
    return this.tenantPrisma.runAsPlatformAdmin((tx) =>
      tx.subscriptionPlan.findMany({
        orderBy: { monthlyPriceInr: 'asc' },
        include: {
          features: true,
          _count: { select: { subscriptions: true } },
        },
      }),
    );
  }

  async createPlan(dto: CreatePlanDto) {
    return this.tenantPrisma.runAsPlatformAdmin((tx) =>
      tx.subscriptionPlan.create({
        data: {
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          description: dto.description?.trim(),
          monthlyPriceInr: dto.monthlyPriceInr,
          annualPriceInr: dto.annualPriceInr,
          maxStudents: dto.maxStudents,
          maxTeachers: dto.maxTeachers,
          maxAdminUsers: dto.maxAdminUsers,
          storageLimitMb: dto.storageLimitMb ?? 2048,
          isCustom: Boolean(dto.isCustom),
        },
      }),
    );
  }

  async updatePlan(planId: string, dto: UpdatePlanDto) {
    return this.tenantPrisma.runAsPlatformAdmin(async (tx) => {
      const existing = await tx.subscriptionPlan.findUnique({ where: { id: planId } });
      if (!existing) {
        throw new NotFoundException('Subscription plan not found');
      }
      return tx.subscriptionPlan.update({
        where: { id: planId },
        data: dto,
      });
    });
  }

  async assignSubscription(
    actorId: string,
    schoolId: string,
    dto: AssignSubscriptionDto,
    ipAddress?: string,
  ) {
    return this.tenantPrisma.runAsPlatformAdmin(async (tx) => {
      const [school, plan] = await Promise.all([
        tx.school.findUnique({ where: { id: schoolId } }),
        tx.subscriptionPlan.findUnique({ where: { id: dto.planId } }),
      ]);
      if (!school) throw new NotFoundException('School not found');
      if (!plan) throw new NotFoundException('Subscription plan not found');

      const current = await tx.subscription.findFirst({
        where: { schoolId },
        orderBy: { createdAt: 'desc' },
      });

      const now = new Date();
      const endsAt =
        dto.billingCycle === 'ANNUAL'
          ? new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
          : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      const subscription = current
        ? await tx.subscription.update({
            where: { id: current.id },
            data: {
              planId: plan.id,
              billingCycle: dto.billingCycle,
              status: dto.status,
              startsAt: now,
              endsAt,
            },
            include: { plan: true },
          })
        : await tx.subscription.create({
            data: {
              schoolId,
              planId: plan.id,
              billingCycle: dto.billingCycle,
              status: dto.status,
              startsAt: now,
              endsAt,
            },
            include: { plan: true },
          });

      await tx.platformAuditLog.create({
        data: {
          actorId,
          schoolId,
          action: 'SUBSCRIPTION_UPDATED',
          entityType: 'subscription',
          entityId: subscription.id,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: {
            planCode: plan.code,
            billingCycle: dto.billingCycle,
            status: dto.status,
          },
        },
      });

      return subscription;
    });
  }

  async listPlatformAuditLogs() {
    return this.tenantPrisma.runAsPlatformAdmin((tx) =>
      tx.platformAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
          school: { select: { id: true, name: true, code: true } },
        },
      }),
    );
  }
}
