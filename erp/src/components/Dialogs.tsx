import { useMemo } from 'react';
import { useEnumOptions, useI18n } from '../i18n';
import { bookingTotals, nextNumber, today } from '../lib/calc';
import { useStore } from '../store';
import {
  CUSTOMER_TYPES, EXPENSE_CATEGORIES, PAYMENT_METHODS, SOURCES,
  type Customer, type Expense, type ID, type Payment
} from '../types';
import { EntityForm, useCrud, type FieldDef } from './EntityForm';
import { Money } from './ui';

/** Select options for records other forms point to. */
export function useOptions() {
  const { db } = useStore();
  return useMemo(() => {
    const byName = <T extends { name: string }>(xs: T[]) => [...xs].sort((a, b) => a.name.localeCompare(b.name));
    return {
      customers: byName(db.customers).map((c) => ({ value: c.id, label: `${c.name} · ${c.code}` })),
      suppliers: byName(db.suppliers).map((s) => ({ value: s.id, label: s.name })),
      employees: byName(db.employees.filter((e) => e.active)).map((e) => ({ value: e.id, label: e.name })),
      campaigns: db.campaigns.map((c) => ({ value: c.id, label: c.name })),
      trips: [...db.trips].sort((a, b) => b.startDate.localeCompare(a.startDate)).map((t) => ({ value: t.id, label: `${t.code} · ${t.title}` })),
      bookings: [...db.bookings].reverse().map((b) => ({ value: b.id, label: `${b.number} · ${db.customers.find((c) => c.id === b.customerId)?.name || ''}` }))
    };
  }, [db]);
}

/* ------------------------------------------------------------------ customer */

export function newCustomer(db: ReturnType<typeof useStore>['db'], patch: Partial<Customer> = {}): Customer {
  return {
    id: '',
    code: nextNumber(db.settings.customerPrefix, db.customers.map((c) => c.code)),
    name: '', type: 'individual', phone: '', email: '', nationality: '', passportNo: '', passportExpiry: '',
    source: 'walk_in', notes: '', createdAt: today(),
    ...patch
  };
}

export function useCustomerFields(): FieldDef<Customer>[] {
  const { t } = useI18n();
  const eo = useEnumOptions();
  return [
    { key: 'name', label: t('name'), required: true, wide: true },
    { key: 'type', label: t('customer_type'), type: 'select', options: eo('customer_type', CUSTOMER_TYPES) },
    { key: 'code', label: t('customer_code'), dir: 'ltr' },
    { key: 'phone', label: t('phone'), type: 'tel', required: true },
    { key: 'email', label: t('email'), type: 'email' },
    { key: 'nationality', label: t('nationality') },
    { key: 'source', label: t('source'), type: 'select', options: eo('source', SOURCES) },
    { key: 'passportNo', label: t('passport_no'), dir: 'ltr' },
    { key: 'passportExpiry', label: t('passport_expiry'), type: 'date' },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];
}

export function CustomerDialog({ value, onClose, onSaved }: { value: Customer | null; onClose: () => void; onSaved?: (id: ID) => void }) {
  const { t } = useI18n();
  const fields = useCustomerFields();
  const { saveItem } = useCrud('customers', (c) => c.name);
  return (
    <EntityForm
      open={!!value}
      title={value?.id ? `${t('edit')} · ${value.name}` : t('new_customer')}
      initial={value || ({} as Customer)}
      fields={fields}
      onClose={onClose}
      onSubmit={(v) => {
        const id = saveItem({ ...v, id: v.id || undefined });
        onClose();
        onSaved?.(id);
      }}
    />
  );
}

/* ------------------------------------------------------------------ payment (receipt) */

export function newPayment(db: ReturnType<typeof useStore>['db'], patch: Partial<Payment> = {}): Payment {
  return {
    id: '',
    number: nextNumber(db.settings.paymentPrefix, db.payments.map((p) => p.number)),
    bookingId: '', customerId: '', date: today(), amount: 0, method: 'cash', reference: '', notes: '',
    ...patch
  };
}

export function PaymentDialog({ value, onClose }: { value: Payment | null; onClose: () => void }) {
  const { t, money } = useI18n();
  const { db } = useStore();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { saveItem } = useCrud('payments', (p) => `${p.number}`);

  const fields: FieldDef<Payment>[] = [
    { key: 'customerId', label: t('customer'), type: 'select', options: opts.customers, placeholder: t('pick_customer'), required: true, wide: true },
    { key: 'bookingId', label: t('linked_booking'), type: 'select', options: [], placeholder: t('none'), wide: true },
    { key: 'amount', label: `${t('amount')} (${db.settings.currency})`, type: 'number', required: true, min: 0 },
    { key: 'date', label: t('date'), type: 'date', required: true },
    { key: 'method', label: t('method'), type: 'select', options: eo('method', PAYMENT_METHODS) },
    { key: 'number', label: t('receipt_no'), dir: 'ltr' },
    { key: 'reference', label: t('reference'), wide: true },
    { key: 'notes', label: t('notes'), type: 'textarea' }
  ];

  return (
    <EntityForm
      open={!!value}
      title={value?.id ? `${t('edit')} · ${value.number}` : t('record_payment')}
      initial={value || ({} as Payment)}
      fields={(v) =>
        fields.map((f) =>
          f.key === 'bookingId'
            ? {
                ...f,
                // Only the chosen customer's bookings.
                options: db.bookings
                  .filter((b) => b.status !== 'cancelled' && b.customerId === v.customerId)
                  .map((b) => ({ value: b.id, label: `${b.number} · ${t('balance')} ${money(bookingTotals(db, b).balance)} ${db.settings.currency}` }))
              }
            : f
        )
      }
      onPatch={(next, patch) => ('customerId' in patch ? { ...next, bookingId: '' } : next)}
      onClose={onClose}
      extra={(v, set) => {
        const b = db.bookings.find((x) => x.id === v.bookingId);
        if (!b) return null;
        const tot = bookingTotals(db, b);
        const before = tot.balance + (value?.id && value.bookingId === b.id ? value.amount : 0);
        return (
          <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-xl bg-muted px-4 py-3 text-xs">
            <span>{t('grand_total')}: <Money value={tot.total} /></span>
            <span>{t('balance')}: <Money value={before} className="font-bold" /></span>
            {v.amount > before + 0.01 && <span className="text-amber-600">{t('amount_exceeds_balance', { n: money(before) })}</span>}
            {before > 0 && v.amount !== before && (
              <button type="button" className="font-semibold text-primary-dark underline" onClick={() => set({ amount: before } as Partial<Payment>)}>
                = <Money value={before} />
              </button>
            )}
          </div>
        );
      }}
      onSubmit={(v) => {
        saveItem({ ...v, id: v.id || undefined });
        onClose();
      }}
    />
  );
}

/* ------------------------------------------------------------------ expense */

export function newExpense(db: ReturnType<typeof useStore>['db'], patch: Partial<Expense> = {}): Expense {
  return {
    id: '',
    number: nextNumber(db.settings.expensePrefix, db.expenses.map((e) => e.number)),
    date: today(), category: 'other', amount: 0, supplierId: '', bookingId: '', campaignId: '', method: 'bank', description: '',
    ...patch
  };
}

export function ExpenseDialog({ value, onClose }: { value: Expense | null; onClose: () => void }) {
  const { t } = useI18n();
  const { db } = useStore();
  const eo = useEnumOptions();
  const opts = useOptions();
  const { saveItem } = useCrud('expenses', (e) => `${e.number} ${e.description}`);
  const fields: FieldDef<Expense>[] = [
    { key: 'description', label: t('description'), required: true, wide: true },
    { key: 'category', label: t('category'), type: 'select', options: eo('expense_cat', EXPENSE_CATEGORIES) },
    { key: 'amount', label: `${t('amount')} (${db.settings.currency})`, type: 'number', required: true, min: 0 },
    { key: 'date', label: t('date'), type: 'date', required: true },
    { key: 'method', label: t('method'), type: 'select', options: eo('method', PAYMENT_METHODS) },
    { key: 'supplierId', label: t('supplier'), type: 'select', options: opts.suppliers, placeholder: t('none') },
    { key: 'campaignId', label: t('linked_campaign'), type: 'select', options: opts.campaigns, placeholder: t('none') },
    { key: 'bookingId', label: t('linked_booking'), type: 'select', options: opts.bookings, placeholder: t('none') },
    { key: 'number', label: t('voucher_no'), dir: 'ltr' }
  ];
  return (
    <EntityForm
      open={!!value}
      title={value?.id ? `${t('edit')} · ${value.number}` : t('new_expense')}
      initial={value || ({} as Expense)}
      fields={fields}
      onClose={onClose}
      onSubmit={(v) => {
        saveItem({ ...v, id: v.id || undefined });
        onClose();
      }}
    />
  );
}
