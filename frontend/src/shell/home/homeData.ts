import { __ } from '../../lib/i18n';
import type { Product } from '../../modules/inventory/types';
import { OrderStatus, type PurchaseOrder, type SupplierBalance } from '../../modules/purchase/types';
import { daysLate } from '../../modules/sales/overdue';
import type { Invoice, ReceivablesAgingRow } from '../../modules/sales/types';

/** The sums behind the Home page, kept apart from the components so they can be tested without a browser. */

export type AgingKey = 'notDue' | 'd1' | 'd31' | 'd61' | 'd90';

export interface AgingBucket {
  key: AgingKey;
  label: string;
  amount: number;
  /** Whole percent of the total; the shares of one summary add up to 100. */
  share: number;
}

const AGING: readonly { key: AgingKey; label: string; amount: (row: ReceivablesAgingRow) => number }[] = [
  { key: 'notDue', label: __('Not due yet'), amount: (r) => r.notDue },
  { key: 'd1', label: __('1 to 30 days late'), amount: (r) => r.days1To30 },
  { key: 'd31', label: __('31 to 60 days late'), amount: (r) => r.days31To60 },
  { key: 'd61', label: __('61 to 90 days late'), amount: (r) => r.days61To90 },
  { key: 'd90', label: __('Over 90 days late'), amount: (r) => r.over90 },
];

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

/** Rounds to whole percents that still add up to 100, giving the spare points to the largest remainders. */
const wholeShares = (amounts: readonly number[]): number[] => {
  const total = sum(amounts);
  const exact = amounts.map((amount) => (amount / total) * 100);
  const shares = exact.map(Math.floor);
  const byRemainder = exact.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || a.index - b.index);
  byRemainder.slice(0, 100 - sum(shares)).forEach(({ index }) => (shares[index] += 1));
  return shares;
};

export function agingSummary(rows: readonly ReceivablesAgingRow[]): { total: number; overdue: number; credit: number; buckets: AgingBucket[] } {
  const held = AGING.map((group) => ({ key: group.key, label: group.label, amount: sum(rows.map(group.amount)) })).filter((group) => group.amount > 0);
  const shares = wholeShares(held.map((group) => group.amount));
  const buckets = held.map((group, index) => ({ ...group, share: shares[index] }));
  return {
    total: sum(buckets.map((b) => b.amount)),
    overdue: sum(buckets.filter((b) => b.key !== 'notDue').map((b) => b.amount)),
    credit: sum(rows.map((r) => r.credit)),
    buckets,
  };
}

/** Same rule as the invoice list: unpaid and past the due date; due today is not late yet. */
export function overdueSummary(invoices: readonly Invoice[], on: string): { count: number; amount: number; oldestDays: number } | null {
  const late = invoices.filter((i) => i.outstanding > 0 && i.dueDate < on);
  if (late.length === 0) return null;
  return { count: late.length, amount: sum(late.map((i) => i.outstanding)), oldestDays: Math.max(...late.map((i) => daysLate(i.dueDate, on))) };
}

export function lowStockSummary(products: readonly Product[]): { count: number; names: string[] } | null {
  const low = products.filter((p) => p.active && p.lowStock);
  return low.length === 0 ? null : { count: low.length, names: low.slice(0, 3).map((p) => p.name) };
}

export function awaitingReceipt(orders: readonly PurchaseOrder[]): { count: number; numbers: string[] } | null {
  const waiting = orders.filter((o) => o.status === OrderStatus.CONFIRMED);
  return waiting.length === 0 ? null : { count: waiting.length, numbers: waiting.slice(0, 3).map((o) => o.number) };
}

export function payablesSummary(balances: readonly SupplierBalance[]): { total: number; vendors: number; top: { name: string; balance: number }[] } {
  const owed = balances.filter((b) => b.balance > 0).sort((a, b) => b.balance - a.balance);
  return { total: sum(owed.map((b) => b.balance)), vendors: owed.length, top: owed.slice(0, 3).map((b) => ({ name: b.name, balance: b.balance })) };
}

const MONTHS = [__('Jan'), __('Feb'), __('Mar'), __('Apr'), __('May'), __('Jun'), __('Jul'), __('Aug'), __('Sep'), __('Oct'), __('Nov'), __('Dec')];

const two = (n: number): string => String(n).padStart(2, '0');

export interface MonthRange {
  key: string;
  label: string;
  from: string;
  to: string;
}

/** The month of `on` and the ones before it, oldest first. The last range stops at `on`. */
export function lastMonths(on: string, n: number): MonthRange[] {
  const [year, month] = on.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const first = new Date(Date.UTC(year, month - 1 - (n - 1 - i), 1));
    const key = `${first.getUTCFullYear()}-${two(first.getUTCMonth() + 1)}`;
    const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    return { key, label: MONTHS[first.getUTCMonth()], from: `${key}-01`, to: i === n - 1 ? on : `${key}-${two(lastDay)}` };
  });
}

/** An axis from zero up to a clean number at or above `max`, in four equal steps. */
export function niceScale(max: number): { max: number; ticks: number[] } {
  if (!(max > 0)) return { max: 4, ticks: [0, 1, 2, 3, 4] };
  const raw = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 4, 5, 10].map((n) => n * magnitude).find((n) => n >= raw) ?? 10 * magnitude;
  return { max: step * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * step) };
}

/** "1 invoice is" or "3 invoices are": the number followed by the wording that fits it. */
export const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
