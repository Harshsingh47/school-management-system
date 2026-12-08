'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

type Tone = 'blue' | 'navy' | 'success' | 'warning' | 'danger' | 'info';

const TONE_MAP: Record<Tone, string> = {
  blue: 'bg-[#2563EB]/10 text-[#2563EB]',
  navy: 'bg-[#1E3A5F]/10 text-[#1E3A5F]',
  success: 'bg-[#16A34A]/10 text-[#16A34A]',
  warning: 'bg-[#D97706]/10 text-[#D97706]',
  danger: 'bg-[#DC2626]/10 text-[#DC2626]',
  info: 'bg-[#0284C7]/10 text-[#0284C7]',
};

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tone?: Tone;
  href?: string;
  hrefLabel?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'blue',
  href,
  hrefLabel,
}: StatCardProps) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-[10px] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#64748B] truncate">{label}</p>
          <p className="text-[24px] font-semibold tracking-tight text-[#172033] mt-1.5 leading-tight">
            {value}
          </p>
        </div>
        <div
          className={`h-9 w-9 rounded-[8px] flex items-center justify-center shrink-0 ${TONE_MAP[tone]}`}
        >
          {icon}
        </div>
      </div>

      {(hint || href) && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {hint ? (
            <p className="text-[12px] text-[#64748B] truncate">{hint}</p>
          ) : (
            <span />
          )}
          {href && (
            <Link
              href={href}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8] shrink-0"
            >
              {hrefLabel || 'View'}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
