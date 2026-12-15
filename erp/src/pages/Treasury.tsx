import { useMemo, useState } from 'react';
import { ArrowDownLeftIcon, ArrowUpRightIcon, BanknoteIcon, CreditCardIcon, LandmarkIcon, LinkIcon, WalletIcon, type LucideIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { Card, Money, PageHeader, Select, cx } from '../components/ui';
import { useI18n } from '../i18n';
import { sum, today, treasury } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import type { PaymentMethod } from '../types';

const ICONS: Record<string, LucideIcon> = { cash: BanknoteIcon, bank: LandmarkIcon, card: CreditCardIcon, online: LinkIcon, cheque: WalletIcon };

type Move = { id: string; date: string; ref: string; text: string; method: PaymentMethod; amount: number; to: [string, string?] };

/** Cash & bank accounts (one per payment method) and every money movement in one ledger. */
export function Treasury() {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const [account, setAccount] = useState<'' | PaymentMethod>('');
  const [month, setMonth] = useState(today().slice(0, 7));
  const accounts = useMemo(() => treasury(db), [db]);
  const total = sum(accounts, (a) => a.balance);

  const moves = useMemo<Move[]>(() => {
    const ins: Move[] = db.payments.map((p) => ({ id: p.id, date: p.date, ref: p.number, text: `${t('receipt')} · ${lk.customer.get(p.customerId)?.name || ''}`, method: p.method, amount: p.amount, to: ['payments', p.id] }));
    const outs: Move[] = db.expenses.map((e) => ({ id: e.id, date: e.date, ref: e.number, text: e.description, method: e.method, amount: -e.amount, to: ['expenses', e.id] }));
    return [...ins, ...outs].sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
  }, [db, lk, t]);

  // Running balance per account, computed over all history, then filtered for display.
  const withBalance = useMemo(() => {
    const run: Record<string, number> = { ...(db.settings.openingBalances || {}) };
    return moves.map((m) => {
      run[m.method] = (run[m.method] || 0) + m.amount;
      return { ...m, balance: run[m.method] };
    });
  }, [moves, db.settings.openingBalances]);

  const months = useMemo(() => [...new Set(moves.map((m) => m.date.slice(0, 7)))].sort().reverse(), [moves]);
  const shown = withBalance.filter((m) => (!account || m.method === account) && (!month || m.date.startsWith(month))).reverse();

  const columns: Column<(typeof shown)[number]>[] = [
    { key: 'd', header: t('date'), cell: (m) => <span className="text-xs">{date(m.date)}</span>, sort: (m) => m.date },
    { key: 'r', header: t('reference'), cell: (m) => <span className="text-xs font-semibold" dir="ltr">{m.ref}</span>, sort: (m) => m.ref },
    { key: 't', header: t('description'), cell: (m) => <span className="inline-flex items-center gap-2">{m.amount >= 0 ? <ArrowDownLeftIcon className="h-4 w-4 shrink-0 text-emerald-600" /> : <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-red-500" />}<span className="truncate">{m.text}</span></span>, sort: (m) => m.text, csv: (m) => m.text, className: 'max-w-[320px]' },
    { key: 'a', header: t('account'), cell: (m) => <span className="text-xs">{te('method', m.method)}</span>, sort: (m) => m.method, csv: (m) => te('method', m.method), hideSm: true },
    { key: 'in', header: t('inflow'), cell: (m) => (m.amount > 0 ? <Money value={m.amount} className="font-semibold text-emerald-600" /> : ''), sort: (m) => Math.max(0, m.amount), align: 'end' },
    { key: 'out', header: t('outflow'), cell: (m) => (m.amount < 0 ? <Money value={-m.amount} className="font-semibold text-red-600" /> : ''), sort: (m) => Math.max(0, -m.amount), align: 'end' },
    { key: 'b', header: t('running_balance'), cell: (m) => <Money value={m.balance} className="text-ink/60" />, sort: (m) => m.balance, align: 'end', hideSm: true }
  ];

  return (
    <>
      <PageHeader title={t('treasury')} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl bg-brand p-4 text-white shadow-brand sm:col-span-2 lg:col-span-1 xl:col-span-1">
          <div className="text-xs font-semibold text-white/75">{t('total_cash')}</div>
          <div className="mt-1 text-xl font-extrabold"><Money value={total} /></div>
          <div className="mt-0.5 text-[11px] text-white/70">{db.settings.currency}</div>
        </div>
        {accounts.map((a) => {
          const Icon = ICONS[a.method] || WalletIcon;
          return (
            <button
              key={a.method}
              type="button"
              onClick={() => setAccount((x) => (x === a.method ? '' : a.method))}
              className={cx('rounded-2xl border bg-surface p-4 text-start shadow-soft transition hover:-translate-y-0.5', account === a.method ? 'border-primary ring-2 ring-primary/20' : 'border-line/[0.07]')}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-ink/60"><Icon className="h-4 w-4 text-primary" />{te('method', a.method)}</div>
              <div className={cx('mt-1 text-lg font-extrabold', a.balance < 0 && 'text-red-600')}><Money value={a.balance} /></div>
              <div className="mt-1 flex gap-2 text-[11px] text-ink/45">
                <span className="text-emerald-600">+<Money value={a.inflow} /></span>
                <span className="text-red-500">−<Money value={a.outflow} /></span>
              </div>
            </button>
          );
        })}
      </div>
      <Card title={t('ledger')} padded={false}>
        <DataTable
          rows={shown}
          columns={columns}
          searchText={(m) => `${m.ref} ${m.text}`}
          onRowClick={(m) => navigate(m.to[0], m.to[1])}
          csvName={`ledger-${account || 'all'}-${month || 'all'}`}
          toolbar={
            <>
              <Select value={month} onChange={(e) => setMonth(e.target.value)} options={months.map((m) => ({ value: m, label: m }))} placeholder={t('all')} className="h-10 w-36" />
              <Select value={account} onChange={(e) => setAccount(e.target.value as PaymentMethod | '')} options={accounts.map((a) => ({ value: a.method, label: te('method', a.method) }))} placeholder={t('account')} className="h-10 w-40" />
            </>
          }
          compact
        />
      </Card>
    </>
  );
}
