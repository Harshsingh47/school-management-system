'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  GraduationCap,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormFields';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/services/api';

const DEMO_ACCOUNTS = [
  {
    label: 'Platform Super Admin',
    role: 'PLATFORM',
    email: 'superadmin@vidyaerp.in',
    password: 'SuperAdmin@2026!',
  },
  {
    label: 'Bharatiya Vidya Mandir (Bengaluru)',
    role: 'SCHOOL_ADMIN',
    email: 'admin@bvmblr.edu.in',
    password: 'SchoolAdmin@2026!',
  },
  {
    label: 'St. Xavier High School (Pune)',
    role: 'SCHOOL_ADMIN',
    email: 'admin@stxavierpune.edu.in',
    password: 'SchoolAdmin@2026!',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.user.scope === 'PLATFORM') {
        router.replace('/super-admin');
      } else {
        router.replace('/school');
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to sign in right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-10 px-4">
      <div className="max-w-[440px] w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#172033]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to VidyaERP
          </Link>
          <span className="text-[11px] font-medium text-[#64748B]">
            Secure Multi-Tenant Auth
          </span>
        </div>

        <Card className="p-6 sm:p-7 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[9px] bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[20px] font-semibold text-[#172033] leading-tight">
                Sign in to VidyaERP
              </h1>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Access your Super Admin or School ERP workspace
              </p>
            </div>
          </div>

          {error && <AlertBanner type="error" message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              id="login-email"
              label="Work Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@school.edu.in"
              autoComplete="email"
            />

            <FormInput
              id="login-password"
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              Sign In
            </Button>
          </form>

          <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <KeyRound className="h-3.5 w-3.5" />
              Development Quick-Fill Accounts
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                  }}
                  className="text-left px-3 py-2 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-blue-50/60 hover:border-[#2563EB]/40 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[#172033] truncate">
                      {acc.label}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {acc.email}
                    </p>
                  </div>
                  {acc.role === 'PLATFORM' ? (
                    <ShieldCheck className="h-4 w-4 text-[#1E3A5F] shrink-0" />
                  ) : (
                    <Building2 className="h-4 w-4 text-[#2563EB] shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-[12px] text-[#64748B]">
            New institution?{' '}
            <Link
              href="/register-school"
              className="text-[#2563EB] font-medium hover:underline"
            >
              Register your school
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
