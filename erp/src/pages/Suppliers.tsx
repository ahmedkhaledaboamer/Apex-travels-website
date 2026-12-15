import { useMemo, useState } from 'react';
import { PlusIcon, TruckIcon, WalletIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { ExpenseDialog, newExpense } from '../components/Dialogs';
import { EntityForm, useCrud, type FieldDef } from '../components/EntityForm';
import { Badge, Button, Money, PageHeader, Stat } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { sum, supplierStats } from '../lib/calc';
import { useStore } from '../store';
import { SUPPLIER_CATEGORIES, type Expense, type Supplier } from '../types';

const blank = (): Supplier => ({ id: '', name: '', category: 'hotel', contact: '', phone: '', email: '', notes: '' });

export function Suppliers() {
  const { t, te } = useI18n();
  const { db } = useStore();
  const eo = useEnumOptions();
  const [dialog, setDialog] = useState<Supplier | null>(null);
  const [expense, setExpense] = useState<Expense | null>(null);
  const { saveItem, deleteItems } = useCrud('suppliers', (s) => s.name);

  const rows = useMemo(() => db.suppliers.map((s) => ({ ...s, st: supplierStats(db, s.id), services: db.services.filter((x) => x.supplierId === s.id).length })), [db]);
  type Row = (typeof rows)[number];
  const totalDue = sum(rows, (r) => Math.max(0, r.st.balance));

  const fields: FieldDef<Supplier>[] = [
    { key: 'name', label: t('name'), required: true, wide: true },
    { key: 'category', label: t('category'), type: 'select', options: eo('supplier_cat', SUPPLIER_CATEGORIES) },
    { key: 'contact', label: t('contact_person') },
    { key: 'phone', label: t('phone'), type: 'tel' },
    { key: 'email', label: t('email'), type: 'email' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const pay = (s: Row) =>
    setExpense(newExpense(db, { category: 'supplier', supplierId: s.id, amount: Math.max(0, s.st.balance), description: `${t('pay_supplier')} · ${s.name}` }));

  const columns: Column<Row>[] = [
    { key: 'name', header: t('name'), cell: (s) => <div><div className="font-semibold">{s.name}</div><div className="text-xs text-ink/50">{s.contact} <span dir="ltr">{s.phone}</span></div></div>, sort: (s) => s.name, csv: (s) => s.name },
    { key: 'phone', header: t('phone'), cell: () => null, csv: (s) => s.phone, csvOnly: true },
    { key: 'cat', header: t('category'), cell: (s) => <Badge>{te('supplier_cat', s.category)}</Badge>, sort: (s) => s.category, csv: (s) => te('supplier_cat', s.category) },
    { key: 'services', header: t('services'), cell: (s) => s.services, sort: (s) => s.services, align: 'center', hideSm: true },
    { key: 'owed', header: t('owed'), cell: (s) => <Money value={s.st.owed} />, sort: (s) => s.st.owed, align: 'end', hideSm: true },
    { key: 'paid', header: t('paid'), cell: (s) => <Money value={s.st.paid} className="text-emerald-600" />, sort: (s) => s.st.paid, align: 'end', hideSm: true },
    { key: 'balance', header: t('balance'), cell: (s) => <Money value={s.st.balance} className={s.st.balance > 0.01 ? 'font-bold text-amber-600' : 'text-ink/40'} />, sort: (s) => s.st.balance, align: 'end' },
    {
      key: 'pay', header: '',
      cell: (s) => (
        <Button size="sm" icon={WalletIcon} onClick={(e) => { e.stopPropagation(); pay(s); }}>
          {t('pay_supplier')}
        </Button>
      ),
      align: 'end'
    }
  ];

  return (
    <>
      <PageHeader title={t('suppliers')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_supplier')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t('suppliers')} value={rows.length} icon={TruckIcon} tone="violet" />
        <Stat label={t('kpi_payables')} value={<Money value={totalDue} />} icon={WalletIcon} tone="amber" />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(s) => `${s.name} ${s.contact} ${s.phone} ${s.email}`}
        onRowClick={(s) => setDialog(s)}
        onDelete={deleteItems}
        csvName="suppliers"
        defaultSort={{ key: 'balance', dir: 'desc' }}
      />
      <p className="mt-3 text-xs text-ink/45">
        {t('supplier_note')}
      </p>
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.name : t('new_supplier')}
        initial={dialog || blank()}
        fields={fields}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          setDialog(null);
        }}
      />
      <ExpenseDialog value={expense} onClose={() => setExpense(null)} />
    </>
  );
}
