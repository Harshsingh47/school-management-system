import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { RoleScope } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { RequireScope } from '../../common/decorators/scope.decorator';
import { AuthenticatedUser } from '../../common/types/auth-user.type';
import { TenantPrismaService } from '../../database/tenant-prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  listSchoolAuditLogs(schoolId: string) {
    return this.tenantPrisma.runInTenant(schoolId, (tx) =>
      tx.auditLog.findMany({
        where: { schoolId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
        },
      }),
    );
  }
}

@RequireScope(RoleScope.SCHOOL)
@Controller('school/audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @RequirePermissions('audit:read')
  @Get()
  listLogs(@CurrentUser() user: AuthenticatedUser) {
    return this.auditService.listSchoolAuditLogs(user.schoolId!);
  }
}

@Module({
  controllers: [AuditController],
  providers: [AuditService],
})
export class AuditModule {}
