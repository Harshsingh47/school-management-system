'use client';

const STATUS_MAP: Record<
  string,
  { badge: string; dot: string; label?: string }
> = {
  ACTIVE: {
    badge: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    dot: 'bg-[#16A34A]',
  },
  PAID: {
    badge: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    dot: 'bg-[#16A34A]',
  },
  TRIAL: {
    badge: 'bg-sky-50 text-[#0284C7] border-sky-200',
    dot: 'bg-[#0284C7]',
  },
  PENDING_APPROVAL: {
    badge: 'bg-amber-50 text-[#D97706] border-amber-200',
    dot: 'bg-[#D97706]',
    label: 'Pending Approval',
  },
  PAST_DUE: {
    badge: 'bg-amber-50 text-[#D97706] border-amber-200',
    dot: 'bg-[#D97706]',
  },
  SUSPENDED: {
    badge: 'bg-red-50 text-[#DC2626] border-red-200',
    dot: 'bg-[#DC2626]',
  },
  REJECTED: {
    badge: 'bg-red-50 text-[#DC2626] border-red-200',
    dot: 'bg-[#DC2626]',
  },
  LOCKED: {
    badge: 'bg-red-50 text-[#DC2626] border-red-200',
    dot: 'bg-[#DC2626]',
  },
  INACTIVE: {
    badge: 'bg-slate-100 text-[#64748B] border-slate-200',
    dot: 'bg-[#64748B]',
  },
  EXPIRED: {
    badge: 'bg-slate-100 text-[#64748B] border-slate-200',
    dot: 'bg-[#64748B]',
  },
  CANCELLED: {
    badge: 'bg-slate-100 text-[#64748B] border-slate-200',
    dot: 'bg-[#64748B]',
  },
};

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_MAP[status] || {
    badge: 'bg-slate-100 text-[#64748B] border-slate-200',
    dot: 'bg-[#64748B]',
  };
  const label =
    style.label ||
    status
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
}
