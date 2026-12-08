'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Shield, UserPlus } from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { ColumnDef, DataTable } from '@/components/ui/DataTable';
import { FormInput, SelectInput } from '@/components/ui/FormFields';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, apiRequest } from '@/services/api';
import { UserStatus } from '@/types/erp';

interface SchoolUserRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: UserStatus;
  lastLoginAt: string | null;
  roles: Array<{ id: string; code: string; name: string }>;
}

interface RoleItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  rolePermissions?: Array<{
    permission: { key: string; module: string };
  }>;
}

export default function SchoolUsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const [tab, setTab] = useState<'users' | 'roles'>('users');
  const [users, setUsers] = useState<SchoolUserRow[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<SchoolUserRow | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    roleCode: 'TEACHER',
  });

  const canManage = hasPermission('users:manage');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [usersData, rolesData] = await Promise.all([
        apiRequest<SchoolUserRow[]>('/school/users'),
        apiRequest<RoleItem[]>('/school/roles'),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/school/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMessage(`User ${form.email} created successfully.`);
      setCreateOpen(false);
      setForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        roleCode: 'TEACHER',
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const confirmToggleStatus = async () => {
    if (!toggleTarget) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    const nextStatus = toggleTarget.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await apiRequest(`/school/users/${toggleTarget.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setMessage(
        `${toggleTarget.fullName} is now ${nextStatus.toLowerCase()}.`,
      );
      setToggleTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status');
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (statusFilter && u.status !== statusFilter) return false;
    if (roleFilter && !u.roles.some((r) => r.code === roleFilter)) return false;
    return true;
  });

  const columns: ColumnDef<SchoolUserRow>[] = [
    {
      key: 'fullName',
      header: 'User',
      sortValue: (r) => r.fullName.toLowerCase(),
      render: (row) => (
        <div>
          <p className="font-medium text-[#172033]">{row.fullName}</p>
          <p className="text-[11px] text-[#64748B]">
            {row.email}
            {row.phone ? ` • ${row.phone}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.roles.map((r) => (
            <span
              key={r.id}
              className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-blue-50 border border-blue-200 text-[#1E3A5F] text-[11px] font-medium"
            >
              {r.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      sortValue: (r) => (r.lastLoginAt ? new Date(r.lastLoginAt).getTime() : 0),
      render: (row) => (
        <span className="text-[12px] text-[#64748B] whitespace-nowrap">
          {row.lastLoginAt
            ? new Date(row.lastLoginAt).toLocaleString('en-IN')
            : 'Never signed in'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) =>
        canManage && row.id !== currentUser?.id ? (
          <Button
            variant="outline"
            size="xs"
            className={
              row.status === 'ACTIVE' ? 'text-[#DC2626] hover:bg-red-50' : ''
            }
            onClick={() => setToggleTarget(row)}
          >
            {row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
          </Button>
        ) : (
          <span className="text-[11px] text-[#64748B]">Current user</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Roles"
        description="Manage school staff, teachers, accountants, and inspect RBAC role permissions."
        actions={
          canManage ? (
            <Button
              variant="primary"
              size="md"
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Add School User
            </Button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="border-b border-[#E2E8F0] flex gap-6">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`pb-3 text-[13px] font-medium border-b-2 transition-colors cursor-pointer ${
            tab === 'users'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-[#64748B] hover:text-[#172033]'
          }`}
        >
          Users Directory ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('roles')}
          className={`pb-3 text-[13px] font-medium border-b-2 transition-colors cursor-pointer ${
            tab === 'roles'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-[#64748B] hover:text-[#172033]'
          }`}
        >
          Roles &amp; Permissions ({roles.length})
        </button>
      </div>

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

      {tab === 'users' ? (
        <DataTable
          data={filteredUsers}
          columns={columns}
          rowKey={(r) => r.id}
          loading={loading}
          searchPlaceholder="Search by name, email, or phone..."
          searchFilter={(row, q) =>
            row.fullName.toLowerCase().includes(q) ||
            row.email.toLowerCase().includes(q) ||
            Boolean(row.phone?.toLowerCase().includes(q))
          }
          filters={
            <>
              <SelectInput
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-40 h-9"
              >
                <option value="">All Roles</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.code}>
                    {r.name}
                  </option>
                ))}
              </SelectInput>
              <SelectInput
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-36 h-9"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="LOCKED">Locked</option>
              </SelectInput>
            </>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {roles.map((role) => (
            <Card key={role.id}>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-[8px] bg-[#1E3A5F]/10 text-[#1E3A5F] flex items-center justify-center">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle>{role.name}</CardTitle>
                    <CardDescription>{role.code}</CardDescription>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {role.rolePermissions?.length || 0} permissions
                </span>
              </CardHeader>
              <CardContent className="space-y-3">
                {role.description && (
                  <p className="text-[12px] text-[#64748B]">{role.description}</p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {role.rolePermissions?.map((rp) => (
                    <span
                      key={rp.permission.key}
                      className="px-2 py-0.5 rounded-[5px] bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono text-[#172033]"
                    >
                      {rp.permission.key}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add School User"
        description="Provision a role-scoped account inside your school tenant."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormInput
              id="user-full-name"
              label="Full Name"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Anita Sharma"
            />
            <FormInput
              id="user-email"
              label="Email Address"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="anita@school.edu.in"
            />
            <FormInput
              id="user-phone"
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91-9876543210"
            />
            <SelectInput
              id="user-role"
              label="Role"
              required
              value={form.roleCode}
              onChange={(e) => setForm({ ...form, roleCode: e.target.value })}
            >
              {roles.map((r) => (
                <option key={r.id} value={r.code}>
                  {r.name}
                </option>
              ))}
            </SelectInput>
            <div className="sm:col-span-2">
              <FormInput
                id="user-password"
                label="Initial Password"
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 8 characters"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Create User
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deactivate / Activate Confirmation */}
      <ConfirmationDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={confirmToggleStatus}
        loading={saving}
        variant={toggleTarget?.status === 'ACTIVE' ? 'danger' : 'primary'}
        title={
          toggleTarget?.status === 'ACTIVE' ? 'Deactivate User' : 'Activate User'
        }
        description={
          toggleTarget?.status === 'ACTIVE'
            ? `Deactivating ${toggleTarget?.fullName} will immediately revoke their active sessions and block sign-in.`
            : `Restore access for ${toggleTarget?.fullName} in your school workspace.`
        }
        confirmLabel={
          toggleTarget?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'
        }
      />
    </div>
  );
}
