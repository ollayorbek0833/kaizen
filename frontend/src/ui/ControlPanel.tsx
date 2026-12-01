import { Check, ChevronDown, ChevronRight, Kanban, Layers, List, Search, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { __ } from '../lib/i18n';
import { useAppLabel } from './appContext';
import type { ExportSpec } from './export';
import { ExportActions } from './ExportActions';
import type { FilterDef, SearchState } from './search';

export interface Crumb {
  label: string;
  to?: string;
}

export type ViewMode = 'list' | 'kanban';

interface ControlPanelProps<T> {
  breadcrumbs: readonly Crumb[];
  /** The page's own buttons, usually "New". */
  actions?: ReactNode;
  search?: SearchState<T>;
  view?: { mode: ViewMode; onChange: (mode: ViewMode) => void };
  /** Shown on the right, e.g. a record count or a pager. */
  aside?: ReactNode;
  /**
   * Adds "Export" (.xlsx of what this builds, called on click) and "Print / PDF" buttons, and a title that only
   * appears on paper since the header itself is not printed.
   */
  exportData?: () => ExportSpec;
  /** Set to false when the page prints its own heading, e.g. a report sheet. */
  printTitle?: boolean;
  /** One line under the page title, e.g. what a list adds up to. */
  summary?: ReactNode;
}

/** The header of a page: where you are, the page's actions and, on lists, filters and search. */
export function ControlPanel<T>({ breadcrumbs, actions, search, view, aside, exportData, printTitle = true, summary }: ControlPanelProps<T>) {
  const appLabel = useAppLabel();
  const title = breadcrumbs[breadcrumbs.length - 1]?.label;
  // A page with a single crumb gets it as its title. Records and report sheets show their own heading right below,
  // so they get the one-line trail instead of a second large title.
  const titled = breadcrumbs.length === 1 && printTitle;
  const hasToolbar = search !== undefined || view !== undefined || aside !== undefined;

  return (
    <>
      {exportData && printTitle && <h1 className="hidden px-4 pt-2 text-lg font-semibold print:block">{title}</h1>}
      <div className="no-print px-4 pt-6 pb-4 lg:px-9 lg:pt-7">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1 basis-64">
            {titled ? (
              <>
                {appLabel !== null && appLabel !== title && <p className="text-[13px] text-gray-500">{appLabel}</p>}
                <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{title}</h1>
                {summary && <p className="mt-1.5 text-gray-500">{summary}</p>}
              </>
            ) : (
              <Trail appLabel={appLabel} items={breadcrumbs} />
            )}
          </div>
          {(exportData || actions) && (
            <div className="flex flex-wrap items-center gap-2">
              {exportData && <ExportActions build={exportData} />}
              {actions}
            </div>
          )}
        </div>
        {hasToolbar && (
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2.5">
            {search && search.filters.length > 0 && <FilterPills search={search} />}
            <div className="ml-auto flex flex-wrap items-center gap-2 max-sm:w-full">
              {aside ?? (search && <span className="px-1 whitespace-nowrap text-gray-500">{search.results.length} {__('records')}</span>)}
              {search && <SearchBox search={search} />}
              {search && search.groupBys.length > 0 && <GroupByMenu search={search} />}
              {view && <ViewSwitcher {...view} />}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Trail({ appLabel, items }: { appLabel: string | null; items: readonly Crumb[] }) {
  const separator = <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />;
  return (
    <nav aria-label={__('Breadcrumb')} className="flex min-h-10 min-w-0 flex-wrap items-center gap-1 text-sm">
      {appLabel !== null && appLabel !== items[0]?.label && (
        <>
          <span className="text-gray-500">{appLabel}</span>
          {separator}
        </>
      )}
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && separator}
          {c.to && i < items.length - 1 ? (
            <Link to={c.to} className="truncate font-medium text-accent hover:underline">{c.label}</Link>
          ) : (
            <span className="truncate font-semibold" aria-current="page">{c.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

const groupOf = <T,>(filter: FilterDef<T>): string => filter.group ?? filter.key;

/** Every filter of the list as a toggle with its count. Same group: either one; different groups: both. */
function FilterPills<T>({ search }: { search: SearchState<T> }) {
  const none = search.active.length === 0;
  return (
    <div role="group" aria-label={__('Filters')} className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={none} onClick={() => search.active.forEach((key) => search.toggle(key))} className={`pill ${none ? 'pill-on' : ''}`}>
        {__('All')}
        <span className={none ? 'font-medium text-sidebar-muted' : 'text-gray-500'}>{search.total}</span>
      </button>
      {search.filters.map((f, i) => {
        const on = search.active.includes(f.key);
        const startsGroup = i > 0 && groupOf(f) !== groupOf(search.filters[i - 1]);
        return (
          <button key={f.key} type="button" aria-pressed={on} onClick={() => search.toggle(f.key)} className={`pill ${on ? 'pill-on' : ''} ${startsGroup ? 'ml-2' : ''}`}>
            {f.label}
            <span className={on ? 'font-medium text-sidebar-muted' : 'text-gray-500'}>{search.counts[f.key]}</span>
          </button>
        );
      })}
    </div>
  );
}

function SearchBox<T>({ search }: { search: SearchState<T> }) {
  return (
    <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-field bg-white px-3 text-gray-500 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25 sm:w-64">
      <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
      <input
        aria-label={__('Search')}
        className="min-w-0 flex-1 border-0 bg-transparent text-sm text-gray-900 placeholder:text-gray-500 focus:ring-0 focus:outline-none"
        placeholder={__('Search…')}
        value={search.query}
        onChange={(e) => search.setQuery(e.target.value)}
      />
      {search.query !== '' && (
        <button type="button" onClick={() => search.setQuery('')} className="rounded hover:text-gray-900" aria-label={__('Clear search')}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </label>
  );
}

function GroupByMenu<T>({ search }: { search: SearchState<T> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => root.current && !root.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (key: string | null) => {
    search.setGroupBy(key);
    setOpen(false);
  };

  return (
    <div ref={root} className="relative">
      <button ref={trigger} type="button" className="btn-secondary font-medium" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Layers className="h-4 w-4" aria-hidden="true" />
        {search.groupBy ? `${__('Group by')}: ${search.groupBy.label}` : __('Group by')}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 min-w-56 rounded-lg border border-gray-300 bg-white py-1 shadow-lg">
          {search.groupBys.map((g) => {
            const on = search.groupBy?.key === g.key;
            return (
              <button key={g.key} type="button" aria-pressed={on} onClick={() => choose(on ? null : g.key)} className={`flex w-full items-center gap-2 px-3.5 py-2 text-left hover:bg-gray-100 ${on ? 'font-semibold' : ''}`}>
                <Check className={`h-4 w-4 text-accent ${on ? '' : 'invisible'}`} aria-hidden="true" />
                {g.label}
              </button>
            );
          })}
          {search.groupBy && (
            <button type="button" onClick={() => choose(null)} className="mt-1 flex w-full items-center gap-2 border-t border-gray-200 px-3.5 py-2 pl-[2.375rem] text-left text-gray-500 hover:bg-gray-100">
              {__('No grouping')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const VIEW_ICON: Record<ViewMode, { icon: ReactNode; label: string }> = {
  list: { icon: <List className="h-4 w-4" aria-hidden="true" />, label: __('List') },
  kanban: { icon: <Kanban className="h-4 w-4" aria-hidden="true" />, label: __('Kanban') },
};

function ViewSwitcher({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div className="flex overflow-hidden rounded-lg border border-gray-300">
      {(Object.keys(VIEW_ICON) as ViewMode[]).map((m) => (
        <button
          key={m}
          type="button"
          title={VIEW_ICON[m].label}
          aria-label={VIEW_ICON[m].label}
          aria-pressed={mode === m}
          onClick={() => onChange(m)}
          className={`flex h-[38px] w-10 items-center justify-center -outline-offset-2 ${mode === m ? 'bg-brand-light text-brand' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
        >
          {VIEW_ICON[m].icon}
        </button>
      ))}
    </div>
  );
}
