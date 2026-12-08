'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarRange,
  CreditCard,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { EmptyState, LoadingSkeleton } from '@/components/ui/EmptyState';
import {
  HorizontalBarBreakdown,
  UtilizationMeter,
} from '@/components/ui/MiniCharts';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, apiRequest } from '@/services/api';

interface SchoolDashboardResponse {
  school: {
    id: string;
    code: string;
    name: string;
    board: string;
    status: string;
    city: string;
    state: string;
  };
  metrics: {
    totalUsers: number;
    activeAcademicSession: {
      id: string;
      name: string;
      startDate: string;
      endDate: string;
    } | null;
    subscription: {
      status: string;
      planName: string;
      planCode: string;
      maxStudents: number;
      maxTeachers: number;
      maxAdminUsers: number;
      trialEndsAt: string | null;
      endsAt: string | null;
    } | null;
  };
  recentAudits: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor: { fullName: string; email: string } | null;
  }>;
}

interface SchoolUserItem {
  id: string;
  roles: Array<{ code: string; name: string }>;
}

const ROLE_COLORS = ['#1E3A5F', '#2563EB', '#3B82F6', '#0284C7', '#16A34A', '#64748B'];

export default function SchoolDashboardPage() {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<SchoolDashboardResponse | null>(null);
  const [users, setUsers] = useState<SchoolUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canReadUsers = hasPermission('users:read');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<SchoolDashboardResponse>('/school/dashboard'),
      canReadUsers
        ? apiRequest<SchoolUserItem[]>('/school/users').catch(() => [])
        : Promise.resolve([]),
    ])
      .then(([dash, userList]) => {
        if (!active) return;
        setData(dash);
        setUsers(userList);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load dashboard',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canReadUsers]);

  const roleBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of users) {
      for (const r of u.roles) {
        counts.set(r.name, (counts.get(r.name) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([label, value], idx) => ({
      label,
      value,
      color: ROLE_COLORS[idx % ROLE_COLORS.length],
    }));
  }, [users]);

  const adminUsersCount = useMemo(
    () =>
      users.filter((u) =>
        u.roles.some((r) =>
          ['SCHOOL_OWNER', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(r.code),
        ),
      ).length,
    [users],
  );

  const teacherUsersCount = useMemo(
    () =>
      users.filter((u) => u.roles.some((r) => r.code === 'TEACHER')).length,
    [users],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={data?.school.name || 'School Dashboard'}
        description={
          data?.school
            ? `${data.school.code} • ${data.school.board.replace(/_/g, ' ')} • ${data.school.city}, ${data.school.state}`
            : 'Independent multi-tenant ERP workspace'
        }
        actions={
          <>
            {data?.school && <StatusBadge status={data.school.status} />}
            {hasPermission('school:settings:read') && (
              <Link href="/school/settings">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Settings className="h-3.5 w-3.5" />}
                >
                  School Settings
                </Button>
              </Link>
            )}
          </>
        }
      />

      {error && (
        <AlertBanner
          type="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5">
              <LoadingSkeleton rows={2} />
            </Card>
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Active School Users"
              value={data.metrics.totalUsers}
              hint="Role-assigned accounts"
              icon={<Users className="h-4.5 w-4.5" />}
              tone="blue"
              href={canReadUsers ? '/school/users' : undefined}
              hrefLabel="Directory"
            />
            <StatCard
              label="Academic Session"
              value={data.metrics.activeAcademicSession?.name || 'Not Set'}
              hint={
                data.metrics.activeAcademicSession
                  ? `${new Date(data.metrics.activeAcademicSession.startDate).toLocaleDateString('en-IN')} – ${new Date(data.metrics.activeAcademicSession.endDate).toLocaleDateString('en-IN')}`
                  : 'Configure an active year'
              }
              icon={<CalendarRange className="h-4.5 w-4.5" />}
              tone="navy"
              href="/school/sessions"
              hrefLabel="Sessions"
            />
            <StatCard
              label="Subscription Plan"
              value={data.metrics.subscription?.planName || '—'}
              hint={
                data.metrics.subscription
                  ? `${data.metrics.subscription.status} • Up to ${data.metrics.subscription.maxStudents.toLocaleString('en-IN')} students`
                  : 'No active plan'
              }
              icon={<CreditCard className="h-4.5 w-4.5" />}
              tone="info"
            />
            <StatCard
              label="Tenant Isolation"
              value="RLS Enforced"
              hint="Database-level row security"
              icon={<ShieldCheck className="h-4.5 w-4.5" />}
              tone="success"
              href="/school/audit"
              hrefLabel="Audit"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Plan Quota Utilization</CardTitle>
                  <CardDescription>
                    Live usage against your {data.metrics.subscription?.planName || 'current'} tier limits
                  </CardDescription>
                </div>
                {data.metrics.subscription && (
                  <StatusBadge status={data.metrics.subscription.status} />
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {data.metrics.subscription ? (
                  <>
                    <UtilizationMeter
                      label="Administrative Users"
                      used={adminUsersCount}
                      limit={data.metrics.subscription.maxAdminUsers}
                    />
                    <UtilizationMeter
                      label="Teacher Accounts"
                      used={teacherUsersCount}
                      limit={data.metrics.subscription.maxTeachers}
                    />
                    <UtilizationMeter
                      label="Total Provisioned Users"
                      used={data.metrics.totalUsers}
                      limit={
                        data.metrics.subscription.maxAdminUsers +
                        data.metrics.subscription.maxTeachers
                      }
                    />
                  </>
                ) : (
                  <EmptyState
                    title="No subscription record"
                    description="Contact your platform administrator to assign a plan."
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>User Distribution by Role</CardTitle>
                  <CardDescription>
                    Breakdown of RBAC roles within your institution
                  </CardDescription>
                </div>
                {canReadUsers && (
                  <Link
                    href="/school/users"
                    className="text-[12px] font-medium text-[#2563EB] hover:underline"
                  >
                    Manage users →
                  </Link>
                )}
              </CardHeader>
              <CardContent>
                <HorizontalBarBreakdown
                  segments={roleBreakdown}
                  emptyLabel="No user role breakdown available"
                />
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Recent School Activity</CardTitle>
                <CardDescription>
                  Tenant-scoped audit trail of user, session, and settings updates
                </CardDescription>
              </div>
              <Link
                href="/school/audit"
                className="text-[12px] font-medium text-[#2563EB] hover:underline"
              >
                Full audit log →
              </Link>
            </CardHeader>
            {data.recentAudits.length === 0 ? (
              <EmptyState
                title="No activity recorded yet"
                description="Logins, user creation, and settings changes will appear here."
              />
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {data.recentAudits.map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#172033]">
                        {log.action.replace(/_/g, ' ')}
                      </p>
                      <p className="text-[12px] text-[#64748B] truncate">
                        {log.actor
                          ? `${log.actor.fullName} (${log.actor.email})`
                          : 'System'}{' '}
                        • {log.entityType}
                      </p>
                    </div>
                    <span className="text-[12px] text-[#64748B] whitespace-nowrap shrink-0">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
