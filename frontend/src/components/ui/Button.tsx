'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'navy' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#2563EB] text-white hover:bg-[#1D4ED8] border border-transparent shadow-[0_1px_2px_rgba(37,99,235,0.2)]',
  navy:
    'bg-[#1E3A5F] text-white hover:bg-[#162D4B] border border-transparent shadow-[0_1px_2px_rgba(30,58,95,0.2)]',
  secondary:
    'bg-slate-100 text-[#172033] hover:bg-slate-200 border border-transparent',
  outline:
    'bg-white text-[#172033] hover:bg-slate-50 border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
  ghost:
    'bg-transparent text-[#64748B] hover:bg-slate-100 hover:text-[#172033] border border-transparent',
  danger:
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent',
  success:
    'bg-[#16A34A] text-white hover:bg-[#15803D] border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs rounded-[7px] gap-1.5',
  sm: 'h-8 px-3 text-xs rounded-[8px] gap-1.5',
  md: 'h-9 px-4 text-[13px] rounded-[8px] gap-2',
  lg: 'h-10 px-5 text-sm rounded-[9px] gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:opacity-55 disabled:pointer-events-none cursor-pointer whitespace-nowrap ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : leftIcon}
      {children}
    </button>
  );
}
