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
import { CreateSchoolUserDto } from './dto/create-school-user.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UsersService } from './users.service';

@RequireScope(RoleScope.SCHOOL)
@Controller('school')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @RequirePermissions('users:read')
  @Get('users')
  listUsers(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listUsers(user.schoolId!);
  }

  @RequirePermissions('users:manage')
  @Post('users')
  createUser(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSchoolUserDto,
    @Req() req: Request,
  ) {
    return this.usersService.createUser(user.schoolId!, user.userId, dto, req.ip);
  }

  @RequirePermissions('users:manage')
  @Patch('users/:id/status')
  updateUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @Req() req: Request,
  ) {
    return this.usersService.updateUserStatus(
      user.schoolId!,
      user.userId,
      id,
      dto,
      req.ip,
    );
  }

  @RequirePermissions('roles:read')
  @Get('roles')
  listRoles(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listSchoolRoles(user.schoolId!);
  }
}
