import { useMemo, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, MailIcon, MessageCircleIcon, PencilIcon, PhoneIcon, PlusIcon, PrinterIcon, TicketIcon, Trash2Icon, WalletIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { CustomerDialog, PaymentDialog, newCustomer, newPayment } from '../components/Dialogs';
import { useCrud } from '../components/EntityForm';
import { Badge, Button, Card, IconButton, Modal, Money, PageHeader, Segmented, Stat, StatusBadge } from '../components/ui';
import { useI18n } from '../i18n';
import { bookingTotals, customerStats, daysBetween, isActive, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import type { Customer, CustomerType, Payment } from '../types';

export function Customers({ openNew, preset }: { openNew?: boolean; preset?: 'company' }) {
  const { t, date, te } = useI18n();
  const { db } = useStore();
  const [dialog, setDialog] = useState<Customer | null>(() => (openNew ? newCustomer(db, preset ? { type: 'company' } : {}) : null));
  const [type, setType] = useState<'all' | CustomerType | 'owing'>(preset || 'all');
  const { deleteItems } = useCrud('customers', (c) => c.name);

  const rows = useMemo(() => db.customers.map((c) => ({ ...c, st: customerStats(db, c.id) })), [db]);
  type Row = (typeof rows)[number];
  const shown = rows.filter((c) => (type === 'all' ? true : type === 'owing' ? c.st.balance > 0.01 : c.type === type));

  const columns: Column<Row>[] = [
    { key: 'code', header: t('customer_code'), cell: (c) => <span className="text-xs text-ink/50" dir="ltr">{c.code}</span>, sort: (c) => c.code, hideSm: true },
    {
      key: 'name', header: t('name'),
      cell: (c) => (
        <div>
          <div className="font-semibold">{c.name}</div>
          <div className="text-xs text-ink/50" dir="ltr">{c.phone}</div>
        </div>
      ),
      sort: (c) => c.name,
      csv: (c) => c.name
    },
    { key: 'phone', header: t('phone'), cell: () => null, csv: (c) => c.phone, csvOnly: true },
    { key: 'email', header: t('email'), cell: () => null, csv: (c) => c.email, csvOnly: true },
    { key: 'type', header: t('customer_type'), cell: (c) => <Badge tone={c.type === 'company' ? 'violet' : 'gray'}>{te('customer_type', c.type)}</Badge>, sort: (c) => c.type, csv: (c) => te('customer_type', c.type), hideSm: true },
    { key: 'nat', header: t('nationality'), cell: (c) => c.nationality || '—', sort: (c) => c.nationality, hideSm: true },
    { key: 'source', header: t('source'), cell: (c) => <span className="text-xs">{te('source', c.source)}</span>, sort: (c) => c.source, csv: (c) => te('source', c.source), hideSm: true },
    { key: 'count', header: t('bookings_count'), cell: (c) => c.st.count, sort: (c) => c.st.count, align: 'center' },
    { key: 'billed', header: t('billed'), cell: (c) => <Money value={c.st.billed} />, sort: (c) => c.st.billed, align: 'end', hideSm: true },
    { key: 'balance', header: t('balance'), cell: (c) => (c.st.balance > 0.01 ? <Money value={c.st.balance} className="font-semibold text-amber-600" /> : <span className="text-ink/30">0</span>), sort: (c) => c.st.balance, align: 'end' },
    { key: 'last', header: t('last_booking'), cell: (c) => <span className="text-xs text-ink/60">{date(c.st.last)}</span>, sort: (c) => c.st.last, hideSm: true }
  ];

  return (
    <>
      <PageHeader
        title={preset === 'company' ? t('companies') : t('customers')}
        actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(newCustomer(db, preset ? { type: 'company' } : {}))}>{t('new_customer')}</Button>}
      />
      <DataTable
        rows={shown}
        columns={columns}
        searchText={(c) => `${c.name} ${c.code} ${c.phone} ${c.email} ${c.passportNo} ${c.nationality}`}
        onRowClick={(c) => navigate('customers', c.id)}
        onDelete={deleteItems}
        csvName="customers"
        defaultSort={{ key: 'last', dir: 'desc' }}
        toolbar={
          preset ? undefined : <Segmented
            value={type}
            onChange={setType}
            options={[
              { value: 'all', label: t('all'), count: rows.length },
              { value: 'individual', label: te('customer_type', 'individual'), count: rows.filter((c) => c.type === 'individual').length },
              { value: 'company', label: te('customer_type', 'company'), count: rows.filter((c) => c.type === 'company').length },
              { value: 'owing', label: t('balance'), count: rows.filter((c) => c.st.balance > 0.01).length }
            ]}
          />
        }
      />
      <CustomerDialog value={dialog} onClose={() => { setDialog(null); if (openNew) navigate('customers'); }} />
    </>
  );
}

export function CustomerDetail({ id }: { id: string }) {
  const { t, date, te, dir, lang, money } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const [dialog, setDialog] = useState<Customer | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [statement, setStatement] = useState(false);
  const [tab, setTab] = useState<'bookings' | 'payments' | 'leads'>('bookings');
  const { deleteItems } = useCrud('customers', (c) => c.name);
  const c = db.customers.find((x) => x.id === id);
  const Back = dir === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  if (!c) {
    return (
      <Card>
        <p className="text-sm text-ink/60">{t('no_results')}</p>
        <Button className="mt-3" onClick={() => navigate('customers')}>{t('customers')}</Button>
      </Card>
    );
  }
  const st = customerStats(db, c.id);
  const bookings = db.bookings.filter((b) => b.customerId === c.id).sort((a, b) => b.date.localeCompare(a.date));
  const payments = db.payments.filter((p) => p.customerId === c.id).sort((a, b) => b.date.localeCompare(a.date));
  const leads = db.leads.filter((l) => l.customerId === c.id);
  const profit = bookings.filter(isActive).reduce((a, b) => a + bookingTotals(db, b).profit, 0);
  const passportDays = c.passportExpiry ? daysBetween(today(), c.passportExpiry) : null;
  const wa = c.phone.replace(/[^\d]/g, '');

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <IconButton icon={Back} label={t('customers')} onClick={() => navigate('customers')} className="mt-1" />
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold">
              {c.name}
              <Badge tone={c.type === 'company' ? 'violet' : 'gray'}>{te('customer_type', c.type)}</Badge>
            </h1>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/60">
              <span dir="ltr">{c.code}</span>
              {c.phone && <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 hover:text-primary-dark"><PhoneIcon className="h-3.5 w-3.5" /><span dir="ltr">{c.phone}</span></a>}
              {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-emerald-600"><MessageCircleIcon className="h-3.5 w-3.5" />WhatsApp</a>}
              {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-primary-dark"><MailIcon className="h-3.5 w-3.5" />{c.email}</a>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon={PencilIcon} onClick={() => setDialog(c)}>{t('edit')}</Button>
          <Button icon={PrinterIcon} onClick={() => setStatement(true)}>{t('statement')}</Button>
          <Button icon={WalletIcon} onClick={() => setPayment(newPayment(db, { customerId: c.id }))}>{t('record_payment')}</Button>
          <Button variant="primary" icon={TicketIcon} onClick={() => navigate('bookings', `new:customer:${c.id}`)}>{t('new_booking')}</Button>
          <IconButton icon={Trash2Icon} tone="danger" label={t('delete')} className="h-10 w-10" onClick={async () => (await deleteItems([c.id])) && navigate('customers')} />
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('bookings_count')} value={st.count} icon={TicketIcon} tone="violet" />
        <Stat label={t('billed')} value={<Money value={st.billed} />} tone="blue" />
        <Stat label={t('paid')} value={<Money value={st.paid} />} tone="green" />
        <Stat label={t('balance')} value={<Money value={st.balance} className={st.balance > 0.01 ? 'text-amber-600' : ''} />} sub={`${t('profit')}: ${money(profit)}`} tone="amber" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card title={t('details')}>
          <dl className="space-y-3 text-sm">
            {[
              [t('nationality'), c.nationality],
              [t('source'), te('source', c.source)],
              [t('passport_no'), c.passportNo],
              [t('passport_expiry'), c.passportExpiry ? date(c.passportExpiry) : ''],
              [t('created'), date(c.createdAt)]
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-ink/55">{k}</dt>
                <dd className="text-end font-semibold">{v || '—'}</dd>
              </div>
            ))}
          </dl>
          {passportDays !== null && passportDays < 180 && (
            <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {passportDays < 0 ? t('overdue') : t('days_left', { n: passportDays })} — {t('passport_expiry')}
            </p>
          )}
          {c.notes && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-muted p-3 text-xs">{c.notes}</p>}
        </Card>

        <div className="min-w-0">
          <div className="mb-3">
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'bookings', label: t('bookings'), count: bookings.length },
                { value: 'payments', label: t('payments'), count: payments.length },
                { value: 'leads', label: t('leads'), count: leads.length }
              ]}
            />
          </div>
          {tab === 'bookings' && (
            <DataTable
              rows={bookings.map((b) => ({ ...b, tot: bookingTotals(db, b) }))}
              columns={[
                { key: 'n', header: t('booking_no'), cell: (b) => <span className="font-bold text-primary-dark" dir="ltr">{b.number}</span> },
                { key: 'd', header: t('description'), cell: (b) => <span className="text-xs">{b.tripId ? lk.trip.get(b.tripId)?.title : b.lines.map((l) => l.description).join(' · ')}</span>, className: 'max-w-[260px] truncate' },
                { key: 'date', header: t('travel_date'), cell: (b) => date(b.travelDate || b.date) },
                { key: 'total', header: t('grand_total'), cell: (b) => <Money value={b.tot.total} />, align: 'end' },
                { key: 'bal', header: t('balance'), cell: (b) => (b.status === 'cancelled' || b.status === 'draft' ? '—' : <Money value={b.tot.balance} className={b.tot.balance > 0.01 ? 'text-amber-600 font-semibold' : 'text-ink/40'} />), align: 'end' },
                { key: 's', header: t('status'), cell: (b) => <StatusBadge group="booking_status" value={b.status} /> }
              ]}
              onRowClick={(b) => navigate('bookings', b.id)}
              compact
            />
          )}
          {tab === 'payments' && (
            <DataTable
              rows={payments}
              columns={[
                { key: 'n', header: t('receipt_no'), cell: (p) => <span className="font-semibold" dir="ltr">{p.number}</span> },
                { key: 'date', header: t('date'), cell: (p) => date(p.date) },
                { key: 'b', header: t('linked_booking'), cell: (p) => <span dir="ltr">{lk.booking.get(p.bookingId)?.number || '—'}</span> },
                { key: 'm', header: t('method'), cell: (p) => te('method', p.method) },
                { key: 'a', header: t('amount'), cell: (p) => <Money value={p.amount} className="font-semibold text-emerald-600" />, align: 'end' }
              ]}
              onRowClick={(p) => setPayment(p)}
              compact
            />
          )}
          {tab === 'leads' && (
            <DataTable
              rows={leads}
              columns={[
                { key: 'i', header: t('interest'), cell: (l) => te('service_cat', l.interest) },
                { key: 'd', header: t('destination'), cell: (l) => l.destination },
                { key: 'c', header: t('campaign'), cell: (l) => lk.campaign.get(l.campaignId)?.name || '—' },
                { key: 's', header: t('status'), cell: (l) => <StatusBadge group="lead_status" value={l.status} /> },
                { key: 'date', header: t('created'), cell: (l) => date(l.createdAt) }
              ]}
              compact
            />
          )}
        </div>
      </div>

      <CustomerDialog value={dialog} onClose={() => setDialog(null)} />
      <PaymentDialog value={payment} onClose={() => setPayment(null)} />
      {statement && (
        <Modal open onClose={() => setStatement(false)} title={`${t('statement')} · ${c.name}`} size="lg" footer={<Button variant="primary" icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button>}>
          <Statement customer={c} lang={lang} />
        </Modal>
      )}
    </>
  );
}

/** Customer statement: invoices (debit) and payments (credit) with a running balance. */
function Statement({ customer, lang }: { customer: Customer; lang: string }) {
  const { t, date, money } = useI18n();
  const { db } = useStore();
  const s = db.settings;
  const entries = [
    ...db.bookings.filter((b) => b.customerId === customer.id && isActive(b)).map((b) => ({ date: b.date, ref: b.number, text: b.lines.map((l) => l.description).join(' · '), debit: bookingTotals(db, b).total, credit: 0 })),
    ...db.payments.filter((p) => p.customerId === customer.id).map((p) => ({ date: p.date, ref: p.number, text: t('receipt'), debit: 0, credit: p.amount }))
  ].sort((a, b) => a.date.localeCompare(b.date) || b.debit - a.debit);
  let run = 0;
  const m = (n: number) => money(n, { decimals: true });
  return (
    <div className="print-area bg-white p-2 text-[12px] text-[#151130]">
      <div className="flex justify-between border-b-2 border-[#7B2FF2] pb-3">
        <div>
          <div className="text-base font-extrabold">{lang === 'ar' ? s.companyNameAr || s.companyName : s.companyName}</div>
          <div className="text-xs text-[#555]" dir="ltr">{s.phone} · {s.email}</div>
        </div>
        <div className="text-end">
          <div className="text-lg font-extrabold text-[#7B2FF2]">{t('statement')}</div>
          <div className="text-xs">{date(today())}</div>
        </div>
      </div>
      <div className="mt-3 font-bold">{customer.name} <span className="font-normal text-[#555]" dir="ltr">· {customer.code} · {customer.phone}</span></div>
      <table className="mt-3 w-full border-collapse">
        <thead>
          <tr className="bg-[#F1EAFF] text-[#5B1FC4]">
            <th className="p-2 text-start">{t('date')}</th>
            <th className="p-2 text-start">{t('reference')}</th>
            <th className="p-2 text-start">{t('description')}</th>
            <th className="p-2 text-end">{t('billed')}</th>
            <th className="p-2 text-end">{t('paid')}</th>
            <th className="p-2 text-end">{t('balance')}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => {
            run += e.debit - e.credit;
            return (
              <tr key={i} className="border-b border-[#eee]">
                <td className="p-2 whitespace-nowrap">{date(e.date)}</td>
                <td className="p-2" dir="ltr">{e.ref}</td>
                <td className="p-2">{e.text}</td>
                <td className="p-2 text-end" dir="ltr">{e.debit ? m(e.debit) : ''}</td>
                <td className="p-2 text-end" dir="ltr">{e.credit ? m(e.credit) : ''}</td>
                <td className="p-2 text-end font-semibold" dir="ltr">{m(run)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-3 text-end text-sm font-extrabold">
        {t('balance')} ({s.currency}): <span dir="ltr">{m(run)}</span>
      </div>
    </div>
  );
}
