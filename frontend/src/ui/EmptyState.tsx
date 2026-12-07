import type { ReactNode } from 'react';

/** The friendly "nothing here yet" helper shown on an empty list. */
export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
      <svg viewBox="0 0 64 64" className="h-20 w-20 text-gray-300" aria-hidden="true">
        <rect x="10" y="8" width="44" height="50" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M20 22h24M20 32h24M20 42h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <h2 className="text-lg font-bold tracking-[-0.01em] text-gray-900">{title}</h2>
      {hint && <p className="max-w-md text-gray-500">{hint}</p>}
      {action}
    </div>
  );
}

/** Page wrapper for views that are not a list or a form (dashboards, reports). */
export function Page({ children }: { children: ReactNode }) {
  return <div className="max-w-7xl space-y-4 px-4 pb-10 lg:px-9">{children}</div>;
}

export function StatCard({ label, value, tone = 'default', hint, onClick }: { label: string; value: ReactNode; tone?: 'default' | 'warning' | 'danger' | 'success'; hint?: string; onClick?: () => void }) {
  const color = { default: 'text-gray-900', warning: 'text-amber-600', danger: 'text-red-600', success: 'text-emerald-700' }[tone];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`card text-left ${onClick ? 'transition-colors hover:border-brand' : ''}`}>
      <div className="text-[13px] font-medium text-gray-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold tracking-[-0.01em] ${color}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-gray-500">{hint}</div>}
    </Tag>
  );
}
