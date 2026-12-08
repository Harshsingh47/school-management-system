# Database Architecture (Milestone 01)

## 1. Conventions
- **Engine**: PostgreSQL 17
- **ORM**: Prisma ORM (`backend/prisma/schema.prisma`)
- **Primary Keys**: UUID (`@db.Uuid`, `@default(uuid())`)
- **Timestamps**: `created_at` and `updated_at` (`TIMESTAMPTZ`) on all core entities
- **Soft-delete / Lifecycle**: Financial, school, and academic entities use `status` / `deleted_at` rather than destructive hard deletes.

## 2. Tables Implemented in Milestone 01

### Platform & Identity Tables
| Table | Tenant-Scoped (`school_id`) | Purpose |
|---|---|---|
| `schools` | Self (`id`) | Registered schools, board/affiliation, status (`PENDING_APPROVAL`, `ACTIVE`, `SUSPENDED`, `REJECTED`), branding |
| `school_settings` | Yes (`school_id`, unique) | Locale, timezone (`Asia/Kolkata`), currency (`INR`), admission/employee ID prefixes, notification toggles |
| `school_domains` | Yes (`school_id`) | Subdomain / custom domain mapping per school |
| `users` | Nullable (`school_id` null for platform users) | Platform & school user accounts, Argon2id `password_hash`, lockout tracking |
| `user_sessions` | Nullable (`school_id`) | Rotating refresh token hashes, user agent, IP, expiry & revocation |
| `roles` | Nullable (`school_id` null = system template) | Platform & school roles |
| `permissions` | Global catalog | Granular `resource:action` permission keys |
| `role_permissions` | Inherits via `role_id` | Role-to-permission mappings |
| `user_roles` | Nullable (`school_id`) | Assigns roles to users scoped to platform or a specific school |

### Subscription & SaaS Tables
| Table | Tenant-Scoped | Purpose |
|---|---|---|
| `subscription_plans` | Global catalog | Starter (₹999), Growth (₹1,999), Professional (₹3,999), Enterprise |
| `plan_features` | Inherits via `plan_id` | Feature/module flags & limits per plan |
| `subscriptions` | Yes (`school_id`) | Active/trial/expired/suspended subscription per school |
| `subscription_payments` | Yes (`school_id`) | Subscription billing & payment records (INR) |

### Academic & Audit Foundation
| Table | Tenant-Scoped | Purpose |
|---|---|---|
| `academic_sessions` | Yes (`school_id`) | Academic years (e.g., `2026-27`), start/end dates, `is_active` |
| `audit_logs` | Yes (`school_id`) | Tenant-scoped immutable audit trail |
| `platform_audit_logs` | Platform (`school_id` nullable) | Super Admin & registration audit trail |

## 3. Row-Level Security (RLS) Strategy
All tenant-owned tables (`school_settings`, `school_domains`, `user_sessions`, `user_roles`, `subscriptions`, `subscription_payments`, `academic_sessions`, `audit_logs`) plus `schools` and `users` have `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`.

Session GUCs set per transaction:
- `app.current_school_id`: Active tenant UUID
- `app.is_platform_admin`: `'true'` only inside platform-authorized contexts
- `app.auth_email` / `app.auth_user_id`: Narrow single-record lookup GUCs used solely during login/refresh flows
