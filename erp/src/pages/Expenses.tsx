import { useMemo, useState } from 'react';
import { PlusIcon, ReceiptIcon } from 'lucide-react';
import { BarList } from '../components/Charts';
import { DataTable, type Column } from '../components/DataTable';
import { ExpenseDialog, newExpense } from '../components/Dialogs';
import { useCrud, useRouteDialog } from '../components/EntityForm';
import { Badge, Button, Card, Money, PageHeader, Select, Stat } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { sum, today } from '../lib/calc';
import { useLookup, useStore } from '../store';
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory } from '../types';

export function Expenses({ openId }: { openId?: string }) {
  const { t, te, date, money } = useI18n();
  const { db } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const [cat, setCat] = useState<'' | ExpenseCategory>('');
  const [month, setMonth] = useState(today().slice(0, 7));
  const { deleteItems } = useCrud('expenses', (e) => `${e.number} ${e.description}`);
  const [dialog, setDialog, closeDialog] = useRouteDialog('expenses', openId, db.expenses, () => newExpense(db));

  const months = useMemo(() => [...new Set(db.expenses.map((e) => e.date.slice(0, 7)))].sort().reverse(), [db.expenses]);
  const inMonth = db.expenses.filter((e) => !month || e.date.startsWith(month));
  const rows = inMonth.filter((e) => !cat || e.category === cat);
  const byCat = EXPENSE_CATEGORIES.map((c) => ({ label: te('expense_cat', c), value: sum(inMonth.filter((e) => e.category === c), (e) => e.amount) }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);

  const columns: Column<Expense>[] = [
    { key: 'n', header: t('voucher_no'), cell: (e) => <span className="text-xs font-semibold" dir="ltr">{e.number}</span>, sort: (e) => e.number, hideSm: true },
    { key: 'date', header: t('date'), cell: (e) => date(e.date), sort: (e) => e.date },
    { key: 'd', header: t('description'), cell: (e) => <div><div className="font-semibold">{e.description}</div><div className="text-xs text-ink/50">{[lk.supplier.get(e.supplierId)?.name, lk.campaign.get(e.campaignId)?.name, lk.booking.get(e.bookingId)?.number].filter(Boolean).join(' · ')}</div></div>, sort: (e) => e.description, csv: (e) => e.description },
    { key: 'cat', header: t('category'), cell: (e) => <Badge tone={e.category === 'supplier' ? 'blue' : e.category === 'marketing' ? 'violet' : 'gray'}>{te('expense_cat', e.category)}</Badge>, sort: (e) => e.category, csv: (e) => te('expense_cat', e.category) },
    { key: 'm', header: t('method'), cell: (e) => <span className="text-xs">{te('method', e.method)}</span>, sort: (e) => e.method, csv: (e) => te('method', e.method), hideSm: true },
    { key: 'a', header: t('amount'), cell: (e) => <Money value={e.amount} className="font-bold" />, sort: (e) => e.amount, align: 'end' }
  ];

  return (
    <>
      <PageHeader title={t('expenses')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(newExpense(db))}>{t('new_expense')}</Button>} />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <DataTable
            rows={rows}
            columns={columns}
            searchText={(e) => `${e.number} ${e.description} ${lk.supplier.get(e.supplierId)?.name || ''}`}
            onRowClick={setDialog}
            onDelete={deleteItems}
            csvName={`expenses-${month || 'all'}`}
            defaultSort={{ key: 'date', dir: 'desc' }}
            toolbar={
              <>
                <Select value={month} onChange={(e) => setMonth(e.target.value)} options={months.map((m) => ({ value: m, label: m }))} placeholder={t('all')} className="h-10 w-36" />
                <Select value={cat} onChange={(e) => setCat(e.target.value as ExpenseCategory | '')} options={eo('expense_cat', EXPENSE_CATEGORIES)} placeholder={t('category')} className="h-10 w-44" />
              </>
            }
          />
        </div>
        <div className="space-y-5">
          <Stat label={`${t('total')} · ${month || t('all')}`} value={<Money value={sum(rows, (e) => e.amount)} />} icon={ReceiptIcon} tone="amber" />
          <Card title={t('expenses_by_category')}>
            <BarList items={byCat} format={(n) => money(n)} color="var(--series-2)" />
          </Card>
        </div>
      </div>
      <ExpenseDialog value={dialog} onClose={closeDialog} />
    </>
  );
}
