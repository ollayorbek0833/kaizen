import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export interface FilterDef<T> {
  key: string;
  label: string;
  /** Filters in the same group are OR-ed together; different groups are AND-ed (Odoo semantics). */
  group?: string;
  test: (row: T) => boolean;
}

export interface GroupByDef<T> {
  key: string;
  label: string;
  value: (row: T) => string;
}

export interface SearchConfig<T> {
  /** Text the search box matches against. */
  text: (row: T) => readonly (string | null | undefined)[];
  filters?: readonly FilterDef<T>[];
  groupBys?: readonly GroupByDef<T>[];
  defaultFilters?: readonly string[];
}

export interface SearchState<T> {
  query: string;
  setQuery: (query: string) => void;
  filters: readonly FilterDef<T>[];
  groupBys: readonly GroupByDef<T>[];
  active: readonly string[];
  toggle: (key: string) => void;
  groupBy: GroupByDef<T> | null;
  setGroupBy: (key: string | null) => void;
  clear: () => void;
  results: T[];
  /** Number of rows before the search text and filters are applied. */
  total: number;
  /** For each filter, how many of all the rows pass it on its own. */
  counts: Record<string, number>;
}

export const filterCounts = <T>(rows: readonly T[], filters: readonly FilterDef<T>[]): Record<string, number> =>
  Object.fromEntries(filters.map((f) => [f.key, rows.filter(f.test).length]));

/**
 * Filters to switch on when a list opens. A `?filter=a,b` in the address replaces the list's own defaults, so a link
 * from another page shows exactly the records it promised; keys the list does not have are ignored.
 */
export const filtersFromParam = <T>(param: string | null, filters: readonly FilterDef<T>[], defaults: readonly string[]): readonly string[] => {
  if (param === null) return defaults;
  const wanted = param.split(',').map((key) => key.trim());
  return filters.map((f) => f.key).filter((key) => wanted.includes(key)).sort((a, b) => wanted.indexOf(a) - wanted.indexOf(b));
};

export function useSearch<T>(rows: readonly T[], config: SearchConfig<T>): SearchState<T> {
  const [query, setQuery] = useState('');
  const filters = config.filters ?? [];
  const [params] = useSearchParams();
  const [active, setActive] = useState<readonly string[]>(() => filtersFromParam(params.get('filter'), filters, config.defaultFilters ?? []));
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const groupBys = config.groupBys ?? [];

  const selected = filters.filter((f) => active.includes(f.key));
  const byGroup = new Map<string, FilterDef<T>[]>();
  for (const f of selected) byGroup.set(f.group ?? f.key, [...(byGroup.get(f.group ?? f.key) ?? []), f]);

  const needle = query.trim().toLowerCase();
  const results = rows.filter(
    (row) =>
      (needle === '' || config.text(row).some((v) => v != null && v.toLowerCase().includes(needle))) &&
      [...byGroup.values()].every((group) => group.some((f) => f.test(row))),
  );

  return {
    query,
    setQuery,
    filters,
    groupBys,
    active,
    toggle: (key) => setActive((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key])),
    groupBy: groupBys.find((g) => g.key === groupKey) ?? null,
    setGroupBy: setGroupKey,
    clear: () => {
      setQuery('');
      setActive([]);
      setGroupKey(null);
    },
    results,
    total: rows.length,
    counts: filterCounts(rows, filters),
  };
}
