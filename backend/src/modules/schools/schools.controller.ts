import { Body, Controller, Get, Patch, Post, Req } from '@nestjs/common';
import { RoleScope } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { RequireScope } from '../../common/decorators/scope.decorator';
import { AuthenticatedUser } from '../../common/types/auth-user.type';
import { RegisterSchoolDto } from './dto/register-school.dto';
import { UpdateSchoolProfileDto } from './dto/update-school-profile.dto';
import { SchoolsService } from './schools.service';

@Controller()
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Public()
  @Get('schools/plans')
  listPublicPlans() {
    return this.schoolsService.listPublicPlans();
  }

  @Public()
  @Post('schools/register')
  register(@Body() dto: RegisterSchoolDto, @Req() req: Request) {
    return this.schoolsService.registerSchool(dto, req.ip);
  }

  @RequireScope(RoleScope.SCHOOL)
  @RequirePermissions('school:dashboard:read')
  @Get('school/dashboard')
  getDashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.schoolsService.getDashboard(user.schoolId!);
  }

  @RequireScope(RoleScope.SCHOOL)
  @RequirePermissions('school:settings:read')
  @Get('school/profile')
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.schoolsService.getProfile(user.schoolId!);
  }

  @RequireScope(RoleScope.SCHOOL)
  @RequirePermissions('school:settings:manage')
  @Patch('school/profile')
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSchoolProfileDto,
    @Req() req: Request,
  ) {
    return this.schoolsService.updateProfile(user.schoolId!, user.userId, dto, req.ip);
  }
}
