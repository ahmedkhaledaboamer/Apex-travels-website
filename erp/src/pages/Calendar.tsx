import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button, Card, IconButton, PageHeader, cx } from '../components/ui';
import { useI18n, type Key } from '../i18n';
import { addDays, toISODate, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';

type Kind = 'departure' | 'return' | 'travel' | 'flight' | 'visa' | 'task' | 'followup' | 'leave';
type Ev = { id: string; date: string; kind: Kind; title: string; to: [string, string?] };

const KINDS: { k: Kind; label: Key; dot: string; chip: string }[] = [
  { k: 'departure', label: 'cal_departure', dot: 'bg-[#7B2FF2]', chip: 'bg-primary-soft text-primary-dark' },
  { k: 'return', label: 'cal_return', dot: 'bg-[#A43BF5]/60', chip: 'bg-primary-soft/60 text-primary-dark' },
  { k: 'travel', label: 'cal_travel', dot: 'bg-sky-500', chip: 'bg-sky-500/10 text-sky-700' },
  { k: 'flight', label: 'cal_flight', dot: 'bg-blue-600', chip: 'bg-blue-600/10 text-blue-700' },
  { k: 'visa', label: 'cal_visa', dot: 'bg-amber-500', chip: 'bg-amber-500/15 text-amber-700' },
  { k: 'task', label: 'cal_task', dot: 'bg-red-500', chip: 'bg-red-500/10 text-red-700' },
  { k: 'followup', label: 'cal_followup', dot: 'bg-emerald-500', chip: 'bg-emerald-500/10 text-emerald-700' },
  { k: 'leave', label: 'cal_leave', dot: 'bg-slate-400', chip: 'bg-ink/[0.06] text-ink/70' }
];
const KIND = Object.fromEntries(KINDS.map((k) => [k.k, k])) as Record<Kind, (typeof KINDS)[number]>;

/** Month calendar of everything with a date: departures, travel, flights, visas, tasks, follow-ups, leave. */
export function Calendar() {
  const { t, lang, date } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const now = today();
  const [cursor, setCursor] = useState(() => now.slice(0, 7));
  const [selected, setSelected] = useState(now);
  const [hidden, setHidden] = useState<Set<Kind>>(new Set());

  const events = useMemo(() => {
    const out: Ev[] = [];
    for (const x of db.trips) {
      if (x.status === 'cancelled') continue;
      out.push({ id: `d${x.id}`, date: x.startDate, kind: 'departure', title: `${x.code} · ${x.title}`, to: ['trips', x.id] });
      if (x.endDate) out.push({ id: `r${x.id}`, date: x.endDate, kind: 'return', title: `${x.code} · ${x.title}`, to: ['trips', x.id] });
    }
    for (const b of db.bookings) {
      if (b.tripId || !b.travelDate || b.status === 'cancelled' || b.status === 'draft') continue;
      out.push({ id: `b${b.id}`, date: b.travelDate, kind: 'travel', title: `${b.number} · ${lk.customer.get(b.customerId)?.name || ''}`, to: ['bookings', b.id] });
    }
    for (const x of db.tickets) if (x.status !== 'void' && x.status !== 'refunded') out.push({ id: `f${x.id}`, date: x.departOn, kind: 'flight', title: `${x.from}→${x.to} · ${x.passenger}`, to: ['tickets', x.id] });
    for (const v of db.visas) if (!['approved', 'rejected', 'delivered'].includes(v.status) && v.expectedOn) out.push({ id: `v${v.id}`, date: v.expectedOn, kind: 'visa', title: `${v.country} · ${v.applicant}`, to: ['visas', v.id] });
    for (const x of db.tasks) if (!x.done && x.due) out.push({ id: `t${x.id}`, date: x.due, kind: 'task', title: x.title, to: ['tasks', x.id] });
    for (const l of db.leads) if (l.followUp && l.status !== 'won' && l.status !== 'lost') out.push({ id: `l${l.id}`, date: l.followUp, kind: 'followup', title: l.name, to: ['leads', l.id] });
    for (const l of db.leaves) {
      if (l.status === 'rejected') continue;
      for (let d = l.from; d <= l.to; d = addDays(d, 1)) out.push({ id: `lv${l.id}${d}`, date: d, kind: 'leave', title: lk.employee.get(l.employeeId)?.name || '', to: ['leaves'] });
    }
    return out;
  }, [db, lk]);

  const byDay = useMemo(() => {
    const m = new Map<string, Ev[]>();
    for (const e of events) {
      if (hidden.has(e.kind)) continue;
      (m.get(e.date) || m.set(e.date, []).get(e.date)!).push(e);
    }
    return m;
  }, [events, hidden]);

  const [y, mo] = cursor.split('-').map(Number);
  const first = new Date(y, mo - 1, 1);
  // Weeks start on Sunday in the UAE.
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toISODate(d);
  });
  const locale = lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB';
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(first);
  const weekdays = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 8, 1 + i)));
  const shift = (n: number) => {
    const d = new Date(y, mo - 1 + n, 1);
    setCursor(toISODate(d).slice(0, 7));
  };
  const Prev = lang === 'ar' ? ChevronRightIcon : ChevronLeftIcon;
  const Next = lang === 'ar' ? ChevronLeftIcon : ChevronRightIcon;
  const dayEvents = byDay.get(selected) || [];

  return (
    <>
      <PageHeader
        title={t('calendar')}
        actions={
          <div className="flex items-center gap-1">
            <IconButton icon={Prev} label={t('prev')} onClick={() => shift(-1)} className="h-10 w-10" />
            <div className="min-w-[150px] text-center text-sm font-bold">{monthTitle}</div>
            <IconButton icon={Next} label={t('next')} onClick={() => shift(1)} className="h-10 w-10" />
            <Button size="sm" onClick={() => { setCursor(now.slice(0, 7)); setSelected(now); }}>{t('today')}</Button>
          </div>
        }
      />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {KINDS.map((k) => (
          <button
            key={k.k}
            type="button"
            onClick={() => setHidden((h) => { const n = new Set(h); n.has(k.k) ? n.delete(k.k) : n.add(k.k); return n; })}
            className={cx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition', hidden.has(k.k) ? 'border-line/10 text-ink/35' : 'border-transparent bg-surface text-ink/75 shadow-soft')}
            aria-pressed={!hidden.has(k.k)}
          >
            <span className={cx('h-2 w-2 rounded-full', k.dot, hidden.has(k.k) && 'opacity-30')} />
            {t(k.label)}
          </button>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card padded={false}>
          <div className="grid grid-cols-7 border-b border-line/[0.06] text-center text-[11px] font-bold text-ink/45">
            {weekdays.map((w) => <div key={w} className="py-2">{w}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const evs = byDay.get(d) || [];
              const inMonth = d.startsWith(cursor);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelected(d)}
                  className={cx(
                    'min-h-[76px] border-b border-e border-line/[0.05] p-1.5 text-start align-top transition sm:min-h-[104px]',
                    !inMonth && 'bg-muted/40 text-ink/35',
                    selected === d && 'bg-primary-soft/60 ring-2 ring-inset ring-primary/40'
                  )}
                >
                  <span className={cx('inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold', d === now && 'bg-brand text-white')}>{Number(d.slice(8))}</span>
                  <div className="mt-1 hidden space-y-0.5 sm:block">
                    {evs.slice(0, 3).map((e) => (
                      <div key={e.id} className={cx('truncate rounded px-1 py-px text-[10px] font-semibold', KIND[e.kind].chip)}>{e.title}</div>
                    ))}
                    {evs.length > 3 && <div className="px-1 text-[10px] font-semibold text-ink/45">+{evs.length - 3}</div>}
                  </div>
                  {evs.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                      {evs.slice(0, 4).map((e) => <span key={e.id} className={cx('h-1.5 w-1.5 rounded-full', KIND[e.kind].dot)} />)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
        <Card title={t('events_on', { date: date(selected) })} padded={false}>
          {dayEvents.length ? (
            <ul className="divide-y divide-line/[0.05]">
              {dayEvents.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => navigate(e.to[0], e.to[1])} className="flex w-full items-start gap-3 px-5 py-3 text-start hover:bg-muted/50">
                    <span className={cx('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', KIND[e.kind].dot)} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{e.title}</span>
                      <span className="text-xs text-ink/50">{t(KIND[e.kind].label)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-ink/45">{t('no_events')}</p>
          )}
        </Card>
      </div>
    </>
  );
}
