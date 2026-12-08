'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Pencil, Plus } from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingSkeleton } from '@/components/ui/EmptyState';
import { FormInput, ToggleSwitch } from '@/components/ui/FormFields';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { ApiError, apiRequest } from '@/services/api';
import { SubscriptionPlan } from '@/types/erp';

export default function SuperAdminPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [saving, setSaving] = useState(false);

  const [createForm, setCreateForm] = useState({
    code: '',
    name: '',
    description: '',
    monthlyPriceInr: 2499,
    annualPriceInr: 24990,
    maxStudents: 750,
    maxTeachers: 80,
    maxAdminUsers: 15,
    storageLimitMb: 5120,
  });

  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    maxStudents: 1,
    maxTeachers: 1,
    maxAdminUsers: 1,
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<SubscriptionPlan[]>('/super-admin/plans');
      setPlans(res);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load plans');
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
    try {
      await apiRequest('/super-admin/plans', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      setCreateOpen(false);
      setMessage(`Plan ${createForm.name} created.`);
      setCreateForm({
        code: '',
        name: '',
        description: '',
        monthlyPriceInr: 2499,
        annualPriceInr: 24990,
        maxStudents: 750,
        maxTeachers: 80,
        maxAdminUsers: 15,
        storageLimitMb: 5120,
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create plan');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setEditForm({
      name: plan.name,
      description: plan.description || '',
      monthlyPriceInr: plan.monthlyPriceInr,
      annualPriceInr: plan.annualPriceInr,
      maxStudents: plan.maxStudents,
      maxTeachers: plan.maxTeachers,
      maxAdminUsers: plan.maxAdminUsers,
      isActive: plan.isActive,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/super-admin/plans/${editingPlan.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      setMessage(`Plan ${editForm.name} updated.`);
      setEditingPlan(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Plans & Pricing"
        description="Configure INR subscription tiers and backend-enforced tenant quotas."
        actions={
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Create Plan
          </Button>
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5">
              <LoadingSkeleton rows={4} />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className="p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#172033]">
                      {plan.name}
                    </h3>
                    <p className="text-[11px] font-mono text-[#64748B]">
                      {plan.code}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium bg-slate-100 text-[#172033] px-2 py-0.5 rounded-[6px]">
                    {plan._count?.subscriptions ?? 0} schools
                  </span>
                </div>

                {plan.description && (
                  <p className="text-[12px] text-[#64748B] leading-relaxed">
                    {plan.description}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[24px] font-semibold text-[#172033]">
                    {plan.isCustom
                      ? 'Custom'
                      : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}`}
                    {!plan.isCustom && (
                      <span className="text-[12px] font-normal text-[#64748B]">
                        {' '}
                        / month
                      </span>
                    )}
                  </p>
                  {!plan.isCustom && (
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Annual: ₹{plan.annualPriceInr.toLocaleString('en-IN')}/yr
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 pt-3 border-t border-slate-100 text-[12px] text-[#172033]">
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Max Students</span>
                    <span className="font-semibold">
                      {plan.maxStudents.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Max Teachers</span>
                    <span className="font-semibold">{plan.maxTeachers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Max Admin Users</span>
                    <span className="font-semibold">{plan.maxAdminUsers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Storage Quota</span>
                    <span className="font-semibold">{plan.storageLimitMb} MB</span>
                  </div>
                </div>

                {plan.features && plan.features.length > 0 && (
                  <ul className="space-y-1 pt-2 border-t border-slate-100">
                    {plan.features.slice(0, 4).map((f) => (
                      <li
                        key={f.id}
                        className="flex items-center gap-1.5 text-[11px] text-[#64748B]"
                      >
                        <CheckCircle2
                          className={`h-3 w-3 shrink-0 ${
                            f.isEnabled ? 'text-[#16A34A]' : 'text-slate-300'
                          }`}
                        />
                        <span className={f.isEnabled ? 'text-[#172033]' : 'line-through'}>
                          {f.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="mt-5 w-full"
                leftIcon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => openEdit(plan)}
              >
                Edit Plan
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Create Plan Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Subscription Plan"
        description="Define pricing and resource quotas enforced on tenant accounts."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormInput
              id="create-plan-code"
              label="Plan Code"
              required
              value={createForm.code}
              onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
              placeholder="CAMPUS_PLUS"
              className="uppercase"
            />
            <FormInput
              id="create-plan-name"
              label="Plan Name"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="Campus Plus"
            />
            <div className="sm:col-span-2">
              <FormInput
                id="create-plan-desc"
                label="Description"
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm({ ...createForm, description: e.target.value })
                }
                placeholder="Short summary for schools"
              />
            </div>
            <FormInput
              id="create-plan-monthly"
              label="Monthly Price (INR)"
              type="number"
              required
              min={0}
              value={createForm.monthlyPriceInr}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  monthlyPriceInr: Number(e.target.value),
                })
              }
            />
            <FormInput
              id="create-plan-annual"
              label="Annual Price (INR)"
              type="number"
              required
              min={0}
              value={createForm.annualPriceInr}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  annualPriceInr: Number(e.target.value),
                })
              }
            />
            <FormInput
              id="create-plan-students"
              label="Max Students"
              type="number"
              required
              min={1}
              value={createForm.maxStudents}
              onChange={(e) =>
                setCreateForm({ ...createForm, maxStudents: Number(e.target.value) })
              }
            />
            <FormInput
              id="create-plan-teachers"
              label="Max Teachers"
              type="number"
              required
              min={1}
              value={createForm.maxTeachers}
              onChange={(e) =>
                setCreateForm({ ...createForm, maxTeachers: Number(e.target.value) })
              }
            />
            <FormInput
              id="create-plan-admins"
              label="Max Admin Users"
              type="number"
              required
              min={1}
              value={createForm.maxAdminUsers}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  maxAdminUsers: Number(e.target.value),
                })
              }
            />
            <FormInput
              id="create-plan-storage"
              label="Storage Limit (MB)"
              type="number"
              required
              min={256}
              value={createForm.storageLimitMb}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  storageLimitMb: Number(e.target.value),
                })
              }
            />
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
              Create Plan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Plan Modal */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title={`Edit ${editingPlan?.name || 'Plan'}`}
        description={`Code: ${editingPlan?.code || ''}`}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                id="edit-plan-name"
                label="Plan Name"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <FormInput
                id="edit-plan-desc"
                label="Description"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
              />
            </div>
            <FormInput
              id="edit-plan-monthly"
              label="Monthly Price (INR)"
              type="number"
              required
              min={0}
              value={editForm.monthlyPriceInr}
              onChange={(e) =>
                setEditForm({ ...editForm, monthlyPriceInr: Number(e.target.value) })
              }
            />
            <FormInput
              id="edit-plan-annual"
              label="Annual Price (INR)"
              type="number"
              required
              min={0}
              value={editForm.annualPriceInr}
              onChange={(e) =>
                setEditForm({ ...editForm, annualPriceInr: Number(e.target.value) })
              }
            />
            <FormInput
              id="edit-plan-students"
              label="Max Students"
              type="number"
              required
              min={1}
              value={editForm.maxStudents}
              onChange={(e) =>
                setEditForm({ ...editForm, maxStudents: Number(e.target.value) })
              }
            />
            <FormInput
              id="edit-plan-teachers"
              label="Max Teachers"
              type="number"
              required
              min={1}
              value={editForm.maxTeachers}
              onChange={(e) =>
                setEditForm({ ...editForm, maxTeachers: Number(e.target.value) })
              }
            />
            <div className="sm:col-span-2">
              <FormInput
                id="edit-plan-admins"
                label="Max Admin Users"
                type="number"
                required
                min={1}
                value={editForm.maxAdminUsers}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    maxAdminUsers: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <ToggleSwitch
            label="Plan Active"
            description="Allow new schools to select this plan during registration."
            checked={editForm.isActive}
            onChange={(val) => setEditForm({ ...editForm, isActive: val })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingPlan(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
