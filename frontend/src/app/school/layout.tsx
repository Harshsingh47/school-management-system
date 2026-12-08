'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarRange,
  FileClock,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { AuthGuard } from '@/components/layouts/AuthGuard';
import { DashboardLayout, NavGroup } from '@/components/layouts/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/services/api';
import { AcademicSession } from '@/types/erp';

const SCHOOL_NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Dashboard',
    items: [
      {
        label: 'Overview',
        href: '/school',
        icon: <LayoutDashboard className="h-4 w-4" />,
        permission: 'school:dashboard:read',
      },
    ],
  },
  {
    id: 'academics',
    label: 'Academics',
    items: [
      {
        label: 'Academic Sessions',
        href: '/school/sessions',
        icon: <CalendarRange className="h-4 w-4" />,
        permission: 'academics:sessions:read',
      },
    ],
  },
  {
    id: 'administration',
    label: 'Administration & Security',
    items: [
      {
        label: 'Users & Roles',
        href: '/school/users',
        icon: <Users className="h-4 w-4" />,
        permission: 'users:read',
      },
      {
        label: 'School Settings',
        href: '/school/settings',
        icon: <Settings className="h-4 w-4" />,
        permission: 'school:settings:read',
      },
      {
        label: 'Audit Logs',
        href: '/school/audit',
        icon: <FileClock className="h-4 w-4" />,
        permission: 'audit:read',
      },
    ],
  },
];

export default function SchoolLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, school } = useAuth();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);

  const loadSessions = useCallback(async () => {
    if (!user || user.scope !== 'SCHOOL') return;
    try {
      const data = await apiRequest<AcademicSession[]>('/school/sessions');
      setSessions(data);
    } catch {
      // Non-blocking in layout
    }
  }, [user]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleActivateSession = async (sessionId: string) => {
    await apiRequest(`/school/sessions/${sessionId}/activate`, {
      method: 'PATCH',
    });
    await loadSessions();
  };

  return (
    <AuthGuard requiredScope="SCHOOL">
      <DashboardLayout
        brandTitle={school?.name || 'VidyaERP'}
        brandSubtitle={
          school
            ? `${school.city || ''}${school.city && school.state ? ', ' : ''}${school.state || ''}` ||
              school.code
            : 'School Workspace'
        }
        navGroups={SCHOOL_NAV_GROUPS}
        sessions={sessions}
        onActivateSession={handleActivateSession}
      >
        {children}
      </DashboardLayout>
    </AuthGuard>
  );
}
