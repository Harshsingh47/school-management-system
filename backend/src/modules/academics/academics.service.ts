import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { CreateAcademicSessionDto } from './dto/create-academic-session.dto';

@Injectable()
export class AcademicsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async listSessions(schoolId: string) {
    return this.tenantPrisma.runInTenant(schoolId, (tx) =>
      tx.academicSession.findMany({
        where: { schoolId },
        orderBy: { startDate: 'desc' },
      }),
    );
  }

  async createSession(
    schoolId: string,
    actorId: string,
    dto: CreateAcademicSessionDto,
    ipAddress?: string,
  ) {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (endDate <= startDate) {
      throw new BadRequestException('End date must be after start date');
    }

    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      if (dto.isActive) {
        await tx.academicSession.updateMany({
          where: { schoolId, isActive: true },
          data: { isActive: false },
        });
      }

      const session = await tx.academicSession.create({
        data: {
          schoolId,
          name: dto.name.trim(),
          startDate,
          endDate,
          isActive: Boolean(dto.isActive),
        },
      });

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId,
          action: 'ACADEMIC_SESSION_CREATED',
          entityType: 'academic_session',
          entityId: session.id,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: { name: session.name, isActive: session.isActive },
        },
      });

      return session;
    });
  }

  async activateSession(
    schoolId: string,
    actorId: string,
    sessionId: string,
    ipAddress?: string,
  ) {
    return this.tenantPrisma.runInTenant(schoolId, async (tx) => {
      const target = await tx.academicSession.findFirst({
        where: { id: sessionId, schoolId },
      });

      if (!target) {
        throw new NotFoundException('Academic session not found in your school');
      }

      await tx.academicSession.updateMany({
        where: { schoolId, isActive: true },
        data: { isActive: false },
      });

      const updated = await tx.academicSession.update({
        where: { id: target.id },
        data: { isActive: true },
      });

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId,
          action: 'ACADEMIC_SESSION_ACTIVATED',
          entityType: 'academic_session',
          entityId: updated.id,
          ipAddress: ipAddress?.slice(0, 64),
          metadata: { name: updated.name },
        },
      });

      return updated;
    });
  }
}
