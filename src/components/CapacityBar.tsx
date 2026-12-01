import React from 'react';

interface CapacityBarProps {
  current: number;
  max: number;
  showStatusText?: boolean;
}

export function getCapacityStatus(current: number, max: number) {
  if (current >= max) {
    return {
      label: 'Full',
      textClass: 'text-red-700',
      barClass: 'bg-red-600',
    };
  }
  if (current >= max - 1) {
    return {
      label: '1 seat left',
      textClass: 'text-amber-700',
      barClass: 'bg-amber-500',
    };
  }
  return {
    label: `${max - current} seats open`,
    textClass: 'text-emerald-700',
    barClass: 'bg-blue-700',
  };
}

export function CapacityBar({ current, max, showStatusText = true }: CapacityBarProps) {
  const ratio = Math.min(100, Math.round((current / Math.max(1, max)) * 100));
  const status = getCapacityStatus(current, max);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-mono tabular-nums font-medium text-slate-900">
          {current} / {max}
        </span>
        {showStatusText && (
          <span className={`font-medium ${status.textClass}`}>{status.label}</span>
        )}
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-200"
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className={`h-full transition-all duration-200 ${status.barClass}`}
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
}
