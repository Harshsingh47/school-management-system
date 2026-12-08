'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type BannerType = 'success' | 'error' | 'info';

const BANNER_STYLES: Record<BannerType, string> = {
  success: 'bg-emerald-50 border-emerald-200 text-[#15803D]',
  error: 'bg-red-50 border-red-200 text-[#DC2626]',
  info: 'bg-sky-50 border-sky-200 text-[#0284C7]',
};

export function AlertBanner({
  type,
  message,
  onDismiss,
}: {
  type: BannerType;
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      className={`rounded-[8px] border px-3.5 py-2.5 text-[13px] flex items-center justify-between gap-3 ${BANNER_STYLES[type]}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
        {type === 'error' && <AlertCircle className="h-4 w-4 shrink-0" />}
        {type === 'info' && <Info className="h-4 w-4 shrink-0" />}
        <span className="break-words">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded hover:bg-black/5 cursor-pointer shrink-0"
          aria-label="Dismiss message"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
