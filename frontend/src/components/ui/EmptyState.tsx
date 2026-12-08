'use client';

import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center">
      <div className="h-11 w-11 rounded-[10px] bg-slate-100 text-[#64748B] flex items-center justify-center mb-3">
        {icon || <Inbox className="h-5 w-5" />}
      </div>
      <p className="text-[14px] font-semibold text-[#172033]">{title}</p>
      <p className="text-[12px] text-[#64748B] max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({
  rows = 4,
  className = '',
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-11 rounded-[8px] bg-slate-100 animate-pulse"
        />
      ))}
    </div>
  );
}
