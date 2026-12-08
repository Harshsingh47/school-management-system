# Product Requirements Document (PRD) — Multi-School ERP SaaS Platform

**Version:** 1.0  
**Target Market:** India (Private, CBSE, ICSE, State Board Schools)  
**Architecture:** Multi-Tenant Web SaaS (Shared DB + Shared Schema + PostgreSQL RLS)

## 1. Product Vision
Provide Indian schools with an independent, subscription-based School ERP workspace under one centralized multi-tenant platform. The SaaS operator manages onboarding, approvals, subscriptions, and analytics through the **Super Admin** portal, while each approved school operates an isolated ERP environment with role-specific portals (**School Admin, Principal, Teacher, Accountant, Parent, Student**).

## 2. Core Objectives
1. Simplify daily academic, administrative, and financial operations.
2. Enforce strict tenant isolation so School A can never read or mutate School B's data.
3. Preserve immutable historical academic sessions, student enrollments, and financial transactions.
4. Support Indian academic workflows (CBSE/ICSE/State boards, April–March academic sessions, INR pricing, DPDP Act readiness).
5. Enforce subscription plan limits (`max_students`, `max_teachers`, `max_admin_users`, `enabled_modules`) on the backend.

## 3. Milestone 01 Scope (ERP Foundation)
- Multi-tenant database schema with PostgreSQL Row-Level Security (RLS)
- Argon2id authentication, JWT access tokens, rotating refresh token sessions, and account lockout
- Granular database-backed RBAC (Platform & School roles + permissions)
- Super Admin login & platform management (approve/reject/activate/suspend schools, manage plans)
- Self-service School Registration flow (provisions pending school, School Admin user, default settings, initial trial subscription)
- School Admin login & tenant workspace (school profile, settings, academic session management, school user management, audit logs)
- Automated multi-tenant isolation & RBAC tests
