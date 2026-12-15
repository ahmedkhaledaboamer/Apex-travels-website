import { useMemo, useState } from 'react';
import { PlusIcon, PrinterIcon, WalletIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { PaymentDialog, newPayment } from '../components/Dialogs';
import { useCrud, useRouteDialog } from '../components/EntityForm';
import { Button, IconButton, Modal, Money, PageHeader, Select, Stat } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { sum, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { PAYMENT_METHODS, type Payment, type PaymentMethod } from '../types';

export function Payments({ openId }: { openId?: string }) {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const [printing, setPrinting] = useState<Payment | null>(null);
  const [method, setMethod] = useState<'' | PaymentMethod>('');
  const [month, setMonth] = useState(today().slice(0, 7));
  const { deleteItems } = useCrud('payments', (p) => p.number);
  const [dialog, setDialog, closeDialog] = useRouteDialog('payments', openId, db.payments, () => newPayment(db));

  const months = useMemo(() => [...new Set(db.payments.map((p) => p.date.slice(0, 7)))].sort().reverse(), [db.payments]);
  const rows = db.payments.filter((p) => (!method || p.method === method) && (!month || p.date.startsWith(month)));
  const byMethod = PAYMENT_METHODS.map((m) => ({ m, v: sum(rows.filter((p) => p.method === m), (p) => p.amount) })).filter((x) => x.v > 0);

  const columns: Column<Payment>[] = [
    { key: 'n', header: t('receipt_no'), cell: (p) => <span className="font-semibold" dir="ltr">{p.number}</span>, sort: (p) => p.number },
    { key: 'date', header: t('date'), cell: (p) => date(p.date), sort: (p) => p.date },
    { key: 'c', header: t('customer'), cell: (p) => <button type="button" className="font-semibold hover:text-primary-dark" onClick={(e) => { e.stopPropagation(); navigate('customers', p.customerId); }}>{lk.customer.get(p.customerId)?.name || '—'}</button>, sort: (p) => lk.customer.get(p.customerId)?.name || '', csv: (p) => lk.customer.get(p.customerId)?.name || '' },
    { key: 'b', header: t('linked_booking'), cell: (p) => (p.bookingId ? <button type="button" dir="ltr" className="text-primary-dark hover:underline" onClick={(e) => { e.stopPropagation(); navigate('bookings', p.bookingId); }}>{lk.booking.get(p.bookingId)?.number}</button> : '—'), sort: (p) => lk.booking.get(p.bookingId)?.number || '', hideSm: true },
    { key: 'm', header: t('method'), cell: (p) => te('method', p.method), sort: (p) => p.method, csv: (p) => te('method', p.method), hideSm: true },
    { key: 'r', header: t('reference'), cell: (p) => <span className="text-xs text-ink/50">{p.reference}</span>, sort: (p) => p.reference, hideSm: true },
    { key: 'a', header: t('amount'), cell: (p) => <Money value={p.amount} className="font-bold text-emerald-600" />, sort: (p) => p.amount, align: 'end' },
    { key: 'print', header: '', cell: (p) => <IconButton icon={PrinterIcon} label={t('print')} onClick={(e) => { e.stopPropagation(); setPrinting(p); }} />, align: 'end' }
  ];

  return (
    <>
      <PageHeader title={t('payments')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(newPayment(db))}>{t('new_payment')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('total')} value={<Money value={sum(rows, (p) => p.amount)} />} sub={t('rows', { n: rows.length })} icon={WalletIcon} tone="green" />
        {byMethod.slice(0, 3).map((x) => <Stat key={x.m} label={te('method', x.m)} value={<Money value={x.v} />} tone="gray" />)}
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(p) => `${p.number} ${lk.customer.get(p.customerId)?.name} ${lk.booking.get(p.bookingId)?.number || ''} ${p.reference}`}
        onRowClick={setDialog}
        onDelete={deleteItems}
        csvName={`receipts-${month || 'all'}`}
        defaultSort={{ key: 'date', dir: 'desc' }}
        toolbar={
          <>
            <Select value={month} onChange={(e) => setMonth(e.target.value)} options={months.map((m) => ({ value: m, label: m }))} placeholder={t('all')} className="h-10 w-36" />
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod | '')} options={eo('method', PAYMENT_METHODS)} placeholder={t('method')} className="h-10 w-40" />
          </>
        }
        footer={
          <tr className="border-t border-line/10 font-bold">
            <td colSpan={7} className="px-4 py-3 text-end">{t('total')}</td>
            <td className="px-4 py-3 text-end"><Money value={sum(rows, (p) => p.amount)} /></td>
            <td />
          </tr>
        }
      />
      <PaymentDialog value={dialog} onClose={closeDialog} />
      {printing && <ReceiptModal payment={printing} onClose={() => setPrinting(null)} />}
    </>
  );
}

export function ReceiptModal({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const { t, te, date, money, lang } = useI18n();
  const { db } = useStore();
  const s = db.settings;
  const c = db.customers.find((x) => x.id === payment.customerId);
  const b = db.bookings.find((x) => x.id === payment.bookingId);
  return (
    <Modal open onClose={onClose} title={`${t('receipt')} · ${payment.number}`} footer={<><Button onClick={onClose}>{t('close')}</Button><Button variant="primary" icon={PrinterIcon} onClick={() => window.print()}>{t('print')}</Button></>}>
      <div className="print-area bg-white p-2 text-[13px] text-[#151130]">
        <div className="flex justify-between border-b-2 border-[#7B2FF2] pb-3">
          <div>
            <div className="text-base font-extrabold">{lang === 'ar' ? s.companyNameAr || s.companyName : s.companyName}</div>
            <div className="text-xs text-[#555]" dir="ltr">{s.phone} · {s.email}</div>
            {s.trn && <div className="text-xs text-[#555]">{t('trn')}: {s.trn}</div>}
          </div>
          <div className="text-end">
            <div className="text-lg font-extrabold text-[#7B2FF2]">{t('receipt')}</div>
            <div className="text-xs" dir="ltr">{payment.number}</div>
            <div className="text-xs">{date(payment.date)}</div>
          </div>
        </div>
        <div className="mt-5 space-y-3">
          <Row k={lang === 'ar' ? 'استلمنا من' : 'Received from'} v={c?.name || ''} />
          <Row k={t('amount')} v={`${money(payment.amount, { decimals: true })} ${s.currency}`} big />
          <Row k={t('method')} v={`${te('method', payment.method)}${payment.reference ? ` · ${payment.reference}` : ''}`} />
          {b && <Row k={t('linked_booking')} v={`${b.number} · ${b.lines.map((l) => l.description).join(' · ')}`} />}
          {payment.notes && <Row k={t('notes')} v={payment.notes} />}
        </div>
        <div className="mt-12 grid grid-cols-2 gap-8 text-center text-xs text-[#555]">
          <div className="border-t border-[#999] pt-2">{lang === 'ar' ? 'توقيع المستلم' : 'Received by'}</div>
          <div className="border-t border-[#999] pt-2">{lang === 'ar' ? 'توقيع العميل' : 'Customer'}</div>
        </div>
      </div>
    </Modal>
  );
}

const Row = ({ k, v, big }: { k: string; v: string; big?: boolean }) => (
  <div className="flex gap-3 border-b border-dashed border-[#ddd] pb-2">
    <span className="w-32 shrink-0 font-semibold text-[#555]">{k}</span>
    <span className={big ? 'text-lg font-extrabold' : ''}>{v}</span>
  </div>
);
