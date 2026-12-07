import { CircleCheck, Package, TriangleAlert, Truck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { date, money } from '../../lib/format';
import { __ } from '../../lib/i18n';
import { route } from '../../lib/routes';
import type { AccountingSummary, PeriodLock, TrialBalance } from '../../modules/accounting/types';
import type { Product } from '../../modules/inventory/types';
import type { PurchaseOrder, SupplierBalance } from '../../modules/purchase/types';
import type { Invoice, ReceivablesAgingRow } from '../../modules/sales/types';
import { ColumnChart } from './ColumnChart';
import { agingSummary, awaitingReceipt, count, lowStockSummary, overdueSummary, payablesSummary, type AgingKey, type MonthRange } from './homeData';

/** How a card's data is doing. Each card loads on its own, so one failed request does not blank the page. */
export interface LoadState {
  loading: boolean;
  error: string | null;
  reload: () => void;
}

const LABEL = 'text-sm font-medium';
const FIGURE = 'mt-1.5 text-[28px] leading-[1.2] font-bold tracking-[-0.02em] [overflow-wrap:anywhere]';
const CARD_LINK = 'text-[13px] font-semibold whitespace-nowrap text-accent underline underline-offset-[3px] hover:text-accent-dark';

interface FrameProps {
  title: string;
  /** Sizing within the row, as flex classes. */
  size: string;
  state: LoadState;
  link?: { label: string; to: string };
  /** The one card on brand green; the rest sit on white. */
  hero?: boolean;
  titleClass?: string;
  children: () => ReactNode;
}

function Frame({ title, size, state, link, hero = false, titleClass, children }: FrameProps) {
  const block = hero ? 'rounded bg-white/15 motion-safe:animate-pulse' : 'skeleton';
  return (
    <section className={`flex min-w-0 flex-col rounded-card px-6 pt-[22px] pb-5 ${size} ${hero ? 'on-brand bg-brand text-white' : 'border border-gray-300 bg-white'}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={titleClass ?? `${LABEL} ${hero ? 'text-sidebar-muted' : 'text-gray-500'}`}>{title}</h2>
        {link && <Link to={link.to} className={CARD_LINK}>{link.label}</Link>}
      </div>
      {state.loading ? (
        <div className="mt-3 space-y-3" aria-busy="true" aria-label={__('Loading…')}>
          <div className={`h-8 w-48 max-w-full ${block}`} />
          <div className={`h-4 w-32 ${block}`} />
          <div className={`h-4 w-40 ${block}`} />
        </div>
      ) : state.error !== null ? (
        <div className="mt-3">
          <p className={hero ? 'text-sidebar-muted' : 'text-gray-500'}>{__('This did not load. Check your connection and try again.')}</p>
          <button type="button" className="btn-secondary mt-3" onClick={state.reload}>{__('Try again')}</button>
        </div>
      ) : (
        children()
      )}
    </section>
  );
}

const SMALL_CARD = 'flex-[1_1_280px]';

export function CashCard({ summary, state }: { summary: AccountingSummary | null; state: LoadState }) {
  return (
    <Frame title={__('Cash and bank')} size="flex-[1.4_1_340px]" state={state} hero>
      {() =>
        summary && (
          <>
            <p className="mt-1.5 text-3xl leading-[1.2] font-bold tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-[40px]">{money(summary.cash + summary.bank)}</p>
            <dl className="mt-auto pt-[18px] tabular-nums">
              {[
                { name: __('Cash (Kassa)'), amount: summary.cash },
                { name: __('Bank'), amount: summary.bank },
              ].map((line) => (
                <div key={line.name} className="flex justify-between gap-3 border-t border-white/[0.18] py-2.5">
                  <dt className="text-sidebar-muted">{line.name}</dt>
                  <dd className="font-semibold">{money(line.amount)}</dd>
                </div>
              ))}
            </dl>
          </>
        )
      }
    </Frame>
  );
}

const AGING_LOOK: Record<AgingKey, { fill: string; text: string }> = {
  notDue: { fill: 'bg-aging-0', text: 'text-gray-900' },
  d1: { fill: 'bg-aging-1', text: 'text-gray-900' },
  d31: { fill: 'bg-aging-2', text: 'text-white' },
  d61: { fill: 'bg-aging-3', text: 'text-white' },
  d90: { fill: 'bg-aging-4', text: 'text-white' },
};

/** A share is printed inside its segment only when the segment is wide enough to hold it. */
const MIN_LABELLED_SHARE = 9;

export function ReceivablesCard({ rows, state }: { rows: readonly ReceivablesAgingRow[]; state: LoadState }) {
  return (
    <Frame title={__('Customers owe us')} size={SMALL_CARD} state={state} link={{ label: __('Aging report'), to: route('sales.receivables-aging') }}>
      {() => {
        const aging = agingSummary(rows);
        return (
          <>
            <p className={FIGURE}>{money(aging.total)}</p>
            {aging.total === 0 ? (
              <p className="mt-1 text-gray-500">{__('No one owes anything right now.')}</p>
            ) : (
              <>
                <p className="mt-0.5 text-[13px] text-gray-500">
                  {aging.overdue > 0 ? (
                    <>
                      <span className="font-semibold text-red-600">{money(aging.overdue)}</span> {__('of it is overdue')}
                    </>
                  ) : (
                    __('Nothing is overdue.')
                  )}
                </p>
                <div
                  role="img"
                  aria-label={`${__('Receivables by age')}: ${aging.buckets.map((b) => `${b.share}% ${b.label}`).join(', ')}`}
                  className="mt-3.5 flex h-7 gap-0.5 text-xs font-semibold"
                >
                  {aging.buckets.map((b) => (
                    <div key={b.key} className={`flex min-w-0 basis-0 items-center overflow-hidden rounded px-2 ${AGING_LOOK[b.key].fill} ${AGING_LOOK[b.key].text}`} style={{ flexGrow: b.amount }}>
                      {b.share >= MIN_LABELLED_SHARE && `${b.share}%`}
                    </div>
                  ))}
                </div>
                <dl className="mt-3 text-[13px]">
                  {aging.buckets.map((b) => (
                    <div key={b.key} className="flex items-center gap-2 py-[3px]">
                      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${AGING_LOOK[b.key].fill}`} />
                      <dt className="flex-1">{b.label}</dt>
                      <dd className="font-medium tabular-nums">{money(b.amount)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {aging.credit > 0 && <p className="mt-2 text-[12.5px] text-gray-500">{__('Advances and overpayments')}: {money(aging.credit)}</p>}
          </>
        );
      }}
    </Frame>
  );
}

export function PayablesCard({ balances, state }: { balances: readonly SupplierBalance[]; state: LoadState }) {
  return (
    <Frame title={__('We owe vendors')} size={SMALL_CARD} state={state} link={{ label: __('Vendors'), to: route('purchase.vendors') }}>
      {() => {
        const owed = payablesSummary(balances);
        return (
          <>
            <p className={FIGURE}>{money(owed.total)}</p>
            {owed.vendors === 0 ? (
              <p className="mt-1 text-gray-500">{__('Nothing is owed to vendors.')}</p>
            ) : (
              <>
                <p className="mt-0.5 text-[13px] text-gray-500">{__('To')} {count(owed.vendors, __('vendor'), __('vendors'))}</p>
                <dl className="mt-auto pt-[18px] tabular-nums">
                  {owed.top.map((vendor) => (
                    <div key={vendor.name} className="flex justify-between gap-3 border-t border-gray-200 py-2.5">
                      <dt className="min-w-0 truncate">{vendor.name}</dt>
                      <dd className="font-semibold">{money(vendor.balance)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </>
        );
      }}
    </Frame>
  );
}

const CARD_TITLE = 'text-base font-bold tracking-[-0.01em]';

export function PerformanceCard({ months, summaries, state }: { months: readonly MonthRange[]; summaries: readonly AccountingSummary[] | null; state: LoadState }) {
  return (
    <Frame title={__('Revenue and expenses')} titleClass={CARD_TITLE} size="flex-[3_1_480px]" state={state} link={{ label: __('Profit and loss'), to: route('accounting.profit-loss') }}>
      {() => {
        if (summaries === null || summaries.length === 0) return null;
        const current = summaries[summaries.length - 1];
        const quiet = summaries.every((s) => s.revenue <= 0 && s.expenses <= 0);
        return (
          <>
            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px]">
              <p className="text-gray-500">{__('This month and the five before it')}</p>
              {!quiet && (
                <ul className="flex gap-4">
                  <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px] bg-chart-revenue" />{__('Revenue')}</li>
                  <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px] bg-chart-expenses" />{__('Expenses')}</li>
                </ul>
              )}
            </div>
            <dl className="mt-4 flex flex-wrap gap-x-9 gap-y-2">
              {[
                { name: __('Revenue this month'), amount: current.revenue },
                { name: __('Expenses this month'), amount: current.expenses },
                { name: __('Profit this month'), amount: current.profit },
              ].map((line) => (
                <div key={line.name}>
                  <dt className="text-[12.5px] text-gray-500">{line.name}</dt>
                  <dd className={`text-lg font-bold tracking-[-0.01em] ${line.amount < 0 ? 'text-red-600' : ''}`}>{money(line.amount)}</dd>
                </div>
              ))}
            </dl>
            {quiet ? (
              <p className="mt-6 text-gray-500">{__('No revenue or expenses were posted in the last 6 months.')}</p>
            ) : (
              <ColumnChart months={summaries.map((s, i) => ({ label: months[i].label, revenue: s.revenue, expenses: s.expenses }))} />
            )}
          </>
        );
      }}
    </Frame>
  );
}

type Tone = 'bad' | 'warn' | 'ok';

const TONE_LOOK: Record<Tone, string> = {
  bad: 'bg-bad-bg text-bad',
  warn: 'bg-warn-bg text-warn',
  ok: 'bg-ok-bg text-ok',
};

interface AttentionRow {
  key: string;
  tone: Tone;
  icon: ReactNode;
  title: string;
  detail: string;
  to: string;
}

/** The first few names, then how many were left out. */
const listed = (shown: readonly string[], total: number): string => (total > shown.length ? `${shown.join(', ')} ${__('and')} ${total - shown.length} ${__('more')}` : shown.join(', '));

interface AttentionData {
  invoices: readonly Invoice[];
  products: readonly Product[];
  orders: readonly PurchaseOrder[];
  trialBalance: TrialBalance | null;
  lock: PeriodLock | null;
  today: string;
}

function attentionRows({ invoices, products, orders, trialBalance, lock, today }: AttentionData): { problems: AttentionRow[]; books: AttentionRow | null } {
  const icon = 'h-[18px] w-[18px]';
  const problems: AttentionRow[] = [];

  const overdue = overdueSummary(invoices, today);
  if (overdue) {
    problems.push({
      key: 'overdue',
      tone: 'bad',
      icon: <TriangleAlert className={icon} aria-hidden="true" />,
      title: count(overdue.count, __('invoice is overdue'), __('invoices are overdue')),
      detail: `${money(overdue.amount)} ${__('past due. The oldest is')} ${count(overdue.oldestDays, __('day late.'), __('days late.'))}`,
      to: `${route('sales.invoices')}?filter=overdue`,
    });
  }

  const low = lowStockSummary(products);
  if (low) {
    problems.push({
      key: 'low',
      tone: 'warn',
      icon: <Package className={icon} aria-hidden="true" />,
      title: count(low.count, __('product is below minimum stock'), __('products are below minimum stock')),
      detail: listed(low.names, low.count),
      to: `${route('inventory.products')}?filter=low,active`,
    });
  }

  const waiting = awaitingReceipt(orders);
  if (waiting) {
    problems.push({
      key: 'waiting',
      tone: 'warn',
      icon: <Truck className={icon} aria-hidden="true" />,
      title: count(waiting.count, __('purchase order is waiting for receipt'), __('purchase orders are waiting for receipt')),
      detail: listed(waiting.numbers, waiting.count),
      to: `${route('purchase.orders')}?filter=confirmed`,
    });
  }

  if (trialBalance === null) return { problems, books: null };
  const difference = Math.abs(trialBalance.totalDebit - trialBalance.totalCredit);
  if (difference >= 0.005) {
    problems.push({
      key: 'unbalanced',
      tone: 'bad',
      icon: <TriangleAlert className={icon} aria-hidden="true" />,
      title: __('The books do not balance'),
      detail: `${__('Debits and credits differ by')} ${money(difference)}.`,
      to: route('accounting.trial-balance'),
    });
    return { problems, books: null };
  }
  return {
    problems,
    books: {
      key: 'balanced',
      tone: 'ok',
      icon: <CircleCheck className={icon} aria-hidden="true" />,
      title: __('The books are balanced'),
      detail: lock?.lockDate ? `${__('Periods are locked up to')} ${date(lock.lockDate)}.` : __('No period is locked yet.'),
      to: route('accounting.dashboard'),
    },
  };
}

export function AttentionCard({ data, state }: { data: AttentionData; state: LoadState }) {
  return (
    <Frame title={__('Needs attention')} titleClass={CARD_TITLE} size="flex-[2_1_320px]" state={state}>
      {() => {
        const { problems, books } = attentionRows(data);
        const rows = books ? [...problems, books] : problems;
        return (
          <>
            {problems.length === 0 && <p className="mt-2 mb-1 text-gray-500">{__('Nothing needs attention.')}</p>}
            <ul className="-mx-3 mt-2.5">
              {rows.map((row) => (
                <li key={row.key} className="border-t border-gray-200">
                  <Link to={row.to} className="flex items-start gap-3 rounded-lg px-3 py-3 -outline-offset-2 hover:bg-gray-50">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE_LOOK[row.tone]}`}>{row.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{row.title}</span>
                      <span className="block text-[13px] text-gray-500">{row.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        );
      }}
    </Frame>
  );
}
