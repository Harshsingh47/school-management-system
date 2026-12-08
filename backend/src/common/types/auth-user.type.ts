import { RoleScope } from '@prisma/client';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  fullName: string;
  schoolId: string | null;
  isPlatformUser: boolean;
  scope: RoleScope;
  sessionId: string;
  roles: string[];
  permissions: string[];
}

export interface JwtAccessPayload {
  sub: string;
  email: string;
  schoolId: string | null;
  isPlatformUser: boolean;
  sid: string;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  schoolId: string | null;
  sid: string;
  jti: string;
  type: 'refresh';
}
