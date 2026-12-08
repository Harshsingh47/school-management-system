import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  SchoolStatus,
  SubscriptionBillingCycle,
  SubscriptionStatus,
  UserStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { RegisterSchoolDto } from './dto/register-school.dto';
import { UpdateSchoolProfileDto } from './dto/update-school-profile.dto';

@Injectable()
export class SchoolsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  async listPublicPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { monthlyPriceInr: 'asc' },
      include: { features: true },
    });
  }

  async registerSchool(dto: RegisterSchoolDto, ipAddress?: string) {
    const normalizedAdminEmail = dto.adminEmail.trim().toLowerCase();
    const normalizedSchoolEmail = dto.schoolEmail.trim().toLowerCase();
    const normalizedCode = dto.schoolCode.trim().toUpperCase();
    const slug = this.slugify(dto.schoolName);

    const existingEmail = await this.tenantPrisma.runInAuthLookup(
      { email: normalizedAdminEmail },
      (tx) => tx.user.findUnique({ where: { email: normalizedAdminEmail }, select: { id: true } }),
    );

    if (existingEmail) {
      throw new ConflictException('An account with this administrator email already exists.');
    }

    const schoolId = randomUUID();
    const passwordHash = await argon2.hash(dto.adminPassword, {
      type: argon2.argon2id,
    });

    const result = await this.tenantPrisma.runInRegistration(
      schoolId,
      normalizedAdminEmail,
      async (tx) => {
        const plan = await tx.subscriptionPlan.findFirst({
          where: {
            code: dto.planCode?.trim().toUpperCase() || 'STARTER',
            isActive: true,
          },
        });
        if (!plan) {
          throw new BadRequestException('Selected subscription plan is invalid or inactive');
        }

        const adminRole = await tx.role.findFirst({
          where: { schoolId: null, code: 'SCHOOL_ADMIN' },
        });
        if (!adminRole) {
          throw new Error('System role SCHOOL_ADMIN is missing. Run seed first.');
        }

        const school = await tx.school.create({
          data: {
            id: schoolId,
            code: normalizedCode,
            name: dto.schoolName.trim(),
            slug,
            board: dto.board,
            affiliationNumber: dto.affiliationNumber?.trim() || null,
            email: normalizedSchoolEmail,
            phone: dto.schoolPhone.trim(),
            website: dto.website?.trim() || null,
            addressLine1: dto.addressLine1.trim(),
            addressLine2: dto.addressLine2?.trim() || null,
            city: dto.city.trim(),
            state: dto.state.trim(),
            pincode: dto.pincode.trim(),
            country: 'India',
            status: SchoolStatus.PENDING_APPROVAL,
          },
        });

        await tx.schoolSettings.create({
          data: {
            schoolId: school.id,
            timezone: 'Asia/Kolkata',
            currency: 'INR',
            dateFormat: 'DD/MM/YYYY',
          },
        });

        await tx.academicSession.create({
          data: {
            schoolId: school.id,
            name: '2026-27',
            startDate: new Date('2026-04-01'),
            endDate: new Date('2027-03-31'),
            isActive: true,
          },
        });

        const now = new Date();
        const trialEndsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
        await tx.subscription.create({
          data: {
            schoolId: school.id,
            planId: plan.id,
            billingCycle: SubscriptionBillingCycle.MONTHLY,
            status: SubscriptionStatus.TRIAL,
            startsAt: now,
            trialEndsAt,
          },
        });

        const adminUser = await tx.user.create({
          data: {
            schoolId: school.id,
            email: normalizedAdminEmail,
            fullName: dto.adminFullName.trim(),
            phone: dto.adminPhone?.trim() || null,
            passwordHash,
            isPlatformUser: false,
            status: UserStatus.ACTIVE,
          },
        });

        await tx.userRole.create({
          data: {
            userId: adminUser.id,
            roleId: adminRole.id,
            schoolId: school.id,
          },
        });

        await tx.platformAuditLog.create({
          data: {
            schoolId: school.id,
            actorId: adminUser.id,
            action: 'SCHOOL_REGISTERED',
            entityType: 'school',
            entityId: school.id,
            ipAddress: ipAddress?.slice(0, 64),
            metadata: {
              schoolCode: school.code,
              planCode: plan.code,
              board: school.board,
            },
          },
        });

        return {
          school: {
            id: school.id,
            code: school.code,
            name: school.name,
            slug: school.slug,
            status: school.status,
          },
          admin: {
            id: adminUser.id,
            email: adminUser.email,
            fullName: adminUser.fullName,
          },
          message:
            'School registration submitted successfully. A Super Admin must approve your school before login.',
        };
      },
    );

    return result;
  }

  async getDashboard(schoolId: string) {
    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const [school, userCount, activeSession, subscription, recentAudits] =
        await Promise.all([
          tx.school.findUnique({
            where: { id: schoolId },
            select: {
              id: true,
              code: true,
              name: true,
              board: true,
              status: true,
              city: true,
              state: true,
            },
          }),
          tx.user.count({ where: { schoolId } }),
          tx.academicSession.findFirst({
            where: { schoolId, isActive: true },
            select: { id: true, name: true, startDate: true, endDate: true },
          }),
          tx.subscription.findFirst({
            where: { schoolId },
            orderBy: { createdAt: 'desc' },
            include: { plan: true },
          }),
          tx.auditLog.findMany({
            where: { schoolId },
            orderBy: { createdAt: 'desc' },
            take: 8,
            include: {
              actor: { select: { id: true, fullName: true, email: true } },
            },
          }),
        ]);

      return {
        school,
        metrics: {
          totalUsers: userCount,
          activeAcademicSession: activeSession,
          subscription: subscription
            ? {
                status: subscription.status,
                planName: subscription.plan.name,
                planCode: subscription.plan.code,
                maxStudents: subscription.plan.maxStudents,
                maxTeachers: subscription.plan.maxTeachers,
                maxAdminUsers: subscription.plan.maxAdminUsers,
                trialEndsAt: subscription.trialEndsAt,
                endsAt: subscription.endsAt,
              }
            : null,
        },
        recentAudits,
      };
    });
  }

  async getProfile(schoolId: string) {
    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const school = await tx.school.findUnique({
        where: { id: schoolId },
        include: { settings: true },
      });
      if (!school) {
        throw new NotFoundException('School not found');
      }
      return school;
    });
  }

  async updateProfile(
    schoolId: string,
    actorId: string,
    dto: UpdateSchoolProfileDto,
    ipAddress?: string,
  ) {
    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const schoolData: Record<string, unknown> = {};
      if (dto.name !== undefined) schoolData.name = dto.name.trim();
      if (dto.board !== undefined) schoolData.board = dto.board;
      if (dto.affiliationNumber !== undefined)
        schoolData.affiliationNumber = dto.affiliationNumber.trim() || null;
      if (dto.email !== undefined) schoolData.email = dto.email.trim().toLowerCase();
      if (dto.phone !== undefined) schoolData.phone = dto.phone.trim();
      if (dto.website !== undefined) schoolData.website = dto.website.trim() || null;
      if (dto.addressLine1 !== undefined) schoolData.addressLine1 = dto.addressLine1.trim();
      if (dto.addressLine2 !== undefined)
        schoolData.addressLine2 = dto.addressLine2.trim() || null;
      if (dto.city !== undefined) schoolData.city = dto.city.trim();
      if (dto.state !== undefined) schoolData.state = dto.state.trim();
      if (dto.pincode !== undefined) schoolData.pincode = dto.pincode.trim();

      if (Object.keys(schoolData).length > 0) {
        await tx.school.update({
          where: { id: schoolId },
          data: schoolData,
        });
      }

      const settingsData: Record<string, unknown> = {};
      if (dto.admissionNumberPrefix !== undefined)
        settingsData.admissionNumberPrefix = dto.admissionNumberPrefix.trim();
      if (dto.employeeIdPrefix !== undefined)
        settingsData.employeeIdPrefix = dto.employeeIdPrefix.trim();
      if (dto.feeReceiptPrefix !== undefined)
        settingsData.feeReceiptPrefix = dto.feeReceiptPrefix.trim();
      if (dto.enableParentPortal !== undefined)
        settingsData.enableParentPortal = dto.enableParentPortal;
      if (dto.enableStudentPortal !== undefined)
        settingsData.enableStudentPortal = dto.enableStudentPortal;

      if (Object.keys(settingsData).length > 0) {
        await tx.schoolSettings.update({
          where: { schoolId },
          data: settingsData,
        });
      }

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId,
          action: 'SCHOOL_PROFILE_UPDATED',
          entityType: 'school',
          entityId: schoolId,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: { updatedFields: [...Object.keys(schoolData), ...Object.keys(settingsData)] },
        },
      });

      return tx.school.findUnique({
        where: { id: schoolId },
        include: { settings: true },
      });
    });
  }

  private slugify(input: string): string {
    const base = input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
    const suffix = randomUUID().slice(0, 6);
    return `${base || 'school'}-${suffix}`;
  }
}
