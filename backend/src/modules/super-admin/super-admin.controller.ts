import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { RoleScope, SchoolStatus } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { RequireScope } from '../../common/decorators/scope.decorator';
import { AuthenticatedUser } from '../../common/types/auth-user.type';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import { UpdateSchoolStatusDto } from './dto/update-school-status.dto';
import { SuperAdminService } from './super-admin.service';

@RequireScope(RoleScope.PLATFORM)
@Controller('super-admin')
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  @RequirePermissions('platform:analytics:read')
  @Get('analytics')
  getAnalytics() {
    return this.superAdminService.getAnalytics();
  }

  @RequirePermissions('platform:schools:read')
  @Get('schools')
  listSchools(
    @Query('status') status?: SchoolStatus,
    @Query('search') search?: string,
  ) {
    return this.superAdminService.listSchools(status, search);
  }

  @RequirePermissions('platform:schools:read')
  @Get('schools/:id')
  getSchool(@Param('id', ParseUUIDPipe) id: string) {
    return this.superAdminService.getSchoolById(id);
  }

  @RequirePermissions('platform:schools:manage')
  @Patch('schools/:id/status')
  updateSchoolStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSchoolStatusDto,
    @Req() req: Request,
  ) {
    return this.superAdminService.updateSchoolStatus(user.userId, id, dto, req.ip);
  }

  @RequirePermissions('platform:plans:read')
  @Get('plans')
  listPlans() {
    return this.superAdminService.listPlans();
  }

  @RequirePermissions('platform:plans:manage')
  @Post('plans')
  createPlan(@Body() dto: CreatePlanDto) {
    return this.superAdminService.createPlan(dto);
  }

  @RequirePermissions('platform:plans:manage')
  @Patch('plans/:id')
  updatePlan(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.superAdminService.updatePlan(id, dto);
  }

  @RequirePermissions('platform:plans:manage')
  @Patch('schools/:id/subscription')
  assignSubscription(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignSubscriptionDto,
    @Req() req: Request,
  ) {
    return this.superAdminService.assignSubscription(
      user.userId,
      id,
      dto,
      req.ip,
    );
  }

  @RequirePermissions('platform:audit:read')
  @Get('audit-logs')
  listPlatformAuditLogs() {
    return this.superAdminService.listPlatformAuditLogs();
  }
}
