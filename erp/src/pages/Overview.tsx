import { useMemo } from 'react';
import { BusIcon, CalendarClockIcon, HandCoinsIcon, PlusIcon, TargetIcon, TrendingUpIcon, TruckIcon, WalletIcon } from 'lucide-react';
import { GroupedBars } from '../components/Charts';
import { Badge, Button, Card, Money, PageHeader, Progress, Stat, StatusBadge } from '../components/ui';
import { useI18n } from '../i18n';
import { addDays, bookingTotals, customerStats, daysBetween, isActive, sum, supplierStats, toISODate, today, type MonthRow } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';

/** Last 12 months (oldest first), across a year boundary. */
function last12(db: ReturnType<typeof useStore>['db']) {
  const now = new Date();
  const rows: (MonthRow & { year: number })[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    rows.push({ year: d.getFullYear(), month: d.getMonth(), revenue: 0, cost: 0, gross: 0, opex: 0, net: 0, cashIn: 0, cashOut: 0 });
  }
  const find = (iso: string) => rows.find((r) => r.year === Number(iso.slice(0, 4)) && r.month === Number(iso.slice(5, 7)) - 1);
  for (const b of db.bookings) {
    if (!isActive(b)) continue;
    const r = find(b.date);
    if (!r) continue;
    const t = bookingTotals(db, b);
    r.revenue += t.net;
    r.cost += t.cost;
  }
  for (const e of db.expenses) {
    const r = find(e.date);
    if (!r) continue;
    r.cashOut += e.amount;
    if (e.category !== 'supplier') r.opex += e.amount;
  }
  for (const p of db.payments) {
    const r = find(p.date);
    if (r) r.cashIn += p.amount;
  }
  for (const r of rows) {
    r.gross = r.revenue - r.cost;
    r.net = r.gross - r.opex;
  }
  return rows;
}

export function Overview() {
  const { t, te, date, money, lang } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const now = today();

  const data = useMemo(() => {
    const months = last12(db);
    const cur = months[11];
    const receivables = sum(db.customers, (c) => Math.max(0, customerStats(db, c.id).balance));
    const payables = sum(db.suppliers, (s) => Math.max(0, supplierStats(db, s.id).balance));
    const upcoming = db.trips
      .filter((x) => x.startDate >= now && x.status !== 'cancelled' && x.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    const unpaid = db.bookings
      .filter((b) => isActive(b))
      .map((b) => ({ b, tot: bookingTotals(db, b) }))
      .filter((x) => x.tot.balance > 0.01)
      .sort((a, b) => (a.b.travelDate || '9999').localeCompare(b.b.travelDate || '9999'));
    const openLeads = db.leads.filter((l) => l.status !== 'won' && l.status !== 'lost');
    const followUps = openLeads.filter((l) => l.followUp && l.followUp <= addDays(now, 2)).sort((a, b) => a.followUp.localeCompare(b.followUp));
    const tasks = db.tasks.filter((x) => !x.done && x.due && x.due <= addDays(now, 3)).sort((a, b) => a.due.localeCompare(b.due));
    const passports = db.customers
      .filter((c) => c.passportExpiry && daysBetween(now, c.passportExpiry) < 180)
      .sort((a, b) => a.passportExpiry.localeCompare(b.passportExpiry));
    // Month-to-date vs. the same days of last month (a fair comparison mid-month).
    const d = new Date(now + 'T00:00:00');
    const prevStart = toISODate(new Date(d.getFullYear(), d.getMonth() - 1, 1));
    const prevEnd = toISODate(new Date(d.getFullYear(), d.getMonth() - 1, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth(), 0).getDate())));
    const range = (from: string, to: string) => {
      const bs = db.bookings.filter((b) => isActive(b) && b.date >= from && b.date <= to).map((b) => bookingTotals(db, b));
      return { revenue: sum(bs, (x) => x.net), gross: sum(bs, (x) => x.profit), cashIn: sum(db.payments.filter((p) => p.date >= from && p.date <= to), (p) => p.amount) };
    };
    const prevSame = range(prevStart, prevEnd);
    return { months, cur, prev: prevSame, receivables, payables, upcoming, unpaid, openLeads, followUps, tasks, passports };
  }, [db, now]);

  const change = (a: number, b: number) => {
    if (!b) return null;
    const p = Math.round(((a - b) / Math.abs(b)) * 100);
    return <span className={p >= 0 ? 'text-emerald-600' : 'text-red-600'} dir="ltr">{p >= 0 ? '▲' : '▼'} {Math.abs(p)}% <span className="text-ink/40">{t('vs_same_days')}</span></span>;
  };

  return (
    <>
      <PageHeader
        title={t('hello')}
        subtitle={new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
        actions={
          <>
            <Button icon={PlusIcon} onClick={() => navigate('leads')}>{t('new_lead')}</Button>
            <Button variant="primary" icon={PlusIcon} onClick={() => navigate('bookings', 'new')}>{t('new_booking')}</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('kpi_revenue_month')} value={<Money value={data.cur.revenue} />} sub={change(data.cur.revenue, data.prev.revenue)} icon={TrendingUpIcon} tone="violet" onClick={() => navigate('reports')} />
        <Stat label={t('kpi_profit_month')} value={<Money value={data.cur.gross} />} sub={change(data.cur.gross, data.prev.gross)} icon={HandCoinsIcon} tone="green" onClick={() => navigate('reports')} />
        <Stat label={t('kpi_receivables')} value={<Money value={data.receivables} />} sub={`${data.unpaid.length} ${t('bookings')}`} icon={WalletIcon} tone="amber" onClick={() => navigate('bookings')} />
        <Stat label={t('kpi_payables')} value={<Money value={data.payables} />} icon={TruckIcon} tone="red" onClick={() => navigate('suppliers')} />
        <Stat label={t('kpi_cash_month')} value={<Money value={data.cur.cashIn} />} sub={change(data.cur.cashIn, data.prev.cashIn)} icon={WalletIcon} tone="blue" onClick={() => navigate('payments')} />
        <Stat label={t('kpi_open_leads')} value={data.openLeads.length} sub={<Money value={sum(data.openLeads, (l) => l.budget)} />} icon={TargetIcon} tone="violet" onClick={() => navigate('leads')} />
        <Stat label={t('kpi_upcoming_trips')} value={data.upcoming.length} icon={BusIcon} tone="blue" onClick={() => navigate('trips')} />
        <Stat label={t('due_tasks')} value={data.tasks.length} icon={CalendarClockIcon} tone={data.tasks.some((x) => x.due < now) ? 'red' : 'gray'} onClick={() => navigate('tasks')} />
      </div>

      <Card title={t('chart_12m')} className="mb-5">
        <GroupedBars
          labels={data.months.map((r) => te('month', r.month))}
          series={[
            { key: 'r', label: t('legend_revenue'), color: 'var(--series-1)', values: data.months.map((r) => r.revenue) },
            { key: 'c', label: t('legend_cost'), color: 'var(--series-2)', values: data.months.map((r) => r.cost) },
            { key: 'o', label: t('legend_opex'), color: 'var(--series-3)', values: data.months.map((r) => r.opex) }
          ]}
          format={(n) => (Math.abs(n) >= 1000 ? `${money(n / 1000)}k` : money(n))}
        />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={t('upcoming_departures')} action={<Button size="sm" variant="ghost" onClick={() => navigate('trips')}>{t('see_all')}</Button>}>
          {data.upcoming.length ? (
            <ul className="space-y-3">
              {data.upcoming.slice(0, 5).map((x) => {
                const seats = sum(db.bookings.filter((b) => b.tripId === x.id && b.status !== 'cancelled'), (b) => b.travelers);
                return (
                  <li key={x.id}>
                    <button type="button" className="w-full text-start" onClick={() => navigate('trips', x.id)}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-semibold">{x.title}</span>
                        <span className="shrink-0 text-xs text-ink/55">{date(x.startDate)} · {t('in_days', { n: daysBetween(now, x.startDate) })}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Progress value={x.capacity ? seats / x.capacity : 0} />
                        <span className="shrink-0 text-xs font-bold tabular">{seats}/{x.capacity}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-sm text-ink/45">{t('empty')}</p>}
        </Card>

        <Card title={t('unpaid_bookings')} action={<Button size="sm" variant="ghost" onClick={() => navigate('bookings')}>{t('see_all')}</Button>} padded={false}>
          {data.unpaid.length ? (
            <ul className="divide-y divide-line/[0.05]">
              {data.unpaid.slice(0, 6).map(({ b, tot }) => {
                const soon = b.travelDate && daysBetween(now, b.travelDate) <= 7;
                return (
                  <li key={b.id}>
                    <button type="button" className="flex w-full items-center justify-between gap-3 px-5 py-2.5 text-start text-sm hover:bg-muted/50" onClick={() => navigate('bookings', b.id)}>
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{lk.customer.get(b.customerId)?.name}</div>
                        <div className="text-xs text-ink/50"><span dir="ltr">{b.number}</span> · {t('travel_date')}: {date(b.travelDate)} {soon && <Badge tone="red">{t('in_days', { n: Math.max(0, daysBetween(now, b.travelDate)) })}</Badge>}</div>
                      </div>
                      <Money value={tot.balance} className="font-bold text-amber-600" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="px-5 py-6 text-sm text-ink/45">{t('empty')}</p>}
        </Card>

        <Card title={t('leads_followup')} action={<Button size="sm" variant="ghost" onClick={() => navigate('leads')}>{t('see_all')}</Button>} padded={false}>
          {data.followUps.length ? (
            <ul className="divide-y divide-line/[0.05]">
              {data.followUps.slice(0, 6).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{l.name}</div>
                    <div className="text-xs text-ink/50">{te('service_cat', l.interest)} · {l.destination} · <span dir="ltr">{l.phone}</span></div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge group="lead_status" value={l.status} />
                    <Badge tone={l.followUp < now ? 'red' : l.followUp === now ? 'amber' : 'gray'}>{l.followUp === now ? t('today') : date(l.followUp)}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="px-5 py-6 text-sm text-ink/45">{t('empty')}</p>}
        </Card>

        <Card title={t('due_tasks')} action={<Button size="sm" variant="ghost" onClick={() => navigate('tasks')}>{t('see_all')}</Button>} padded={false}>
          {data.tasks.length ? (
            <ul className="divide-y divide-line/[0.05]">
              {data.tasks.slice(0, 6).map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{x.title}</div>
                    <div className="text-xs text-ink/50">{lk.employee.get(x.assigneeId)?.name || '—'}</div>
                  </div>
                  <Badge tone={x.due < now ? 'red' : x.due === now ? 'amber' : 'gray'}>{x.due < now ? t('overdue') : x.due === now ? t('today') : date(x.due)}</Badge>
                </li>
              ))}
            </ul>
          ) : <p className="px-5 py-6 text-sm text-ink/45">{t('empty')}</p>}
        </Card>

        {data.passports.length > 0 && (
          <Card title={t('passport_expiring')} padded={false} className="lg:col-span-2">
            <ul className="grid divide-y divide-line/[0.05] sm:grid-cols-2 sm:divide-y-0">
              {data.passports.slice(0, 8).map((c) => {
                const d = daysBetween(now, c.passportExpiry);
                return (
                  <li key={c.id}>
                    <button type="button" className="flex w-full items-center justify-between gap-3 px-5 py-2.5 text-start text-sm hover:bg-muted/50" onClick={() => navigate('customers', c.id)}>
                      <span className="truncate font-semibold">{c.name}</span>
                      <Badge tone={d < 0 ? 'red' : 'amber'}>{d < 0 ? t('overdue') : t('days_left', { n: d })}</Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
