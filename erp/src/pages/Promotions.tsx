import { useMemo, useState } from 'react';
import { BadgePercentIcon, CopyIcon, PlusIcon, TicketPercentIcon, TrendingUpIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, type FieldDef } from '../components/EntityForm';
import { Badge, Button, IconButton, Money, PageHeader, Progress, Stat, useDialogs } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { addDays, promoStats, sum, today } from '../lib/calc';
import { useLookup, useStore } from '../store';
import { PROMO_TYPES, type Promotion } from '../types';

export function Promotions() {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { toast } = useDialogs();
  const [dialog, setDialog] = useState<Promotion | null>(null);
  const { saveItem, deleteItems } = useCrud('promotions', (p) => p.code);
  const now = today();
  const blank = (): Promotion => ({ id: '', code: '', name: '', type: 'percent', value: 10, minAmount: 0, validFrom: now, validTo: addDays(now, 30), maxUses: 0, campaignId: '', active: true, notes: '' });

  const rows = useMemo(() => db.promotions.map((p) => ({ ...p, st: promoStats(db, p.id) })), [db]);
  type Row = (typeof rows)[number];
  const live = (p: Promotion) => p.active && (!p.validTo || p.validTo >= now) && (!p.validFrom || p.validFrom <= now);

  const fields: FieldDef<Promotion>[] = [
    { key: 'code', label: t('promo_code'), required: true, dir: 'ltr' },
    { key: 'name', label: t('name'), required: true },
    { key: 'type', label: t('kind'), type: 'select', options: eo('promo_type', PROMO_TYPES) },
    { key: 'value', label: t('promo_value'), type: 'number', min: 0 },
    { key: 'minAmount', label: `${t('min_amount')} (${db.settings.currency})`, type: 'number', min: 0 },
    { key: 'maxUses', label: t('max_uses'), type: 'number', min: 0 },
    { key: 'validFrom', label: t('valid_from'), type: 'date' },
    { key: 'validTo', label: t('valid_to'), type: 'date' },
    { key: 'campaignId', label: t('campaign'), type: 'select', options: opts.campaigns, placeholder: t('none') },
    { key: 'active', label: t('active'), type: 'checkbox' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const columns: Column<Row>[] = [
    {
      key: 'code', header: t('promo_code'),
      cell: (p) => (
        <span className="inline-flex items-center gap-1">
          <span className="rounded-lg border border-dashed border-primary/40 bg-primary-soft px-2 py-0.5 font-mono text-xs font-bold text-primary-dark" dir="ltr">{p.code}</span>
          <IconButton icon={CopyIcon} label="copy" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(p.code); toast(p.code); }} />
        </span>
      ),
      sort: (p) => p.code, csv: (p) => p.code
    },
    { key: 'name', header: t('name'), cell: (p) => <div><div className="font-semibold">{p.name}</div><div className="text-xs text-ink/50">{lk.campaign.get(p.campaignId)?.name || ''}</div></div>, sort: (p) => p.name, csv: (p) => p.name },
    { key: 'val', header: t('promo_value'), cell: (p) => <span className="font-bold">{p.type === 'percent' ? `${p.value}%` : <Money value={p.value} />}</span>, sort: (p) => p.value, csv: (p) => `${p.value}${p.type === 'percent' ? '%' : ''}` },
    { key: 'min', header: t('min_amount'), cell: (p) => (p.minAmount ? <Money value={p.minAmount} /> : '—'), sort: (p) => p.minAmount, align: 'end', hideSm: true },
    { key: 'valid', header: t('valid_to'), cell: (p) => <span className="text-xs">{date(p.validFrom)} → {date(p.validTo)}</span>, sort: (p) => p.validTo || '9999', csv: (p) => p.validTo, hideSm: true },
    {
      key: 'uses', header: t('uses'),
      cell: (p) => (
        <div className="min-w-[90px]">
          <div className="text-xs font-semibold">{p.st.uses}{p.maxUses ? ` / ${p.maxUses}` : ''}</div>
          {p.maxUses > 0 && <Progress value={p.st.uses / p.maxUses} />}
        </div>
      ),
      sort: (p) => p.st.uses, csv: (p) => p.st.uses
    },
    { key: 'disc', header: t('discount_given'), cell: (p) => <Money value={p.st.discount} className="text-amber-600" />, sort: (p) => p.st.discount, align: 'end' },
    { key: 'rev', header: t('revenue'), cell: (p) => <Money value={p.st.revenue} className="font-semibold" />, sort: (p) => p.st.revenue, align: 'end', hideSm: true },
    { key: 'st', header: t('status'), cell: (p) => <Badge tone={live(p) ? 'green' : 'gray'}>{live(p) ? t('active') : t('inactive')}</Badge>, sort: (p) => (live(p) ? 1 : 0), csv: (p) => (live(p) ? t('active') : t('inactive')) }
  ];

  return (
    <>
      <PageHeader title={t('promotions')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_promotion')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('active')} value={db.promotions.filter(live).length} icon={BadgePercentIcon} tone="green" />
        <Stat label={t('uses')} value={sum(rows, (r) => r.st.uses)} icon={TicketPercentIcon} tone="violet" />
        <Stat label={t('discount_given')} value={<Money value={sum(rows, (r) => r.st.discount)} />} tone="amber" />
        <Stat label={t('revenue')} value={<Money value={sum(rows, (r) => r.st.revenue)} />} icon={TrendingUpIcon} tone="blue" />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(p) => `${p.code} ${p.name}`}
        onRowClick={setDialog}
        onDelete={deleteItems}
        csvName="promotions"
        defaultSort={{ key: 'st', dir: 'desc' }}
      />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.code : t('new_promotion')}
        initial={dialog || blank()}
        fields={fields}
        onPatch={(next) => ({ ...next, code: next.code.toUpperCase().replace(/\s+/g, '') })}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          if (db.promotions.some((p) => p.code === v.code && p.id !== v.id)) {
            toast(`${t('promo_code')}: ${v.code} ✗`, 'error');
            return;
          }
          saveItem({ ...v, id: v.id || undefined });
          setDialog(null);
        }}
        extra={(v) => (
          <p className="rounded-xl bg-muted px-4 py-2.5 text-xs text-ink/60">
            {te('promo_type', v.type)}: {v.type === 'percent' ? `${v.value}%` : v.value} {v.minAmount ? `· ${t('min_amount')} ${v.minAmount}` : ''}
          </p>
        )}
      />
    </>
  );
}
