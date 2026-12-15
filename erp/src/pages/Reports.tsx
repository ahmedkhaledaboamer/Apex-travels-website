import { useMemo, useState, type ReactNode } from 'react';
import { AlarmClockIcon, DownloadIcon, PrinterIcon, ScaleIcon, WalletIcon } from 'lucide-react';
import { BarList, GroupedBars } from '../components/Charts';
import { Badge, Button, Card, Money, PageHeader, Segmented, Select, Stat, StatusBadge, cx } from '../components/ui';
import { useI18n, type Key } from '../i18n';
import { AGING_BUCKETS, bookingTotals, isActive, openInvoices, sum, yearReport, type MonthRow } from '../lib/calc';
import { downloadCsv } from '../lib/files';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { EXPENSE_CATEGORIES, SOURCES } from '../types';

/* ------------------------------------------------------------------ shared */

function useYear() {
  const { db } = useStore();
  const years = useMemo(() => {
    const ys = new Set<number>([new Date().getFullYear()]);
    for (const b of db.bookings) ys.add(Number(b.date.slice(0, 4)));
    for (const e of db.expenses) ys.add(Number(e.date.slice(0, 4)));
    return [...ys].filter(Boolean).sort((a, b) => b - a);
  }, [db]);
  const [year, setYear] = useState(years[0]);
  const picker = <Select value={String(year)} onChange={(e) => setYear(Number(e.target.value))} options={years.map((y) => ({ value: String(y), label: String(y) }))} className="h-10 w-28" />;
  return { year, picker };
}

const kfmt = (money: (n: number) => string) => (n: number) => (Math.abs(n) >= 1000 ? `${money(n / 1000)}k` : money(n));
const AGING_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444', '#b91c1c'];

export function SimpleTable({ head, rows, foot }: { head: ReactNode[]; rows: ReactNode[][]; foot?: ReactNode[] }) {
  const { t } = useI18n();
  if (!rows.length) return <p className="px-5 py-8 text-center text-sm text-ink/45">{t('empty')}</p>;
  return (
    <div className="overflow-x-auto thin-scroll">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line/[0.06] text-xs text-ink/50">
            {head.map((h, i) => <th key={i} className={cx('whitespace-nowrap px-4 py-2.5 font-semibold', i === 0 ? 'text-start' : 'text-end')}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/[0.05] last:border-0">
              {r.map((c, j) => <td key={j} className={cx('px-4 py-2.5', j === 0 ? 'text-start' : 'text-end tabular')}>{c}</td>)}
            </tr>
          ))}
        </tbody>
        {foot && (
          <tfoot>
            <tr className="border-t border-line/10 font-bold">
              {foot.map((c, j) => <td key={j} className={cx('px-4 py-2.5', j === 0 ? 'text-start' : 'text-end')}>{c}</td>)}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ profit & loss / cash flow */

export function ProfitLoss() {
  const { t, te, money } = useI18n();
  const { db } = useStore();
  const { year, picker } = useYear();
  const [view, setView] = useState<'pl' | 'cash'>('pl');
  const rows = useMemo(() => yearReport(db, year), [db, year]);
  const total = (k: keyof MonthRow) => sum(rows, (r) => r[k] as number);
  const monthLabel = (m: number) => te('month', m);
  const byExpense = EXPENSE_CATEGORIES.filter((c) => c !== 'supplier')
    .map((c) => ({ label: te('expense_cat', c), value: sum(db.expenses.filter((e) => e.category === c && e.date.startsWith(String(year))), (e) => e.amount) }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);

  const lines: { key: keyof MonthRow; label: Key; strong?: boolean; signed?: boolean }[] =
    view === 'pl'
      ? [
          { key: 'revenue', label: 'revenue' },
          { key: 'cost', label: 'direct_cost' },
          { key: 'gross', label: 'gross_profit', strong: true, signed: true },
          { key: 'opex', label: 'opex' },
          { key: 'net', label: 'net_profit', strong: true, signed: true }
        ]
      : [
          { key: 'cashIn', label: 'cash_in' },
          { key: 'cashOut', label: 'cash_out' }
        ];

  const exportCsv = () => {
    const header = [t('month'), ...rows.map((r) => monthLabel(r.month)), t('total')];
    const data = lines.map((l) => [t(l.label), ...rows.map((r) => Math.round(r[l.key] as number)), Math.round(total(l.key))]);
    if (view === 'cash') data.push([t('net_cash'), ...rows.map((r) => Math.round(r.cashIn - r.cashOut)), Math.round(total('cashIn') - total('cashOut'))]);
    downloadCsv(`${view === 'pl' ? 'profit-loss' : 'cash-flow'}-${year}`, [header, ...data]);
  };

  const margin = total('revenue') ? total('net') / total('revenue') : 0;

  return (
    <>
      <PageHeader
        title={t('rep_pl')}
        actions={<>{picker}<Button icon={DownloadIcon} onClick={exportCsv}>{t('export_csv')}</Button><Button icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button></>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('revenue')} value={<Money value={total('revenue')} />} tone="blue" />
        <Stat label={t('gross_profit')} value={<Money value={total('gross')} />} sub={total('revenue') ? `${Math.round((total('gross') / total('revenue')) * 100)}%` : undefined} tone="green" />
        <Stat label={t('opex')} value={<Money value={total('opex')} />} tone="amber" />
        <Stat label={t('net_profit')} value={<Money value={total('net')} signed />} sub={`${Math.round(margin * 100)}%`} tone={total('net') >= 0 ? 'green' : 'red'} />
      </div>
      <div className="print-area space-y-5">
        <Card
          title={`${view === 'pl' ? t('pl_title') : t('cash_title')} · ${year}`}
          action={<div className="no-print"><Segmented value={view} onChange={setView} options={[{ value: 'pl', label: t('pl_title') }, { value: 'cash', label: t('cash_title') }]} /></div>}
        >
          <div className="mb-6 no-print">
            <GroupedBars
              labels={rows.map((r) => monthLabel(r.month))}
              series={
                view === 'pl'
                  ? [
                      { key: 'r', label: t('legend_revenue'), color: 'var(--series-1)', values: rows.map((r) => r.revenue) },
                      { key: 'c', label: t('legend_cost'), color: 'var(--series-2)', values: rows.map((r) => r.cost) },
                      { key: 'o', label: t('legend_opex'), color: 'var(--series-3)', values: rows.map((r) => r.opex) }
                    ]
                  : [
                      { key: 'i', label: t('cash_in'), color: 'var(--series-1)', values: rows.map((r) => r.cashIn) },
                      { key: 'o', label: t('cash_out'), color: 'var(--series-2)', values: rows.map((r) => r.cashOut) }
                    ]
              }
              format={kfmt(money)}
            />
          </div>
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full min-w-[900px] text-xs">
              <thead>
                <tr className="border-b border-line/10 text-ink/50">
                  <th className="py-2 pe-3 text-start font-semibold">{db.settings.currency}</th>
                  {rows.map((r) => <th key={r.month} className="px-1.5 py-2 text-end font-semibold">{monthLabel(r.month)}</th>)}
                  <th className="py-2 ps-3 text-end font-bold text-ink">{t('total')}</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.key} className={cx('border-b border-line/[0.05]', l.strong && 'bg-muted/60 font-bold')}>
                    <td className="py-2 pe-3 font-semibold">{t(l.label)}</td>
                    {rows.map((r) => <td key={r.month} className="px-1.5 py-2 text-end"><Money value={r[l.key] as number} signed={l.signed} /></td>)}
                    <td className="py-2 ps-3 text-end font-bold"><Money value={total(l.key)} signed={l.signed} /></td>
                  </tr>
                ))}
                {view === 'cash' && (
                  <tr className="bg-muted/60 font-bold">
                    <td className="py-2 pe-3">{t('net_cash')}</td>
                    {rows.map((r) => <td key={r.month} className="px-1.5 py-2 text-end"><Money value={r.cashIn - r.cashOut} signed /></td>)}
                    <td className="py-2 ps-3 text-end"><Money value={total('cashIn') - total('cashOut')} signed /></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink/45">{t('report_note')}</p>
        </Card>
        <Card title={`${t('expenses_by_category')} · ${year}`}>
          <BarList items={byExpense} format={(n) => money(n)} color="var(--series-2)" />
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ sales analysis */

export function SalesAnalysis() {
  const { t, te, money } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const { year, picker } = useYear();
  const active = useMemo(
    () => db.bookings.filter((b) => isActive(b) && b.date.startsWith(String(year))).map((b) => ({ b, tot: bookingTotals(db, b) })),
    [db, year]
  );

  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const { b, tot } of active) {
      const ratio = tot.subtotal ? tot.net / tot.subtotal : 0; // spread the discount over the items
      for (const l of b.lines) {
        const cat = l.serviceId.startsWith('trip:') ? 'trip' : lk.service.get(l.serviceId)?.category || 'other';
        m.set(cat, (m.get(cat) || 0) + l.qty * l.unitPrice * ratio);
      }
    }
    return [...m].map(([k, v]) => ({ label: te('service_cat', k), value: v })).sort((a, b) => b.value - a.value);
  }, [active, lk, te]);

  const byAgent = db.employees
    .map((e) => {
      const own = active.filter((x) => x.b.assigneeId === e.id);
      const profit = sum(own, (x) => x.tot.profit);
      return { e, count: own.length, sales: sum(own, (x) => x.tot.net), profit, commission: (profit * e.commissionRate) / 100 };
    })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.sales - a.sales);

  const bySource = SOURCES.map((s) => {
    const leads = db.leads.filter((l) => l.source === s && l.createdAt.startsWith(String(year)));
    const custs = new Set(db.customers.filter((c) => c.source === s).map((c) => c.id));
    return { s, leads: leads.length, won: leads.filter((l) => l.status === 'won').length, sales: sum(active.filter((x) => custs.has(x.b.customerId)), (x) => x.tot.net) };
  })
    .filter((x) => x.leads > 0 || x.sales > 0)
    .sort((a, b) => b.sales - a.sales);

  const topCustomers = useMemo(() => {
    const m = new Map<string, { sales: number; count: number }>();
    for (const { b, tot } of active) {
      const v = m.get(b.customerId) || { sales: 0, count: 0 };
      v.sales += tot.net;
      v.count += 1;
      m.set(b.customerId, v);
    }
    return [...m].sort((a, b) => b[1].sales - a[1].sales).slice(0, 10);
  }, [active]);

  const byTrip = db.trips
    .map((x) => {
      const own = active.filter((a) => a.b.tripId === x.id);
      return { x, pax: sum(own, (a) => a.b.travelers), sales: sum(own, (a) => a.tot.net), profit: sum(own, (a) => a.tot.profit) };
    })
    .filter((r) => r.sales > 0)
    .sort((a, b) => b.sales - a.sales);

  const total = sum(active, (x) => x.tot.net);

  return (
    <>
      <PageHeader title={t('rep_sales')} actions={<>{picker}<Button icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button></>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('revenue')} value={<Money value={total} />} tone="blue" />
        <Stat label={t('bookings')} value={active.length} tone="violet" />
        <Stat label={t('profit')} value={<Money value={sum(active, (x) => x.tot.profit)} />} tone="green" />
        <Stat label={`${t('grand_total')} / ${t('booking')}`} value={<Money value={active.length ? total / active.length : 0} />} tone="gray" />
      </div>
      <div className="print-area space-y-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title={`${t('sales_by_category')} · ${year}`}>
            <BarList items={byCategory} format={(n) => money(n)} />
          </Card>
          <Card title={`${t('top_customers')} · ${year}`} padded={false}>
            <SimpleTable
              head={[t('customer'), t('bookings_count'), t('revenue')]}
              rows={topCustomers.map(([id, v]) => [
                <button key="n" type="button" className="font-semibold hover:text-primary-dark" onClick={() => navigate('customers', id)}>{lk.customer.get(id)?.name}</button>,
                v.count,
                <Money key="s" value={v.sales} />
              ])}
            />
          </Card>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title={`${t('sales_by_agent')} · ${year}`} padded={false}>
            <SimpleTable
              head={[t('name'), t('bookings_count'), t('revenue'), t('profit'), t('commission')]}
              rows={byAgent.map((x) => [x.e.name, x.count, <Money key="s" value={x.sales} />, <Money key="p" value={x.profit} signed />, <Money key="c" value={x.commission} />])}
            />
          </Card>
          <Card title={`${t('leads_by_source')} · ${year}`} padded={false}>
            <SimpleTable
              head={[t('source'), t('leads'), t('won'), t('conversion'), t('revenue')]}
              rows={bySource.map((x) => [te('source', x.s), x.leads, x.won, x.leads ? `${Math.round((x.won / x.leads) * 100)}%` : '—', <Money key="s" value={x.sales} />])}
            />
          </Card>
        </div>
        <Card title={`${t('sales_by_trip')} · ${year}`} padded={false}>
          <SimpleTable
            head={[t('trip'), t('travelers'), t('revenue'), t('profit')]}
            rows={byTrip.map((r) => [
              <button key="n" type="button" className="font-semibold hover:text-primary-dark" onClick={() => navigate('trips', r.x.id)}>{r.x.code} · {r.x.title}</button>,
              r.pax,
              <Money key="s" value={r.sales} />,
              <Money key="p" value={r.profit} signed />
            ])}
          />
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ receivables aging */

export function AgingReport() {
  const { t, te, date, money } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const [view, setView] = useState<'customers' | 'invoices'>('customers');
  const invoices = useMemo(() => openInvoices(db), [db]);

  const byBucket = AGING_BUCKETS.map((k) => ({ k, value: sum(invoices.filter((i) => i.bucket === k), (i) => i.tot.balance) }));
  const total = sum(invoices, (i) => i.tot.balance);
  const overdue = sum(invoices.filter((i) => i.overdue > 0), (i) => i.tot.balance);

  const perCustomer = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    for (const i of invoices) {
      const row = m.get(i.b.customerId) || Object.fromEntries(AGING_BUCKETS.map((k) => [k, 0]));
      row[i.bucket] += i.tot.balance;
      m.set(i.b.customerId, row);
    }
    return [...m].map(([id, row]) => ({ id, row, total: AGING_BUCKETS.reduce((a, k) => a + row[k], 0) })).sort((a, b) => b.total - a.total);
  }, [invoices]);

  const exportCsv = () =>
    downloadCsv('receivables-aging', [
      [t('customer'), ...AGING_BUCKETS.map((k) => te('aging', k)), t('total')],
      ...perCustomer.map((c) => [lk.customer.get(c.id)?.name || '', ...AGING_BUCKETS.map((k) => Math.round(c.row[k])), Math.round(c.total)])
    ]);

  return (
    <>
      <PageHeader
        title={t('rep_aging')}
        subtitle={`${t('payment_terms')}: ${db.settings.paymentTermsDays}`}
        actions={<><Button icon={DownloadIcon} onClick={exportCsv}>{t('export_csv')}</Button><Button icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button></>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('outstanding')} value={<Money value={total} />} icon={WalletIcon} tone="blue" />
        <Stat label={t('overdue_amount')} value={<Money value={overdue} className="text-red-600" />} sub={total ? `${Math.round((overdue / total) * 100)}%` : undefined} icon={AlarmClockIcon} tone="red" />
        <Stat label={t('invoices')} value={invoices.length} tone="violet" />
        <Stat label={t('customers')} value={perCustomer.length} tone="gray" />
      </div>

      <div className="print-area space-y-5">
        <Card>
          <div className="flex h-3 overflow-hidden rounded-full bg-ink/[0.06]">
            {byBucket.map((b, i) =>
              b.value > 0 ? (
                <div key={b.k} title={`${te('aging', b.k)}: ${money(b.value)}`} style={{ width: `${(b.value / (total || 1)) * 100}%`, background: AGING_COLORS[i] }} className="h-full border-e-2 border-surface last:border-e-0" />
              ) : null
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {byBucket.map((b, i) => (
              <div key={b.k} className="rounded-xl bg-muted px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink/55">
                  <span className="h-2 w-2 rounded-full" style={{ background: AGING_COLORS[i] }} />
                  {te('aging', b.k)}
                </div>
                <div className="mt-1 font-extrabold"><Money value={b.value} /></div>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title={view === 'customers' ? t('customers') : t('invoices')}
          padded={false}
          action={<div className="no-print"><Segmented value={view} onChange={setView} options={[{ value: 'customers', label: t('customers') }, { value: 'invoices', label: t('invoices') }]} /></div>}
        >
          {view === 'customers' ? (
            <SimpleTable
              head={[t('customer'), ...AGING_BUCKETS.map((k) => te('aging', k)), t('total')]}
              rows={perCustomer.map((c) => [
                <button key="n" type="button" className="font-semibold hover:text-primary-dark" onClick={() => navigate('customers', c.id)}>{lk.customer.get(c.id)?.name}</button>,
                ...AGING_BUCKETS.map((k) => (c.row[k] ? <Money key={k} value={c.row[k]} className={k === 'current' ? '' : 'text-red-600'} /> : <span key={k} className="text-ink/25">—</span>)),
                <Money key="t" value={c.total} className="font-bold" />
              ])}
              foot={[t('total'), ...byBucket.map((b) => <Money key={b.k} value={b.value} />), <Money key="t" value={total} />]}
            />
          ) : (
            <SimpleTable
              head={[t('booking_no'), t('customer'), t('date'), t('due_date'), t('days_overdue'), t('status'), t('balance')]}
              rows={[...invoices].sort((a, b) => b.overdue - a.overdue).map((i) => [
                <button key="n" type="button" dir="ltr" className="font-bold text-primary-dark" onClick={() => navigate('bookings', i.b.id)}>{i.b.number}</button>,
                lk.customer.get(i.b.customerId)?.name,
                date(i.b.date),
                date(i.due),
                i.overdue > 0 ? i.overdue : '—',
                <StatusBadge key="s" group="aging" value={i.bucket} />,
                <Money key="b" value={i.tot.balance} className="font-semibold" />
              ])}
            />
          )}
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ VAT */

export function VatReport() {
  const { t, money } = useI18n();
  const { db } = useStore();
  const { year, picker } = useYear();
  const quarters = [0, 1, 2, 3].map((q) => {
    const bs = db.bookings.filter((b) => isActive(b) && b.date.startsWith(String(year)) && Math.floor((Number(b.date.slice(5, 7)) - 1) / 3) === q);
    const withVat = bs.filter((b) => b.vat).map((b) => bookingTotals(db, b));
    const noVat = bs.filter((b) => !b.vat).map((b) => bookingTotals(db, b));
    return { q, taxable: sum(withVat, (x) => x.net), vat: sum(withVat, (x) => x.vat), zero: sum(noVat, (x) => x.net), count: bs.length };
  });
  const tot = (k: 'taxable' | 'vat' | 'zero') => sum(quarters, (q) => q[k]);
  const exportCsv = () =>
    downloadCsv(`vat-${year}`, [
      [t('quarter'), t('bookings'), t('taxable_sales'), t('vat_output'), t('zero_rated')],
      ...quarters.map((q) => [`Q${q.q + 1}`, q.count, Math.round(q.taxable * 100) / 100, Math.round(q.vat * 100) / 100, Math.round(q.zero * 100) / 100])
    ]);

  return (
    <>
      <PageHeader
        title={t('rep_vat')}
        subtitle={`${t('trn')}: ${db.settings.trn || '—'} · ${t('vat_rate')}: ${db.settings.vatRate}%`}
        actions={<>{picker}<Button icon={DownloadIcon} onClick={exportCsv}>{t('export_csv')}</Button><Button icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button></>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t('taxable_sales')} value={<Money value={tot('taxable')} />} tone="blue" />
        <Stat label={t('vat_output')} value={<Money value={tot('vat')} />} icon={ScaleIcon} tone="violet" />
        <Stat label={t('zero_rated')} value={<Money value={tot('zero')} />} tone="gray" />
      </div>
      <div className="print-area space-y-5">
        <Card title={`${t('rep_vat')} · ${year}`} padded={false}>
          <SimpleTable
            head={[t('quarter'), t('bookings'), t('taxable_sales'), t('vat_output'), t('zero_rated')]}
            rows={quarters.map((q) => [<Badge key="q" tone="violet">Q{q.q + 1} · {year}</Badge>, q.count, <Money key="a" value={q.taxable} />, <Money key="b" value={q.vat} className="font-bold" />, <Money key="c" value={q.zero} />])}
            foot={[t('total'), sum(quarters, (q) => q.count), money(tot('taxable')), money(tot('vat')), money(tot('zero'))]}
          />
        </Card>
        <p className="text-xs text-ink/45">{t('vat_note')}</p>
      </div>
    </>
  );
}
