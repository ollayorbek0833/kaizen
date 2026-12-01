import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';
import { __ } from '../lib/i18n';
import type { GroupByDef } from './search';

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  /** Enables sorting on this column. */
  sortValue?: (row: T) => string | number;
  align?: 'left' | 'right';
  /** Adds a total for this column in the footer and in group headers. */
  sum?: (row: T) => number;
  formatSum?: (value: number) => string;
  className?: string;
  /** Plain value for Excel export when render returns markup without a usable sortValue (badges, styled spans). */
  exportValue?: (row: T) => string | number | null;
  /** How exported numbers are shown; right-aligned columns default to money. */
  exportFormat?: 'money' | 'quantity' | 'text';
}

interface ListViewProps<T> {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => string | number;
  onOpen?: (row: T) => void;
  groupBy?: GroupByDef<T> | null;
  rowClassName?: (row: T) => string;
  loading?: boolean;
  empty?: ReactNode;
}

type Sort = { key: string; dir: 1 | -1 } | null;

/**
 * Below the desktop width a list scrolls sideways with whole cells instead of breaking numbers and dates over lines.
 * Paper is narrower than that width too, and there cells must wrap or the table runs off the sheet.
 */
const CELL = 'td py-[13px] max-lg:whitespace-nowrap print:whitespace-normal';

export function ListView<T>({ rows, columns, rowKey, onOpen, groupBy, rowClassName, loading, empty }: ListViewProps<T>) {
  const [sort, setSort] = useState<Sort>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const sortColumn = sort && columns.find((c) => c.key === sort.key);
  const sorted = sortColumn?.sortValue
    ? [...rows].sort((a, b) => {
        const x = sortColumn.sortValue!(a);
        const y = sortColumn.sortValue!(b);
        return (x < y ? -1 : x > y ? 1 : 0) * sort!.dir;
      })
    : rows;

  const hasSums = columns.some((c) => c.sum);
  const sums = (subset: readonly T[]) => columns.map((c) => (c.sum ? subset.reduce((s, r) => s + c.sum!(r), 0) : null));

  const toggleSort = (column: Column<T>) => {
    setSort((s) => (s?.key !== column.key ? { key: column.key, dir: 1 } : s.dir === 1 ? { key: column.key, dir: -1 } : null));
  };

  const toggleGroup = (label: string) =>
    setExpanded((set) => {
      const next = new Set(set);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });

  const groups = groupBy
    ? [...sorted.reduce((map, row) => map.set(groupBy.value(row), [...(map.get(groupBy.value(row)) ?? []), row]), new Map<string, T[]>())]
    : null;

  if (!loading && rows.length === 0 && empty) return <>{empty}</>;

  // A grouped list uses hairlines instead of stripes so its group rows stand out.
  const rowLook = groups ? 'border-t border-gray-200' : '';

  const renderRow = (row: T) => (
    <tr
      key={rowKey(row)}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen ? () => onOpen(row) : undefined}
      onKeyDown={onOpen ? (e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen(row) : undefined}
      className={`${rowLook} ${onOpen ? 'cursor-pointer -outline-offset-2 hover:bg-brand-light focus-visible:bg-brand-light' : ''} ${rowClassName?.(row) ?? ''}`}
    >
      {columns.map((c) => (
        <td key={c.key} className={`${CELL} ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.className ?? ''}`}>{c.render(row)}</td>
      ))}
    </tr>
  );

  return (
    <div className="list-frame">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="border-b border-gray-300">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={`th ${c.align === 'right' ? 'text-right' : ''}`} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                  {c.sortValue ? (
                    <button type="button" onClick={() => toggleSort(c)} className={`inline-flex items-center gap-1 rounded hover:text-gray-900 ${c.align === 'right' ? 'flex-row-reverse' : ''}`}>
                      {c.label}
                      {sort?.key === c.key && (sort.dir === 1 ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />)}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={groups ? undefined : 'list-striped'}>
            {loading && rows.length === 0 && (
              <tr><td colSpan={columns.length} className="td py-8 text-center text-gray-500">{__('Loading…')}</td></tr>
            )}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={columns.length} className="td py-8 text-center text-gray-500">{__('No records found')}</td></tr>
            )}
            {groups
              ? groups.map(([label, members]) => {
                  const isOpen = expanded.has(label);
                  const groupSums = sums(members);
                  return (
                    <Fragment key={label}>
                      <tr className="cursor-pointer border-t border-gray-300 bg-gray-100 font-semibold hover:bg-gray-200" onClick={() => toggleGroup(label)}>
                        {columns.map((c, i) => (
                          <td key={c.key} className={`${CELL} ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                            {i === 0 ? (
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleGroup(label);
                                }}
                                className="inline-flex items-center gap-1 rounded font-semibold"
                              >
                                {isOpen ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
                                {label || __('None')} ({members.length})
                              </button>
                            ) : groupSums[i] !== null ? (c.formatSum ?? String)(groupSums[i]!) : null}
                          </td>
                        ))}
                      </tr>
                      {isOpen && members.map(renderRow)}
                    </Fragment>
                  );
                })
              : sorted.map(renderRow)}
          </tbody>
          {hasSums && rows.length > 0 && (
            <tfoot className="font-bold">
              <tr>
                {sums(rows).map((value, i) => (
                  <td key={columns[i].key} className={`${CELL} rule-double ${columns[i].align === 'right' ? 'text-right tabular-nums' : ''}`}>
                    {value !== null ? (columns[i].formatSum ?? String)(value) : null}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
