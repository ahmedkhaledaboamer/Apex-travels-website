import { useMemo, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, BusIcon, CalendarIcon, MapPinIcon, PencilIcon, PlusIcon, PrinterIcon, TicketIcon, Trash2Icon, UsersIcon } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, type FieldDef } from '../components/EntityForm';
import { Button, Card, Empty, IconButton, Money, PageHeader, Progress, Segmented, Stat, StatusBadge, cx } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { addDays, bookingTotals, daysBetween, isActive, nextNumber, sum, today, tripSeats } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { TRIP_STATUSES, type Trip, type TripStatus } from '../types';

function blankTrip(codes: string[]): Trip {
  return {
    id: '', code: nextNumber('TRP-', codes), title: '', destination: '', startDate: addDays(today(), 30), endDate: addDays(today(), 37),
    capacity: 20, pricePerPerson: 0, costPerPerson: 0, supplierId: '', guideId: '', status: 'planned', notes: ''
  };
}

function useTripFields(): FieldDef<Trip>[] {
  const { t } = useI18n();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { db } = useStore();
  const c = db.settings.currency;
  return [
    { key: 'title', label: t('title'), required: true, wide: true },
    { key: 'code', label: t('trip_code'), dir: 'ltr', required: true },
    { key: 'destination', label: t('destination'), required: true },
    { key: 'startDate', label: t('start_date'), type: 'date', required: true },
    { key: 'endDate', label: t('end_date'), type: 'date' },
    { key: 'capacity', label: t('capacity'), type: 'number', min: 1 },
    { key: 'status', label: t('status'), type: 'select', options: eo('trip_status', TRIP_STATUSES) },
    { key: 'pricePerPerson', label: `${t('price_pp')} (${c})`, type: 'number', min: 0 },
    { key: 'costPerPerson', label: `${t('cost_pp')} (${c})`, type: 'number', min: 0 },
    { key: 'supplierId', label: t('supplier'), type: 'select', options: opts.suppliers, placeholder: t('none') },
    { key: 'guideId', label: t('guide'), type: 'select', options: opts.employees, placeholder: t('none') },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];
}

export function Trips() {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const [dialog, setDialog] = useState<Trip | null>(null);
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const fields = useTripFields();
  const { saveItem } = useCrud('trips', (x) => x.title);

  const now = today();
  const trips = useMemo(
    () =>
      db.trips
        .filter((x) => (filter === 'all' ? true : filter === 'upcoming' ? (x.endDate || x.startDate) >= now && x.status !== 'cancelled' : (x.endDate || x.startDate) < now || x.status === 'cancelled'))
        .sort((a, b) => (filter === 'past' ? b.startDate.localeCompare(a.startDate) : a.startDate.localeCompare(b.startDate))),
    [db.trips, filter, now]
  );

  return (
    <>
      <PageHeader
        title={t('trips')}
        actions={
          <>
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'upcoming', label: t('kpi_upcoming_trips') },
                { value: 'past', label: te('trip_status', 'completed') },
                { value: 'all', label: t('all'), count: db.trips.length }
              ]}
            />
            <Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blankTrip(db.trips.map((x) => x.code)))}>{t('new_trip')}</Button>
          </>
        }
      />
      {trips.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {trips.map((x) => {
            const seats = tripSeats(db, x.id);
            const days = daysBetween(now, x.startDate);
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => navigate('trips', x.id)}
                className="group rounded-2xl border border-line/[0.07] bg-surface p-5 text-start shadow-soft transition hover:-translate-y-0.5 hover:shadow-pop"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-primary-dark" dir="ltr">{x.code}</span>
                  <StatusBadge group="trip_status" value={x.status} />
                </div>
                <h3 className="mt-2 line-clamp-2 text-base font-extrabold">{x.title}</h3>
                <div className="mt-2 space-y-1 text-xs text-ink/60">
                  <div className="flex items-center gap-1.5"><MapPinIcon className="h-3.5 w-3.5" />{x.destination}</div>
                  <div className="flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    {date(x.startDate)} → {date(x.endDate)}
                    {days > 0 && <span className="font-semibold text-primary-dark">· {t('in_days', { n: days })}</span>}
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-ink/55">{t('seats')}</span>
                    <span className="font-bold tabular">{seats} / {x.capacity}</span>
                  </div>
                  <Progress value={x.capacity ? seats / x.capacity : 0} />
                </div>
                <div className="mt-3 flex justify-between text-xs">
                  <span className="text-ink/55">{t('price_pp')}</span>
                  <Money value={x.pricePerPerson} className="font-bold" />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <Card><Empty icon={BusIcon} text={t('empty')} /></Card>
      )}
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.title : t('new_trip')}
        initial={dialog || blankTrip([])}
        fields={fields}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          const id = saveItem({ ...v, id: v.id || undefined });
          setDialog(null);
          navigate('trips', id);
        }}
      />
    </>
  );
}

export function TripDetail({ id }: { id: string }) {
  const { t, te, date, dir, lang, money } = useI18n();
  const { db, save } = useStore();
  const lk = useLookup();
  const fields = useTripFields();
  const [dialog, setDialog] = useState<Trip | null>(null);
  const [printing, setPrinting] = useState(false);
  const { saveItem, deleteItems } = useCrud('trips', (x) => x.title);
  const trip = db.trips.find((x) => x.id === id);
  const Back = dir === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  if (!trip) {
    return (
      <Card>
        <p className="text-sm text-ink/60">{t('no_results')}</p>
        <Button className="mt-3" onClick={() => navigate('trips')}>{t('trips')}</Button>
      </Card>
    );
  }

  const bookings = db.bookings.filter((b) => b.tripId === trip.id).map((b) => ({ ...b, tot: bookingTotals(db, b) }));
  const live = bookings.filter((b) => b.status !== 'cancelled');
  const seats = sum(live, (b) => b.travelers);
  const active = bookings.filter(isActive);
  const revenue = sum(active, (b) => b.tot.net);
  const cost = sum(active, (b) => b.tot.cost);
  const collected = sum(active, (b) => b.tot.paid);
  const due = sum(active, (b) => b.tot.balance);
  const breakEven = trip.pricePerPerson > trip.costPerPerson ? 0 : null;

  const setStatus = (status: TripStatus) => save('trips', { id: trip.id, status }, `${trip.code}: ${te('trip_status', status)}`);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <IconButton icon={Back} label={t('trips')} onClick={() => navigate('trips')} className="mt-1" />
          <div>
            <div className="text-xs font-bold text-primary-dark" dir="ltr">{trip.code}</div>
            <h1 className="text-2xl font-extrabold">{trip.title}</h1>
            <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink/60">
              <span className="inline-flex items-center gap-1"><MapPinIcon className="h-3.5 w-3.5" />{trip.destination}</span>
              <span className="inline-flex items-center gap-1"><CalendarIcon className="h-3.5 w-3.5" />{date(trip.startDate)} → {date(trip.endDate)}</span>
              {trip.guideId && <span>{t('guide')}: {lk.employee.get(trip.guideId)?.name}</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={trip.status} onChange={(e) => setStatus(e.target.value as TripStatus)} className="h-10 rounded-xl border border-line/10 bg-surface px-3 text-sm font-semibold">
            {TRIP_STATUSES.map((s) => <option key={s} value={s}>{te('trip_status', s)}</option>)}
          </select>
          <Button icon={PencilIcon} onClick={() => setDialog(trip)}>{t('edit')}</Button>
          <Button icon={PrinterIcon} onClick={() => setPrinting(true)}>{t('manifest')}</Button>
          <Button variant="primary" icon={TicketIcon} onClick={() => navigate('bookings', `new:trip:${trip.id}`)} disabled={trip.status === 'cancelled' || trip.status === 'completed'}>{t('new_booking')}</Button>
          <IconButton icon={Trash2Icon} tone="danger" label={t('delete')} className="h-10 w-10" onClick={async () => (await deleteItems([trip.id])) && navigate('trips')} />
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('occupancy')} value={`${seats} / ${trip.capacity}`} sub={`${t('available')}: ${Math.max(0, trip.capacity - seats)}`} icon={UsersIcon} tone="violet" />
        <Stat label={t('revenue')} value={<Money value={revenue} />} sub={`${t('price_pp')}: ${money(trip.pricePerPerson)}`} tone="blue" />
        <Stat label={t('profit')} value={<Money value={revenue - cost} signed />} sub={`${t('expected_profit')} (${trip.capacity}): ${money((trip.pricePerPerson - trip.costPerPerson) * trip.capacity)}`} tone="green" />
        <Stat label={t('balance')} value={<Money value={due} className={due > 0.01 ? 'text-amber-600' : ''} />} sub={`${t('paid')}: ${money(collected)}`} tone="amber" />
      </div>
      <div className="mb-5">
        <Progress value={trip.capacity ? seats / trip.capacity : 0} />
        {breakEven === null && <p className="mt-2 text-xs text-red-600">{t('price_pp')} ≤ {t('cost_pp')}</p>}
      </div>

      <Card title={`${t('bookings')} (${bookings.length})`} padded={false}>
        <DataTable
          rows={bookings}
          columns={[
            { key: 'n', header: t('booking_no'), cell: (b) => <span className="font-bold text-primary-dark" dir="ltr">{b.number}</span>, sort: (b) => b.number },
            { key: 'c', header: t('customer'), cell: (b) => <div><div className="font-semibold">{lk.customer.get(b.customerId)?.name}</div><div className="text-xs text-ink/50" dir="ltr">{lk.customer.get(b.customerId)?.phone}</div></div>, sort: (b) => lk.customer.get(b.customerId)?.name || '' },
            { key: 'p', header: t('travelers'), cell: (b) => b.travelers, sort: (b) => b.travelers, align: 'center' },
            { key: 't', header: t('grand_total'), cell: (b) => <Money value={b.tot.total} />, sort: (b) => b.tot.total, align: 'end' },
            { key: 'b', header: t('balance'), cell: (b) => <Money value={b.tot.balance} className={cx(b.tot.balance > 0.01 && b.status !== 'cancelled' ? 'font-semibold text-amber-600' : 'text-ink/40')} />, sort: (b) => b.tot.balance, align: 'end' },
            { key: 's', header: t('status'), cell: (b) => <StatusBadge group="booking_status" value={b.status} />, sort: (b) => b.status }
          ]}
          onRowClick={(b) => navigate('bookings', b.id)}
          compact
        />
      </Card>
      {trip.notes && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm">{trip.notes}</p>}

      <EntityForm
        open={!!dialog}
        title={trip.title}
        initial={dialog || trip}
        fields={fields}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          saveItem(v);
          setDialog(null);
        }}
      />

      {printing && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b0820]/50 p-4 backdrop-blur-sm" onClick={() => setPrinting(false)}>
          <div className="mx-auto max-w-4xl rounded-2xl bg-white p-6 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex justify-end gap-2 no-print">
              <Button onClick={() => setPrinting(false)}>{t('close')}</Button>
              <Button variant="primary" icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button>
            </div>
            <div className="print-area text-[12px] text-[#151130]">
              <div className="flex justify-between border-b-2 border-[#7B2FF2] pb-3">
                <div>
                  <div className="text-base font-extrabold">{lang === 'ar' ? db.settings.companyNameAr : db.settings.companyName}</div>
                  <div className="text-lg font-extrabold text-[#7B2FF2]">{t('manifest')}</div>
                </div>
                <div className="text-end">
                  <div className="font-bold">{trip.code} · {trip.title}</div>
                  <div>{trip.destination}</div>
                  <div>{date(trip.startDate)} → {date(trip.endDate)}</div>
                </div>
              </div>
              <table className="mt-3 w-full border-collapse">
                <thead>
                  <tr className="bg-[#F1EAFF] text-[#5B1FC4]">
                    <th className="p-2 text-start">#</th>
                    <th className="p-2 text-start">{t('customer')}</th>
                    <th className="p-2 text-start">{t('phone')}</th>
                    <th className="p-2 text-start">{t('nationality')}</th>
                    <th className="p-2 text-start">{t('passport_no')}</th>
                    <th className="p-2 text-start">{t('passport_expiry')}</th>
                    <th className="p-2 text-center">{t('travelers')}</th>
                    <th className="p-2 text-start">{t('booking_no')}</th>
                    <th className="p-2 text-end">{t('balance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {live.map((b, i) => {
                    const c = lk.customer.get(b.customerId);
                    return (
                      <tr key={b.id} className="border-b border-[#eee]">
                        <td className="p-2">{i + 1}</td>
                        <td className="p-2 font-semibold">{c?.name}</td>
                        <td className="p-2" dir="ltr">{c?.phone}</td>
                        <td className="p-2">{c?.nationality}</td>
                        <td className="p-2" dir="ltr">{c?.passportNo}</td>
                        <td className="p-2">{c?.passportExpiry ? date(c.passportExpiry) : ''}</td>
                        <td className="p-2 text-center">{b.travelers}</td>
                        <td className="p-2" dir="ltr">{b.number}</td>
                        <td className="p-2 text-end" dir="ltr">{b.tot.balance > 0.01 ? money(b.tot.balance) : '✓'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-3 font-bold">{t('total')}: {seats} / {trip.capacity}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
