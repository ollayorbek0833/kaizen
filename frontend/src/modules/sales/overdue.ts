import { today } from '../../lib/format';
import { __ } from '../../lib/i18n';
import type { Invoice } from './types';

const DAY = 86_400_000;

const utc = (iso: string): number => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Whole days from a due date to `on` (both yyyy-mm-dd); zero while it is not late. */
export const daysLate = (dueDate: string, on: string): number => Math.max(0, Math.round((utc(on) - utc(dueDate)) / DAY));

/** "1 day late" or "34 days late", for the badge on an overdue invoice. */
export const lateLabel = (invoice: Invoice): string => {
  const days = daysLate(invoice.dueDate, today());
  return `${days} ${days === 1 ? __('day late') : __('days late')}`;
};

/** Due today is not overdue yet, the same rule as the receivables aging report. */
export const isOverdue = (invoice: Invoice): boolean => invoice.outstanding > 0 && invoice.dueDate < today();
