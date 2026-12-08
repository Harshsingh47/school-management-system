'use client';

import React from 'react';
import {
  Building2,
  CreditCard,
  FileClock,
  LayoutDashboard,
} from 'lucide-react';
import { AuthGuard } from '@/components/layouts/AuthGuard';
import { DashboardLayout, NavGroup } from '@/components/layouts/DashboardLayout';

const SUPER_ADMIN_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Platform',
    items: [
      {
        label: 'Dashboard',
        href: '/super-admin',
        icon: <LayoutDashboard className="h-4 w-4" />,
        permission: 'platform:analytics:read',
      },
    ],
  },
  {
    id: 'tenants',
    label: 'Tenant Governance',
    items: [
      {
        label: 'Schools',
        href: '/super-admin/schools',
        icon: <Building2 className="h-4 w-4" />,
        permission: 'platform:schools:read',
      },
      {
        label: 'Plans & Pricing',
        href: '/super-admin/plans',
        icon: <CreditCard className="h-4 w-4" />,
        permission: 'platform:plans:read',
      },
    ],
  },
  {
    id: 'security',
    label: 'Compliance',
    items: [
      {
        label: 'Audit Logs',
        href: '/super-admin/audit',
        icon: <FileClock className="h-4 w-4" />,
        permission: 'platform:audit:read',
      },
    ],
  },
];

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requiredScope="PLATFORM">
      <DashboardLayout
        brandTitle="VidyaERP"
        brandSubtitle="Super Admin Console"
        navGroups={SUPER_ADMIN_GROUPS}
      >
        {children}
      </DashboardLayout>
    </AuthGuard>
  );
}
