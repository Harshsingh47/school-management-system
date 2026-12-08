import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

export interface AuthLookupContext {
  email?: string;
  userId?: string;
  schoolId?: string | null;
}

@Injectable()
export class TenantPrismaService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Executes database work inside a transaction with transaction-local
   * PostgreSQL RLS settings scoped strictly to the given schoolId.
   */
  async runInTenant<T>(
    schoolId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    if (!schoolId) {
      throw new Error('Tenant context requires a valid schoolId');
    }

    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`
        SELECT
          set_config('app.current_school_id', ${schoolId}, true),
          set_config('app.is_platform_admin', 'false', true),
          set_config('app.registration_flow', 'false', true),
          set_config('app.auth_email', '', true),
          set_config('app.auth_user_id', '', true)
      `;
        return fn(tx);
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }

  /**
   * Executes database work in platform-admin RLS context.
   * Should only be invoked from Super Admin / Platform-scoped services.
   */
  async runAsPlatformAdmin<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`
        SELECT
          set_config('app.current_school_id', '', true),
          set_config('app.is_platform_admin', 'true', true),
          set_config('app.registration_flow', 'false', true),
          set_config('app.auth_email', '', true),
          set_config('app.auth_user_id', '', true)
      `;
        return fn(tx);
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }

  /**
   * Narrow RLS context used exclusively for authentication (login, refresh, logout).
   * Grants visibility only to the single user record matching email or userId.
   */
  async runInAuthLookup<T>(
    ctx: AuthLookupContext,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`
        SELECT
          set_config('app.current_school_id', ${ctx.schoolId ?? ''}, true),
          set_config('app.is_platform_admin', 'false', true),
          set_config('app.registration_flow', 'false', true),
          set_config('app.auth_email', ${ctx.email ?? ''}, true),
          set_config('app.auth_user_id', ${ctx.userId ?? ''}, true)
      `;
        return fn(tx);
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }

  /**
   * Scoped RLS context for self-service school registration.
   * Permits creating a single new school and its initial School Admin user.
   */
  async runInRegistration<T>(
    schoolId: string,
    adminEmail: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`
        SELECT
          set_config('app.current_school_id', ${schoolId}, true),
          set_config('app.is_platform_admin', 'false', true),
          set_config('app.registration_flow', 'true', true),
          set_config('app.auth_email', ${adminEmail}, true),
          set_config('app.auth_user_id', '', true)
      `;
        return fn(tx);
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }
}
