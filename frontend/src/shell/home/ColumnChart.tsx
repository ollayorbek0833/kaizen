import { compact, money } from '../../lib/format';
import { __ } from '../../lib/i18n';
import { niceScale } from './homeData';

export interface MonthFigures {
  label: string;
  revenue: number;
  expenses: number;
}

const PLOT_HEIGHT = 'h-[180px]';

/** One column. A value below zero has no height; the hover card still gives the true figure. */
function Column({ value, top, fill, label, labelSide }: { value: number; top: number; fill: string; label?: string; labelSide: 'left' | 'right' }) {
  return (
    <div className={`flex h-full w-5 flex-col justify-end ${labelSide === 'left' ? 'items-end' : 'items-start'}`}>
      {label !== undefined && <span className="mb-1 flex-none text-xs leading-4 font-semibold whitespace-nowrap">{label}</span>}
      <div className={`w-5 flex-none rounded-t ${fill}`} style={{ height: `${(Math.max(value, 0) / top) * 100}%` }} />
    </div>
  );
}

/**
 * Revenue beside expenses, month by month. Only the latest month carries its values on the chart; every month shows
 * its figures on hover or keyboard focus, and the axis carries the rest.
 */
export function ColumnChart({ months }: { months: readonly MonthFigures[] }) {
  const scale = niceScale(Math.max(...months.flatMap((m) => [m.revenue, m.expenses])));
  const position = (tick: number) => `${(tick / scale.max) * 100}%`;

  return (
    <div role="group" aria-label={__('Revenue and expenses by month')} className="pt-6">
      <div className={`relative ml-11 ${PLOT_HEIGHT}`}>
        {scale.ticks.map((tick) => (
          <div key={tick} className={`absolute right-0 left-0 h-px ${tick === 0 ? 'bg-gray-400' : 'bg-gray-200'}`} style={{ bottom: position(tick) }} />
        ))}
        {scale.ticks.map((tick) => (
          <span key={tick} aria-hidden="true" className="absolute -left-11 w-9 text-right text-xs leading-4 text-gray-500 tabular-nums" style={{ bottom: `calc(${position(tick)} - 8px)` }}>
            {compact(tick)}
          </span>
        ))}
        <div className="absolute inset-0 flex">
          {months.map((m, i) => {
            const latest = i === months.length - 1;
            return (
              <div
                key={m.label}
                tabIndex={0}
                role="img"
                aria-label={`${m.label}: ${__('revenue')} ${money(m.revenue)}, ${__('expenses')} ${money(m.expenses)}, ${__('profit')} ${money(m.revenue - m.expenses)}`}
                className="group relative flex h-full flex-1 items-end justify-center gap-0.5 rounded -outline-offset-2 hover:bg-gray-100/70 focus-visible:bg-gray-100/70"
              >
                <Column value={m.revenue} top={scale.max} fill="bg-chart-revenue" label={latest && m.revenue > 0 ? compact(m.revenue) : undefined} labelSide="left" />
                <Column value={m.expenses} top={scale.max} fill="bg-chart-expenses" label={latest && m.expenses > 0 ? compact(m.expenses) : undefined} labelSide="right" />
                <dl
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden min-w-44 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs shadow-lg group-hover:block group-focus-visible:block ${
                    i >= months.length - 2 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                  }`}
                >
                  <div className="mb-1 font-semibold">{m.label}</div>
                  {[
                    { name: __('Revenue'), value: m.revenue },
                    { name: __('Expenses'), value: m.expenses },
                    { name: __('Profit'), value: m.revenue - m.expenses },
                  ].map((line) => (
                    <div key={line.name} className="flex justify-between gap-4">
                      <dt className="text-gray-500">{line.name}</dt>
                      <dd className={`font-semibold tabular-nums ${line.value < 0 ? 'text-red-600' : ''}`}>{money(line.value)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 ml-11 flex text-[12.5px] text-gray-500">
        {months.map((m) => (
          <span key={m.label} className="flex-1 text-center">{m.label}</span>
        ))}
      </div>
    </div>
  );
}
