# System Architecture

## 1. High-Level Decisions
1. **Multi-Tenancy**: Shared PostgreSQL database and shared schema with mandatory `school_id` foreign keys on tenant-owned tables, NestJS `TenantContext` guards/interceptors, and **PostgreSQL Row-Level Security (RLS)** (`FORCE ROW LEVEL SECURITY`) as defense-in-depth.
2. **Backend**: Modular Monolith in **NestJS (TypeScript)** with strict module boundaries (`auth`, `users`, `tenants`, `schools`, `subscriptions`, `academics`, `audit`).
3. **Frontend**: Single **Next.js (App Router, TypeScript)** web application with role-based route groups (`/super-admin`, `/school`, `/teacher`, `/accountant`, `/parent`, `/student`) and permission-aware navigation.
4. **Historical Data Integrity**: Academic sessions (`academic_sessions`) are first-class records; future enrollments, attendance, marks, and fee records bind to an `academic_session_id` and are never overwritten across year transitions.

## 2. Defense-in-Depth Tenant Isolation
```text
HTTP Request (JWT + Optional X-School-Id)
  │
  ▼
JwtAuthGuard (verifies signature, token version, active session)
  │
  ▼
TenantGuard (resolves schoolId from JWT; rejects cross-tenant access; blocks suspended schools)
  │
  ▼
PermissionsGuard (checks role_permissions in DB against @RequirePermissions())
  │
  ▼
TenantPrismaService.runInContext(context, fn)
  └─ Opens Prisma interactive transaction on `erp_app` (NOBYPASSRLS)
     └─ Executes SELECT set_config('app.current_school_id', ..., true),
                         set_config('app.is_platform_admin', ..., true)
     └─ PostgreSQL RLS enforces row visibility & write checks at the engine level
```

## 3. Database Role Separation
| Role | Privileges | Purpose |
|---|---|---|
| `neondb_owner` / `erp_owner` | Table owner (`BYPASSRLS`) | Prisma migrations (`DIRECT_URL`), DDL, RLS policy setup, seeding |
| `erp_app` | `NOSUPERUSER NOBYPASSRLS` | Runtime NestJS queries (`DATABASE_URL`), strictly bound by RLS |

Because `SET LOCAL` (`set_config(..., ..., true)`) is transaction-scoped, it works safely behind PgBouncer transaction pooling (Neon `-pooler` endpoints) without leaking tenant context across pooled connections.
