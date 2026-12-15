import { useMemo, useState } from 'react';
import { BookUserIcon, ShieldAlertIcon, ShieldCheckIcon, ShieldXIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { CustomerDialog } from '../components/Dialogs';
import { Badge, PageHeader, Segmented, Stat, StatusBadge } from '../components/ui';
import { useI18n } from '../i18n';
import { daysBetween, today } from '../lib/calc';
import { navigate } from '../lib/router';
import { useStore } from '../store';
import type { Customer } from '../types';

type DocStatus = 'valid' | 'expiring' | 'expired' | 'missing';

export function Documents() {
  const { t, te, date } = useI18n();
  const { db } = useStore();
  const [filter, setFilter] = useState<'attention' | 'all' | DocStatus>('attention');
  const [dialog, setDialog] = useState<Customer | null>(null);
  const now = today();

  const rows = useMemo(() => {
    return db.customers
      .filter((c) => c.type === 'individual')
      .map((c) => {
        const days = c.passportExpiry ? daysBetween(now, c.passportExpiry) : null;
        const status: DocStatus = !c.passportNo || days === null ? 'missing' : days < 0 ? 'expired' : days < 180 ? 'expiring' : 'valid';
        const next = db.bookings
          .filter((b) => b.customerId === c.id && b.status !== 'cancelled' && b.travelDate >= now)
          .sort((a, b) => a.travelDate.localeCompare(b.travelDate))[0];
        // Most countries need 6 months of validity after travel.
        const blocking = !!next && (status === 'missing' || (!!c.passportExpiry && daysBetween(next.travelDate, c.passportExpiry) < 180));
        return { ...c, days, status, next, blocking };
      });
  }, [db, now]);
  type Row = (typeof rows)[number];

  const shown = rows.filter((r) => (filter === 'all' ? true : filter === 'attention' ? r.status !== 'valid' || r.blocking : r.status === filter));
  const count = (s: DocStatus) => rows.filter((r) => r.status === s).length;

  const columns: Column<Row>[] = [
    { key: 'name', header: t('name'), cell: (r) => <div><div className="font-semibold">{r.name}</div><div className="text-xs text-ink/50">{r.nationality} · <span dir="ltr">{r.phone}</span></div></div>, sort: (r) => r.name, csv: (r) => r.name },
    { key: 'pp', header: t('passport_no'), cell: (r) => <span className="font-mono text-xs" dir="ltr">{r.passportNo || '—'}</span>, sort: (r) => r.passportNo },
    { key: 'exp', header: t('passport_expiry'), cell: (r) => <span className="text-xs">{date(r.passportExpiry)} {r.days !== null && r.days < 180 && <span className="text-ink/45">({r.days < 0 ? t('overdue') : t('days_left', { n: r.days })})</span>}</span>, sort: (r) => r.passportExpiry || '0' },
    { key: 'st', header: t('status'), cell: (r) => <StatusBadge group="doc_status" value={r.status} />, sort: (r) => ['expired', 'missing', 'expiring', 'valid'].indexOf(r.status), csv: (r) => te('doc_status', r.status) },
    {
      key: 'next', header: t('upcoming_travel'),
      cell: (r) => (r.next ? (
        <button type="button" className="text-start text-xs" onClick={(e) => { e.stopPropagation(); navigate('bookings', r.next!.id); }}>
          <span dir="ltr" className="font-semibold text-primary-dark">{r.next.number}</span> · {date(r.next.travelDate)}
          {r.blocking && <Badge tone="red" className="ms-1.5">{t('doc_blocking')}</Badge>}
        </button>
      ) : <span className="text-ink/30">—</span>),
      sort: (r) => r.next?.travelDate || '9999', csv: (r) => r.next?.travelDate || ''
    }
  ];

  return (
    <>
      <PageHeader title={t('documents')} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('doc_blocking')} value={rows.filter((r) => r.blocking).length} icon={ShieldAlertIcon} tone="red" onClick={() => setFilter('attention')} />
        <Stat label={t('doc_expired')} value={count('expired')} icon={ShieldXIcon} tone="red" onClick={() => setFilter('expired')} />
        <Stat label={t('doc_expiring')} value={count('expiring')} icon={BookUserIcon} tone="amber" onClick={() => setFilter('expiring')} />
        <Stat label={t('doc_valid')} value={count('valid')} icon={ShieldCheckIcon} tone="green" onClick={() => setFilter('valid')} />
      </div>
      <DataTable
        rows={shown}
        columns={columns}
        searchText={(r) => `${r.name} ${r.passportNo} ${r.phone} ${r.nationality}`}
        onRowClick={setDialog}
        csvName="passports"
        defaultSort={{ key: 'exp', dir: 'asc' }}
        toolbar={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'attention', label: t('needs_attention'), count: rows.filter((r) => r.status !== 'valid' || r.blocking).length },
              ...(['expired', 'expiring', 'missing', 'valid'] as const).map((s) => ({ value: s, label: te('doc_status', s), count: count(s) })),
              { value: 'all', label: t('all'), count: rows.length }
            ]}
          />
        }
      />
      <CustomerDialog value={dialog} onClose={() => setDialog(null)} />
    </>
  );
}
