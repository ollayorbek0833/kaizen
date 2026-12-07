import { describe, expect, it } from 'vitest';
import { filterCounts, filtersFromParam, type FilterDef } from './search';

interface Row {
  low: boolean;
  active: boolean;
}

const FILTERS: readonly FilterDef<Row>[] = [
  { key: 'low', group: 'stock', label: 'Low stock', test: (r) => r.low },
  { key: 'active', group: 'state', label: 'Active', test: (r) => r.active },
  { key: 'archived', group: 'state', label: 'Archived', test: (r) => !r.active },
];

describe('filterCounts', () => {
  it('counts the rows each filter passes on its own, out of all rows', () => {
    const rows: Row[] = [
      { low: true, active: true },
      { low: true, active: false },
      { low: false, active: true },
    ];
    expect(filterCounts(rows, FILTERS)).toEqual({ low: 2, active: 2, archived: 1 });
  });

  it('gives zero for every filter when there are no rows', () => {
    expect(filterCounts([], FILTERS)).toEqual({ low: 0, active: 0, archived: 0 });
  });
});

describe('filtersFromParam', () => {
  it('uses the defaults when the address has no filter parameter', () => {
    expect(filtersFromParam(null, FILTERS, ['active'])).toEqual(['active']);
  });

  it('replaces the defaults when the parameter is present', () => {
    expect(filtersFromParam('low', FILTERS, ['active'])).toEqual(['low']);
    expect(filtersFromParam('low,active', FILTERS, ['archived'])).toEqual(['low', 'active']);
  });

  it('ignores keys the list does not have, spaces and repeats', () => {
    expect(filtersFromParam(' low , nope ,low', FILTERS, [])).toEqual(['low']);
  });

  it('switches every filter off for an empty parameter', () => {
    expect(filtersFromParam('', FILTERS, ['active'])).toEqual([]);
  });
});
