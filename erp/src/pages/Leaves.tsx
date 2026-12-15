import { useMemo, useState } from 'react';
import { CalendarCheckIcon, CheckIcon, HourglassIcon, PalmtreeIcon, PlusIcon, XIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, useRouteDialog, type FieldDef } from '../components/EntityForm';
import { Button, Card, IconButton, PageHeader, Progress, Segmented, Stat, StatusBadge } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { leaveDays, sum, today } from '../lib/calc';
import { useLookup, useStore } from '../store';
import { LEAVE_STATUSES, LEAVE_TYPES, type Leave, type LeaveStatus } from '../types';

/** Annual leave entitlement used for the balance bars (UAE labour law: 30 days). */
const ANNUAL_DAYS = 30;

export function Leaves({ openId }: { openId?: string }) {
  const { t, te, date } = useI18n();
  const { db, save } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const now = today();
  const [filter, setFilter] = useState<'all' | LeaveStatus>('all');
  const name = (l: Leave) => lk.employee.get(l.employeeId)?.name || '—';
  const { saveItem, deleteItems } = useCrud('leaves', (l) => `${name(l)} ${l.from}`);
  const blank = (): Leave => ({ id: '', employeeId: '', type: 'annual', from: now, to: now, status: 'pending', notes: '', createdAt: now });
  const [dialog, setDialog, closeDialog] = useRouteDialog('leaves', openId, db.leaves, blank);

  const rows = useMemo(() => db.leaves.filter((l) => filter === 'all' || l.status === filter), [db.leaves, filter]);
  const onLeave = db.leaves.filter((l) => l.status === 'approved' && l.from <= now && l.to >= now);
  const pending = db.leaves.filter((l) => l.status === 'pending');
  const year = now.slice(0, 4);
  const annualUsed = (empId: string) =>
    sum(db.leaves.filter((l) => l.employeeId === empId && l.type === 'annual' && l.status === 'approved' && l.from.startsWith(year)), (l) => leaveDays(l.from, l.to));

  const setStatus = (l: Leave, status: LeaveStatus) => save('leaves', { ...l, status }, `${name(l)}: ${te('leave_status', status)}`);

  const fields: FieldDef<Leave>[] = [
    { key: 'employeeId', label: t('employees'), type: 'select', options: opts.employees, placeholder: '—', required: true },
    { key: 'type', label: t('leave_type'), type: 'select', options: eo('leave_type', LEAVE_TYPES) },
    { key: 'from', label: t('from'), type: 'date', required: true },
    { key: 'to', label: t('to'), type: 'date', required: true },
    { key: 'status', label: t('status'), type: 'select', options: eo('leave_status', LEAVE_STATUSES) },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const columns: Column<Leave>[] = [
    { key: 'e', header: t('employees'), cell: (l) => <span className="font-semibold">{name(l)}</span>, sort: name },
    { key: 'ty', header: t('leave_type'), cell: (l) => te('leave_type', l.type), sort: (l) => l.type },
    { key: 'f', header: t('from'), cell: (l) => <span className="text-xs">{date(l.from)}</span>, sort: (l) => l.from },
    { key: 'to', header: t('to'), cell: (l) => <span className="text-xs">{date(l.to)}</span>, sort: (l) => l.to, hideSm: true },
    { key: 'd', header: t('days'), cell: (l) => leaveDays(l.from, l.to), sort: (l) => leaveDays(l.from, l.to), align: 'center' },
    { key: 's', header: t('status'), cell: (l) => <StatusBadge group="leave_status" value={l.status} />, sort: (l) => l.status, csv: (l) => te('leave_status', l.status) },
    {
      key: 'act',
      header: '',
      cell: (l) =>
        l.status === 'pending' ? (
          <span className="inline-flex gap-1" onClick={(e) => e.stopPropagation()}>
            <IconButton icon={CheckIcon} label={t('approve')} onClick={() => setStatus(l, 'approved')} className="text-emerald-600" />
            <IconButton icon={XIcon} label={t('reject')} tone="danger" onClick={() => setStatus(l, 'rejected')} />
          </span>
        ) : null
    }
  ];

  return (
    <>
      <PageHeader title={t('leaves')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_leave')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t('on_leave_today')} value={onLeave.length} sub={onLeave.map(name).join('، ') || undefined} icon={PalmtreeIcon} tone="blue" />
        <Stat label={t('pending_requests')} value={pending.length} icon={HourglassIcon} tone="amber" onClick={() => setFilter('pending')} />
        <Stat label={te('leave_status', 'approved')} value={db.leaves.filter((l) => l.status === 'approved').length} icon={CalendarCheckIcon} tone="green" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <DataTable
            rows={rows}
            columns={columns}
            searchText={(l) => `${name(l)} ${l.notes}`}
            onRowClick={setDialog}
            onDelete={deleteItems}
            csvName="leaves"
            defaultSort={{ key: 'f', dir: 'desc' }}
            toolbar={
              <Segmented
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: t('all'), count: db.leaves.length },
                  ...LEAVE_STATUSES.map((s) => ({ value: s, label: te('leave_status', s), count: db.leaves.filter((l) => l.status === s).length }))
                ]}
              />
            }
          />
        </div>
        <Card title={`${t('annual_used')} · ${year}`}>
          <ul className="space-y-3">
            {db.employees.filter((e) => e.active).map((e) => {
              const used = annualUsed(e.id);
              return (
                <li key={e.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-semibold">{e.name}</span>
                    <span className="tabular text-ink/55">{used} / {ANNUAL_DAYS}</span>
                  </div>
                  <Progress value={used / ANNUAL_DAYS} tone="violet" />
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? `${name(dialog)} · ${te('leave_type', dialog.type)}` : t('new_leave')}
        initial={dialog || blank()}
        fields={fields}
        onPatch={(next, patch) => ('from' in patch && next.to < next.from ? { ...next, to: next.from } : next)}
        onClose={closeDialog}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined, to: v.to < v.from ? v.from : v.to });
          closeDialog();
        }}
        extra={(v) => (
          <div className="rounded-xl bg-muted px-4 py-3 text-sm">
            <span className="text-ink/60">{t('days')}: </span>
            <b>{leaveDays(v.from, v.to)}</b>
            {v.employeeId && v.type === 'annual' && <span className="text-ink/50"> · {t('annual_used')}: {annualUsed(v.employeeId)} / {ANNUAL_DAYS}</span>}
          </div>
        )}
      />
    </>
  );
}
