# API Contract (Milestone 01)

Base URL: `/api/v1`

## Health
- `GET /health` — Service & DB readiness check

## Authentication (`/api/v1/auth`)
- `POST /auth/login` — Email + password login; returns `accessToken`, `refreshToken`, `user`, `school`, `permissions`
- `POST /auth/refresh` — Rotates refresh token; revokes old session token and issues a new pair
- `POST /auth/logout` — Revokes active refresh session
- `GET /auth/me` — Returns current authenticated user, active school context, roles, and permissions

## Public School Registration (`/api/v1/schools/register`)
- `POST /schools/register` — Registers a new school (`PENDING_APPROVAL`), creates its `SCHOOL_ADMIN` user, default `school_settings`, initial `academic_sessions` entry, and 14-day trial `subscriptions` record

## Super Admin (`/api/v1/super-admin`)
Requires `PLATFORM` scope + `SUPER_ADMIN` / `PLATFORM_SUPPORT` permissions:
- `GET /super-admin/analytics` — Platform metrics (total, active, pending, suspended schools, active subscriptions, MRR)
- `GET /super-admin/schools` — Paginated/filterable list of registered schools
- `GET /super-admin/schools/:id` — School detail with subscription and usage counts
- `PATCH /super-admin/schools/:id/status` — Approve (`ACTIVE`), reject (`REJECTED`), or suspend (`SUSPENDED`) a school
- `GET /super-admin/plans` — List subscription plans
- `POST /super-admin/plans` — Create subscription plan
- `PATCH /super-admin/plans/:id` — Update subscription plan limits/pricing
- `PATCH /super-admin/schools/:id/subscription` — Assign or update school subscription plan/status

## School Admin & Tenant Workspace (`/api/v1/school`)
Requires `SCHOOL` scope + valid active `school_id`:
- `GET /school/dashboard` — School summary stats (users, active session, subscription status, recent audit activity)
- `GET /school/profile` — Current school profile & settings
- `PATCH /school/profile` — Update school profile & settings (`school:settings:manage`)
- `GET /school/users` — List users belonging strictly to the current school (`users:read`)
- `POST /school/users` — Create school user with assigned school role (`users:manage`, enforces plan limits)
- `PATCH /school/users/:id/status` — Activate/deactivate a user in the current school (`users:manage`)
- `GET /school/roles` — List available school roles and permissions (`roles:read`)
- `GET /school/sessions` — List academic sessions for the current school (`academics:sessions:read`)
- `POST /school/sessions` — Create academic session (`academics:sessions:manage`)
- `PATCH /school/sessions/:id/activate` — Atomically set active academic session (`academics:sessions:manage`)
- `GET /school/audit-logs` — View recent tenant audit logs (`audit:read`)
