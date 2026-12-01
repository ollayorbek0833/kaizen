import { Check } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/** The white "paper" a record is shown on. */
export function Sheet({ children, ribbon }: { children: ReactNode; ribbon?: ReactNode }) {
  return (
    <div className="max-w-6xl px-4 pb-10 lg:px-9">
      <div className="o-sheet relative overflow-hidden rounded-card border border-gray-300 bg-white px-6 py-6 sm:px-10">
        {ribbon}
        {children}
      </div>
    </div>
  );
}

/** Buttons on the left, workflow stages on the right, above the sheet. */
export function StatusBar<S extends string>({ stages, current, children }: { stages: readonly { key: S; label: string }[]; current?: S; children?: ReactNode }) {
  const currentIndex = stages.findIndex((s) => s.key === current);
  return (
    <div className="no-print max-w-6xl px-4 pb-4 lg:px-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">{children}</div>
        {stages.length > 0 && (
          <ol className="flex overflow-hidden rounded-full border border-gray-300 bg-white text-[13px] font-medium">
            {stages.map((s, i) => (
              <li
                key={s.key}
                aria-current={s.key === current ? 'step' : undefined}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 ${i > 0 ? 'border-l border-gray-300' : ''} ${
                  s.key === current ? 'bg-brand font-semibold text-white' : i < currentIndex ? 'text-gray-900' : 'text-gray-500'
                }`}
              >
                {i < currentIndex && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                {s.label}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

export function SheetTitle({ overline, children }: { overline?: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-6">
      {overline && <div className="text-[13px] text-gray-500">{overline}</div>}
      <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-gray-900">{children}</h1>
    </div>
  );
}

export function FieldGroup({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div>
      {title && <h2 className="mb-2.5 border-b border-gray-200 pb-1.5 text-[13px] font-semibold text-gray-500">{title}</h2>}
      <div className="grid grid-cols-[minmax(8rem,auto)_1fr] items-center gap-x-4 gap-y-2.5">{children}</div>
    </div>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <>
      <label htmlFor={htmlFor} className="text-sm font-medium text-gray-700">{label}</label>
      <div className="min-w-0">{children}</div>
    </>
  );
}

export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-12 gap-y-4 md:grid-cols-2">{children}</div>;
}

export interface Tab {
  key: string;
  label: string;
  content: ReactNode;
}

export function Notebook({ tabs }: { tabs: readonly Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];
  return (
    <div className="mt-8">
      <div role="tablist" className="flex gap-6 border-b border-gray-300">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={t.key === current.key}
            onClick={() => setActive(t.key)}
            className={`-mb-px border-b-2 px-0.5 pb-2.5 text-sm font-semibold ${t.key === current.key ? 'border-brand text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="overflow-x-auto pt-4">{current.content}</div>
    </div>
  );
}

/** A figure with a caption that links to the records related to this one. */
export function SmartButton({ icon, value, label, onClick }: { icon: ReactNode; value: ReactNode; label: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-w-32 items-center gap-2.5 border-l border-gray-200 px-4 py-2.5 text-left -outline-offset-2 hover:bg-gray-50">
      <span className="text-gray-500">{icon}</span>
      <span className="leading-tight">
        <span className="block text-sm font-bold text-gray-900">{value}</span>
        <span className="block text-xs text-gray-500">{label}</span>
      </span>
    </button>
  );
}

export function SmartButtons({ children }: { children: ReactNode }) {
  return <div className="no-print -mx-6 -mt-6 mb-6 flex flex-wrap justify-end border-b border-gray-200 sm:-mx-10">{children}</div>;
}

/** Totals block under order lines, right-aligned: a single rule above a subtotal, the double rule above the last figure. */
export function Totals({ rows }: { rows: readonly { label: string; value: string; strong?: boolean }[] }) {
  return (
    <div className="mt-4 flex justify-end">
      <dl className="grid w-72 grid-cols-[1fr_auto] gap-y-1 text-sm">
        {rows.map((r, i) => {
          const rule = !r.strong ? '' : i === rows.length - 1 ? 'rule-double mt-1 pt-1.5' : 'mt-1 border-t border-gray-900 pt-1.5';
          return (
            <div key={r.label} className={`contents ${r.strong ? 'text-base font-bold' : ''}`}>
              <dt className={`pr-6 text-right ${r.strong ? rule : 'text-gray-500'}`}>{r.label}</dt>
              <dd className={`text-right tabular-nums ${rule}`}>{r.value}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
