'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CalendarRange,
  CheckCircle2,
  GraduationCap,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { apiRequest } from '@/services/api';
import { SubscriptionPlan } from '@/types/erp';

export default function HomePage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  useEffect(() => {
    apiRequest<SubscriptionPlan[]>('/schools/plans', { auth: false })
      .then(setPlans)
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172033]">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-[9px] bg-[#1E3A5F] text-white flex items-center justify-center">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[15px] tracking-tight text-[#172033]">
                VidyaERP
              </span>
              <span className="hidden sm:inline-block text-[11px] font-medium text-[#2563EB] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-[6px]">
                Multi-School SaaS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/register-school">
              <Button variant="primary" size="sm">
                Register School
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Hero */}
        <section className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-[8px] bg-white border border-[#E2E8F0] px-3 py-1.5 text-[12px] font-medium text-[#1E3A5F] shadow-2xs">
              <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
              Built for CBSE, ICSE &amp; State Board Institutions across India
            </div>

            <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-tight text-[#172033] leading-[1.2]">
              Institutional-Grade Multi-School ERP Platform
            </h1>

            <p className="text-[14px] sm:text-[15px] text-[#64748B] leading-relaxed max-w-xl">
              Operate multiple independent schools from one unified SaaS architecture.
              Each institution receives an isolated workspace with database-enforced
              PostgreSQL Row-Level Security, granular RBAC, and academic session history.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/register-school">
                <Button
                  variant="primary"
                  size="lg"
                  leftIcon={<Building2 className="h-4 w-4" />}
                >
                  Register Your School
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  Sign in to Portal
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
            <Card className="p-4 flex items-start gap-3.5">
              <div className="h-9 w-9 rounded-[8px] bg-[#1E3A5F]/10 text-[#1E3A5F] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-[#172033]">
                  Super Admin Governance
                </h3>
                <p className="text-[12px] text-[#64748B] mt-1 leading-relaxed">
                  Approve school onboarding, control tenant activation, and manage INR
                  subscription tiers.
                </p>
              </div>
            </Card>

            <Card className="p-4 flex items-start gap-3.5">
              <div className="h-9 w-9 rounded-[8px] bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
                <CalendarRange className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-[#172033]">
                  School Admin Workspace
                </h3>
                <p className="text-[12px] text-[#64748B] mt-1 leading-relaxed">
                  Configure April–March academic sessions, staff accounts, roles, and
                  institutional settings.
                </p>
              </div>
            </Card>

            <Card className="p-4 flex items-start gap-3.5 sm:col-span-2 lg:col-span-1">
              <div className="h-9 w-9 rounded-[8px] bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center shrink-0">
                <Lock className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-[#172033]">
                  Strict Multi-Tenant Isolation
                </h3>
                <p className="text-[12px] text-[#64748B] mt-1 leading-relaxed">
                  Argon2id credentials, rotating refresh sessions, and PostgreSQL RLS on
                  every tenant table.
                </p>
              </div>
            </Card>
          </div>
        </section>

        {/* Live Subscription Plans */}
        {plans.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-[20px] font-semibold text-[#172033]">
                  Transparent Institutional Plans
                </h2>
                <p className="text-[13px] text-[#64748B] mt-1">
                  Every newly registered school starts with a 14-day free trial upon
                  Super Admin approval.
                </p>
              </div>
              <Link
                href="/register-school"
                className="text-[13px] font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
              >
                Start onboarding <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((plan) => (
                <Card
                  key={plan.id}
                  className="p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-[15px] font-semibold text-[#172033]">
                          {plan.name}
                        </h3>
                        <span className="text-[11px] font-medium text-[#64748B] bg-slate-100 px-2 py-0.5 rounded-[6px]">
                          {plan.code}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#64748B] mt-1.5 min-h-[34px]">
                        {plan.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <span className="text-[24px] font-semibold text-[#172033]">
                        {plan.isCustom
                          ? 'Custom'
                          : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}`}
                      </span>
                      {!plan.isCustom && (
                        <span className="text-[12px] text-[#64748B]"> / month</span>
                      )}
                    </div>

                    <ul className="space-y-2 text-[12px] text-[#172033]">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
                        Up to {plan.maxStudents.toLocaleString('en-IN')} students
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
                        Up to {plan.maxTeachers} teachers
                      </li>
                      <li className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                        Up to {plan.maxAdminUsers} admin users
                      </li>
                    </ul>
                  </div>

                  <Link href={`/register-school?plan=${plan.code}`} className="mt-5">
                    <Button variant="outline" size="sm" className="w-full">
                      Select {plan.name}
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
