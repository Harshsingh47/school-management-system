'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Building2, CheckCircle2, GraduationCap } from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormInput, SelectInput } from '@/components/ui/FormFields';
import { ApiError, apiRequest } from '@/services/api';
import { BoardType, SubscriptionPlan } from '@/types/erp';

function RegisterSchoolForm() {
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get('plan') || 'STARTER';

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    schoolName: string;
    schoolCode: string;
    adminEmail: string;
  } | null>(null);

  const [form, setForm] = useState({
    schoolName: '',
    schoolCode: '',
    board: 'CBSE' as BoardType,
    affiliationNumber: '',
    schoolEmail: '',
    schoolPhone: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    planCode: initialPlan,
    adminFullName: '',
    adminEmail: '',
    adminPhone: '',
    adminPassword: '',
  });

  useEffect(() => {
    apiRequest<SubscriptionPlan[]>('/schools/plans', { auth: false })
      .then(setPlans)
      .catch(() => {});
  }, []);

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        school: { name: string; code: string };
        admin: { email: string };
      }>('/schools/register', {
        method: 'POST',
        auth: false,
        body: JSON.stringify(form),
      });
      setSuccessData({
        schoolName: res.school.name,
        schoolCode: res.school.code,
        adminEmail: res.admin.email,
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'School registration failed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <Card className="p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-[10px] bg-emerald-50 text-[#16A34A] flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-[20px] font-semibold text-[#172033]">
          Registration Submitted
        </h2>
        <p className="text-[13px] text-[#64748B] max-w-md mx-auto leading-relaxed">
          <strong className="text-[#172033]">{successData.schoolName}</strong> (
          {successData.schoolCode}) has been registered and is currently{' '}
          <strong className="text-[#D97706]">Pending Super Admin Approval</strong>.
        </p>
        <p className="text-[12px] text-[#64748B]">
          Once approved, sign in with{' '}
          <span className="font-medium text-[#172033]">{successData.adminEmail}</span>.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link href="/login">
            <Button variant="primary">Go to Sign In</Button>
          </Link>
          <Link href="/">
            <Button variant="outline">Return Home</Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
          <div className="h-10 w-10 rounded-[9px] bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold text-[#172033]">
              Register Your School
            </h1>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              Provision an isolated tenant environment with a 14-day free trial
            </p>
          </div>
        </div>

        {error && <AlertBanner type="error" message={error} />}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[#172033]">
              1. Institution Information
            </h2>
            <span className="text-[11px] text-[#64748B]">* Required fields</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormInput
                id="reg-school-name"
                label="School Name"
                required
                value={form.schoolName}
                onChange={(e) => updateField('schoolName', e.target.value)}
                placeholder="e.g. Delhi Public Academy"
              />
            </div>

            <FormInput
              id="reg-school-code"
              label="Unique School Code"
              required
              value={form.schoolCode}
              onChange={(e) => updateField('schoolCode', e.target.value)}
              placeholder="e.g. DPA-DEL-01"
              hint="Letters, numbers, and hyphens only"
              className="uppercase"
            />

            <SelectInput
              id="reg-board"
              label="Education Board"
              required
              value={form.board}
              onChange={(e) => updateField('board', e.target.value)}
            >
              <option value="CBSE">CBSE</option>
              <option value="ICSE">ICSE</option>
              <option value="STATE_BOARD">State Board</option>
              <option value="IB">IB</option>
              <option value="OTHER">Other</option>
            </SelectInput>

            <FormInput
              id="reg-affiliation"
              label="Affiliation Number"
              value={form.affiliationNumber}
              onChange={(e) => updateField('affiliationNumber', e.target.value)}
              placeholder="Optional (e.g. CBSE-830412)"
            />

            <SelectInput
              id="reg-plan"
              label="Subscription Plan"
              value={form.planCode}
              onChange={(e) => updateField('planCode', e.target.value)}
            >
              {plans.length > 0 ? (
                plans.map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.name} ({p.isCustom ? 'Custom' : `₹${p.monthlyPriceInr}/mo`})
                  </option>
                ))
              ) : (
                <>
                  <option value="STARTER">Starter (₹999/mo)</option>
                  <option value="GROWTH">Growth (₹1,999/mo)</option>
                  <option value="PROFESSIONAL">Professional (₹3,999/mo)</option>
                </>
              )}
            </SelectInput>

            <FormInput
              id="reg-school-email"
              label="Official School Email"
              type="email"
              required
              value={form.schoolEmail}
              onChange={(e) => updateField('schoolEmail', e.target.value)}
              placeholder="info@school.edu.in"
            />

            <FormInput
              id="reg-school-phone"
              label="Official Phone"
              required
              value={form.schoolPhone}
              onChange={(e) => updateField('schoolPhone', e.target.value)}
              placeholder="+91-9876543210"
            />

            <div className="sm:col-span-2">
              <FormInput
                id="reg-address"
                label="Campus Address Line 1"
                required
                value={form.addressLine1}
                onChange={(e) => updateField('addressLine1', e.target.value)}
                placeholder="Street, Sector, or Locality"
              />
            </div>

            <FormInput
              id="reg-city"
              label="City"
              required
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              placeholder="Bengaluru"
            />

            <FormInput
              id="reg-state"
              label="State"
              required
              value={form.state}
              onChange={(e) => updateField('state', e.target.value)}
              placeholder="Karnataka"
            />

            <FormInput
              id="reg-pincode"
              label="Pincode"
              required
              pattern="\d{6}"
              value={form.pincode}
              onChange={(e) => updateField('pincode', e.target.value)}
              placeholder="560001"
              hint="6-digit Indian postal code"
            />
          </div>
        </div>

        <div className="space-y-4 pt-5 border-t border-[#E2E8F0]">
          <h2 className="text-[13px] font-semibold text-[#172033]">
            2. Primary School Administrator
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormInput
              id="reg-admin-name"
              label="Full Name"
              required
              value={form.adminFullName}
              onChange={(e) => updateField('adminFullName', e.target.value)}
              placeholder="Administrator name"
            />

            <FormInput
              id="reg-admin-email"
              label="Admin Login Email"
              type="email"
              required
              value={form.adminEmail}
              onChange={(e) => updateField('adminEmail', e.target.value)}
              placeholder="admin@school.edu.in"
            />

            <FormInput
              id="reg-admin-phone"
              label="Mobile Number"
              value={form.adminPhone}
              onChange={(e) => updateField('adminPhone', e.target.value)}
              placeholder="+91-9876543210"
            />

            <FormInput
              id="reg-admin-password"
              label="Password"
              type="password"
              required
              minLength={8}
              value={form.adminPassword}
              onChange={(e) => updateField('adminPassword', e.target.value)}
              placeholder="Minimum 8 characters"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[12px] text-[#64748B]">
            Already registered?{' '}
            <Link href="/login" className="text-[#2563EB] font-medium hover:underline">
              Sign in here
            </Link>
          </p>
          <Button type="submit" variant="primary" size="lg" loading={submitting}>
            Submit School Registration
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function RegisterSchoolPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#172033]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to VidyaERP
          </Link>
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1E3A5F]">
            <GraduationCap className="h-4 w-4 text-[#2563EB]" />
            VidyaERP Onboarding
          </div>
        </div>
        <Suspense
          fallback={
            <Card className="p-8 text-[13px] text-[#64748B]">
              Loading registration form...
            </Card>
          }
        >
          <RegisterSchoolForm />
        </Suspense>
      </div>
    </div>
  );
}
