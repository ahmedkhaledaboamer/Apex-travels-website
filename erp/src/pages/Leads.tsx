import { useMemo, useState } from 'react';
import { CalendarClockIcon, KanbanIcon, ListIcon, MessageCircleIcon, PlusIcon, UserCheckIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { newCustomer, useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, useRouteDialog, type FieldDef } from '../components/EntityForm';
import { Badge, Button, Money, PageHeader, Segmented, Stat, StatusBadge, cx, useDialogs } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { daysBetween, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useLookup, useStore } from '../store';
import { LEAD_STATUSES, SERVICE_CATEGORIES, SOURCES, type Lead, type LeadStatus } from '../types';

const blankLead = (): Lead => ({
  id: '', name: '', phone: '', email: '', interest: 'package', destination: '', travelers: 1, budget: 0, source: 'whatsapp',
  campaignId: '', status: 'new', assigneeId: '', followUp: today(), notes: '', customerId: '', createdAt: today()
});

export function Leads({ openId }: { openId?: string }) {
  const { t, te, date, money } = useI18n();
  const { db, transact } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { toast } = useDialogs();
  const [view, setView] = useState<'board' | 'list'>('board');
  const [drag, setDrag] = useState<string | null>(null);
  const { saveItem, deleteItems } = useCrud('leads', (l) => l.name);
  const [dialog, setDialog, closeDialog] = useRouteDialog('leads', openId, db.leads, blankLead);

  const open = db.leads.filter((l) => l.status !== 'won' && l.status !== 'lost');
  const closed = db.leads.filter((l) => l.status === 'won' || l.status === 'lost');
  const won = db.leads.filter((l) => l.status === 'won').length;
  const followToday = open.filter((l) => l.followUp && l.followUp <= today()).length;

  const fields: FieldDef<Lead>[] = [
    { key: 'name', label: t('name'), required: true },
    { key: 'phone', label: t('phone'), type: 'tel', required: true },
    { key: 'email', label: t('email'), type: 'email' },
    { key: 'status', label: t('status'), type: 'select', options: eo('lead_status', LEAD_STATUSES) },
    { key: 'interest', label: t('interest'), type: 'select', options: eo('service_cat', SERVICE_CATEGORIES) },
    { key: 'destination', label: t('destination') },
    { key: 'travelers', label: t('travelers'), type: 'number', min: 1 },
    { key: 'budget', label: `${t('budget')} (${db.settings.currency})`, type: 'number', min: 0 },
    { key: 'source', label: t('source'), type: 'select', options: eo('source', SOURCES) },
    { key: 'campaignId', label: t('campaign'), type: 'select', options: opts.campaigns, placeholder: t('none') },
    { key: 'assigneeId', label: t('assignee'), type: 'select', options: opts.employees, placeholder: t('none') },
    { key: 'followUp', label: t('follow_up'), type: 'date' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const move = (id: string, status: LeadStatus) => {
    const l = db.leads.find((x) => x.id === id);
    if (!l || l.status === status) return;
    saveItem({ id, status, followUp: status === 'won' || status === 'lost' ? '' : l.followUp });
  };

  /** Create (or reuse by phone) a customer from the lead, mark it won, and open a new booking. */
  const convert = (l: Lead) => {
    const phoneKey = l.phone.replace(/\D/g, '');
    const existing = l.customerId ? db.customers.find((c) => c.id === l.customerId) : db.customers.find((c) => phoneKey && c.phone.replace(/\D/g, '') === phoneKey);
    const customer = existing || { ...newCustomer(db, { name: l.name, phone: l.phone, email: l.email, source: l.source, notes: l.notes }), id: `cu${Date.now().toString(36)}` };
    transact(
      (d) => ({
        ...d,
        customers: existing ? d.customers : [customer, ...d.customers],
        leads: d.leads.map((x) => (x.id === l.id ? { ...x, status: 'won', customerId: customer.id, followUp: '' } : x))
      }),
      t('converted', { name: customer.name })
    );
    toast(t('converted', { name: customer.name }));
    setDialog(null);
    navigate('bookings', `new:customer:${customer.id}`);
  };

  const columns: Column<Lead>[] = [
    { key: 'name', header: t('name'), cell: (l) => <div><div className="font-semibold">{l.name}</div><div className="text-xs text-ink/50" dir="ltr">{l.phone}</div></div>, sort: (l) => l.name, csv: (l) => l.name },
    { key: 'phone', header: t('phone'), cell: () => null, csv: (l) => l.phone, csvOnly: true },
    { key: 'interest', header: t('interest'), cell: (l) => <span className="text-xs">{te('service_cat', l.interest)} · {l.destination}</span>, sort: (l) => l.interest, csv: (l) => `${te('service_cat', l.interest)} ${l.destination}` },
    { key: 'budget', header: t('budget'), cell: (l) => <Money value={l.budget} />, sort: (l) => l.budget, align: 'end', hideSm: true },
    { key: 'source', header: t('source'), cell: (l) => <span className="text-xs">{te('source', l.source)}</span>, sort: (l) => l.source, csv: (l) => te('source', l.source), hideSm: true },
    { key: 'campaign', header: t('campaign'), cell: (l) => <span className="text-xs text-ink/60">{lk.campaign.get(l.campaignId)?.name || '—'}</span>, sort: (l) => lk.campaign.get(l.campaignId)?.name || '', hideSm: true },
    { key: 'assignee', header: t('assignee'), cell: (l) => <span className="text-xs">{lk.employee.get(l.assigneeId)?.name || '—'}</span>, sort: (l) => lk.employee.get(l.assigneeId)?.name || '', hideSm: true },
    { key: 'follow', header: t('follow_up'), cell: (l) => <FollowUp date={l.followUp} />, sort: (l) => l.followUp || '9999' },
    { key: 'status', header: t('status'), cell: (l) => <StatusBadge group="lead_status" value={l.status} />, sort: (l) => LEAD_STATUSES.indexOf(l.status), csv: (l) => te('lead_status', l.status) },
    { key: 'created', header: t('created'), cell: (l) => <span className="text-xs text-ink/50">{date(l.createdAt)}</span>, sort: (l) => l.createdAt, hideSm: true }
  ];

  const statusesForBoard = LEAD_STATUSES;
  const byStatus = useMemo(() => {
    const m = new Map<LeadStatus, Lead[]>();
    for (const s of LEAD_STATUSES) m.set(s, []);
    for (const l of db.leads) m.get(l.status)?.push(l);
    for (const list of m.values()) list.sort((a, b) => (a.followUp || '9999').localeCompare(b.followUp || '9999'));
    return m;
  }, [db.leads]);

  return (
    <>
      <PageHeader
        title={t('leads')}
        actions={
          <>
            <Segmented value={view} onChange={setView} options={[{ value: 'board', label: t('board') }, { value: 'list', label: t('list') }]} />
            <Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blankLead())}>{t('new_lead')}</Button>
          </>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('kpi_open_leads')} value={open.length} icon={KanbanIcon} tone="violet" />
        <Stat label={t('pipeline_value')} value={<Money value={open.reduce((a, l) => a + l.budget, 0)} />} icon={ListIcon} tone="blue" />
        <Stat label={t('conversion_rate')} value={closed.length ? `${Math.round((won / closed.length) * 100)}%` : '—'} sub={`${won} / ${closed.length}`} icon={UserCheckIcon} tone="green" />
        <Stat label={t('leads_followup')} value={followToday} icon={CalendarClockIcon} tone="amber" />
      </div>

      {view === 'list' ? (
        <DataTable
          rows={db.leads}
          columns={columns}
          searchText={(l) => `${l.name} ${l.phone} ${l.destination} ${l.notes}`}
          onRowClick={(l) => setDialog(l)}
          onDelete={deleteItems}
          csvName="leads"
          defaultSort={{ key: 'created', dir: 'desc' }}
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-3 thin-scroll">
          {statusesForBoard.map((s) => {
            const list = byStatus.get(s) || [];
            return (
              <div
                key={s}
                className={cx('flex w-72 shrink-0 flex-col rounded-2xl bg-muted/70 p-2 transition', drag && 'ring-1 ring-primary/30')}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (drag) move(drag, s);
                  setDrag(null);
                }}
              >
                <div className="flex items-center justify-between px-2 py-1.5">
                  <StatusBadge group="lead_status" value={s} />
                  <span className="text-xs text-ink/45 tabular">{list.length} · {money(list.reduce((a, l) => a + l.budget, 0))}</span>
                </div>
                <div className="mt-1 flex max-h-[62vh] flex-col gap-2 overflow-y-auto thin-scroll">
                  {list.map((l) => (
                    <div
                      key={l.id}
                      draggable
                      onDragStart={() => setDrag(l.id)}
                      onDragEnd={() => setDrag(null)}
                      onClick={() => setDialog(l)}
                      className="cursor-pointer rounded-xl border border-line/[0.07] bg-surface p-3 text-sm shadow-soft transition hover:shadow-pop"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold">{l.name}</div>
                        {l.budget > 0 && <Money value={l.budget} className="text-xs text-ink/55" />}
                      </div>
                      <div className="mt-1 text-xs text-ink/55">{te('service_cat', l.interest)} · {l.destination} · {l.travelers} 👤</div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge>{te('source', l.source)}</Badge>
                        {l.followUp && s !== 'won' && s !== 'lost' && <FollowUp date={l.followUp} />}
                        {l.assigneeId && <span className="ms-auto text-[11px] text-ink/45">{lk.employee.get(l.assigneeId)?.name}</span>}
                      </div>
                      {/* Quick move without drag (touch screens). */}
                      <select
                        value={l.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => move(l.id, e.target.value as LeadStatus)}
                        className="mt-2 w-full rounded-lg border border-line/10 bg-transparent px-2 py-1 text-[11px] text-ink/60 lg:hidden"
                      >
                        {LEAD_STATUSES.map((x) => <option key={x} value={x}>{te('lead_status', x)}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.name : t('new_lead')}
        initial={dialog || blankLead()}
        fields={fields}
        onClose={closeDialog}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          closeDialog();
        }}
        extra={(v) =>
          v.id ? (
            <div className="flex flex-wrap gap-2 border-t border-line/[0.07] pt-4">
              {v.status !== 'won' && <Button icon={UserCheckIcon} variant="primary" size="sm" onClick={() => convert(v)}>{t('convert')}</Button>}
              {v.customerId && <Button size="sm" onClick={() => navigate('customers', v.customerId)}>{t('customer_file')}</Button>}
              {v.phone && (
                <a className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-line/10 px-3 text-xs font-semibold hover:bg-muted" href={`https://wa.me/${v.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
                  <MessageCircleIcon className="h-3.5 w-3.5" /> WhatsApp
                </a>
              )}
              {v.id && <Button size="sm" variant="ghost" onClick={async () => (await deleteItems([v.id])) && closeDialog()}>{t('delete')}</Button>}
            </div>
          ) : null
        }
      />
    </>
  );
}

function FollowUp({ date: d }: { date: string }) {
  const { t, date } = useI18n();
  if (!d) return <span className="text-ink/30">—</span>;
  const days = daysBetween(today(), d);
  const tone = days < 0 ? 'red' : days === 0 ? 'amber' : 'gray';
  return <Badge tone={tone}>{days < 0 ? `${t('overdue')} · ${date(d)}` : days === 0 ? t('today') : date(d)}</Badge>;
}
