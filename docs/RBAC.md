# Role-Based Access Control (RBAC)

## 1. Role Scopes
Roles exist at two scopes:
- **PLATFORM**: `SUPER_ADMIN`, `PLATFORM_SUPPORT` (`school_id = NULL`)
- **SCHOOL**: `SCHOOL_OWNER`, `SCHOOL_ADMIN`, `PRINCIPAL`, `TEACHER`, `ACCOUNTANT`, `ADMISSION_OFFICER`, `STAFF`, `PARENT`, `STUDENT`

## 2. Permission Catalog (Milestone 01 + Planned Expansion)
Permissions follow `<module>:<action>` naming:
- `platform:schools:read`, `platform:schools:manage`
- `platform:plans:read`, `platform:plans:manage`
- `platform:analytics:read`
- `school:settings:read`, `school:settings:manage`
- `users:read`, `users:manage`
- `roles:read`, `roles:manage`
- `academics:sessions:read`, `academics:sessions:manage`
- `audit:read`
- Reserved for Milestones 02–05: `students:read`, `students:manage`, `staff:read`, `staff:manage`, `attendance:read`, `attendance:mark`, `fees:read`, `fees:collect`, `exams:read`, `exams:manage`, `reports:read`

## 3. Enforcement
1. Every protected NestJS controller/handler declares `@RequirePermissions(...)` and optionally `@RequireScope('PLATFORM' | 'SCHOOL')`.
2. `PermissionsGuard` resolves effective permissions from `user_roles -> role_permissions -> permissions` (inside the active tenant context) and rejects missing permissions with `403 Forbidden`.
3. Frontend sidebar navigation reads the authenticated user's permission set from `/api/v1/auth/me` to render only authorized links, while the backend remains the source of truth.
