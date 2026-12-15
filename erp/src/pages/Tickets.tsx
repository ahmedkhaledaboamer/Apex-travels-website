import { useMemo, useState } from 'react';
import { PlaneIcon, PlaneTakeoffIcon, PlusIcon, RotateCcwIcon, TicketCheckIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, useRouteDialog, type FieldDef } from '../components/EntityForm';
import { Badge, Button, Money, PageHeader, Segmented, Stat, StatusBadge } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { addDays, daysBetween, sum, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { CABIN_CLASSES, TICKET_STATUSES, type Ticket, type TicketStatus } from '../types';

export function Tickets({ openId }: { openId?: string }) {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const [filter, setFilter] = useState<'upcoming' | 'all' | TicketStatus>('upcoming');
  const { saveItem, deleteItems } = useCrud('tickets', (x) => `${x.pnr} ${x.passenger}`);
  const now = today();
  const blank = (): Ticket => ({
    id: '', pnr: '', ticketNo: '', customerId: '', bookingId: '', passenger: '', airlineId: '', from: 'DXB', to: '', departOn: addDays(now, 14), returnOn: '',
    cabin: 'economy', status: 'booked', fare: 0, cost: 0, notes: '', createdAt: now
  });
  const [dialog, setDialog, closeDialog] = useRouteDialog('tickets', openId, db.tickets, blank);
  const airlines = db.suppliers.filter((s) => s.category === 'airline').map((s) => ({ value: s.id, label: s.name }));

  const live = (x: Ticket) => x.status !== 'void' && x.status !== 'refunded';
  const rows = useMemo(
    () => db.tickets.filter((x) => (filter === 'all' ? true : filter === 'upcoming' ? live(x) && x.departOn >= now : x.status === filter)),
    [db.tickets, filter, now]
  );
  const soon = db.tickets.filter((x) => live(x) && x.departOn >= now && daysBetween(now, x.departOn) <= 7);

  const fields = (v: Ticket): FieldDef<Ticket>[] => [
    { key: 'customerId', label: t('customer'), type: 'select', options: opts.customers, placeholder: t('pick_customer'), required: true, wide: true },
    { key: 'passenger', label: t('passenger'), required: true },
    { key: 'airlineId', label: t('airline'), type: 'select', options: airlines.length ? airlines : opts.suppliers, placeholder: t('none') },
    { key: 'pnr', label: t('pnr'), dir: 'ltr', required: true },
    { key: 'ticketNo', label: t('ticket_no'), dir: 'ltr' },
    { key: 'from', label: t('from'), dir: 'ltr', required: true },
    { key: 'to', label: t('to'), dir: 'ltr', required: true },
    { key: 'departOn', label: t('depart_on'), type: 'date', required: true },
    { key: 'returnOn', label: t('return_on'), type: 'date' },
    { key: 'cabin', label: t('cabin'), type: 'select', options: eo('cabin', CABIN_CLASSES) },
    { key: 'status', label: t('status'), type: 'select', options: eo('ticket_status', TICKET_STATUSES) },
    { key: 'fare', label: `${t('fare')} (${db.settings.currency})`, type: 'number', min: 0 },
    { key: 'cost', label: `${t('cost')} (${db.settings.currency})`, type: 'number', min: 0 },
    { key: 'bookingId', label: t('linked_booking'), type: 'select', options: db.bookings.filter((b) => b.customerId === v.customerId).map((b) => ({ value: b.id, label: b.number })), placeholder: t('none'), wide: true },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const columns: Column<Ticket>[] = [
    { key: 'pnr', header: t('pnr'), cell: (x) => <div dir="ltr" className="text-start"><div className="font-mono text-sm font-bold text-primary-dark">{x.pnr}</div><div className="text-[11px] text-ink/45">{x.ticketNo}</div></div>, sort: (x) => x.pnr },
    { key: 'p', header: t('passenger'), cell: (x) => <div><div className="font-semibold">{x.passenger}</div><div className="text-xs text-ink/50">{lk.supplier.get(x.airlineId)?.name}</div></div>, sort: (x) => x.passenger, csv: (x) => x.passenger },
    { key: 'r', header: t('route'), cell: (x) => <span className="font-semibold" dir="ltr">{x.from} → {x.to}</span>, sort: (x) => `${x.from}${x.to}`, csv: (x) => `${x.from}-${x.to}` },
    {
      key: 'd', header: t('depart_on'),
      cell: (x) => {
        const n = daysBetween(now, x.departOn);
        return <span className="text-xs">{date(x.departOn)} {live(x) && n >= 0 && n <= 7 && <Badge tone="amber">{n === 0 ? t('today') : t('in_days', { n })}</Badge>}</span>;
      },
      sort: (x) => x.departOn
    },
    { key: 'ret', header: t('return_on'), cell: (x) => <span className="text-xs">{date(x.returnOn)}</span>, sort: (x) => x.returnOn || '', hideSm: true },
    { key: 'cabin', header: t('cabin'), cell: (x) => <span className="text-xs">{te('cabin', x.cabin)}</span>, sort: (x) => x.cabin, csv: (x) => te('cabin', x.cabin), hideSm: true },
    { key: 'fare', header: t('fare'), cell: (x) => <Money value={x.fare} />, sort: (x) => x.fare, align: 'end', hideSm: true },
    { key: 'b', header: t('linked_booking'), cell: (x) => (x.bookingId ? <button type="button" dir="ltr" className="text-xs text-primary-dark hover:underline" onClick={(e) => { e.stopPropagation(); navigate('bookings', x.bookingId); }}>{lk.booking.get(x.bookingId)?.number}</button> : '—'), sort: (x) => lk.booking.get(x.bookingId)?.number || '', hideSm: true },
    { key: 's', header: t('status'), cell: (x) => <StatusBadge group="ticket_status" value={x.status} />, sort: (x) => x.status, csv: (x) => te('ticket_status', x.status) }
  ];

  return (
    <>
      <PageHeader title={t('tickets')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_ticket')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('flying_7d')} value={soon.length} icon={PlaneTakeoffIcon} tone="amber" onClick={() => setFilter('upcoming')} />
        <Stat label={te('ticket_status', 'issued')} value={db.tickets.filter((x) => x.status === 'issued' || x.status === 'reissued').length} icon={TicketCheckIcon} tone="green" />
        <Stat label={te('ticket_status', 'booked')} value={db.tickets.filter((x) => x.status === 'booked').length} icon={PlaneIcon} tone="blue" onClick={() => setFilter('booked')} />
        <Stat label={te('ticket_status', 'refunded')} value={<Money value={sum(db.tickets.filter((x) => x.status === 'refunded'), (x) => x.fare)} />} icon={RotateCcwIcon} tone="red" onClick={() => setFilter('refunded')} />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(x) => `${x.pnr} ${x.ticketNo} ${x.passenger} ${x.from} ${x.to} ${lk.supplier.get(x.airlineId)?.name || ''}`}
        onRowClick={setDialog}
        onDelete={deleteItems}
        csvName="tickets"
        defaultSort={{ key: 'd', dir: filter === 'upcoming' ? 'asc' : 'desc' }}
        toolbar={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'upcoming', label: t('kpi_upcoming_trips'), count: db.tickets.filter((x) => live(x) && x.departOn >= now).length },
              ...TICKET_STATUSES.map((s) => ({ value: s, label: te('ticket_status', s), count: db.tickets.filter((x) => x.status === s).length })),
              { value: 'all', label: t('all'), count: db.tickets.length }
            ]}
          />
        }
      />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? `${dialog.pnr} · ${dialog.passenger}` : t('new_ticket')}
        initial={dialog || blank()}
        fields={fields}
        size="lg"
        onPatch={(next, patch) => {
          if ('customerId' in patch) {
            const c = db.customers.find((x) => x.id === patch.customerId);
            return { ...next, bookingId: '', passenger: next.passenger || c?.name || '' };
          }
          return { ...next, pnr: next.pnr.toUpperCase(), from: next.from.toUpperCase(), to: next.to.toUpperCase() };
        }}
        onClose={closeDialog}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          closeDialog();
        }}
      />
    </>
  );
}
