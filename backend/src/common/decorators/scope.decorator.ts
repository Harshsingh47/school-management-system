import { SetMetadata } from '@nestjs/common';
import { RoleScope } from '@prisma/client';

export const SCOPE_KEY = 'requiredScope';
export const RequireScope = (scope: RoleScope) => SetMetadata(SCOPE_KEY, scope);
