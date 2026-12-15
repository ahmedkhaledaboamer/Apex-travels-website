import { useState } from 'react';
import { CheckSquareIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, useRouteDialog, type FieldDef } from '../components/EntityForm';
import { Badge, Button, Card, Empty, IconButton, PageHeader, Segmented, Select, StatusBadge, cx } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { daysBetween, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { TASK_PRIORITIES, type Task } from '../types';

const blank = (): Task => ({ id: '', title: '', due: today(), assigneeId: '', priority: 'normal', done: false, customerId: '', bookingId: '', notes: '' });

export function Tasks({ openId }: { openId?: string }) {
  const { t, date } = useI18n();
  const { db, save } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const [tab, setTab] = useState<'open' | 'done'>('open');
  const [who, setWho] = useState('');
  const { saveItem, deleteItems } = useCrud('tasks', (x) => x.title);
  const [dialog, setDialog, closeDialog] = useRouteDialog('tasks', openId, db.tasks, blank);

  const fields: FieldDef<Task>[] = [
    { key: 'title', label: t('task'), required: true, wide: true },
    { key: 'due', label: t('due'), type: 'date' },
    { key: 'priority', label: t('priority'), type: 'select', options: eo('priority', TASK_PRIORITIES) },
    { key: 'assigneeId', label: t('assignee'), type: 'select', options: opts.employees, placeholder: t('none') },
    { key: 'customerId', label: t('customer'), type: 'select', options: opts.customers, placeholder: t('none') },
    { key: 'bookingId', label: t('booking'), type: 'select', options: opts.bookings, placeholder: t('none'), wide: true },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const prio = { high: 0, normal: 1, low: 2 };
  const list = db.tasks
    .filter((x) => (tab === 'open' ? !x.done : x.done) && (!who || x.assigneeId === who))
    .sort((a, b) => (tab === 'open' ? (a.due || '9999').localeCompare(b.due || '9999') || prio[a.priority] - prio[b.priority] : (b.due || '').localeCompare(a.due || '')));

  return (
    <>
      <PageHeader
        title={t('tasks')}
        actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_task')}</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'open', label: t('open_tasks'), count: db.tasks.filter((x) => !x.done).length },
            { value: 'done', label: t('done_tasks'), count: db.tasks.filter((x) => x.done).length }
          ]}
        />
        <Select value={who} onChange={(e) => setWho(e.target.value)} options={opts.employees} placeholder={t('mine_all')} className="h-9 w-44 text-xs" />
      </div>
      <Card padded={false}>
        {list.length ? (
          <ul className="divide-y divide-line/[0.06]">
            {list.map((x) => {
              const days = x.due ? daysBetween(today(), x.due) : null;
              return (
                <li key={x.id} className="flex items-start gap-3 px-4 py-3 transition hover:bg-muted/50">
                  <input
                    type="checkbox"
                    checked={x.done}
                    onChange={(e) => save('tasks', { id: x.id, done: e.target.checked }, `${t('task')}: ${x.title}`)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#7B2FF2]"
                    aria-label={t('done')}
                  />
                  <button type="button" className="min-w-0 flex-1 text-start" onClick={() => setDialog(x)}>
                    <div className={cx('font-semibold', x.done && 'text-ink/40 line-through')}>{x.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink/55">
                      {x.due && !x.done && days !== null && (
                        <Badge tone={days < 0 ? 'red' : days === 0 ? 'amber' : 'gray'}>{days < 0 ? `${t('overdue')} · ${date(x.due)}` : days === 0 ? t('today') : date(x.due)}</Badge>
                      )}
                      <StatusBadge group="priority" value={x.priority} />
                      {x.assigneeId && <span>{lk.employee.get(x.assigneeId)?.name}</span>}
                      {x.customerId && <span className="text-primary-dark hover:underline" onClick={(e) => { e.stopPropagation(); navigate('customers', x.customerId); }}>{lk.customer.get(x.customerId)?.name}</span>}
                      {x.bookingId && <span dir="ltr" className="text-primary-dark hover:underline" onClick={(e) => { e.stopPropagation(); navigate('bookings', x.bookingId); }}>{lk.booking.get(x.bookingId)?.number}</span>}
                    </div>
                  </button>
                  <IconButton icon={Trash2Icon} tone="danger" label={t('delete')} onClick={() => deleteItems([x.id])} />
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty icon={CheckSquareIcon} text={t('empty')} />
        )}
      </Card>
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.title : t('new_task')}
        initial={dialog || blank()}
        fields={fields}
        onClose={closeDialog}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          closeDialog();
        }}
      />
    </>
  );
}
