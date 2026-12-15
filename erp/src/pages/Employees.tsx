import { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { EntityForm, useCrud, type FieldDef } from '../components/EntityForm';
import { Badge, Button, Money, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { bookingTotals, isActive, sum, today } from '../lib/calc';
import { useStore } from '../store';
import type { Employee } from '../types';

const blank = (): Employee => ({ id: '', name: '', role: '', phone: '', email: '', salary: 0, commissionRate: 0, active: true });

export function Employees() {
  const { t } = useI18n();
  const { db } = useStore();
  const [dialog, setDialog] = useState<Employee | null>(null);
  const { saveItem, deleteItems } = useCrud('employees', (e) => e.name);
  const ym = today().slice(0, 7);

  const rows = db.employees.map((e) => {
    const month = db.bookings.filter((b) => b.assigneeId === e.id && isActive(b) && b.date.startsWith(ym));
    const profit = sum(month, (b) => bookingTotals(db, b).profit);
    return {
      ...e,
      monthSales: sum(month, (b) => bookingTotals(db, b).net),
      commission: (profit * e.commissionRate) / 100,
      openTasks: db.tasks.filter((x) => x.assigneeId === e.id && !x.done).length,
      openLeads: db.leads.filter((l) => l.assigneeId === e.id && l.status !== 'won' && l.status !== 'lost').length
    };
  });
  type Row = (typeof rows)[number];

  const fields: FieldDef<Employee>[] = [
    { key: 'name', label: t('name'), required: true },
    { key: 'role', label: t('role') },
    { key: 'phone', label: t('phone'), type: 'tel' },
    { key: 'email', label: t('email'), type: 'email' },
    { key: 'salary', label: `${t('salary')} (${db.settings.currency})`, type: 'number', min: 0 },
    { key: 'commissionRate', label: t('commission_rate'), type: 'number', min: 0, hint: t('profit') },
    { key: 'active', label: t('active'), type: 'checkbox' }
  ];

  const columns: Column<Row>[] = [
    { key: 'name', header: t('name'), cell: (e) => <div><div className="font-semibold">{e.name}</div><div className="text-xs text-ink/50">{e.role}</div></div>, sort: (e) => e.name, csv: (e) => e.name },
    { key: 'phone', header: t('phone'), cell: (e) => <span className="text-xs" dir="ltr">{e.phone}</span>, sort: (e) => e.phone, hideSm: true },
    { key: 'salary', header: t('salary'), cell: (e) => <Money value={e.salary} />, sort: (e) => e.salary, align: 'end', hideSm: true },
    { key: 'sales', header: t('kpi_revenue_month'), cell: (e) => <Money value={e.monthSales} className="font-semibold" />, sort: (e) => e.monthSales, align: 'end' },
    { key: 'comm', header: `${t('commission')} (${ym})`, cell: (e) => (e.commissionRate ? <Money value={e.commission} /> : '—'), sort: (e) => e.commission, align: 'end', hideSm: true },
    { key: 'leads', header: t('kpi_open_leads'), cell: (e) => e.openLeads, sort: (e) => e.openLeads, align: 'center', hideSm: true },
    { key: 'tasks', header: t('tasks'), cell: (e) => e.openTasks, sort: (e) => e.openTasks, align: 'center' },
    { key: 'active', header: t('status'), cell: (e) => <Badge tone={e.active ? 'green' : 'gray'}>{e.active ? t('active') : t('inactive')}</Badge>, sort: (e) => (e.active ? 1 : 0) }
  ];

  return (
    <>
      <PageHeader title={t('employees')} actions={<Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_employee')}</Button>} />
      <DataTable rows={rows} columns={columns} searchText={(e) => `${e.name} ${e.role} ${e.phone}`} onRowClick={setDialog} onDelete={deleteItems} csvName="team" defaultSort={{ key: 'name', dir: 'asc' }} />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.name : t('new_employee')}
        initial={dialog || blank()}
        fields={fields}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          setDialog(null);
        }}
      />
    </>
  );
}
