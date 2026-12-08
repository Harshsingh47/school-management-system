import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleScope } from '@prisma/client';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { SCOPE_KEY } from '../decorators/scope.decorator';
import { AuthenticatedUser } from '../types/auth-user.type';

@Injectable()
export class ScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredScope = this.reflector.getAllAndOverride<RoleScope>(SCOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredScope) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = req.user;
    if (!user) {
      return false;
    }

    if (user.scope !== requiredScope) {
      throw new ForbiddenException(
        `Endpoint requires ${requiredScope} scope access`,
      );
    }

    return true;
  }
}
