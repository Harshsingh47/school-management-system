'use client';

import React, { useEffect, useState } from 'react';
import { ColumnDef, DataTable } from '@/components/ui/DataTable';
import { SelectInput } from '@/components/ui/FormFields';
import { PageHeader } from '@/components/ui/PageHeader';
import { apiRequest } from '@/services/api';

interface SchoolAuditRow {
  id: string;
  action: string;
  entityType: string;
  ipAddress: string | null;
  createdAt: string;
  actor: { fullName: string; email: string } | null;
}

export default function SchoolAuditPage() {
  const [logs, setLogs] = useState<SchoolAuditRow[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<SchoolAuditRow[]>('/school/audit-logs')
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  const filtered = logs.filter((l) =>
    entityFilter ? l.entityType === entityFilter : true,
  );

  const entityTypes = Array.from(new Set(logs.map((l) => l.entityType)));

  const columns: ColumnDef<SchoolAuditRow>[] = [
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
      key: 'entity',
      header: 'Entity',
      sortValue: (r) => r.entityType,
      render: (r) => (
        <span className="text-[12px] text-[#64748B] capitalize">
          {r.entityType.replace(/_/g, ' ')}
        </span>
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
        title="School Audit Logs"
        description="Tenant-isolated security and administrative activity trail for your institution."
      />

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        searchPlaceholder="Search by action or actor..."
        searchFilter={(row, q) =>
          row.action.toLowerCase().includes(q) ||
          row.entityType.toLowerCase().includes(q) ||
          Boolean(row.actor?.fullName.toLowerCase().includes(q)) ||
          Boolean(row.actor?.email.toLowerCase().includes(q))
        }
        filters={
          <SelectInput
            aria-label="Filter by entity"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-44 h-9"
          >
            <option value="">All Entities</option>
            {entityTypes.map((et) => (
              <option key={et} value={et}>
                {et.replace(/_/g, ' ')}
              </option>
            ))}
          </SelectInput>
        }
        emptyTitle="No activity logged yet"
        emptyDescription="Authentication, user updates, and session changes will appear here."
      />
    </div>
  );
}
