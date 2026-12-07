import { Plus } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { longDate, today } from '../../lib/format';
import { __ } from '../../lib/i18n';
import { route } from '../../lib/routes';
import { useLoad } from '../../lib/useLoad';
import { accountingApi } from '../../modules/accounting/api';
import type { AccountingSummary } from '../../modules/accounting/types';
import { inventoryApi } from '../../modules/inventory/api';
import { purchaseApi } from '../../modules/purchase/api';
import { salesApi } from '../../modules/sales/api';
import { AttentionCard, CashCard, PayablesCard, PerformanceCard, ReceivablesCard, type LoadState } from './cards';
import { lastMonths } from './homeData';

const MONTHS_SHOWN = 6;

/** Several requests feed one card: it is loading while any is, and failed if any did. */
const together = (...loads: readonly LoadState[]): LoadState => ({
  loading: loads.some((l) => l.loading),
  error: loads.find((l) => l.error !== null)?.error ?? null,
  reload: () => loads.filter((l) => l.error !== null).forEach((l) => l.reload()),
});

/** The first screen after signing in: where the money is, who owes whom, how the month is going and what is waiting. */
export function HomePage() {
  const day = today();
  const months = useMemo(() => lastMonths(day, MONTHS_SHOWN), [day]);
  // One summary per month. The latest also carries today's cash and bank balances.
  const loadSummaries = useCallback(() => Promise.all(months.map((m) => accountingApi.summary(m.from, m.to))), [months]);
  const summaries = useLoad<AccountingSummary[] | null>(loadSummaries, null);

  const aging = useLoad(salesApi.receivablesAging, []);
  const balances = useLoad(purchaseApi.supplierBalances, []);
  const invoices = useLoad(salesApi.invoices, []);
  const products = useLoad(inventoryApi.products, []);
  const orders = useLoad(purchaseApi.orders, []);
  const trialBalance = useLoad(accountingApi.trialBalance, null);
  const lock = useLoad(accountingApi.periodLock, null);

  const current = summaries.data ? summaries.data[summaries.data.length - 1] : null;

  return (
    <div className="max-w-[1400px] px-4 pt-6 pb-10 lg:px-9 lg:pt-7">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{__('Home')}</h1>
          <p className="mt-1 text-gray-500">{longDate(day)}</p>
        </div>
        <Link to={route('sales.invoices.new')} className="btn">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {__('New invoice')}
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap gap-4">
        <CashCard summary={current} state={summaries} />
        <ReceivablesCard rows={aging.data} state={aging} />
        <PayablesCard balances={balances.data} state={balances} />
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <PerformanceCard months={months} summaries={summaries.data} state={summaries} />
        <AttentionCard
          data={{ invoices: invoices.data, products: products.data, orders: orders.data, trialBalance: trialBalance.data, lock: lock.data, today: day }}
          state={together(invoices, products, orders, trialBalance, lock)}
        />
      </div>
    </div>
  );
}
