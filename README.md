# Multi-School ERP SaaS Platform

Multi-tenant School ERP SaaS platform for Indian schools built with **Next.js (TypeScript)**, **NestJS (TypeScript Modular Monolith)**, **PostgreSQL**, and **Prisma ORM**, featuring strict tenant isolation enforced at both the application layer (`school_id` guards + scoped Prisma tenant client) and the PostgreSQL database layer (**Row-Level Security with `NOBYPASSRLS` application role**).

## Repository Structure

```text
├── frontend/          # Next.js App Router application (Super Admin, School Admin, Auth portals)
├── backend/           # NestJS modular monolith + Prisma schema, migrations, RLS SQL & seed
├── docs/              # PRD, Architecture, Database, API, RBAC, and Roadmap docs
├── infrastructure/    # Docker Compose (Postgres + Redis) & Postgres role init scripts
└── README.md
```

## Milestone 01 — ERP Foundation

Implemented in this milestone:
- Shared PostgreSQL schema with `school_id` tenant scoping and PostgreSQL RLS (`FORCE ROW LEVEL SECURITY`)
- Separate `neondb_owner` (migrations/DDL) and `erp_app` (`NOBYPASSRLS` runtime) roles
- JWT access tokens + rotating HTTP-only/stored refresh tokens (`user_sessions`) with Argon2id password hashing
- Granular database-backed RBAC (`roles`, `permissions`, `role_permissions`, `user_roles`)
- Super Admin platform portal (school approval, activation/suspension, subscription plans)
- Public School Registration workflow (creates school + initial School Admin + trial subscription)
- School Admin portal (school profile, settings, academic sessions, user/role management, audit logs)
- Automated tenant isolation & RBAC integration test suite

## Quick Start

### 1. Backend Setup
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:rls
npm run db:seed
npm run start:dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 3. Local Docker PostgreSQL (Optional)
```bash
cd infrastructure
docker compose up -d
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) for full details.
