'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { RoleScope } from '@/types/erp';

export function AuthGuard({
  requiredScope,
  children,
}: {
  requiredScope: RoleScope;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.scope !== requiredScope) {
      router.replace(user.scope === 'PLATFORM' ? '/super-admin' : '/school');
    }
  }, [loading, user, requiredScope, router]);

  if (loading || !user || user.scope !== requiredScope) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 text-sm text-slate-600 shadow-sm">
          Verifying workspace access...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
