import { useMemo, useState } from 'react';
import { CheckCircle2Icon, MessageSquareWarningIcon, PlusIcon, StarIcon, TimerIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, useRouteDialog, type FieldDef } from '../components/EntityForm';
import { Button, PageHeader, Segmented, Stat, StatusBadge, cx } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { daysBetween, nextNumber, sum, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { COMPLAINT_KINDS, COMPLAINT_STATUSES, SOURCES, TASK_PRIORITIES, type Complaint, type ComplaintKind } from '../types';

export function Stars({ value, onChange, size = 'h-4 w-4' }: { value: number; onChange?: (v: number) => void; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n === value ? 0 : n)} className="disabled:cursor-default" aria-label={`${n}`}>
          <StarIcon className={cx(size, n <= value ? 'fill-amber-400 text-amber-400' : 'text-ink/20')} />
        </button>
      ))}
    </span>
  );
}

export function Complaints({ openId }: { openId?: string }) {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const [filter, setFilter] = useState<'open' | 'all' | ComplaintKind>('open');
  const { saveItem, deleteItems } = useCrud('complaints', (c) => `${c.number} ${c.subject}`);
  const blank = (): Complaint => ({
    id: '', number: nextNumber(db.settings.complaintPrefix || 'CS-', db.complaints.map((c) => c.number)), kind: 'complaint', customerId: '', bookingId: '', subject: '',
    channel: 'whatsapp', rating: 0, status: 'open', priority: 'normal', assigneeId: '', openedOn: today(), resolvedOn: '', resolution: '', notes: ''
  });
  const [dialog, setDialog, closeDialog] = useRouteDialog('complaints', openId, db.complaints, blank);

  const isOpen = (c: Complaint) => c.status === 'open' || c.status === 'in_progress';
  const rows = useMemo(() => db.complaints.filter((c) => (filter === 'all' ? true : filter === 'open' ? isOpen(c) : c.kind === filter)), [db.complaints, filter]);
  const rated = db.complaints.filter((c) => c.rating > 0);
  const resolved = db.complaints.filter((c) => c.resolvedOn && c.kind === 'complaint');

  const fields = (v: Complaint): FieldDef<Complaint>[] => [
    { key: 'subject', label: t('subject'), required: true, wide: true },
    { key: 'kind', label: t('kind'), type: 'select', options: eo('complaint_kind', COMPLAINT_KINDS) },
    { key: 'status', label: t('status'), type: 'select', options: eo('complaint_status', COMPLAINT_STATUSES) },
    { key: 'customerId', label: t('customer'), type: 'select', options: opts.customers, placeholder: t('pick_customer'), required: true },
    { key: 'bookingId', label: t('linked_booking'), type: 'select', options: db.bookings.filter((b) => b.customerId === v.customerId).map((b) => ({ value: b.id, label: b.number })), placeholder: t('none') },
    { key: 'channel', label: t('channel'), type: 'select', options: eo('source', SOURCES) },
    { key: 'priority', label: t('priority'), type: 'select', options: eo('priority', TASK_PRIORITIES) },
    { key: 'assigneeId', label: t('assignee'), type: 'select', options: opts.employees, placeholder: t('none') },
    { key: 'openedOn', label: t('opened_on'), type: 'date' },
    { key: 'resolvedOn', label: t('resolved_on'), type: 'date' },
    { key: 'resolution', label: t('resolution'), type: 'textarea' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const columns: Column<Complaint>[] = [
    { key: 'n', header: '#', cell: (c) => <span className="text-xs font-bold text-primary-dark" dir="ltr">{c.number}</span>, sort: (c) => c.number },
    { key: 's', header: t('subject'), cell: (c) => <div><div className="font-semibold">{c.subject}</div><div className="text-xs text-ink/50">{lk.customer.get(c.customerId)?.name} · {te('source', c.channel)}</div></div>, sort: (c) => c.subject, csv: (c) => c.subject },
    { key: 'k', header: t('kind'), cell: (c) => <StatusBadge group="complaint_kind" value={c.kind} />, sort: (c) => c.kind, csv: (c) => te('complaint_kind', c.kind) },
    { key: 'p', header: t('priority'), cell: (c) => <StatusBadge group="priority" value={c.priority} />, sort: (c) => TASK_PRIORITIES.indexOf(c.priority), csv: (c) => te('priority', c.priority), hideSm: true },
    { key: 'r', header: t('rating'), cell: (c) => (c.rating ? <Stars value={c.rating} size="h-3.5 w-3.5" /> : <span className="text-ink/30">—</span>), sort: (c) => c.rating, csv: (c) => c.rating, hideSm: true },
    { key: 'o', header: t('opened_on'), cell: (c) => <span className="text-xs">{date(c.openedOn)} {isOpen(c) && <span className="text-ink/45">· {t('days_ago', { n: daysBetween(c.openedOn, today()) })}</span>}</span>, sort: (c) => c.openedOn },
    { key: 'who', header: t('assignee'), cell: (c) => <span className="text-xs">{lk.employee.get(c.assigneeId)?.name || '—'}</span>, sort: (c) => lk.employee.get(c.assigneeId)?.name || '', hideSm: true },
    { key: 'st', header: t('status'), cell: (c) => <StatusBadge group="complaint_status" value={c.status} />, sort: (c) => COMPLAINT_STATUSES.indexOf(c.status), csv: (c) => te('complaint_status', c.status) }
  ];

  return (
    <>
      <PageHeader title={t('complaints')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_complaint')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('open_cases')} value={db.complaints.filter(isOpen).length} icon={MessageSquareWarningIcon} tone="red" onClick={() => setFilter('open')} />
        <Stat label={t('avg_rating')} value={rated.length ? (sum(rated, (c) => c.rating) / rated.length).toFixed(1) : '—'} sub={rated.length ? <Stars value={Math.round(sum(rated, (c) => c.rating) / rated.length)} size="h-3 w-3" /> : undefined} icon={StarIcon} tone="amber" />
        <Stat label={t('avg_resolution')} value={resolved.length ? (sum(resolved, (c) => daysBetween(c.openedOn, c.resolvedOn)) / resolved.length).toFixed(1) : '—'} icon={TimerIcon} tone="blue" />
        <Stat label={te('complaint_status', 'resolved')} value={db.complaints.filter((c) => !isOpen(c)).length} icon={CheckCircle2Icon} tone="green" />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(c) => `${c.number} ${c.subject} ${lk.customer.get(c.customerId)?.name || ''} ${c.notes}`}
        onRowClick={setDialog}
        onDelete={deleteItems}
        csvName="complaints"
        defaultSort={{ key: 'o', dir: 'desc' }}
        toolbar={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'open', label: t('open_cases'), count: db.complaints.filter(isOpen).length },
              ...COMPLAINT_KINDS.map((k) => ({ value: k, label: te('complaint_kind', k), count: db.complaints.filter((c) => c.kind === k).length })),
              { value: 'all', label: t('all'), count: db.complaints.length }
            ]}
          />
        }
      />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? `${dialog.number} · ${dialog.subject}` : t('new_complaint')}
        initial={dialog || blank()}
        fields={fields}
        onPatch={(next, patch) => {
          if ('customerId' in patch) return { ...next, bookingId: '' };
          // Resolving sets the date.
          if ('status' in patch && (patch.status === 'resolved' || patch.status === 'closed') && !next.resolvedOn) return { ...next, resolvedOn: today() };
          return next;
        }}
        onClose={closeDialog}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          closeDialog();
        }}
        extra={(v, set) => (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3">
            <span className="text-xs font-semibold text-ink/60">{t('rating')}</span>
            <Stars value={v.rating} onChange={(n) => set({ rating: n } as Partial<Complaint>)} size="h-5 w-5" />
            {v.customerId && <Button size="sm" variant="ghost" onClick={() => navigate('customers', v.customerId)}>{t('customer_file')}</Button>}
          </div>
        )}
      />
    </>
  );
}
