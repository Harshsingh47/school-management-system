'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarRange, CheckCircle2, Plus } from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { EmptyState, LoadingSkeleton } from '@/components/ui/EmptyState';
import { FormInput, ToggleSwitch } from '@/components/ui/FormFields';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, apiRequest } from '@/services/api';
import { AcademicSession } from '@/types/erp';

export default function SchoolSessionsPage() {
  const { hasPermission } = useAuth();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [activateTarget, setActivateTarget] = useState<AcademicSession | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    startDate: '',
    endDate: '',
    isActive: false,
  });

  const canManage = hasPermission('academics:sessions:manage');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<AcademicSession[]>('/school/sessions');
      setSessions(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load sessions');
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
      await apiRequest('/school/sessions', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMessage(`Academic session ${form.name} created.`);
      setCreateOpen(false);
      setForm({ name: '', startDate: '', endDate: '', isActive: false });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create session');
    } finally {
      setSaving(false);
    }
  };

  const confirmActivate = async () => {
    if (!activateTarget) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/school/sessions/${activateTarget.id}/activate`, {
        method: 'PATCH',
      });
      setMessage(`Session ${activateTarget.name} is now active.`);
      setActivateTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Activation failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Sessions"
        description="Maintain historical academic years safely without overwriting prior enrollments or financial records."
        actions={
          canManage ? (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Create Session
            </Button>
          ) : undefined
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

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-5">
              <LoadingSkeleton rows={2} />
            </Card>
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarRange className="h-5 w-5" />}
            title="No academic sessions"
            description="Create your first April–March academic session to begin organizing classes and enrollments."
            action={
              canManage ? (
                <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  Create Session
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((s) => (
            <Card
              key={s.id}
              className={
                s.isActive ? 'border-[#2563EB] ring-1 ring-[#2563EB]/30' : ''
              }
            >
              <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Academic Year
                    </p>
                    <h3 className="text-[20px] font-semibold text-[#172033] mt-0.5">
                      {s.name}
                    </h3>
                  </div>
                  {s.isActive ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-[6px]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Active
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-[#64748B] bg-slate-100 px-2 py-0.5 rounded-[6px]">
                      Inactive
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] grid grid-cols-2 gap-2 text-[12px]">
                  <div>
                    <p className="text-[11px] text-[#64748B]">Start Date</p>
                    <p className="font-medium text-[#172033]">
                      {new Date(s.startDate).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#64748B]">End Date</p>
                    <p className="font-medium text-[#172033]">
                      {new Date(s.endDate).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                </div>

                {!s.isActive && canManage && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setActivateTarget(s)}
                  >
                    Set as Active Session
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Session Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Academic Session"
        description="Define a new academic year (e.g. 2027-28 from April 1 to March 31)."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormInput
            id="session-name"
            label="Session Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="2027-28"
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <FormInput
              id="session-start"
              label="Start Date"
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <FormInput
              id="session-end"
              label="End Date"
              type="date"
              required
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>
          <ToggleSwitch
            label="Set as Active Session"
            description="Deactivate the current session and make this the default year."
            checked={form.isActive}
            onChange={(val) => setForm({ ...form, isActive: val })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Create Session
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(activateTarget)}
        onClose={() => setActivateTarget(null)}
        onConfirm={confirmActivate}
        loading={saving}
        variant="primary"
        title="Switch Active Academic Session"
        description={`Activate session ${activateTarget?.name}? Previous sessions remain preserved for historical lookup.`}
        confirmLabel="Activate Session"
      />
    </div>
  );
}
