'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  ShieldAlert,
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
import { HorizontalBarBreakdown } from '@/components/ui/MiniCharts';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError, apiRequest } from '@/services/api';
import { SubscriptionPlan } from '@/types/erp';

interface AnalyticsData {
  schools: {
    total: number;
    active: number;
    pendingApproval: number;
    suspended: number;
    rejected: number;
  };
  subscriptions: {
    active: number;
    trial: number;
    estimatedMrrInr: number;
  };
  totalSchoolUsers: number;
  recentSchools: Array<{
    id: string;
    code: string;
    name: string;
    city: string;
    state: string;
    board: string;
    status: string;
    createdAt: string;
    subscriptions: Array<{ plan: { name: string; code: string } }>;
  }>;
}

interface PlatformAuditRow {
  id: string;
  action: string;
  createdAt: string;
  actor: { fullName: string; email: string } | null;
  school: { name: string; code: string } | null;
}

const PLAN_COLORS = ['#1E3A5F', '#2563EB', '#3B82F6', '#0284C7', '#64748B'];

export default function SuperAdminOverviewPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [audits, setAudits] = useState<PlatformAuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, plansRes, auditRes] = await Promise.all([
        apiRequest<AnalyticsData>('/super-admin/analytics'),
        apiRequest<SubscriptionPlan[]>('/super-admin/plans'),
        apiRequest<PlatformAuditRow[]>('/super-admin/audit-logs'),
      ]);
      setData(analyticsRes);
      setPlans(plansRes);
      setAudits(auditRes.slice(0, 6));
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load platform analytics',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleQuickApprove = async (schoolId: string) => {
    setApprovingId(schoolId);
    try {
      await apiRequest(`/super-admin/schools/${schoolId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Approval failed');
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Dashboard"
        description="Central governance across registered schools, onboarding approvals, and SaaS subscriptions."
        actions={
          <>
            <Link href="/super-admin/plans">
              <Button variant="outline" size="md">
                Manage Plans
              </Button>
            </Link>
            <Link href="/super-admin/schools">
              <Button variant="primary" size="md">
                View All Schools
              </Button>
            </Link>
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
          {/* KPI Row */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="Total Schools"
              value={data.schools.total}
              hint={`${data.schools.active} active institutions`}
              icon={<Building2 className="h-4.5 w-4.5" />}
              tone="navy"
              href="/super-admin/schools"
              hrefLabel="Directory"
            />
            <StatCard
              label="Active Schools"
              value={data.schools.active}
              hint={`${data.schools.suspended + data.schools.rejected} inactive`}
              icon={<CheckCircle2 className="h-4.5 w-4.5" />}
              tone="success"
            />
            <StatCard
              label="Pending Approvals"
              value={data.schools.pendingApproval}
              hint="Awaiting review"
              icon={<Clock className="h-4.5 w-4.5" />}
              tone="warning"
            />
            <StatCard
              label="Active & Trial Plans"
              value={data.subscriptions.active + data.subscriptions.trial}
              hint={`${data.subscriptions.active} paid • ${data.subscriptions.trial} trial`}
              icon={<CreditCard className="h-4.5 w-4.5" />}
              tone="info"
              href="/super-admin/plans"
              hrefLabel="Plans"
            />
            <StatCard
              label="Estimated MRR"
              value={`₹${data.subscriptions.estimatedMrrInr.toLocaleString('en-IN')}`}
              hint={`${data.totalSchoolUsers} total school users`}
              icon={<IndianRupee className="h-4.5 w-4.5" />}
              tone="blue"
            />
          </div>

          {/* Analytics Visuals */}
          <div className="grid lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>School Status Distribution</CardTitle>
                  <CardDescription>
                    Live breakdown of active vs pending/suspended tenants
                  </CardDescription>
                </div>
                <ShieldAlert className="h-4 w-4 text-[#64748B]" />
              </CardHeader>
              <CardContent>
                <HorizontalBarBreakdown
                  segments={[
                    { label: 'Active', value: data.schools.active, color: '#16A34A' },
                    {
                      label: 'Pending Approval',
                      value: data.schools.pendingApproval,
                      color: '#D97706',
                    },
                    {
                      label: 'Suspended',
                      value: data.schools.suspended,
                      color: '#DC2626',
                    },
                    {
                      label: 'Rejected',
                      value: data.schools.rejected,
                      color: '#64748B',
                    },
                  ]}
                  emptyLabel="No schools registered yet"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Subscription Distribution</CardTitle>
                  <CardDescription>
                    Tenant allocation across active INR pricing tiers
                  </CardDescription>
                </div>
                <Users className="h-4 w-4 text-[#64748B]" />
              </CardHeader>
              <CardContent>
                <HorizontalBarBreakdown
                  segments={plans.map((p, idx) => ({
                    label: p.name,
                    value: p._count?.subscriptions ?? 0,
                    color: PLAN_COLORS[idx % PLAN_COLORS.length],
                  }))}
                  emptyLabel="No active subscriptions assigned yet"
                />
              </CardContent>
            </Card>
          </div>

          {/* Recent Registrations & Audit Feed */}
          <div className="grid lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2 overflow-hidden">
              <CardHeader>
                <div>
                  <CardTitle>Recent School Registrations</CardTitle>
                  <CardDescription>
                    Latest schools onboarded to the platform
                  </CardDescription>
                </div>
                <Link
                  href="/super-admin/schools"
                  className="text-[12px] font-medium text-[#2563EB] hover:underline"
                >
                  Manage all →
                </Link>
              </CardHeader>
              {data.recentSchools.length === 0 ? (
                <EmptyState
                  title="No school registrations"
                  description="Schools registered via /register-school will appear here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="px-4 py-2.5">School</th>
                        <th className="px-4 py-2.5">Location</th>
                        <th className="px-4 py-2.5">Plan</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.recentSchools.map((school) => (
                        <tr key={school.id} className="hover:bg-[#F8FAFC]/80">
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#172033]">
                              {school.name}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {school.code} • {school.board}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-[#64748B]">
                            {school.city}, {school.state}
                          </td>
                          <td className="px-4 py-3 text-[#172033]">
                            {school.subscriptions[0]?.plan.name || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={school.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {school.status === 'PENDING_APPROVAL' ? (
                              <Button
                                variant="success"
                                size="xs"
                                loading={approvingId === school.id}
                                onClick={() => handleQuickApprove(school.id)}
                              >
                                Approve
                              </Button>
                            ) : (
                              <Link
                                href="/super-admin/schools"
                                className="text-[12px] font-medium text-[#2563EB] hover:underline"
                              >
                                View
                              </Link>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent Platform Activity</CardTitle>
                  <CardDescription>Latest governance events</CardDescription>
                </div>
                <Link
                  href="/super-admin/audit"
                  className="text-[12px] font-medium text-[#2563EB] hover:underline"
                >
                  All logs
                </Link>
              </CardHeader>
              <CardContent className="p-0 divide-y divide-[#E2E8F0]">
                {audits.length === 0 ? (
                  <EmptyState
                    title="No activity yet"
                    description="Platform events will appear here."
                  />
                ) : (
                  audits.map((log) => (
                    <div key={log.id} className="px-5 py-3 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-[#172033] truncate">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-[#64748B] shrink-0">
                          {new Date(log.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {log.school
                          ? `${log.school.name} (${log.school.code})`
                          : log.actor?.email || 'System'}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
