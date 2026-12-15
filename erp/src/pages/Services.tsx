import { useState } from 'react';
import { PercentIcon, PlusIcon } from 'lucide-react';
import { DataTable, type Column } from '../components/DataTable';
import { useOptions } from '../components/Dialogs';
import { EntityForm, useCrud, type FieldDef } from '../components/EntityForm';
import { Badge, Button, Input, Modal, Money, PageHeader, Select, useDialogs } from '../components/ui';
import { useEnumOptions, useI18n } from '../i18n';
import { round2 } from '../lib/calc';
import { useLookup, useStore } from '../store';
import { SERVICE_CATEGORIES, UNITS, type Service, type ServiceCategory } from '../types';

const blank = (): Service => ({ id: '', name: '', category: 'visa', supplierId: '', unit: 'person', cost: 0, price: 0, active: true, notes: '' });

export function Services() {
  const { t, te, lang } = useI18n();
  const { db, transact } = useStore();
  const lk = useLookup();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { toast } = useDialogs();
  const [dialog, setDialog] = useState<Service | null>(null);
  const [cat, setCat] = useState<'' | ServiceCategory>('');
  const [bulk, setBulk] = useState(false);
  const [bulkPct, setBulkPct] = useState(5);
  const { saveItem, deleteItems } = useCrud('services', (s) => s.name);
  const c = db.settings.currency;

  const fields: FieldDef<Service>[] = [
    { key: 'name', label: t('name'), required: true, wide: true },
    { key: 'category', label: t('category'), type: 'select', options: eo('service_cat', SERVICE_CATEGORIES) },
    { key: 'unit', label: t('unit'), type: 'select', options: eo('unit', UNITS) },
    { key: 'cost', label: `${t('cost')} (${c})`, type: 'number', min: 0 },
    { key: 'price', label: `${t('price')} (${c})`, type: 'number', min: 0 },
    { key: 'supplierId', label: t('supplier'), type: 'select', options: opts.suppliers, placeholder: t('none') },
    { key: 'active', label: t('active'), type: 'checkbox' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  const rows = db.services.filter((s) => !cat || s.category === cat);
  const columns: Column<Service>[] = [
    { key: 'name', header: t('name'), cell: (s) => <div><div className="font-semibold">{s.name}</div><div className="text-xs text-ink/50">{te('unit', s.unit)}</div></div>, sort: (s) => s.name, csv: (s) => s.name },
    { key: 'cat', header: t('category'), cell: (s) => <Badge tone="violet">{te('service_cat', s.category)}</Badge>, sort: (s) => s.category, csv: (s) => te('service_cat', s.category) },
    { key: 'supplier', header: t('supplier'), cell: (s) => <span className="text-xs text-ink/60">{lk.supplier.get(s.supplierId)?.name || '—'}</span>, sort: (s) => lk.supplier.get(s.supplierId)?.name || '', hideSm: true },
    { key: 'cost', header: t('cost'), cell: (s) => <Money value={s.cost} className="text-ink/60" />, sort: (s) => s.cost, align: 'end' },
    { key: 'price', header: t('price'), cell: (s) => <Money value={s.price} className="font-semibold" />, sort: (s) => s.price, align: 'end' },
    {
      key: 'margin', header: t('margin'),
      cell: (s) => {
        const m = s.price ? (s.price - s.cost) / s.price : 0;
        return <span className={m < 0.1 ? 'font-semibold text-red-600' : m < 0.2 ? 'text-amber-600' : 'text-emerald-600'}><Money value={s.price - s.cost} /> <span className="text-xs">({Math.round(m * 100)}%)</span></span>;
      },
      sort: (s) => (s.price ? (s.price - s.cost) / s.price : 0), csv: (s) => s.price - s.cost, align: 'end'
    },
    { key: 'active', header: t('status'), cell: (s) => <Badge tone={s.active ? 'green' : 'gray'}>{s.active ? t('active') : t('inactive')}</Badge>, sort: (s) => (s.active ? 1 : 0), csv: (s) => (s.active ? t('active') : t('inactive')) }
  ];

  const applyBulk = () => {
    const ids = new Set(rows.map((r) => r.id));
    transact(
      (d) => ({ ...d, services: d.services.map((s) => (ids.has(s.id) ? { ...s, price: round2(s.price * (1 + bulkPct / 100)) } : s)) }),
      `${t('price')} ${bulkPct > 0 ? '+' : ''}${bulkPct}% (${ids.size})`
    );
    toast(t('saved'));
    setBulk(false);
  };

  return (
    <>
      <PageHeader
        title={t('services')}
        actions={
          <>
            <Button icon={PercentIcon} onClick={() => setBulk(true)}>{lang === 'ar' ? 'تعديل الأسعار بنسبة' : 'Change prices by %'}</Button>
            <Button variant="primary" icon={PlusIcon} onClick={() => setDialog(blank())}>{t('new_service')}</Button>
          </>
        }
      />
      <DataTable
        rows={rows}
        columns={columns}
        searchText={(s) => `${s.name} ${te('service_cat', s.category)} ${lk.supplier.get(s.supplierId)?.name || ''}`}
        onRowClick={(s) => setDialog(s)}
        onDelete={deleteItems}
        csvName="services"
        defaultSort={{ key: 'cat', dir: 'asc' }}
        toolbar={<Select value={cat} onChange={(e) => setCat(e.target.value as ServiceCategory | '')} options={eo('service_cat', SERVICE_CATEGORIES)} placeholder={t('all')} className="h-10 w-44" />}
      />
      <EntityForm
        open={!!dialog}
        title={dialog?.id ? dialog.name : t('new_service')}
        initial={dialog || blank()}
        fields={fields}
        onClose={() => setDialog(null)}
        onSubmit={(v) => {
          saveItem({ ...v, id: v.id || undefined });
          setDialog(null);
        }}
        extra={(v) =>
          v.price > 0 ? (
            <div className="rounded-xl bg-muted px-4 py-3 text-xs">
              {t('margin')}: <Money value={v.price - v.cost} className="font-bold" /> ({Math.round(((v.price - v.cost) / v.price) * 100)}%)
            </div>
          ) : null
        }
      />
      <Modal
        open={bulk}
        onClose={() => setBulk(false)}
        title={lang === 'ar' ? 'تعديل الأسعار بنسبة' : 'Change prices by %'}
        size="sm"
        footer={<><Button onClick={() => setBulk(false)}>{t('cancel')}</Button><Button variant="primary" onClick={applyBulk}>{t('save')}</Button></>}
      >
        <p className="mb-3 text-sm text-ink/60">
          {lang === 'ar' ? `سيتم تعديل سعر البيع لـ ${rows.length} خدمة (حسب الفلتر الحالي). استخدم رقماً سالباً للتخفيض.` : `Changes the sale price of ${rows.length} services (current filter). Use a negative number to lower prices.`}
        </p>
        <Input type="number" value={bulkPct} onChange={(e) => setBulkPct(Number(e.target.value) || 0)} dir="ltr" />
      </Modal>
    </>
  );
}
