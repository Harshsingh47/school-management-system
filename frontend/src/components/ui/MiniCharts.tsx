'use client';

import React from 'react';

export interface ChartSegment {
  label: string;
  value: number;
  color: string;
}

export function HorizontalBarBreakdown({
  segments,
  emptyLabel = 'No records available yet',
}: {
  segments: ChartSegment[];
  emptyLabel?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) {
    return (
      <p className="text-[12px] text-[#64748B] py-4 text-center">{emptyLabel}</p>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
        {segments
          .filter((s) => s.value > 0)
          .map((seg) => (
            <div
              key={seg.label}
              style={{
                width: `${(seg.value / total) * 100}%`,
                backgroundColor: seg.color,
              }}
              title={`${seg.label}: ${seg.value}`}
            />
          ))}
      </div>
      <div className="space-y-2">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between text-[12px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[#172033] font-medium truncate">
                  {seg.label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-[#64748B]">
                <span className="font-semibold text-[#172033]">{seg.value}</span>
                <span className="w-9 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function UtilizationMeter({
  label,
  used,
  limit,
  unit = '',
}: {
  label: string;
  used: number;
  limit: number;
  unit?: string;
}) {
  const safeLimit = Math.max(1, limit);
  const pct = Math.min(100, Math.round((used / safeLimit) * 100));
  const barColor =
    pct >= 90 ? '#DC2626' : pct >= 75 ? '#D97706' : '#2563EB';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#172033]">{label}</span>
        <span className="text-[#64748B]">
          <strong className="text-[#172033]">{used.toLocaleString('en-IN')}</strong> /{' '}
          {limit.toLocaleString('en-IN')} {unit}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}
