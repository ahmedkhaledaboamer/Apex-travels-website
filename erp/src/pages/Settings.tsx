import { useRef, useState } from 'react';
import { DatabaseIcon, DownloadIcon, RotateCcwIcon, SaveIcon, Trash2Icon, UploadIcon } from 'lucide-react';
import { Button, Card, Field, Input, PageHeader, SearchInput, useDialogs } from '../components/ui';
import { useI18n, type Key } from '../i18n';
import { today } from '../lib/calc';
import { downloadJson, readFileText } from '../lib/files';
import { emptyDb, seedDb } from '../seed';
import { DB_VERSION, useStore } from '../store';
import { PAYMENT_METHODS, type Settings as S } from '../types';

/* ------------------------------------------------------------------ company profile */

export function CompanySettings() {
  const { t, te } = useI18n();
  const { db, setSettings } = useStore();
  const { toast } = useDialogs();
  const [form, setForm] = useState<S>(db.settings);
  const dirty = JSON.stringify(form) !== JSON.stringify(db.settings);

  const f = (key: keyof S, label: Key, opts: { type?: string; dir?: 'ltr' } = {}) => (
    <Field label={t(label)}>
      <Input
        type={opts.type || 'text'}
        value={String(form[key] ?? '')}
        dir={opts.dir}
        onChange={(e) => setForm((v) => ({ ...v, [key]: opts.type === 'number' ? Number(e.target.value) || 0 : e.target.value }))}
      />
    </Field>
  );

  return (
    <>
      <PageHeader
        title={t('company_settings')}
        actions={<Button variant="primary" icon={SaveIcon} disabled={!dirty} onClick={() => { setSettings(form); toast(t('saved')); }}>{t('save')}</Button>}
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t('company')}>
          <div className="grid gap-4 sm:grid-cols-2">
            {f('companyName', 'company_name')}
            {f('companyNameAr', 'company_name_ar')}
            {f('phone', 'phone', { dir: 'ltr' })}
            {f('email', 'email', { dir: 'ltr', type: 'email' })}
            <div className="sm:col-span-2">{f('address', 'address')}</div>
            {f('trn', 'trn', { dir: 'ltr' })}
            {f('currency', 'currency', { dir: 'ltr' })}
            {f('vatRate', 'vat_rate', { type: 'number', dir: 'ltr' })}
            {f('paymentTermsDays', 'payment_terms', { type: 'number', dir: 'ltr' })}
          </div>
        </Card>
        <div className="space-y-5">
          <Card title={t('numbering')}>
            <div className="grid gap-4 sm:grid-cols-2">
              {f('bookingPrefix', 'booking_prefix', { dir: 'ltr' })}
              {f('paymentPrefix', 'payment_prefix', { dir: 'ltr' })}
              {f('expensePrefix', 'expense_prefix', { dir: 'ltr' })}
              {f('customerPrefix', 'customer_prefix', { dir: 'ltr' })}
              {f('visaPrefix', 'visa_prefix', { dir: 'ltr' })}
              {f('complaintPrefix', 'complaint_prefix', { dir: 'ltr' })}
            </div>
          </Card>
          <Card title={t('opening_balances')}>
            <div className="grid gap-4 sm:grid-cols-2">
              {PAYMENT_METHODS.map((m) => (
                <Field key={m} label={`${te('method', m)} (${form.currency})`}>
                  <Input
                    type="number"
                    dir="ltr"
                    value={form.openingBalances?.[m] ?? 0}
                    onChange={(e) => setForm((v) => ({ ...v, openingBalances: { ...(v.openingBalances || {}), [m]: Number(e.target.value) || 0 } }))}
                  />
                </Field>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ backup & data */

export function Backup() {
  const { t } = useI18n();
  const { db, replaceDb } = useStore();
  const { toast, confirm } = useDialogs();
  const file = useRef<HTMLInputElement>(null);

  const bytes = new Blob([JSON.stringify(db)]).size;
  const counts: [Key, number][] = [
    ['customers', db.customers.length], ['bookings', db.bookings.length], ['payments', db.payments.length], ['expenses', db.expenses.length],
    ['leads', db.leads.length], ['trips', db.trips.length], ['visas', db.visas.length], ['tickets', db.tickets.length],
    ['services', db.services.length], ['suppliers', db.suppliers.length], ['complaints', db.complaints.length], ['employees', db.employees.length]
  ];

  const replace = async (next: () => ReturnType<typeof seedDb>, label: string) => {
    if (!(await confirm({ title: label, body: t('confirm_replace'), danger: true, okLabel: label }))) return;
    replaceDb(next(), label);
    toast(t('saved'));
  };

  const onImport = async (fl: File | undefined) => {
    if (!fl) return;
    try {
      const data = JSON.parse(await readFileText(fl));
      const body = data?.db ?? data;
      if (!body || !Array.isArray(body.customers) || !Array.isArray(body.bookings)) throw new Error('bad');
      if (!(await confirm({ title: t('backup_import'), body: t('confirm_replace'), danger: true, okLabel: t('backup_import') }))) return;
      replaceDb(body, `${t('backup_import')}: ${fl.name}`);
      toast(t('imported'));
    } catch {
      toast(t('import_failed'), 'error');
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  return (
    <>
      <PageHeader title={t('backup')} subtitle={t('data_note')} />
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Card title={t('data')}>
          <div className="mb-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {counts.map(([k, n]) => (
              <div key={k} className="rounded-xl bg-muted px-3 py-2">
                <div className="truncate text-[11px] text-ink/50">{t(k)}</div>
                <div className="font-bold tabular">{n}</div>
              </div>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-ink/50">
            <DatabaseIcon className="h-3.5 w-3.5" />
            {t('storage_used')}: {(bytes / 1024).toFixed(0)} KB / ~5000 KB
          </p>
        </Card>
        <Card title={t('backup')}>
          <div className="space-y-2">
            <Button variant="primary" icon={DownloadIcon} className="w-full" onClick={() => downloadJson(`apex-erp-backup-${today()}.json`, { app: 'apex-aora-erp', version: DB_VERSION, exportedAt: new Date().toISOString(), db })}>
              {t('backup_download')}
            </Button>
            <Button icon={UploadIcon} className="w-full" onClick={() => file.current?.click()}>{t('backup_import')}</Button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
          </div>
          <div className="mt-4 space-y-2 border-t border-line/[0.07] pt-4">
            <Button size="sm" icon={RotateCcwIcon} className="w-full" onClick={() => replace(() => ({ ...seedDb(), users: db.users }), t('reset_demo'))}>{t('reset_demo')}</Button>
            <Button size="sm" variant="ghost" icon={Trash2Icon} className="w-full text-red-600" onClick={() => replace(() => ({ ...emptyDb(), settings: db.settings, users: db.users }), t('clear_all'))}>{t('clear_all')}</Button>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ activity log */

export function ActivityLog() {
  const { t, date } = useI18n();
  const { log } = useStore();
  const [q, setQ] = useState('');
  const rows = log.filter((l) => !q || `${l.text} ${l.by || ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title={t('activity_log')} />
      <Card padded={false}>
        <div className="border-b border-line/[0.06] p-3">
          <SearchInput value={q} onChange={setQ} placeholder={t('search')} className="w-full sm:w-72" />
        </div>
        {rows.length ? (
          <ul className="divide-y divide-line/[0.05] text-sm">
            {rows.map((l, i) => (
              <li key={i} className="flex justify-between gap-3 px-5 py-2.5">
                <span className="min-w-0 truncate">{l.text}{l.by && <span className="text-ink/45"> · {l.by}</span>}</span>
                <span className="shrink-0 text-xs text-ink/40" dir="ltr">{date(l.at)} {l.at.slice(11, 16)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-ink/45">{t('empty')}</p>
        )}
      </Card>
    </>
  );
}
