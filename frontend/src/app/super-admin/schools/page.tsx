'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Plus } from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { ColumnDef, DataTable } from '@/components/ui/DataTable';
import { FormInput, SelectInput } from '@/components/ui/FormFields';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError, apiRequest } from '@/services/api';
import { SchoolStatus, SubscriptionPlan } from '@/types/erp';

interface SchoolRow {
  id: string;
  code: string;
  name: string;
  board: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: SchoolStatus;
  createdAt: string;
  _count: { users: number };
  subscriptions: Array<{
    id: string;
    status: string;
    billingCycle: string;
    plan: SubscriptionPlan;
  }>;
}

interface SchoolDetail extends SchoolRow {
  affiliationNumber: string | null;
  website: string | null;
  addressLine1: string;
  pincode: string;
  settings: {
    timezone: string;
    currency: string;
    admissionNumberPrefix: string;
    employeeIdPrefix: string;
    feeReceiptPrefix: string;
  } | null;
  academicSessions: Array<{ id: string; name: string; isActive: boolean }>;
}

export default function SuperAdminSchoolsPage() {
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [boardFilter, setBoardFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<SchoolDetail | null>(null);

  // Reject / Suspend confirmation dialog
  const [confirmTarget, setConfirmTarget] = useState<{
    school: SchoolRow;
    nextStatus: SchoolStatus;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [schoolsData, plansData] = await Promise.all([
        apiRequest<SchoolRow[]>('/super-admin/schools'),
        apiRequest<SubscriptionPlan[]>('/super-admin/plans'),
      ]);
      setSchools(schoolsData);
      setPlans(plansData);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load schools');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openSchoolDetails = async (schoolId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setSelectedDetail(null);
    try {
      const detail = await apiRequest<SchoolDetail>(
        `/super-admin/schools/${schoolId}`,
      );
      setSelectedDetail(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load school details');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const applyStatusUpdate = async (
    schoolId: string,
    status: SchoolStatus,
    statusReason?: string,
  ) => {
    setUpdatingStatus(true);
    setMessage(null);
    setError(null);
    try {
      await apiRequest(`/super-admin/schools/${schoolId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: statusReason || undefined }),
      });
      setMessage(`School status updated to ${status.replace(/_/g, ' ')}.`);
      setConfirmTarget(null);
      setReason('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Status update failed');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const changePlan = async (schoolId: string, planId: string) => {
    setMessage(null);
    setError(null);
    try {
      await apiRequest(`/super-admin/schools/${schoolId}/subscription`, {
        method: 'PATCH',
        body: JSON.stringify({
          planId,
          billingCycle: 'MONTHLY',
          status: 'ACTIVE',
        }),
      });
      setMessage('Subscription plan updated.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Plan assignment failed');
    }
  };

  const filteredSchools = schools.filter((s) => {
    if (statusFilter && s.status !== statusFilter) return false;
    if (boardFilter && s.board !== boardFilter) return false;
    return true;
  });

  const columns: ColumnDef<SchoolRow>[] = [
    {
      key: 'name',
      header: 'School',
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => (
        <div>
          <p className="font-medium text-[#172033]">{row.name}</p>
          <p className="text-[11px] text-[#64748B]">
            {row.code} • {row.board.replace(/_/g, ' ')} • {row.city}, {row.state}
          </p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (row) => (
        <div className="text-[12px]">
          <p className="text-[#172033]">{row.email}</p>
          <p className="text-[#64748B]">{row.phone}</p>
        </div>
      ),
    },
    {
      key: 'users',
      header: 'Users',
      sortValue: (row) => row._count.users,
      render: (row) => (
        <span className="font-medium text-[#172033]">{row._count.users}</span>
      ),
    },
    {
      key: 'plan',
      header: 'Subscription',
      render: (row) => {
        const currentSub = row.subscriptions[0];
        return (
          <div className="flex items-center gap-2">
            <select
              value={currentSub?.plan.id || ''}
              onChange={(e) => changePlan(row.id, e.target.value)}
              aria-label={`Subscription plan for ${row.name}`}
              className="h-8 rounded-[7px] border border-[#E2E8F0] bg-white px-2 text-[12px] text-[#172033] focus:outline-none focus:border-[#2563EB]"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {currentSub && <StatusBadge status={currentSub.status} />}
          </div>
        );
      },
    },
    {
      key: 'registered',
      header: 'Registered',
      sortValue: (row) => new Date(row.createdAt).getTime(),
      render: (row) => (
        <span className="text-[12px] text-[#64748B] whitespace-nowrap">
          {new Date(row.createdAt).toLocaleDateString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 justify-end">
          <Button
            variant="ghost"
            size="xs"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => openSchoolDetails(row.id)}
          >
            Details
          </Button>
          {row.status !== 'ACTIVE' && (
            <Button
              variant="success"
              size="xs"
              onClick={() => applyStatusUpdate(row.id, 'ACTIVE')}
            >
              {row.status === 'PENDING_APPROVAL' ? 'Approve' : 'Activate'}
            </Button>
          )}
          {row.status === 'PENDING_APPROVAL' && (
            <Button
              variant="danger"
              size="xs"
              onClick={() => {
                setReason('');
                setConfirmTarget({ school: row, nextStatus: 'REJECTED' });
              }}
            >
              Reject
            </Button>
          )}
          {row.status === 'ACTIVE' && (
            <Button
              variant="outline"
              size="xs"
              className="text-[#DC2626] hover:bg-red-50"
              onClick={() => {
                setReason('');
                setConfirmTarget({ school: row, nextStatus: 'SUSPENDED' });
              }}
            >
              Suspend
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schools Directory"
        description="Manage registered institutions, verify onboarding requests, and assign subscription tiers."
        actions={
          <Link href="/register-school">
            <Button variant="primary" size="md" leftIcon={<Plus className="h-4 w-4" />}>
              Register School
            </Button>
          </Link>
        }
      />

      {message && (
        <AlertBanner
          type="success"
          message={message}
          onDismiss={() => setMessage(null)}
        />
      )}
      {error && (
        <AlertBanner
          type="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      <DataTable
        data={filteredSchools}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        searchPlaceholder="Search by school name, code, city, or email..."
        searchFilter={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          row.code.toLowerCase().includes(q) ||
          row.city.toLowerCase().includes(q) ||
          row.email.toLowerCase().includes(q)
        }
        filters={
          <>
            <SelectInput
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40 h-9"
            >
              <option value="">All Statuses</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
            </SelectInput>
            <SelectInput
              aria-label="Filter by board"
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="w-36 h-9"
            >
              <option value="">All Boards</option>
              <option value="CBSE">CBSE</option>
              <option value="ICSE">ICSE</option>
              <option value="STATE_BOARD">State Board</option>
              <option value="IB">IB</option>
              <option value="OTHER">Other</option>
            </SelectInput>
          </>
        }
      />

      {/* School Details Modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={selectedDetail?.name || 'School Details'}
        description={
          selectedDetail
            ? `${selectedDetail.code} • ${selectedDetail.board.replace(/_/g, ' ')}`
            : 'Loading institutional profile...'
        }
        maxWidthClass="max-w-xl"
      >
        {detailLoading || !selectedDetail ? (
          <p className="text-[13px] text-[#64748B]">Loading school profile...</p>
        ) : (
          <div className="space-y-5 text-[13px]">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedDetail.status} />
              <span className="text-[12px] text-[#64748B]">
                Registered {new Date(selectedDetail.createdAt).toLocaleDateString('en-IN')}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
              <div>
                <p className="text-[11px] text-[#64748B]">Official Email</p>
                <p className="font-medium text-[#172033]">{selectedDetail.email}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Phone</p>
                <p className="font-medium text-[#172033]">{selectedDetail.phone}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Affiliation No.</p>
                <p className="font-medium text-[#172033]">
                  {selectedDetail.affiliationNumber || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Users Count</p>
                <p className="font-medium text-[#172033]">
                  {selectedDetail._count.users} users
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] text-[#64748B]">Campus Address</p>
                <p className="font-medium text-[#172033]">
                  {selectedDetail.addressLine1}, {selectedDetail.city},{' '}
                  {selectedDetail.state} - {selectedDetail.pincode}
                </p>
              </div>
            </div>

            {selectedDetail.settings && (
              <div>
                <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                  Configuration
                </h4>
                <div className="grid grid-cols-3 gap-2.5 text-[12px]">
                  <div className="p-2.5 rounded-[8px] border border-[#E2E8F0]">
                    <p className="text-[#64748B]">Admission Prefix</p>
                    <p className="font-semibold mt-0.5">
                      {selectedDetail.settings.admissionNumberPrefix}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-[8px] border border-[#E2E8F0]">
                    <p className="text-[#64748B]">Employee Prefix</p>
                    <p className="font-semibold mt-0.5">
                      {selectedDetail.settings.employeeIdPrefix}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-[8px] border border-[#E2E8F0]">
                    <p className="text-[#64748B]">Receipt Prefix</p>
                    <p className="font-semibold mt-0.5">
                      {selectedDetail.settings.feeReceiptPrefix}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Academic Sessions ({selectedDetail.academicSessions.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedDetail.academicSessions.map((s) => (
                  <span
                    key={s.id}
                    className={`px-2.5 py-1 rounded-[6px] text-[12px] border ${
                      s.isActive
                        ? 'bg-emerald-50 border-emerald-200 text-[#16A34A] font-medium'
                        : 'bg-slate-50 border-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {s.name} {s.isActive ? '(Active)' : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject / Suspend Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        loading={updatingStatus}
        title={
          confirmTarget?.nextStatus === 'REJECTED'
            ? 'Reject School Registration'
            : 'Suspend School Access'
        }
        description={
          confirmTarget?.nextStatus === 'REJECTED'
            ? `Rejecting ${confirmTarget?.school.name} will prevent its administrators from logging in.`
            : `Suspending ${confirmTarget?.school.name} will immediately revoke all active user sessions for this tenant.`
        }
        confirmLabel={
          confirmTarget?.nextStatus === 'REJECTED' ? 'Reject School' : 'Suspend School'
        }
        variant="danger"
        onConfirm={async () => {
          if (!confirmTarget) return;
          if (confirmTarget.nextStatus === 'REJECTED' && !reason.trim()) {
            setError('Please provide a rejection reason.');
            return;
          }
          await applyStatusUpdate(
            confirmTarget.school.id,
            confirmTarget.nextStatus,
            reason.trim(),
          );
        }}
      >
        <FormInput
          id="status-reason"
          label={
            confirmTarget?.nextStatus === 'REJECTED'
              ? 'Rejection Reason'
              : 'Suspension Reason (Optional)'
          }
          required={confirmTarget?.nextStatus === 'REJECTED'}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Enter reason for audit log..."
        />
      </ConfirmationDialog>
    </div>
  );
}
