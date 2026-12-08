import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { RoleScope } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { RequireScope } from '../../common/decorators/scope.decorator';
import { AuthenticatedUser } from '../../common/types/auth-user.type';
import { AcademicsService } from './academics.service';
import { CreateAcademicSessionDto } from './dto/create-academic-session.dto';

@RequireScope(RoleScope.SCHOOL)
@Controller('school/sessions')
export class AcademicsController {
  constructor(private readonly academicsService: AcademicsService) {}

  @RequirePermissions('academics:sessions:read')
  @Get()
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.academicsService.listSessions(user.schoolId!);
  }

  @RequirePermissions('academics:sessions:manage')
  @Post()
  createSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAcademicSessionDto,
    @Req() req: Request,
  ) {
    return this.academicsService.createSession(
      user.schoolId!,
      user.userId,
      dto,
      req.ip,
    );
  }

  @RequirePermissions('academics:sessions:manage')
  @Patch(':id/activate')
  activateSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.academicsService.activateSession(
      user.schoolId!,
      user.userId,
      id,
      req.ip,
    );
  }
}
