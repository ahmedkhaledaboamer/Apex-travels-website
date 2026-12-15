import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftIcon, ArrowRightIcon, BadgePercentIcon, CheckIcon, CopyIcon, FileTextIcon, PlusIcon, PrinterIcon, SaveIcon, Trash2Icon, UserPlusIcon, WalletIcon
} from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { CustomerDialog, PaymentDialog, newCustomer, newPayment, useOptions } from '../components/Dialogs';
import { useCrud } from '../components/EntityForm';
import { Badge, Button, Card, Checkbox, Field, IconButton, Input, Modal, Money, PageHeader, Segmented, Select, Stat, StatusBadge, Textarea, cx, useDialogs } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { bookingTotals, nextNumber, promoDiscount, round2, today, tripSeats, uid, type BookingTotals } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { BOOKING_STATUSES, type Booking, type BookingLine, type BookingStatus, type Db, type Trip } from '../types';

/* ------------------------------------------------------------------ list */

export function Bookings({ preset }: { preset?: 'draft' }) {
  const { t, date, te } = useI18n();
  const { db, save } = useStore();
  const lk = useLookup();
  const { toast } = useDialogs();
  const [status, setStatus] = useState<'all' | BookingStatus | 'unpaid'>(preset || 'all');
  const { deleteItems } = useCrud('bookings', (b) => b.number);

  const rows = useMemo(
    () => db.bookings.map((b) => ({ ...b, tot: bookingTotals(db, b) })),
    [db]
  );
  const shown = rows.filter((b) =>
    status === 'all' ? true : status === 'unpaid' ? b.status !== 'cancelled' && b.status !== 'draft' && b.tot.balance > 0.01 : b.status === status
  );
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    { key: 'number', header: t('booking_no'), cell: (b) => <span className="font-bold text-primary-dark" dir="ltr">{b.number}</span>, sort: (b) => b.number },
    {
      key: 'customer', header: t('customer'),
      cell: (b) => (
        <div className="min-w-0">
          <div className="truncate font-semibold">{lk.customer.get(b.customerId)?.name || '—'}</div>
          <div className="truncate text-xs text-ink/50">{b.tripId ? lk.trip.get(b.tripId)?.title : b.lines.map((l) => l.description).join(' · ')}</div>
        </div>
      ),
      sort: (b) => lk.customer.get(b.customerId)?.name || '',
      className: 'max-w-[280px]'
    },
    { key: 'date', header: t('booking_date'), cell: (b) => date(b.date), sort: (b) => b.date, hideSm: true },
    { key: 'travel', header: t('travel_date'), cell: (b) => date(b.travelDate), sort: (b) => b.travelDate || '', hideSm: true },
    { key: 'pax', header: t('travelers'), cell: (b) => b.travelers, sort: (b) => b.travelers, align: 'center', hideSm: true },
    { key: 'total', header: t('grand_total'), cell: (b) => <Money value={b.tot.total} className="font-semibold" />, sort: (b) => b.tot.total, align: 'end' },
    {
      key: 'balance', header: t('balance'),
      cell: (b) => (b.status === 'cancelled' || b.status === 'draft' ? <span className="text-ink/30">—</span> : b.tot.balance > 0.01 ? <Money value={b.tot.balance} className="font-semibold text-amber-600" /> : <Badge tone="green">{t('fully_paid')}</Badge>),
      sort: (b) => b.tot.balance, align: 'end'
    },
    { key: 'status', header: t('status'), cell: (b) => <StatusBadge group="booking_status" value={b.status} />, sort: (b) => b.status, csv: (b) => te('booking_status', b.status) },
    { key: 'agent', header: t('assignee'), cell: (b) => <span className="text-xs text-ink/60">{lk.employee.get(b.assigneeId)?.name || '—'}</span>, sort: (b) => lk.employee.get(b.assigneeId)?.name || '', hideSm: true }
  ];

  const count = (s: string) => rows.filter((b) => b.status === s).length;

  if (preset === 'draft') {
    columns.splice(columns.findIndex((c) => c.key === 'balance'), 1);
    columns.push({
      key: 'confirm', header: '',
      cell: (b) => (
        <Button
          size="sm"
          icon={CheckIcon}
          onClick={(e) => {
            e.stopPropagation();
            save('bookings', { id: b.id, status: 'confirmed', date: today() }, t('quote_confirmed', { n: b.number }));
            toast(t('quote_confirmed', { n: b.number }));
          }}
        >
          {t('confirm_quote')}
        </Button>
      ),
      align: 'end'
    });
  }

  return (
    <>
      <PageHeader
        title={preset === 'draft' ? t('quotations') : t('bookings')}
        subtitle={preset === 'draft' ? t('quotations_note') : undefined}
        actions={
          preset === 'draft' ? (
            <Button variant="primary" icon={PlusIcon} onClick={() => navigate('bookings', 'new:quote')}>{t('new_quotation')}</Button>
          ) : (
            <Button variant="primary" icon={PlusIcon} onClick={() => navigate('bookings', 'new')}>{t('new_booking')}</Button>
          )
        }
      />
      {preset === 'draft' && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t('quotations')} value={shown.length} icon={FileTextIcon} tone="violet" />
          <Stat label={t('quote_value')} value={<Money value={shown.reduce((a, b) => a + b.tot.total, 0)} />} tone="blue" />
        </div>
      )}
      <DataTable
        rows={shown}
        columns={columns}
        searchText={(b) => `${b.number} ${lk.customer.get(b.customerId)?.name} ${lk.customer.get(b.customerId)?.phone} ${b.lines.map((l) => l.description).join(' ')} ${lk.trip.get(b.tripId)?.title || ''}`}
        onRowClick={(b) => navigate('bookings', b.id)}
        onDelete={deleteItems}
        csvName={preset === 'draft' ? 'quotations' : 'bookings'}
        defaultSort={{ key: 'date', dir: 'desc' }}
        toolbar={
          preset ? undefined : <Segmented
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: t('all'), count: rows.length },
              ...BOOKING_STATUSES.map((s) => ({ value: s, label: te('booking_status', s), count: count(s) })),
              { value: 'unpaid', label: t('unpaid'), count: rows.filter((b) => b.status !== 'cancelled' && b.status !== 'draft' && b.tot.balance > 0.01).length }
            ]}
          />
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ editor */

const tripLineId = (tripId: string) => `trip:${tripId}`;

function emptyBooking(db: Db, id: string): Booking {
  // id is "new", "new:quote", "new:customer:<id>" or "new:trip:<id>"
  const [, kind, ref] = id.split(':');
  const b: Booking = {
    id: '',
    number: nextNumber(db.settings.bookingPrefix, db.bookings.map((x) => x.number)),
    customerId: kind === 'customer' ? ref : '',
    tripId: '',
    date: today(),
    travelDate: '',
    travelers: 1,
    status: kind === 'quote' ? 'draft' : 'confirmed',
    lines: [],
    discount: 0,
    vat: true,
    assigneeId: '',
    notes: ''
  };
  const trip = kind === 'trip' ? db.trips.find((x) => x.id === ref) : undefined;
  return trip ? withTrip(b, trip) : b;
}

function tripLine(trip: Trip, qty: number): BookingLine {
  return { id: uid(), serviceId: tripLineId(trip.id), description: `${trip.code} · ${trip.title}`, qty, unitPrice: trip.pricePerPerson, unitCost: trip.costPerPerson, supplierId: trip.supplierId };
}

/** Attach a group trip: sets the travel date and adds/replaces the trip line. */
function withTrip(b: Booking, trip: Trip | undefined): Booking {
  const lines = b.lines.filter((l) => !l.serviceId.startsWith('trip:'));
  if (!trip) return { ...b, tripId: '', lines };
  return { ...b, tripId: trip.id, travelDate: trip.startDate, lines: [tripLine(trip, b.travelers), ...lines] };
}

export function BookingEditor({ id }: { id: string }) {
  const { t, dir, lang } = useI18n();
  const { db, save, remove } = useStore();
  const { toast, confirm } = useDialogs();
  const eo = useEnumOptions();
  const opts = useOptions();
  const isNew = id.startsWith('new');
  const stored = db.bookings.find((b) => b.id === id);
  const [draft, setDraft] = useState<Booking>(() => stored || emptyBooking(db, id));
  const [customerDialog, setCustomerDialog] = useState<ReturnType<typeof newCustomer> | null>(null);
  const [paymentDialog, setPaymentDialog] = useState<ReturnType<typeof newPayment> | null>(null);
  const [printing, setPrinting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Keep a promotion's discount in step with the items (e.g. 10% of a changed subtotal).
  const subtotalNow = draft.lines.reduce((x, l) => x + l.qty * l.unitPrice, 0);
  useEffect(() => {
    const p = db.promotions.find((x) => x.id === draft.promoId);
    if (!p) return;
    const d = promoDiscount(p, subtotalNow, draft.date);
    setDraft((cur) => (cur.discount === d ? cur : { ...cur, discount: d }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotalNow, draft.promoId, draft.date]);

  if (!isNew && !stored) {
    return (
      <Card>
        <p className="text-sm text-ink/60">{t('no_results')}</p>
        <Button className="mt-3" onClick={() => navigate('bookings')}>{t('bookings')}</Button>
      </Card>
    );
  }

  const dirty = JSON.stringify(stored || null) !== JSON.stringify(draft) && (!isNew || draft.lines.length > 0 || !!draft.customerId);
  const tot = bookingTotals(db, draft);
  const trip = db.trips.find((x) => x.id === draft.tripId);
  const seatsTaken = trip ? tripSeats(db, trip.id) - (stored?.tripId === trip.id && stored.status !== 'cancelled' ? stored.travelers : 0) : 0;
  const seatsLeft = trip ? trip.capacity - seatsTaken : 0;
  const payments = db.payments.filter((p) => p.bookingId === draft.id && draft.id);
  const Back = dir === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  const set = (patch: Partial<Booking>) => setDraft((d) => ({ ...d, ...patch }));
  const setLine = (lid: string, patch: Partial<BookingLine>) => setDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.id === lid ? { ...l, ...patch } : l)) }));
  const setTravelers = (n: number) =>
    setDraft((d) => ({ ...d, travelers: n, lines: d.lines.map((l) => (l.serviceId.startsWith('trip:') ? { ...l, qty: n } : l)) }));
  const addService = (sid: string) => {
    const s = db.services.find((x) => x.id === sid);
    if (!s) return;
    const qty = s.unit === 'person' ? draft.travelers || 1 : 1;
    setDraft((d) => ({ ...d, lines: [...d.lines, { id: uid(), serviceId: s.id, description: s.name, qty, unitPrice: s.price, unitCost: s.cost, supplierId: s.supplierId }] }));
  };
  const addBlank = () => setDraft((d) => ({ ...d, lines: [...d.lines, { id: uid(), serviceId: '', description: '', qty: 1, unitPrice: 0, unitCost: 0, supplierId: '' }] }));

  const promo = db.promotions.find((p) => p.id === draft.promoId);
  const promoWarning = !!promo && promoDiscount(promo, tot.subtotal, draft.date) === 0;
  const applyPromo = (pid: string) => {
    const p = db.promotions.find((x) => x.id === pid);
    setDraft((d) => ({ ...d, promoId: pid || undefined, discount: p ? promoDiscount(p, bookingTotals(db, d).subtotal, d.date) : 0 }));
  };

  const doSave = () => {
    const errs: Record<string, string> = {};
    if (!draft.customerId) errs.customer = t('required');
    if (!draft.lines.length) errs.lines = t('no_lines');
    if (draft.lines.some((l) => !l.description.trim())) errs.lines = t('required');
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast(Object.values(errs)[0], 'error');
      return;
    }
    const clean = { ...draft, discount: Math.max(0, draft.discount || 0), lines: draft.lines.map((l) => ({ ...l, qty: Math.max(0, l.qty) })) };
    const newId = save('bookings', { ...clean, id: clean.id || undefined }, t('log_saved', { what: clean.number }));
    toast(t('saved'));
    if (newId !== id) navigate('bookings', newId);
    else setDraft({ ...clean, id: newId });
  };

  const doDelete = async () => {
    if (payments.length) {
      toast(t('cannot_delete_used', { n: payments.length }), 'error');
      return;
    }
    if (!(await confirm({ title: t('confirm_delete_title'), body: t('confirm_delete_body'), danger: true, okLabel: t('delete') }))) return;
    remove('bookings', [draft.id], t('log_deleted', { n: 1, what: draft.number }));
    toast(t('deleted'));
    navigate('bookings');
  };

  const duplicate = () => {
    const copy = emptyBooking(db, 'new');
    // Saving the copy creates a new booking and opens it.
    setDraft({ ...draft, id: '', number: copy.number, date: today(), status: 'draft', lines: draft.lines.map((l) => ({ ...l, id: uid() })) });
  };

  const customer = db.customers.find((c) => c.id === draft.customerId);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconButton icon={Back} label={t('bookings')} onClick={() => navigate('bookings')} />
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold">
              {isNew && !draft.id ? t('new_booking') : t('booking')} <span dir="ltr" className="text-primary-dark">{draft.number}</span>
              <StatusBadge group="booking_status" value={draft.status} />
            </h1>
            {customer && <p className="text-sm text-ink/55">{customer.name} · <span dir="ltr">{customer.phone}</span></p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {draft.id && <Button icon={PrinterIcon} onClick={() => setPrinting(true)}>{t('invoice')}</Button>}
          {draft.id && <Button icon={CopyIcon} onClick={duplicate} title={lang === 'ar' ? 'نسخ الحجز' : 'Duplicate'} aria-label={lang === 'ar' ? 'نسخ الحجز' : 'Duplicate'} />}
          {draft.id && <Button icon={Trash2Icon} variant="ghost" onClick={doDelete} aria-label={t('delete')} />}
          <Button variant="primary" icon={SaveIcon} onClick={doSave} disabled={!dirty && !!draft.id}>
            {t('save')}
            {dirty && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Card title={t('details')}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={t('customer')} required error={errors.customer} className="sm:col-span-2">
                <div className="flex gap-2">
                  <Select value={draft.customerId} onChange={(e) => set({ customerId: e.target.value })} options={opts.customers} placeholder={t('pick_customer')} />
                  <Button icon={UserPlusIcon} onClick={() => setCustomerDialog(newCustomer(db))} aria-label={t('new_customer')} title={t('new_customer')} />
                </div>
              </Field>
              <Field label={t('status')}>
                <Select value={draft.status} onChange={(e) => set({ status: e.target.value as BookingStatus })} options={eo('booking_status', BOOKING_STATUSES)} />
              </Field>
              <Field label={t('pick_trip_optional')} className="sm:col-span-2" hint={trip ? t('trip_seats_left', { n: Math.max(0, seatsLeft) }) : undefined} error={trip && draft.status !== 'cancelled' && draft.travelers > seatsLeft ? t('over_capacity', { n: draft.travelers - seatsLeft }) : undefined}>
                <Select value={draft.tripId} onChange={(e) => setDraft((d) => withTrip(d, db.trips.find((x) => x.id === e.target.value)))} options={opts.trips} placeholder={t('none')} />
              </Field>
              <Field label={t('travelers')}>
                <Input type="number" min={1} value={draft.travelers} onChange={(e) => setTravelers(Math.max(0, Number(e.target.value) || 0))} dir="ltr" onFocus={(e) => e.target.select()} />
              </Field>
              <Field label={t('booking_date')}>
                <Input type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} />
              </Field>
              <Field label={t('travel_date')}>
                <Input type="date" value={draft.travelDate} onChange={(e) => set({ travelDate: e.target.value })} />
              </Field>
              <Field label={t('assignee')}>
                <Select value={draft.assigneeId} onChange={(e) => set({ assigneeId: e.target.value })} options={opts.employees} placeholder={t('none')} />
              </Field>
            </div>
          </Card>

          <Card
            title={t('lines')}
            padded={false}
            action={
              <div className="flex gap-2">
                <Select
                  value=""
                  onChange={(e) => addService(e.target.value)}
                  options={db.services.filter((s) => s.active).map((s) => ({ value: s.id, label: `${s.name} — ${s.price}` }))}
                  placeholder={`+ ${t('add_service')}`}
                  className="h-8 max-w-[220px] text-xs"
                />
                <Button size="sm" icon={PlusIcon} onClick={addBlank}>{t('add_line')}</Button>
              </div>
            }
          >
            {errors.lines && <p className="px-5 pt-3 text-xs text-red-600">{errors.lines}</p>}
            <div className="overflow-x-auto thin-scroll">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-line/[0.06] text-xs text-ink/50">
                    <th className="px-4 py-2.5 text-start font-semibold">{t('description')}</th>
                    <th className="w-20 px-2 py-2.5 text-start font-semibold">{t('qty')}</th>
                    <th className="w-28 px-2 py-2.5 text-start font-semibold">{t('unit_price')}</th>
                    <th className="w-28 px-2 py-2.5 text-start font-semibold">{t('unit_cost')}</th>
                    <th className="w-40 px-2 py-2.5 text-start font-semibold">{t('supplier')}</th>
                    <th className="w-28 px-2 py-2.5 text-end font-semibold">{t('line_total')}</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {draft.lines.map((l) => {
                    const isTrip = l.serviceId.startsWith('trip:');
                    return (
                      <tr key={l.id} className="border-b border-line/[0.05] align-top">
                        <td className="px-4 py-2">
                          <Input value={l.description} onChange={(e) => setLine(l.id, { description: e.target.value })} className="h-9" />
                          {isTrip && <Badge tone="violet" className="mt-1">{lang === 'ar' ? 'رحلة جماعية' : 'Group trip'}</Badge>}
                        </td>
                        <td className="px-2 py-2"><Input type="number" min={0} value={l.qty} onChange={(e) => setLine(l.id, { qty: Number(e.target.value) || 0 })} className="h-9" dir="ltr" disabled={isTrip} onFocus={(e) => e.target.select()} /></td>
                        <td className="px-2 py-2"><Input type="number" min={0} value={l.unitPrice} onChange={(e) => setLine(l.id, { unitPrice: Number(e.target.value) || 0 })} className="h-9" dir="ltr" onFocus={(e) => e.target.select()} /></td>
                        <td className="px-2 py-2"><Input type="number" min={0} value={l.unitCost} onChange={(e) => setLine(l.id, { unitCost: Number(e.target.value) || 0 })} className="h-9" dir="ltr" onFocus={(e) => e.target.select()} /></td>
                        <td className="px-2 py-2"><Select value={l.supplierId} onChange={(e) => setLine(l.id, { supplierId: e.target.value })} options={opts.suppliers} placeholder={t('none')} className="h-9 text-xs" /></td>
                        <td className="px-2 py-2 pt-4 text-end font-semibold"><Money value={l.qty * l.unitPrice} /></td>
                        <td className="px-2 py-2 pt-2.5">
                          <IconButton icon={Trash2Icon} tone="danger" label={t('delete')} onClick={() => (isTrip ? setDraft((d) => withTrip(d, undefined)) : setDraft((d) => ({ ...d, lines: d.lines.filter((x) => x.id !== l.id) })))} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!draft.lines.length && <p className="px-5 py-10 text-center text-sm text-ink/45">{t('no_lines')}</p>}
          </Card>

          <Card title={t('notes')}>
            <Textarea value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card title={t('grand_total')}>
            <Totals tot={tot} currency={db.settings.currency} vatRate={db.settings.vatRate}>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-ink/60"><BadgePercentIcon className="h-3.5 w-3.5" />{t('promotion')}</span>
                <Select
                  value={draft.promoId || ''}
                  onChange={(e) => applyPromo(e.target.value)}
                  options={db.promotions.filter((p) => p.active || p.id === draft.promoId).map((p) => ({ value: p.id, label: `${p.code} · ${p.type === 'percent' ? `${p.value}%` : p.value}` }))}
                  placeholder={t('none')}
                  className="h-8 w-40 text-xs"
                />
              </div>
              {promoWarning && <p className="text-xs text-amber-600">{t('promo_not_applicable')}</p>}
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink/60">{t('discount')}</span>
                <Input type="number" min={0} value={draft.discount} onChange={(e) => set({ discount: Number(e.target.value) || 0 })} className="h-8 w-28 text-end" dir="ltr" onFocus={(e) => e.target.select()} />
              </div>
              <Checkbox checked={draft.vat} onChange={(v) => set({ vat: v })} label={`${t('apply_vat')} (${db.settings.vatRate}%)`} />
            </Totals>
          </Card>

          <Card
            title={t('payments_on_booking')}
            action={
              draft.id && draft.status !== 'cancelled' ? (
                <Button size="sm" icon={WalletIcon} onClick={() => setPaymentDialog(newPayment(db, { bookingId: draft.id, customerId: draft.customerId, amount: Math.max(0, tot.balance) }))}>
                  {t('record_payment')}
                </Button>
              ) : undefined
            }
          >
            {!draft.id ? (
              <p className="text-sm text-ink/45">{lang === 'ar' ? 'احفظ الحجز أولاً لتسجيل الدفعات.' : 'Save the booking first to record payments.'}</p>
            ) : payments.length ? (
              <ul className="divide-y divide-line/[0.06] text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                    <button type="button" className="text-start" onClick={() => setPaymentDialog(p)}>
                      <div className="font-semibold" dir="ltr">{p.number}</div>
                      <div className="text-xs text-ink/50">{p.date} · {eo('method', [p.method])[0].label}</div>
                    </button>
                    <Money value={p.amount} className="font-semibold text-emerald-600" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink/45">{t('unpaid')}</p>
            )}
          </Card>
        </div>
      </div>

      <CustomerDialog value={customerDialog} onClose={() => setCustomerDialog(null)} onSaved={(cid) => set({ customerId: cid })} />
      <PaymentDialog value={paymentDialog} onClose={() => setPaymentDialog(null)} />
      {printing && <InvoiceModal booking={stored || draft} onClose={() => setPrinting(false)} />}
    </>
  );
}

function Totals({ tot, currency, vatRate, children }: { tot: BookingTotals; currency: string; vatRate: number; children?: React.ReactNode }) {
  const { t } = useI18n();
  const Row = ({ label, value, strong, tone }: { label: string; value: number; strong?: boolean; tone?: string }) => (
    <div className={cx('flex items-center justify-between gap-3', strong && 'text-base font-extrabold')}>
      <span className={strong ? '' : 'text-ink/60'}>{label}</span>
      <Money value={value} className={cx(strong && 'font-extrabold', tone)} />
    </div>
  );
  return (
    <div className="space-y-2.5 text-sm">
      <Row label={t('subtotal')} value={tot.subtotal} />
      {children}
      <Row label={t('net')} value={tot.net} />
      <Row label={`${t('vat')} ${tot.vat ? `(${vatRate}%)` : ''}`} value={tot.vat} />
      <div className="border-t border-line/10 pt-2.5">
        <Row label={`${t('grand_total')} (${currency})`} value={tot.total} strong />
      </div>
      <Row label={t('paid')} value={tot.paid} tone="text-emerald-600" />
      <Row label={t('balance')} value={tot.balance} tone={tot.balance > 0.01 ? 'text-amber-600 font-bold' : ''} />
      <div className="mt-2 rounded-xl bg-muted p-3 text-xs">
        <div className="flex justify-between"><span className="text-ink/55">{t('cost')}</span><Money value={tot.cost} /></div>
        <div className="mt-1 flex justify-between font-bold">
          <span className="text-ink/55">{t('profit')}</span>
          <span><Money value={tot.profit} signed /> {tot.net > 0 && <span className="text-ink/45">({Math.round((tot.profit / tot.net) * 100)}%)</span>}</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ invoice */

export function InvoiceModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const { t, date, lang, money } = useI18n();
  const { db } = useStore();
  const s = db.settings;
  const c = db.customers.find((x) => x.id === booking.customerId);
  const tot = bookingTotals(db, booking);
  const m = (n: number) => money(n, { decimals: true });

  return (
    <Modal
      open
      onClose={onClose}
      title={`${t('invoice')} · ${booking.number}`}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>{t('close')}</Button>
          <Button variant="primary" icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button>
        </>
      }
    >
      <div className="print-area bg-white p-2 text-[13px] text-[#151130]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#7B2FF2] pb-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-14 w-auto" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
            <div>
              <div className="text-lg font-extrabold">{lang === 'ar' ? s.companyNameAr || s.companyName : s.companyName}</div>
              <div className="text-xs text-[#555]">{s.address}</div>
              <div className="text-xs text-[#555]" dir="ltr">{s.phone} · {s.email}</div>
              {s.trn && <div className="text-xs text-[#555]">{t('trn')}: <span dir="ltr">{s.trn}</span></div>}
            </div>
          </div>
          <div className="text-end">
            <div className="text-xl font-extrabold text-[#7B2FF2]">{t('invoice')}</div>
            <div className="mt-1 text-xs"><b>{t('booking_no')}:</b> <span dir="ltr">{booking.number}</span></div>
            <div className="text-xs"><b>{t('date')}:</b> {date(booking.date)}</div>
            {booking.travelDate && <div className="text-xs"><b>{t('travel_date')}:</b> {date(booking.travelDate)}</div>}
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-xs font-bold uppercase text-[#7B2FF2]">{t('bill_to')}</div>
            <div className="mt-1 font-bold">{c?.name}</div>
            <div className="text-xs" dir="ltr">{c?.phone}</div>
            <div className="text-xs">{c?.email}</div>
          </div>
          <div className="sm:text-end">
            <div className="text-xs"><b>{t('travelers')}:</b> {booking.travelers}</div>
            <div className="text-xs"><b>{t('status')}:</b> <StatusText status={booking.status} /></div>
          </div>
        </div>

        <table className="mt-5 w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#F1EAFF] text-[#5B1FC4]">
              <th className="p-2 text-start">#</th>
              <th className="p-2 text-start">{t('description')}</th>
              <th className="p-2 text-center">{t('qty')}</th>
              <th className="p-2 text-end">{t('unit_price')}</th>
              <th className="p-2 text-end">{t('line_total')}</th>
            </tr>
          </thead>
          <tbody>
            {booking.lines.map((l, i) => (
              <tr key={l.id} className="border-b border-[#eee]">
                <td className="p-2">{i + 1}</td>
                <td className="p-2">{l.description}</td>
                <td className="p-2 text-center">{l.qty}</td>
                <td className="p-2 text-end" dir="ltr">{m(l.unitPrice)}</td>
                <td className="p-2 text-end" dir="ltr">{m(round2(l.qty * l.unitPrice))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <div className="w-full max-w-xs space-y-1 text-[12px]">
            <Line label={t('subtotal')} v={m(tot.subtotal)} />
            {tot.discount > 0 && <Line label={t('discount')} v={`- ${m(tot.discount)}`} />}
            <Line label={t('net')} v={m(tot.net)} />
            <Line label={`${t('vat')} (${booking.vat ? s.vatRate : 0}%)`} v={m(tot.vat)} />
            <div className="border-t-2 border-[#151130] pt-1 text-sm font-extrabold">
              <Line label={`${t('grand_total')} (${s.currency})`} v={m(tot.total)} />
            </div>
            <Line label={t('paid')} v={m(tot.paid)} />
            <div className="font-bold"><Line label={t('balance')} v={m(tot.balance)} /></div>
          </div>
        </div>

        {booking.notes && <p className="mt-4 whitespace-pre-wrap border-t border-[#eee] pt-3 text-xs text-[#555]">{booking.notes}</p>}
        <p className="mt-8 text-center text-xs text-[#777]">{t('thank_you')}</p>
      </div>
    </Modal>
  );
}

const Line = ({ label, v }: { label: string; v: string }) => (
  <div className="flex justify-between gap-4">
    <span>{label}</span>
    <span dir="ltr">{v}</span>
  </div>
);

function StatusText({ status }: { status: string }) {
  const { te } = useI18n();
  return <>{te('booking_status', status)}</>;
}

