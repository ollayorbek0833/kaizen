import { describe, expect, it } from 'vitest';
import type { Product } from '../../modules/inventory/types';
import type { PurchaseOrder, SupplierBalance } from '../../modules/purchase/types';
import type { Invoice, ReceivablesAgingRow } from '../../modules/sales/types';
import { agingSummary, awaitingReceipt, count, lastMonths, lowStockSummary, niceScale, overdueSummary, payablesSummary } from './homeData';

const aging = (row: Partial<ReceivablesAgingRow>): ReceivablesAgingRow => ({
  customerId: 1, customer: 'A', notDue: 0, days1To30: 0, days31To60: 0, days61To90: 0, over90: 0, total: 0, credit: 0, net: 0, ...row,
});
const invoice = (row: Partial<Invoice>) => row as Invoice;
const product = (row: Partial<Product>) => ({ active: true, lowStock: false, ...row }) as Product;
const order = (row: Partial<PurchaseOrder>) => row as PurchaseOrder;
const balance = (name: string, amount: number): SupplierBalance => ({ partnerId: 1, name, phone: null, balance: amount });

describe('agingSummary', () => {
  it('adds customers up and keeps only the age groups that hold money', () => {
    const summary = agingSummary([
      aging({ notDue: 20_000_000, days1To30: 17_600_000, total: 37_600_000 }),
      aging({ notDue: 6_130_000, days31To60: 9_850_000, total: 15_980_000, credit: 500_000 }),
    ]);
    expect(summary).toEqual({
      total: 53_580_000,
      overdue: 27_450_000,
      credit: 500_000,
      buckets: [
        { key: 'notDue', label: 'Not due yet', amount: 26_130_000, share: 49 },
        { key: 'd1', label: '1 to 30 days late', amount: 17_600_000, share: 33 },
        { key: 'd31', label: '31 to 60 days late', amount: 9_850_000, share: 18 },
      ],
    });
  });

  it('makes the shares add up to 100 when plain rounding would not', () => {
    const summary = agingSummary([aging({ notDue: 1, days1To30: 1, over90: 1, total: 3 })]);
    expect(summary.buckets.map((b) => b.share)).toEqual([34, 33, 33]);
  });

  it('is all zero with no groups when nobody owes anything', () => {
    expect(agingSummary([])).toEqual({ total: 0, overdue: 0, credit: 0, buckets: [] });
    expect(agingSummary([aging({ credit: 300 })])).toEqual({ total: 0, overdue: 0, credit: 300, buckets: [] });
  });
});

describe('overdueSummary', () => {
  it('counts unpaid invoices past their due date and finds the oldest', () => {
    const summary = overdueSummary(
      [
        invoice({ outstanding: 15_200_000, dueDate: '2026-11-29' }),
        invoice({ outstanding: 9_850_000, dueDate: '2026-10-28' }),
        invoice({ outstanding: 0, dueDate: '2026-10-01' }),
        invoice({ outstanding: 4_000_000, dueDate: '2026-12-01' }),
        invoice({ outstanding: 12_480_000, dueDate: '2026-12-28' }),
      ],
      '2026-12-01',
    );
    expect(summary).toEqual({ count: 2, amount: 25_050_000, oldestDays: 34 });
  });

  it('is null when nothing is overdue', () => {
    expect(overdueSummary([], '2026-12-01')).toBeNull();
    expect(overdueSummary([invoice({ outstanding: 5, dueDate: '2026-12-01' })], '2026-12-01')).toBeNull();
  });
});

describe('lowStockSummary', () => {
  it('counts active low-stock products and names the first three', () => {
    const summary = lowStockSummary([
      product({ name: 'Yarn', lowStock: true }),
      product({ name: 'Boxes', lowStock: true }),
      product({ name: 'Archived tape', lowStock: true, active: false }),
      product({ name: 'Tape', lowStock: true }),
      product({ name: 'Labels', lowStock: true }),
      product({ name: 'Rice' }),
    ]);
    expect(summary).toEqual({ count: 4, names: ['Yarn', 'Boxes', 'Tape'] });
  });

  it('is null when stock is fine', () => {
    expect(lowStockSummary([product({ name: 'Rice' })])).toBeNull();
  });
});

describe('awaitingReceipt', () => {
  it('counts confirmed orders that have not been received', () => {
    const summary = awaitingReceipt([
      order({ number: 'PO-00018', status: 'CONFIRMED' }),
      order({ number: 'PO-00019', status: 'RECEIVED' }),
      order({ number: 'PO-00020', status: 'DRAFT' }),
      order({ number: 'PO-00021', status: 'CONFIRMED' }),
      order({ number: 'PO-00022', status: 'CANCELLED' }),
    ]);
    expect(summary).toEqual({ count: 2, numbers: ['PO-00018', 'PO-00021'] });
  });

  it('is null when no order is waiting', () => {
    expect(awaitingReceipt([order({ number: 'PO-00001', status: 'RECEIVED' })])).toBeNull();
  });
});

describe('payablesSummary', () => {
  it('adds what is owed and lists the three largest vendors', () => {
    const summary = payablesSummary([balance('B', 5), balance('A', 20), balance('Prepaid', -7), balance('D', 1), balance('C', 10), balance('Settled', 0)]);
    expect(summary).toEqual({ total: 36, vendors: 4, top: [{ name: 'A', balance: 20 }, { name: 'C', balance: 10 }, { name: 'B', balance: 5 }] });
  });

  it('is zero with nobody to pay', () => {
    expect(payablesSummary([])).toEqual({ total: 0, vendors: 0, top: [] });
  });
});

describe('lastMonths', () => {
  it('ends with the current month up to today', () => {
    expect(lastMonths('2026-12-01', 3)).toEqual([
      { key: '2026-10', label: 'Oct', from: '2026-10-01', to: '2026-10-31' },
      { key: '2026-11', label: 'Nov', from: '2026-11-01', to: '2026-11-30' },
      { key: '2026-12', label: 'Dec', from: '2026-12-01', to: '2026-12-01' },
    ]);
  });

  it('crosses a year boundary and knows leap years', () => {
    expect(lastMonths('2024-03-10', 4).map((m) => `${m.from}..${m.to}`)).toEqual([
      '2023-12-01..2023-12-31',
      '2024-01-01..2024-01-31',
      '2024-02-01..2024-02-29',
      '2024-03-01..2024-03-10',
    ]);
  });
});

describe('niceScale', () => {
  it('rounds the top of the axis up to four clean steps', () => {
    expect(niceScale(147_300_000)).toEqual({ max: 160_000_000, ticks: [0, 40_000_000, 80_000_000, 120_000_000, 160_000_000] });
    expect(niceScale(95)).toEqual({ max: 100, ticks: [0, 25, 50, 75, 100] });
    expect(niceScale(1000)).toEqual({ max: 1000, ticks: [0, 250, 500, 750, 1000] });
  });

  it('still gives a usable axis when there is nothing to plot', () => {
    expect(niceScale(0)).toEqual({ max: 4, ticks: [0, 1, 2, 3, 4] });
    expect(niceScale(-50)).toEqual({ max: 4, ticks: [0, 1, 2, 3, 4] });
  });
});

describe('count', () => {
  it('picks the singular for one and the plural otherwise', () => {
    expect(count(1, 'invoice is', 'invoices are')).toBe('1 invoice is');
    expect(count(3, 'invoice is', 'invoices are')).toBe('3 invoices are');
    expect(count(0, 'invoice is', 'invoices are')).toBe('0 invoices are');
  });
});
