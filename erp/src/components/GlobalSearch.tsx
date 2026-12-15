import { useEffect, useMemo, useRef, useState } from 'react';
import { BusIcon, ContactIcon, PlaneIcon, SearchIcon, StampIcon, TargetIcon, TicketIcon, TruckIcon, type LucideIcon } from 'lucide-react';
import { useI18n, type Key } from '../i18n';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import { cx } from './ui';

type Hit = { key: string; icon: LucideIcon; group: Key; title: string; sub: string; to: [string, string?] };

/** Search box in the top bar. Ctrl+K (or /) focuses it; arrows + Enter open a result. */
export function GlobalSearch({ className }: { className?: string }) {
  const { t, te } = useI18n();
  const { db } = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const match = (...parts: (string | undefined)[]) => {
      const s = parts.join(' ').toLowerCase();
      return words.every((w) => s.includes(w));
    };
    const digits = (s: string) => s.replace(/\D/g, '');
    const qDigits = digits(q);
    const phone = (p: string) => qDigits.length >= 4 && digits(p).includes(qDigits);
    const cust = new Map(db.customers.map((c) => [c.id, c]));
    const out: Hit[] = [];
    const push = (h: Hit, limit: number) => out.filter((x) => x.group === h.group).length < limit && out.push(h);
    for (const c of db.customers) if (match(c.name, c.code, c.email, c.passportNo) || phone(c.phone)) push({ key: c.id, icon: ContactIcon, group: 'customers', title: c.name, sub: `${c.code} · ${c.phone}`, to: ['customers', c.id] }, 6);
    for (const b of db.bookings) if (match(b.number, cust.get(b.customerId)?.name)) push({ key: b.id, icon: TicketIcon, group: 'bookings', title: b.number, sub: `${cust.get(b.customerId)?.name || ''} · ${te('booking_status', b.status)}`, to: ['bookings', b.id] }, 6);
    for (const v of db.visas) if (match(v.number, v.applicant, v.passportNo, v.country)) push({ key: v.id, icon: StampIcon, group: 'visas', title: `${v.number} · ${v.applicant}`, sub: `${v.country} · ${te('visa_status', v.status)}`, to: ['visas', v.id] }, 5);
    for (const x of db.tickets) if (match(x.pnr, x.ticketNo, x.passenger)) push({ key: x.id, icon: PlaneIcon, group: 'tickets', title: `${x.pnr} · ${x.passenger}`, sub: `${x.from} → ${x.to} · ${x.departOn}`, to: ['tickets', x.id] }, 5);
    for (const l of db.leads) if (match(l.name, l.destination) || phone(l.phone)) push({ key: l.id, icon: TargetIcon, group: 'leads', title: l.name, sub: `${te('lead_status', l.status)} · ${l.destination}`, to: ['leads', l.id] }, 5);
    for (const x of db.trips) if (match(x.code, x.title, x.destination)) push({ key: x.id, icon: BusIcon, group: 'trips', title: x.title, sub: `${x.code} · ${x.startDate}`, to: ['trips', x.id] }, 4);
    for (const s of db.suppliers) if (match(s.name, s.contact)) push({ key: s.id, icon: TruckIcon, group: 'suppliers', title: s.name, sub: te('supplier_cat', s.category), to: ['suppliers'] }, 4);
    return out;
  }, [q, db, te]);

  useEffect(() => setSel(0), [q]);

  const go = (h: Hit) => {
    navigate(h.to[0], h.to[1]);
    setOpen(false);
    setQ('');
    input.current?.blur();
  };

  return (
    <div ref={box} className={cx('relative', className)}>
      <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
      <input
        ref={input}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
          if (e.key === 'Enter' && hits[sel]) go(hits[sel]);
          if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
        }}
        placeholder={t('global_search')}
        className="h-10 w-full rounded-xl border border-line/10 bg-surface pe-14 ps-9 text-sm placeholder:text-ink/35 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20"
        aria-label={t('global_search')}
      />
      <kbd className="pointer-events-none absolute end-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-line/10 bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-ink/45 sm:block" dir="ltr">Ctrl K</kbd>
      {open && q.trim() && (
        <div role="listbox" className="absolute inset-x-0 top-full z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-line/10 bg-surface p-1.5 shadow-pop thin-scroll animate-pop-in">
          {hits.length ? (
            hits.map((h, i) => {
              const first = i === 0 || hits[i - 1].group !== h.group;
              return (
                <div key={h.group + h.key}>
                  {first && <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-ink/40">{t(h.group)}</div>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === sel}
                    onMouseEnter={() => setSel(i)}
                    onClick={() => go(h)}
                    className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start', i === sel ? 'bg-primary-soft' : 'hover:bg-muted')}
                  >
                    <h.icon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{h.title}</span>
                      <span className="block truncate text-xs text-ink/50">{h.sub}</span>
                    </span>
                  </button>
                </div>
              );
            })
          ) : (
            <p className="px-3 py-6 text-center text-sm text-ink/45">{t('no_results')}</p>
          )}
        </div>
      )}
    </div>
  );
}
