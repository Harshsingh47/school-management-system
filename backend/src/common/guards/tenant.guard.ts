import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SchoolStatus } from '@prisma/client';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AuthenticatedUser } from '../types/auth-user.type';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      headers: Record<string, string | string[] | undefined>;
    }>();
    const user = req.user;
    if (!user) {
      return false;
    }

    const headerSchoolIdRaw = req.headers['x-school-id'];
    const headerSchoolId = Array.isArray(headerSchoolIdRaw)
      ? headerSchoolIdRaw[0]
      : headerSchoolIdRaw;

    if (user.isPlatformUser && user.schoolId === null) {
      if (headerSchoolId) {
        throw new ForbiddenException('Platform users cannot pass tenant header X-School-Id');
      }
      return true;
    }

    if (!user.schoolId) {
      throw new ForbiddenException('User is not bound to a valid school tenant');
    }

    if (headerSchoolId && headerSchoolId !== user.schoolId) {
      throw new ForbiddenException('Cross-tenant access denied: X-School-Id mismatch');
    }

    const school = await this.tenantPrisma.runInTenant(user.schoolId, (tx) =>
      tx.school.findUnique({
        where: { id: user.schoolId! },
        select: { id: true, status: true },
      }),
    );

    if (!school || school.status !== SchoolStatus.ACTIVE) {
      throw new ForbiddenException(
        `School account is ${school?.status ?? 'unavailable'}. Access blocked.`,
      );
    }

    return true;
  }
}
