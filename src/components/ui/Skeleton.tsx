import React from 'react';

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div
      className="med-card rounded-[20px] p-4 animate-pulse"
      aria-hidden="true"
    >
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[var(--bg-card-muted)] shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-[var(--bg-card-muted)] rounded-lg w-3/4" />
          {Array.from({ length: lines - 1 }).map((_, idx) => (
            <div
              key={idx}
              className="h-3 bg-[var(--bg-card-muted)] rounded-lg"
              style={{ width: idx % 2 === 0 ? '55%' : '40%' }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="med-card rounded-[22px] p-6 text-center flex flex-col items-center gap-3">
      <div className="w-14 h-14 rounded-2xl bg-[var(--brand-soft-bg)] text-[var(--brand-accent-text)] flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-bold text-[var(--text-primary)]">{title}</h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-xs mx-auto">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1 w-full">{action}</div> : null}
    </div>
  );
}
