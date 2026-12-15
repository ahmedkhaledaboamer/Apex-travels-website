import { useMemo, useState } from 'react';
import { AlarmClockIcon, CheckCircle2Icon, MessageCircleIcon, PrinterIcon, ReceiptTextIcon, WalletIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { PaymentDialog, newPayment } from '../components/Dialogs';
import { Badge, IconButton, Money, PageHeader, Segmented, Stat, StatusBadge } from '../components/ui';
import { useI18n } from '../i18n';
import { agingBucket, bookingTotals, daysBetween, dueDate, isActive, sum, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import type { Payment } from '../types';
import { InvoiceModal } from './Bookings';

/** Invoices = confirmed and completed bookings, with due date (booking date + payment terms) and payment state. */
export function Invoices() {
  const { t, date, money, lang } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const [filter, setFilter] = useState<'open' | 'overdue' | 'paid' | 'all'>('open');
  const [printing, setPrinting] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const now = today();

  const rows = useMemo(
    () =>
      db.bookings.filter(isActive).map((b) => {
        const tot = bookingTotals(db, b);
        const due = dueDate(db, b);
        const overdue = daysBetween(due, now);
        const state = tot.balance <= 0.01 ? 'paid' : overdue > 0 ? 'overdue' : 'open';
        return { ...b, tot, due, overdue, state };
      }),
    [db, now]
  );
  type Row = (typeof rows)[number];
  const shown = rows.filter((r) => (filter === 'all' ? true : filter === 'open' ? r.state !== 'paid' : r.state === filter));

  const remind = (r: Row) => {
    const c = lk.customer.get(r.customerId);
    if (!c) return;
    const text = t('reminder_text', {
      name: c.name,
      amount: `${money(r.tot.balance, { decimals: true })} ${db.settings.currency}`,
      number: r.number,
      company: lang === 'ar' ? db.settings.companyNameAr || db.settings.companyName : db.settings.companyName
    });
    window.open(`https://wa.me/${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const columns: Column<Row>[] = [
    { key: 'n', header: t('invoice'), cell: (r) => <span className="font-bold text-primary-dark" dir="ltr">{r.number}</span>, sort: (r) => r.number },
    { key: 'c', header: t('customer'), cell: (r) => <div><div className="font-semibold">{lk.customer.get(r.customerId)?.name}</div><div className="text-xs text-ink/50" dir="ltr">{lk.customer.get(r.customerId)?.phone}</div></div>, sort: (r) => lk.customer.get(r.customerId)?.name || '', csv: (r) => lk.customer.get(r.customerId)?.name || '' },
    { key: 'd', header: t('date'), cell: (r) => <span className="text-xs">{date(r.date)}</span>, sort: (r) => r.date, hideSm: true },
    { key: 'due', header: t('due_date'), cell: (r) => <span className="text-xs">{date(r.due)}</span>, sort: (r) => r.due },
    { key: 'tot', header: t('grand_total'), cell: (r) => <Money value={r.tot.total} />, sort: (r) => r.tot.total, align: 'end' },
    { key: 'vat', header: t('vat'), cell: (r) => <Money value={r.tot.vat} className="text-ink/55" />, sort: (r) => r.tot.vat, align: 'end', hideSm: true },
    { key: 'bal', header: t('balance'), cell: (r) => (r.state === 'paid' ? <Badge tone="green">{t('inv_paid')}</Badge> : <Money value={r.tot.balance} className="font-bold text-amber-600" />), sort: (r) => r.tot.balance, align: 'end' },
    {
      key: 'st', header: t('status'),
      cell: (r) => (r.state === 'paid' ? <Badge tone="green">{t('inv_paid')}</Badge> : r.state === 'overdue' ? <StatusBadge group="aging" value={agingBucket(r.overdue)} /> : <Badge tone="blue">{t('inv_open')}</Badge>),
      sort: (r) => r.overdue, csv: (r) => (r.state === 'overdue' ? `${t('inv_overdue')} ${r.overdue}` : r.state)
    },
    {
      key: 'act', header: '',
      cell: (r) => (
        <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
          <IconButton icon={PrinterIcon} label={t('print')} onClick={() => setPrinting(r.id)} />
          {r.state !== 'paid' && <IconButton icon={WalletIcon} label={t('record_payment')} onClick={() => setPayment(newPayment(db, { customerId: r.customerId, bookingId: r.id, amount: r.tot.balance }))} />}
          {r.state !== 'paid' && <IconButton icon={MessageCircleIcon} label={t('send_reminder')} onClick={() => remind(r)} />}
        </div>
      ),
      align: 'end'
    }
  ];

  const open = rows.filter((r) => r.state !== 'paid');
  const overdue = rows.filter((r) => r.state === 'overdue');

  return (
    <>
      <PageHeader title={t('invoices')} subtitle={`${t('payment_terms')}: ${db.settings.paymentTermsDays}`} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('outstanding')} value={<Money value={sum(open, (r) => r.tot.balance)} />} sub={`${open.length} ${t('invoices')}`} icon={ReceiptTextIcon} tone="blue" onClick={() => setFilter('open')} />
        <Stat label={t('overdue_amount')} value={<Money value={sum(overdue, (r) => r.tot.balance)} className="text-red-600" />} sub={`${overdue.length} ${t('invoices')}`} icon={AlarmClockIcon} tone="red" onClick={() => setFilter('overdue')} />
        <Stat label={t('inv_paid')} value={rows.filter((r) => r.state === 'paid').length} icon={CheckCircle2Icon} tone="green" onClick={() => setFilter('paid')} />
        <Stat label={t('vat_output')} value={<Money value={sum(rows, (r) => r.tot.vat)} />} tone="violet" onClick={() => navigate('vat')} />
      </div>
      <DataTable
        rows={shown}
        columns={columns}
        searchText={(r) => `${r.number} ${lk.customer.get(r.customerId)?.name} ${lk.customer.get(r.customerId)?.phone}`}
        onRowClick={(r) => navigate('bookings', r.id)}
        csvName="invoices"
        defaultSort={{ key: 'due', dir: filter === 'paid' ? 'desc' : 'asc' }}
        toolbar={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'open', label: t('inv_open'), count: open.length },
              { value: 'overdue', label: t('inv_overdue'), count: overdue.length },
              { value: 'paid', label: t('inv_paid'), count: rows.length - open.length },
              { value: 'all', label: t('all'), count: rows.length }
            ]}
          />
        }
      />
      {printing && <InvoiceModal booking={db.bookings.find((b) => b.id === printing)!} onClose={() => setPrinting(null)} />}
      <PaymentDialog value={payment} onClose={() => setPayment(null)} />
    </>
  );
}
