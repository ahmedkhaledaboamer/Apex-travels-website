import { useMemo, useState } from 'react';
import { MegaphoneIcon, PlusIcon, TargetIcon, TrendingUpIcon, WalletIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { ExpenseDialog, newExpense } from '../components/Dialogs';
import { EntityForm, useCrud, type FieldDef } from '../components/EntityForm';
import { Button, Money, PageHeader, Progress, Stat, StatusBadge } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { campaignStats, sum, today } from '../lib/calc';
import { useStore } from '../store';
import { CAMPAIGN_STATUSES, CHANNELS, type Campaign, type Expense } from '../types';

const blank = (): Campaign => ({ id: '', name: '', channel: 'instagram', startDate: today(), endDate: '', budget: 0, status: 'planned', notes: '' });

export function Campaigns() {
  const { t, te, date, pct } = useI18n();
  const { db } = useStore();
  const eo = useEnumOptions();
  const [dialog, setDialog] = useState<Campaign | null>(null);
  const [expense, setExpense] = useState<Expense | null>(null);
  const { saveItem, deleteItems } = useCrud('campaigns', (c) => c.name);

  const rows = useMemo(() => db.campaigns.map((c) => ({ ...c, st: campaignStats(db, c.id) })), [db]);
  type Row = (typeof rows)[number];
  const totals = {
    spent: sum(rows, (r) => r.st.spent),
    leads: sum(rows, (r) => r.st.leads),
    won: sum(rows, (r) => r.st.won),
    revenue: sum(rows, (r) => r.st.revenue)
  };

  const fields: FieldDef<Campaign>[] = [
    { key: 'name', label: t('name'), required: true, wide: true },
    { key: 'channel', label: t('channel'), type: 'select', options: eo('channel', CHANNELS) },
    { key: 'status', label: t('status'), type: 'select', options: eo('campaign_status', CAMPAIGN_STATUSES) },
    { key: 'startDate', label: t('start_date'), type: 'date' },
    { key: 'endDate', label: t('end_date'), type: 'date' },
    { key: 'budget', label: `${t('budget')} (${db.settings.currency})`, type: 'number', min: 0 },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const columns: Column<Row>[] = [
    { key: 'name', header: t('name'), cell: (c) => <div><div className="font-semibold">{c.name}</div><div className="text-xs text-ink/50">{te('channel', c.channel)} · {date(c.startDate)} → {date(c.endDate)}</div></div>, sort: (c) => c.name, csv: (c) => c.name },
    { key: 'status', header: t('status'), cell: (c) => <StatusBadge group="campaign_status" value={c.status} />, sort: (c) => c.status, csv: (c) => te('campaign_status', c.status) },
    {
      key: 'spent', header: `${t('spent')} / ${t('budget')}`,
      cell: (c) => (
        <div className="min-w-[140px]">
          <div className="mb-1 text-xs"><Money value={c.st.spent} className="font-semibold" /> <span className="text-ink/40">/ <Money value={c.budget} /></span></div>
          <Progress value={c.budget ? c.st.spent / c.budget : 0} />
        </div>
      ),
      sort: (c) => c.st.spent, csv: (c) => c.st.spent
    },
    { key: 'leads', header: t('leads'), cell: (c) => c.st.leads, sort: (c) => c.st.leads, align: 'center' },
    { key: 'won', header: t('won'), cell: (c) => <span>{c.st.won} <span className="text-xs text-ink/45">({pct(c.st.conversion)})</span></span>, sort: (c) => c.st.won, csv: (c) => c.st.won, align: 'center' },
    { key: 'cpl', header: t('cost_per_lead'), cell: (c) => <Money value={c.st.costPerLead} />, sort: (c) => c.st.costPerLead, align: 'end', hideSm: true },
    { key: 'revenue', header: t('revenue'), cell: (c) => <Money value={c.st.revenue} />, sort: (c) => c.st.revenue, align: 'end' },
    { key: 'roi', header: t('roi'), cell: (c) => (c.st.spent ? <span className={c.st.roi >= 0 ? 'font-bold text-emerald-600' : 'font-bold text-red-600'}>{pct(c.st.roi)}</span> : '—'), sort: (c) => c.st.roi, align: 'end' }
  ];

  return (
    <>
      <PageHeader title={t('campaigns')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_campaign')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('spent')} value={<Money value={totals.spent} />} icon={WalletIcon} tone="amber" />
        <Stat label={t('leads')} value={totals.leads} sub={`${t('cost_per_lead')}: ${totals.leads ? Math.round(totals.spent / totals.leads) : 0}`} icon={TargetIcon} tone="violet" />
        <Stat label={t('won')} value={totals.won} icon={MegaphoneIcon} tone="blue" />
        <Stat label={t('roi')} value={totals.spent ? pct((totals.revenue - totals.spent) / totals.spent) : '—'} sub={<>{t('revenue')}: <Money value={totals.revenue} /></>} icon={TrendingUpIcon} tone="green" />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(c) => `${c.name} ${te('channel', c.channel)}`}
        onRowClick={(c) => setDialog(c)}
        onDelete={deleteItems}
        csvName="campaigns"
        defaultSort={{ key: 'name', dir: 'asc' }}
      />
      <p className="mt-3 text-xs text-ink/45">
        {t('campaign_note')}
      </p>

      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.name : t('new_campaign')}
        initial={dialog || blank()}
        fields={fields}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          setDialog(null);
        }}
        extra={(v) =>
          v.id ? (
            <div className="flex gap-2 border-t border-line/[0.07] pt-4">
              <Button size="sm" icon={WalletIcon} onClick={() => { setDialog(null); setExpense(newExpense(db, { category: 'marketing', campaignId: v.id, description: v.name, method: 'card' })); }}>
                {t('new_expense')}
              </Button>
              <Button size="sm" variant="ghost" onClick={async () => (await deleteItems([v.id])) && setDialog(null)}>{t('delete')}</Button>
            </div>
          ) : null
        }
      />
      <ExpenseDialog value={expense} onClose={() => setExpense(null)} />
    </>
  );
}
