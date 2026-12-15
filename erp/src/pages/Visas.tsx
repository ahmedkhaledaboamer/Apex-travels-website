import { useMemo, useState } from 'react';
import { AlarmClockIcon, CheckCircle2Icon, LoaderIcon, PlusIcon, StampIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, useRouteDialog, type FieldDef } from '../components/EntityForm';
import { Badge, Button, PageHeader, Segmented, Stat, StatusBadge } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { addDays, daysBetween, nextNumber, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { VISA_STATUSES, VISA_TYPES, type Visa, type VisaStatus } from '../types';

const DONE: VisaStatus[] = ['approved', 'rejected', 'delivered'];

export function Visas({ openId }: { openId?: string }) {
  const { t, te, date, pct } = useI18n();
  const { db, save } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const [filter, setFilter] = useState<'active' | 'all' | VisaStatus>('active');
  const { saveItem, deleteItems } = useCrud('visas', (v) => `${v.number} ${v.applicant}`);
  const blank = (): Visa => ({
    id: '', number: nextNumber(db.settings.visaPrefix || 'VS-', db.visas.map((v) => v.number)), customerId: '', bookingId: '', applicant: '', passportNo: '',
    country: '', visaType: 'tourist', status: 'documents', submittedOn: '', expectedOn: addDays(today(), 15), decisionOn: '', supplierId: '', assigneeId: '', notes: '', createdAt: today()
  });
  const [dialog, setDialog, closeDialog] = useRouteDialog('visas', openId, db.visas, blank);
  const now = today();

  const isLate = (v: Visa) => !DONE.includes(v.status) && !!v.expectedOn && v.expectedOn < now;
  const rows = useMemo(
    () => db.visas.filter((v) => (filter === 'all' ? true : filter === 'active' ? !DONE.includes(v.status) : v.status === filter)),
    [db.visas, filter]
  );
  const decided = db.visas.filter((v) => v.status === 'approved' || v.status === 'delivered' || v.status === 'rejected');
  const approved = decided.filter((v) => v.status !== 'rejected').length;

  const fields = (v: Visa): FieldDef<Visa>[] => [
    { key: 'customerId', label: t('customer'), type: 'select', options: opts.customers, placeholder: t('pick_customer'), required: true, wide: true },
    { key: 'applicant', label: t('applicant'), required: true },
    { key: 'passportNo', label: t('passport_no'), dir: 'ltr' },
    { key: 'country', label: t('country'), required: true },
    { key: 'visaType', label: t('visa_type'), type: 'select', options: eo('visa_type', VISA_TYPES) },
    { key: 'status', label: t('status'), type: 'select', options: eo('visa_status', VISA_STATUSES) },
    { key: 'bookingId', label: t('linked_booking'), type: 'select', options: db.bookings.filter((b) => b.customerId === v.customerId).map((b) => ({ value: b.id, label: b.number })), placeholder: t('none') },
    { key: 'submittedOn', label: t('submitted_on'), type: 'date' },
    { key: 'expectedOn', label: t('expected_on'), type: 'date' },
    { key: 'decisionOn', label: t('decision_on'), type: 'date' },
    { key: 'supplierId', label: t('supplier'), type: 'select', options: opts.suppliers, placeholder: t('none') },
    { key: 'assigneeId', label: t('assignee'), type: 'select', options: opts.employees, placeholder: t('none') },
    { key: 'number', label: t('visa_no'), dir: 'ltr' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const columns: Column<Visa>[] = [
    { key: 'n', header: t('visa_no'), cell: (v) => <span className="text-xs font-bold text-primary-dark" dir="ltr">{v.number}</span>, sort: (v) => v.number },
    { key: 'a', header: t('applicant'), cell: (v) => <div><div className="font-semibold">{v.applicant}</div><div className="text-xs text-ink/50" dir="ltr">{v.passportNo}</div></div>, sort: (v) => v.applicant, csv: (v) => v.applicant },
    { key: 'c', header: t('country'), cell: (v) => <div><div>{v.country}</div><div className="text-xs text-ink/50">{te('visa_type', v.visaType)}</div></div>, sort: (v) => v.country, csv: (v) => v.country },
    { key: 'b', header: t('linked_booking'), cell: (v) => (v.bookingId ? <button type="button" dir="ltr" className="text-xs text-primary-dark hover:underline" onClick={(e) => { e.stopPropagation(); navigate('bookings', v.bookingId); }}>{lk.booking.get(v.bookingId)?.number}</button> : '—'), sort: (v) => lk.booking.get(v.bookingId)?.number || '', hideSm: true },
    { key: 'sub', header: t('submitted_on'), cell: (v) => <span className="text-xs">{date(v.submittedOn)}</span>, sort: (v) => v.submittedOn || '', hideSm: true },
    {
      key: 'exp', header: t('expected_on'),
      cell: (v) => (isLate(v) ? <Badge tone="red">{t('late')} · {date(v.expectedOn)}</Badge> : <span className="text-xs">{date(v.expectedOn)}</span>),
      sort: (v) => v.expectedOn || ''
    },
    { key: 's', header: t('status'), cell: (v) => <StatusBadge group="visa_status" value={v.status} />, sort: (v) => VISA_STATUSES.indexOf(v.status), csv: (v) => te('visa_status', v.status) },
    { key: 'who', header: t('assignee'), cell: (v) => <span className="text-xs text-ink/60">{lk.employee.get(v.assigneeId)?.name || '—'}</span>, sort: (v) => lk.employee.get(v.assigneeId)?.name || '', hideSm: true },
    {
      key: 'next', header: '',
      cell: (v) => {
        const i = VISA_STATUSES.indexOf(v.status);
        const nextStatus = v.status === 'approved' ? 'delivered' : i < 2 ? VISA_STATUSES[i + 1] : null;
        if (!nextStatus) return null;
        return (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              save('visas', { id: v.id, status: nextStatus, submittedOn: nextStatus === 'submitted' && !v.submittedOn ? now : v.submittedOn }, `${v.number}: ${te('visa_status', nextStatus)}`);
            }}
          >
            → {te('visa_status', nextStatus)}
          </Button>
        );
      },
      align: 'end'
    }
  ];

  return (
    <>
      <PageHeader title={t('visas')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_visa')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('in_process')} value={db.visas.filter((v) => !DONE.includes(v.status)).length} icon={LoaderIcon} tone="blue" onClick={() => setFilter('active')} />
        <Stat label={t('late')} value={db.visas.filter(isLate).length} icon={AlarmClockIcon} tone="red" />
        <Stat label={te('visa_status', 'approved')} value={db.visas.filter((v) => v.status === 'approved').length} sub={te('visa_status', 'delivered') + ': ' + db.visas.filter((v) => v.status === 'delivered').length} icon={CheckCircle2Icon} tone="green" onClick={() => setFilter('approved')} />
        <Stat label={t('approval_rate')} value={decided.length ? pct(approved / decided.length) : '—'} sub={`${approved} / ${decided.length}`} icon={StampIcon} tone="violet" />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(v) => `${v.number} ${v.applicant} ${v.passportNo} ${v.country} ${lk.customer.get(v.customerId)?.name || ''}`}
        onRowClick={setDialog}
        onDelete={deleteItems}
        csvName="visas"
        defaultSort={{ key: 'exp', dir: 'asc' }}
        toolbar={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'active', label: t('in_process'), count: db.visas.filter((v) => !DONE.includes(v.status)).length },
              ...(['approved', 'rejected', 'delivered'] as const).map((s) => ({ value: s, label: te('visa_status', s), count: db.visas.filter((v) => v.status === s).length })),
              { value: 'all', label: t('all'), count: db.visas.length }
            ]}
          />
        }
      />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? `${dialog.number} · ${dialog.applicant}` : t('new_visa')}
        initial={dialog || blank()}
        fields={fields}
        onPatch={(next, patch) => {
          // Picking a customer fills the applicant and passport.
          if ('customerId' in patch) {
            const c = db.customers.find((x) => x.id === patch.customerId);
            return { ...next, bookingId: '', applicant: next.applicant || c?.name || '', passportNo: next.passportNo || c?.passportNo || '' };
          }
          return next;
        }}
        onClose={closeDialog}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          closeDialog();
        }}
        extra={(v) => {
          const c = db.customers.find((x) => x.id === v.customerId);
          const days = c?.passportExpiry ? daysBetween(today(), c.passportExpiry) : null;
          return days !== null && days < 180 ? (
            <p className="rounded-xl bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-700">
              {t('passport_expiry')}: {date(c!.passportExpiry)} ({days < 0 ? t('overdue') : t('days_left', { n: days })})
            </p>
          ) : null;
        }}
      />
    </>
  );
}
