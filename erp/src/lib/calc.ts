import type { Booking, CollectionName, Db, ID, PayrollLine, Promotion } from '../types';
import { PAYMENT_METHODS } from '../types';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + (Number(f(x)) || 0), 0);

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const today = () => toISODate(new Date());
export const toISODate = (d: Date) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
export const addDays = (iso: string, days: number) => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return toISODate(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000);

/** Next document number like BK-0042, from the highest existing number with that prefix. */
export function nextNumber(prefix: string, existing: string[]) {
  let max = 0;
  for (const n of existing) {
    if (!n?.startsWith(prefix)) continue;
    const v = parseInt(n.slice(prefix.length).replace(/\D/g, ''), 10);
    if (v > max) max = v;
  }
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

/** Revenue only counts confirmed and completed bookings. */
export const isActive = (b: Booking) => b.status === 'confirmed' || b.status === 'completed';

export type BookingTotals = {
  subtotal: number;
  discount: number;
  net: number;
  vat: number;
  total: number;
  cost: number;
  profit: number;
  paid: number;
  balance: number;
};

export function bookingTotals(db: Db, b: Booking): BookingTotals {
  const subtotal = sum(b.lines, (l) => l.qty * l.unitPrice);
  const discount = Math.min(Math.max(0, b.discount || 0), subtotal);
  const net = subtotal - discount;
  const vat = b.vat ? round2((net * (db.settings.vatRate || 0)) / 100) : 0;
  const total = round2(net + vat);
  const cost = sum(b.lines, (l) => l.qty * l.unitCost);
  const paid = sum(db.payments.filter((p) => p.bookingId === b.id), (p) => p.amount);
  return { subtotal, discount, net, vat, total, cost, profit: net - cost, paid, balance: round2(total - paid) };
}

export function tripSeats(db: Db, tripId: ID) {
  return sum(db.bookings.filter((b) => b.tripId === tripId && b.status !== 'cancelled'), (b) => b.travelers);
}

export function customerStats(db: Db, customerId: ID) {
  const bookings = db.bookings.filter((b) => b.customerId === customerId);
  const active = bookings.filter(isActive);
  const totals = active.map((b) => bookingTotals(db, b));
  const billed = sum(totals, (t) => t.total);
  const paid = sum(db.payments.filter((p) => p.customerId === customerId), (p) => p.amount);
  const last = bookings.map((b) => b.date).sort().at(-1) || '';
  return { count: bookings.length, billed, paid, balance: round2(billed - paid), last };
}

/** What we owe a supplier: costs of their lines in active bookings, minus expenses paid to them. */
export function supplierStats(db: Db, supplierId: ID) {
  let owed = 0;
  for (const b of db.bookings) {
    if (!isActive(b)) continue;
    for (const l of b.lines) if (l.supplierId === supplierId) owed += l.qty * l.unitCost;
  }
  const paid = sum(db.expenses.filter((e) => e.supplierId === supplierId), (e) => e.amount);
  return { owed: round2(owed), paid: round2(paid), balance: round2(owed - paid) };
}

export function campaignStats(db: Db, campaignId: ID) {
  const leads = db.leads.filter((l) => l.campaignId === campaignId);
  const won = leads.filter((l) => l.status === 'won');
  const customerIds = new Set(won.map((l) => l.customerId).filter(Boolean));
  const revenue = sum(
    db.bookings.filter((b) => isActive(b) && customerIds.has(b.customerId)),
    (b) => bookingTotals(db, b).net
  );
  const spent = sum(db.expenses.filter((e) => e.campaignId === campaignId), (e) => e.amount);
  return {
    leads: leads.length,
    won: won.length,
    conversion: leads.length ? won.length / leads.length : 0,
    revenue,
    spent,
    costPerLead: leads.length ? spent / leads.length : 0,
    roi: spent ? (revenue - spent) / spent : 0
  };
}

export type MonthRow = {
  month: number;
  revenue: number;
  cost: number;
  gross: number;
  opex: number;
  net: number;
  cashIn: number;
  cashOut: number;
};

/**
 * Monthly report for one year.
 * Accrual: revenue = net (excl. VAT) of active bookings by booking date, cost = their supplier costs,
 * opex = expenses that are not supplier payments (those settle the costs already counted).
 * Cash: money received (payments) and money paid out (all expenses).
 */
export function yearReport(db: Db, year: number): MonthRow[] {
  const rows: MonthRow[] = Array.from({ length: 12 }, (_, month) => ({
    month, revenue: 0, cost: 0, gross: 0, opex: 0, net: 0, cashIn: 0, cashOut: 0
  }));
  const at = (iso: string) => {
    const d = new Date(iso + 'T00:00:00');
    return d.getFullYear() === year ? rows[d.getMonth()] : null;
  };
  for (const b of db.bookings) {
    if (!isActive(b)) continue;
    const r = at(b.date);
    if (!r) continue;
    const t = bookingTotals(db, b);
    r.revenue += t.net;
    r.cost += t.cost;
  }
  for (const e of db.expenses) {
    const r = at(e.date);
    if (!r) continue;
    r.cashOut += e.amount;
    if (e.category !== 'supplier') r.opex += e.amount;
  }
  for (const p of db.payments) {
    const r = at(p.date);
    if (r) r.cashIn += p.amount;
  }
  for (const r of rows) {
    r.gross = r.revenue - r.cost;
    r.net = r.gross - r.opex;
  }
  return rows;
}

/** Which records point at a given record; used to block deleting something still in use. */
export function usage(db: Db, col: CollectionName, id: ID): number {
  switch (col) {
    case 'customers':
      return (
        db.bookings.filter((b) => b.customerId === id).length +
        db.payments.filter((p) => p.customerId === id).length +
        db.visas.filter((v) => v.customerId === id).length +
        db.tickets.filter((t) => t.customerId === id).length +
        db.complaints.filter((c) => c.customerId === id).length
      );
    case 'trips':
      return db.bookings.filter((b) => b.tripId === id).length;
    case 'bookings':
      return (
        db.payments.filter((p) => p.bookingId === id).length +
        db.visas.filter((v) => v.bookingId === id).length +
        db.tickets.filter((t) => t.bookingId === id).length
      );
    case 'suppliers':
      return (
        db.services.filter((s) => s.supplierId === id).length +
        db.expenses.filter((e) => e.supplierId === id).length +
        db.bookings.filter((b) => b.lines.some((l) => l.supplierId === id)).length +
        db.tickets.filter((t) => t.airlineId === id).length
      );
    case 'campaigns':
      return (
        db.leads.filter((l) => l.campaignId === id).length +
        db.expenses.filter((e) => e.campaignId === id).length +
        db.promotions.filter((p) => p.campaignId === id).length
      );
    case 'promotions':
      return db.bookings.filter((b) => b.promoId === id).length;
    case 'employees':
      return db.leaves.filter((l) => l.employeeId === id).length + db.payrolls.filter((p) => p.lines.some((l) => l.employeeId === id)).length + db.users.filter((u) => u.employeeId === id).length;
    case 'expenses':
      return db.payrolls.filter((p) => p.expenseId === id).length;
    default:
      return 0;
  }
}

/* ------------------------------------------------------------------ promotions */

/** Discount a promotion gives on a subtotal (0 when it does not apply). */
export function promoDiscount(p: Promotion | undefined, subtotal: number, onDate: string) {
  if (!p || !p.active || subtotal < (p.minAmount || 0)) return 0;
  if (p.validFrom && onDate < p.validFrom) return 0;
  if (p.validTo && onDate > p.validTo) return 0;
  const d = p.type === 'percent' ? (subtotal * p.value) / 100 : p.value;
  return round2(Math.min(subtotal, Math.max(0, d)));
}

export function promoStats(db: Db, promoId: ID) {
  const bookings = db.bookings.filter((b) => b.promoId === promoId && b.status !== 'cancelled');
  return {
    uses: bookings.length,
    discount: sum(bookings, (b) => b.discount),
    revenue: sum(bookings.filter(isActive), (b) => bookingTotals(db, b).net)
  };
}

/* ------------------------------------------------------------------ receivables aging */

export const AGING_BUCKETS = ['current', 'd30', 'd60', 'd90', 'd90p'] as const;
export type AgingBucket = (typeof AGING_BUCKETS)[number];

/** Due date of a booking's invoice: booking date + payment terms. */
export const dueDate = (db: Db, b: Booking) => addDays(b.date, db.settings.paymentTermsDays || 0);

export function agingBucket(daysOverdue: number): AgingBucket {
  if (daysOverdue <= 0) return 'current';
  if (daysOverdue <= 30) return 'd30';
  if (daysOverdue <= 60) return 'd60';
  if (daysOverdue <= 90) return 'd90';
  return 'd90p';
}

/** Open invoices (active bookings with a balance), with how many days they are overdue. */
export function openInvoices(db: Db, asOf = today()) {
  return db.bookings
    .filter(isActive)
    .map((b) => {
      const tot = bookingTotals(db, b);
      const due = dueDate(db, b);
      const overdue = daysBetween(due, asOf);
      return { b, tot, due, overdue, bucket: agingBucket(overdue) };
    })
    .filter((x) => x.tot.balance > 0.01);
}

/* ------------------------------------------------------------------ treasury */

/** Balance of each cash/bank account (one per payment method): opening + receipts − payments. */
export function treasury(db: Db) {
  return PAYMENT_METHODS.map((m) => {
    const opening = db.settings.openingBalances?.[m] || 0;
    const inflow = sum(db.payments.filter((p) => p.method === m), (p) => p.amount);
    const outflow = sum(db.expenses.filter((e) => e.method === m), (e) => e.amount);
    return { method: m, opening, inflow, outflow, balance: round2(opening + inflow - outflow) };
  });
}

/* ------------------------------------------------------------------ HR */

/** Calendar days of a leave, both ends included. */
export const leaveDays = (from: string, to: string) => (from && to ? Math.max(0, daysBetween(from, to) + 1) : 0);

/** Days of a leave that fall inside a month (YYYY-MM). */
export function leaveDaysInMonth(from: string, to: string, month: string) {
  const start = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const end = toISODate(new Date(y, m, 0));
  const a = from > start ? from : start;
  const b = to < end ? to : end;
  return a > b ? 0 : daysBetween(a, b) + 1;
}

/**
 * Draft payroll for a month: base salary, commission (rate × profit of the employee's
 * active bookings that month) and a deduction for approved unpaid leave (salary / 30 per day).
 */
export function draftPayroll(db: Db, month: string): PayrollLine[] {
  return db.employees
    .filter((e) => e.active)
    .map((e) => {
      const profit = sum(db.bookings.filter((b) => b.assigneeId === e.id && isActive(b) && b.date.startsWith(month)), (b) => bookingTotals(db, b).profit);
      const commission = round2(Math.max(0, (profit * (e.commissionRate || 0)) / 100));
      const unpaidDays = sum(
        db.leaves.filter((l) => l.employeeId === e.id && l.type === 'unpaid' && l.status === 'approved'),
        (l) => leaveDaysInMonth(l.from, l.to, month)
      );
      const deductions = round2((e.salary / 30) * unpaidDays);
      return { employeeId: e.id, base: e.salary, commission, allowances: 0, deductions, net: round2(e.salary + commission - deductions) };
    });
}
