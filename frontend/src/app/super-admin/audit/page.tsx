'use client';

import React, { useEffect, useState } from 'react';
import { ColumnDef, DataTable } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import { apiRequest } from '@/services/api';

interface PlatformAuditRow {
  id: string;
  action: string;
  entityType: string;
  ipAddress: string | null;
  createdAt: string;
  actor: { fullName: string; email: string } | null;
  school: { name: string; code: string } | null;
}

export default function SuperAdminAuditPage() {
  const [logs, setLogs] = useState<PlatformAuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<PlatformAuditRow[]>('/super-admin/audit-logs')
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  const columns: ColumnDef<PlatformAuditRow>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortValue: (r) => new Date(r.createdAt).getTime(),
      render: (r) => (
        <span className="text-[12px] text-[#64748B] whitespace-nowrap">
          {new Date(r.createdAt).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      sortValue: (r) => r.action,
      render: (r) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-slate-100 text-[#172033] text-[11px] font-medium">
          {r.action}
        </span>
      ),
    },
    {
      key: 'school',
      header: 'School',
      render: (r) =>
        r.school ? (
          <div>
            <p className="font-medium text-[#172033]">{r.school.name}</p>
            <p className="text-[11px] text-[#64748B]">{r.school.code}</p>
          </div>
        ) : (
          <span className="text-[#64748B]">Platform-wide</span>
        ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) =>
        r.actor ? (
          <div>
            <p className="font-medium text-[#172033]">{r.actor.fullName}</p>
            <p className="text-[11px] text-[#64748B]">{r.actor.email}</p>
          </div>
        ) : (
          <span className="text-[#64748B]">System</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Audit Logs"
        description="Immutable governance trail covering school registrations, approvals, suspensions, and subscription updates."
      />

      <DataTable
        data={logs}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        searchPlaceholder="Search by action, school name, or actor email..."
        searchFilter={(row, q) =>
          row.action.toLowerCase().includes(q) ||
          Boolean(row.school?.name.toLowerCase().includes(q)) ||
          Boolean(row.school?.code.toLowerCase().includes(q)) ||
          Boolean(row.actor?.email.toLowerCase().includes(q))
        }
        emptyTitle="No audit events yet"
        emptyDescription="Platform governance events will appear here automatically."
      />
    </div>
  );
}
