import { addDays, bookingTotals, nextNumber, promoDiscount, round2, today } from './lib/calc';
import { defaultAdmin, hashPassword } from './lib/password';
import type {
  Booking, BookingLine, BookingStatus, Campaign, Complaint, ComplaintStatus, Customer, Db, Employee, Expense, Lead, LeadStatus, Leave,
  Payment, PaymentMethod, Payroll, Promotion, Service, Source, Supplier, Task, Ticket, TicketStatus, Trip, Visa, VisaStatus
} from './types';

export const defaultSettings = (): Db['settings'] => ({
  companyName: 'Apex Aora Travels',
  companyNameAr: 'أبكس أورا للسياحة والسفر',
  phone: '+971 4 000 0000',
  email: 'info@apexaora.com',
  address: 'Dubai, United Arab Emirates',
  trn: '',
  currency: 'AED',
  vatRate: 5,
  bookingPrefix: 'BK-',
  paymentPrefix: 'RV-',
  expensePrefix: 'PV-',
  customerPrefix: 'C-',
  visaPrefix: 'VS-',
  complaintPrefix: 'CS-',
  paymentTermsDays: 7,
  openingBalances: { cash: 15000, bank: 250000, card: 0, online: 0, cheque: 0 }
});

export const emptyDb = (): Db => ({
  version: 1,
  customers: [], leads: [], campaigns: [], suppliers: [], services: [], trips: [],
  bookings: [], payments: [], expenses: [], employees: [], tasks: [],
  visas: [], tickets: [], complaints: [], promotions: [], leaves: [], payrolls: [], users: [],
  settings: defaultSettings()
});

/** Small deterministic random generator so the demo looks the same on every reset. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedDb(): Db {
  const r = rng(20261215);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const now = today();
  const d = (offset: number) => addDays(now, offset);
  let n = 0;
  const id = (p: string) => `${p}${++n}`;

  const employees: Employee[] = [
    { id: 'e1', name: 'أحمد خالد', role: 'المدير العام', phone: '+971 50 111 0001', email: 'ahmed@apexaora.com', salary: 9000, commissionRate: 0, active: true },
    { id: 'e2', name: 'سارة محمود', role: 'مسؤولة مبيعات', phone: '+971 50 111 0002', email: 'sara@apexaora.com', salary: 6000, commissionRate: 3, active: true },
    { id: 'e3', name: 'Omar Haddad', role: 'Sales Agent', phone: '+971 50 111 0003', email: 'omar@apexaora.com', salary: 5500, commissionRate: 3, active: true },
    { id: 'e4', name: 'منى عبدالله', role: 'المحاسبة', phone: '+971 50 111 0004', email: 'mona@apexaora.com', salary: 4500, commissionRate: 0, active: true },
    { id: 'e5', name: 'يوسف علي', role: 'مرشد سياحي', phone: '+971 50 111 0005', email: 'youssef@apexaora.com', salary: 4500, commissionRate: 0, active: true },
    { id: 'e6', name: 'Lina Farouk', role: 'Marketing', phone: '+971 50 111 0006', email: 'lina@apexaora.com', salary: 5000, commissionRate: 0, active: true }
  ];
  const sales = ['e2', 'e3', 'e1'];

  const suppliers: Supplier[] = [
    { id: 's1', name: 'Emirates Airline', category: 'airline', contact: 'Group Desk', phone: '+971 4 214 4444', email: 'groups@example.com', notes: '' },
    { id: 's2', name: 'Fly Dubai', category: 'airline', contact: 'Agency Support', phone: '+971 4 231 1000', email: 'agency@example.com', notes: '' },
    { id: 's3', name: 'فنادق مكة الذهبية', category: 'hotel', contact: 'خالد', phone: '+966 12 000 0000', email: 'makkah@example.com', notes: 'عقد سنوي' },
    { id: 's4', name: 'Atlantis Partner Desk', category: 'hotel', contact: 'Reservations', phone: '+971 4 426 0000', email: 'res@example.com', notes: '' },
    { id: 's5', name: 'النقل السريع للحافلات', category: 'transport', contact: 'سالم', phone: '+971 50 222 3344', email: 'bus@example.com', notes: '' },
    { id: 's6', name: 'VisaPro Services', category: 'visa', contact: 'Back office', phone: '+971 4 333 1212', email: 'visa@example.com', notes: '' },
    { id: 's7', name: 'Oman Insurance', category: 'insurance', contact: 'Travel desk', phone: '+971 4 233 7777', email: 'travel@example.com', notes: '' },
    { id: 's8', name: 'Europe DMC', category: 'guide', contact: 'Marco', phone: '+39 06 000 000', email: 'ops@example.com', notes: 'Ground handling Europe' }
  ];

  const services: Service[] = [
    { id: 'sv1', name: 'تذكرة طيران دبي - القاهرة', category: 'flight', supplierId: 's2', unit: 'person', cost: 950, price: 1250, active: true, notes: '' },
    { id: 'sv2', name: 'Flight Dubai - London (economy)', category: 'flight', supplierId: 's1', unit: 'person', cost: 2600, price: 3200, active: true, notes: '' },
    { id: 'sv3', name: 'تذكرة طيران دبي - جدة', category: 'flight', supplierId: 's2', unit: 'person', cost: 780, price: 1050, active: true, notes: '' },
    { id: 'sv4', name: 'فندق مكة 5 نجوم - ليلة', category: 'hotel', supplierId: 's3', unit: 'room', cost: 520, price: 700, active: true, notes: '' },
    { id: 'sv5', name: 'Atlantis The Palm - night', category: 'hotel', supplierId: 's4', unit: 'room', cost: 1500, price: 1850, active: true, notes: '' },
    { id: 'sv6', name: 'تأشيرة شنغن', category: 'visa', supplierId: 's6', unit: 'person', cost: 450, price: 750, active: true, notes: '' },
    { id: 'sv7', name: 'UK Visa', category: 'visa', supplierId: 's6', unit: 'person', cost: 650, price: 950, active: true, notes: '' },
    { id: 'sv8', name: 'تأشيرة عمرة', category: 'visa', supplierId: 's6', unit: 'person', cost: 300, price: 450, active: true, notes: '' },
    { id: 'sv9', name: 'استقبال من المطار', category: 'transfer', supplierId: 's5', unit: 'vehicle', cost: 120, price: 200, active: true, notes: '' },
    { id: 'sv10', name: 'تأمين سفر', category: 'insurance', supplierId: 's7', unit: 'person', cost: 60, price: 120, active: true, notes: '' },
    { id: 'sv11', name: 'Desert Safari', category: 'tour', supplierId: 's5', unit: 'person', cost: 110, price: 220, active: true, notes: '' },
    { id: 'sv12', name: 'جولة أبوظبي - مسجد الشيخ زايد', category: 'tour', supplierId: 's5', unit: 'person', cost: 90, price: 180, active: true, notes: '' },
    { id: 'sv13', name: 'باقة عمرة اقتصادية', category: 'umrah', supplierId: 's3', unit: 'person', cost: 2100, price: 2900, active: true, notes: '7 ليالي' },
    { id: 'sv14', name: 'باقة عمرة VIP', category: 'umrah', supplierId: 's3', unit: 'person', cost: 4200, price: 5600, active: true, notes: '5 نجوم بجوار الحرم' },
    { id: 'sv15', name: 'Dubai City Tour', category: 'tour', supplierId: 's5', unit: 'person', cost: 70, price: 150, active: true, notes: '' },
    { id: 'sv16', name: 'Italy 8 days package', category: 'package', supplierId: 's8', unit: 'person', cost: 5200, price: 6900, active: true, notes: '' }
  ];

  const trips: Trip[] = [
    { id: 't1', code: 'UMR-01', title: 'رحلة عمرة - الفوج الأول', destination: 'مكة المكرمة', startDate: d(-150), endDate: d(-142), capacity: 40, pricePerPerson: 3200, costPerPerson: 2350, supplierId: 's3', guideId: 'e5', status: 'completed', notes: '' },
    { id: 't2', code: 'EU-01', title: 'Europe Highlights (Paris · Rome)', destination: 'France / Italy', startDate: d(-95), endDate: d(-85), capacity: 20, pricePerPerson: 8900, costPerPerson: 6700, supplierId: 's8', guideId: 'e5', status: 'completed', notes: '' },
    { id: 't3', code: 'EG-01', title: 'القاهرة والأقصر وأسوان', destination: 'مصر', startDate: d(-40), endDate: d(-33), capacity: 25, pricePerPerson: 4200, costPerPerson: 3100, supplierId: 's2', guideId: 'e5', status: 'completed', notes: '' },
    { id: 't4', code: 'UMR-02', title: 'رحلة عمرة - فوج رجب', destination: 'مكة المكرمة', startDate: d(18), endDate: d(26), capacity: 45, pricePerPerson: 3400, costPerPerson: 2450, supplierId: 's3', guideId: 'e5', status: 'open', notes: 'باص من دبي والشارقة' },
    { id: 't5', code: 'GE-01', title: 'Georgia Winter Escape', destination: 'Tbilisi, Georgia', startDate: d(30), endDate: d(36), capacity: 18, pricePerPerson: 4600, costPerPerson: 3350, supplierId: 's2', guideId: 'e5', status: 'open', notes: '' },
    { id: 't6', code: 'UAE-01', title: 'جولة الإمارات السبع', destination: 'الإمارات', startDate: d(9), endDate: d(10), capacity: 30, pricePerPerson: 650, costPerPerson: 380, supplierId: 's5', guideId: 'e5', status: 'open', notes: '' },
    { id: 't7', code: 'TR-01', title: 'إسطنبول وطرابزون', destination: 'تركيا', startDate: d(60), endDate: d(68), capacity: 22, pricePerPerson: 5200, costPerPerson: 3900, supplierId: 's2', guideId: 'e5', status: 'planned', notes: '' },
    { id: 't8', code: 'EU-02', title: 'Switzerland Summer', destination: 'Switzerland', startDate: d(150), endDate: d(158), capacity: 16, pricePerPerson: 11500, costPerPerson: 8700, supplierId: 's8', guideId: 'e5', status: 'planned', notes: '' }
  ];

  const campaigns: Campaign[] = [
    { id: 'c1', name: 'عروض العمرة - رمضان', channel: 'facebook', startDate: d(-200), endDate: d(-150), budget: 6000, status: 'done', notes: '' },
    { id: 'c2', name: 'Europe Summer Ads', channel: 'instagram', startDate: d(-160), endDate: d(-100), budget: 8000, status: 'done', notes: '' },
    { id: 'c3', name: 'Google Search - Visas', channel: 'google', startDate: d(-120), endDate: d(30), budget: 12000, status: 'active', notes: 'Keywords: schengen visa dubai' },
    { id: 'c4', name: 'TikTok - رحلات الشتاء', channel: 'tiktok', startDate: d(-30), endDate: d(30), budget: 5000, status: 'active', notes: '' },
    { id: 'c5', name: 'Influencer - Georgia trip', channel: 'influencer', startDate: d(-14), endDate: d(14), budget: 4000, status: 'active', notes: '' },
    { id: 'c6', name: 'حملة صيف 2027', channel: 'instagram', startDate: d(45), endDate: d(120), budget: 15000, status: 'planned', notes: '' }
  ];

  const arFirst = ['محمد', 'فاطمة', 'عبدالله', 'مريم', 'خالد', 'نورة', 'سعيد', 'هند', 'راشد', 'عائشة', 'حسن', 'ليلى', 'سلطان', 'شيخة', 'ماجد', 'دانة', 'طارق', 'رنا'];
  const arLast = ['الشامسي', 'المنصوري', 'الكعبي', 'النعيمي', 'حسين', 'إبراهيم', 'السويدي', 'الظاهري'];
  const enFirst = ['Ahmed', 'Sarah', 'John', 'Priya', 'Hassan', 'Amira', 'Karim', 'Noor'];
  const enLast = ['Mansour', 'Smith', 'Khan', 'El Sayed', 'Haddad', 'Patel'];
  const personName = () => (r() < 0.7 ? `${pick(arFirst)} ${pick(arLast)}` : `${pick(enFirst)} ${pick(enLast)}`);
  const nationalities = ['UAE', 'Egypt', 'Saudi Arabia', 'Jordan', 'India', 'UK', 'Pakistan', 'Lebanon', 'Syria', 'Sudan'];
  const sources: Source[] = ['website', 'whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'referral', 'walk_in'];

  const customers: Customer[] = [];
  for (let i = 0; i < 28; i++) {
    const company = i % 9 === 4;
    const name = company ? pick(['شركة النور للتجارة', 'Gulf Tech LLC', 'مؤسسة الريادة', 'Blue Ocean Trading']) : personName();
    customers.push({
      id: id('cu'),
      code: `C-${String(i + 1).padStart(4, '0')}`,
      name,
      type: company ? 'company' : 'individual',
      phone: `+971 5${int(0, 8)} ${int(100, 999)} ${int(1000, 9999)}`,
      email: company ? `office${i}@example.com` : `client${i}@example.com`,
      nationality: pick(nationalities),
      passportNo: company ? '' : `P${int(1000000, 9999999)}`,
      passportExpiry: company ? '' : d(int(-20, 1500)),
      source: pick(sources),
      notes: '',
      createdAt: d(-int(30, 360))
    });
  }

  // Bookings across the past year + a few upcoming.
  const bookings: Booking[] = [];
  const payments: Payment[] = [];
  const methods: PaymentMethod[] = ['cash', 'card', 'card', 'bank', 'bank', 'online'];
  const line = (svcId: string, qty: number): BookingLine => {
    const s = services.find((x) => x.id === svcId)!;
    return { id: id('l'), serviceId: s.id, description: s.name, qty, unitPrice: s.price, unitCost: s.cost, supplierId: s.supplierId };
  };
  const tripLine = (t: Trip, qty: number): BookingLine => ({
    id: id('l'), serviceId: `trip:${t.id}`, description: `${t.code} · ${t.title}`, qty, unitPrice: t.pricePerPerson, unitCost: t.costPerPerson, supplierId: t.supplierId
  });
  const settings = defaultSettings();
  const tmpDb = (): Db => ({ ...emptyDb(), bookings, payments, settings });

  const recipes: ((pax: number) => BookingLine[])[] = [
    (p) => [line('sv6', p), line('sv10', p)],
    (p) => [line('sv1', p), line('sv9', 1)],
    (p) => [line('sv2', p), line('sv7', p), line('sv10', p)],
    (p) => [line('sv13', p), line('sv8', p)],
    (p) => [line('sv14', p), line('sv8', p), line('sv10', p)],
    (p) => [line('sv5', int(2, 4)), line('sv11', p), line('sv9', 1)],
    (p) => [line('sv16', p), line('sv6', p)],
    (p) => [line('sv3', p), line('sv4', int(3, 6))],
    (p) => [line('sv15', p), line('sv12', p)]
  ];

  const addBooking = (date: string, travelDate: string, status: BookingStatus, lines: BookingLine[], pax: number, tripId = '', customerId?: string) => {
    const b: Booking = {
      id: id('b'),
      number: nextNumber(settings.bookingPrefix, bookings.map((x) => x.number)),
      customerId: customerId || pick(customers).id,
      tripId,
      date,
      travelDate,
      travelers: pax,
      status,
      lines,
      discount: r() < 0.25 ? int(1, 4) * 50 : 0,
      vat: true,
      assigneeId: pick(sales),
      notes: ''
    };
    bookings.push(b);
    if (status === 'cancelled' || status === 'draft') return b;
    const total = bookingTotals(tmpDb(), b).total;
    // Older bookings are fully paid; recent ones partly.
    const age = -((new Date(travelDate).getTime() - Date.now()) / 86400000);
    const share = age > 0 ? 1 : pick([0.3, 0.5, 1, 0]);
    if (share > 0) {
      const first = share === 1 && r() < 0.5 ? round2(total) : round2(total * Math.min(share, 0.5));
      payments.push({ id: id('p'), number: nextNumber(settings.paymentPrefix, payments.map((x) => x.number)), bookingId: b.id, customerId: b.customerId, date: addDays(date, int(0, 3)), amount: first, method: pick(methods), reference: '', notes: '' });
      if (share === 1 && first < total) {
        const second = addDays(date, int(5, 20));
        payments.push({ id: id('p'), number: nextNumber(settings.paymentPrefix, payments.map((x) => x.number)), bookingId: b.id, customerId: b.customerId, date: second > now ? now : second, amount: round2(total - first), method: pick(methods), reference: '', notes: '' });
      }
    }
    return b;
  };

  // Individual service bookings, spread over 12 months.
  for (let i = 0; i < 210; i++) {
    const date = d(-int(2, 350));
    const travel = addDays(date, int(7, 45));
    const pax = int(1, 5);
    const past = travel < now;
    const status: BookingStatus = r() < 0.07 ? 'cancelled' : past ? 'completed' : r() < 0.3 ? 'draft' : 'confirmed';
    addBooking(date, travel, status, pick(recipes)(pax), pax);
  }
  // A few recent bookings with flights in the coming weeks, so upcoming tickets, visas and the calendar have data.
  for (let i = 0; i < 7; i++) {
    const pax = int(1, 4);
    addBooking(d(-int(1, 12)), d(int(2, 28)), i === 6 ? 'draft' : 'confirmed', pick([recipes[1], recipes[2], recipes[7]])(pax), pax);
  }
  // Group trip bookings.
  for (const t of trips) {
    if (t.status === 'planned') continue;
    const target = Math.round(t.capacity * (t.status === 'completed' ? 0.75 + r() * 0.2 : 0.35 + r() * 0.3));
    let seats = 0;
    while (seats < target) {
      const pax = Math.min(int(1, 5), target - seats);
      seats += pax;
      const date = addDays(t.startDate, -int(10, 60));
      const status: BookingStatus = t.status === 'completed' ? 'completed' : 'confirmed';
      addBooking(date > now ? now : date, t.startDate, status, [tripLine(t, pax)], pax, t.id);
    }
  }
  bookings.sort((a, b) => a.date.localeCompare(b.date));
  bookings.forEach((b, i) => (b.number = `${settings.bookingPrefix}${String(i + 1).padStart(4, '0')}`));
  payments.sort((a, b) => a.date.localeCompare(b.date));
  payments.forEach((p, i) => (p.number = `${settings.paymentPrefix}${String(i + 1).padStart(4, '0')}`));

  // Expenses: monthly fixed costs, marketing spend, supplier settlements.
  const expenses: Expense[] = [];
  const salaryExpenses: { month: string; id: string; date: string }[] = [];
  const addExp = (e: Omit<Expense, 'id' | 'number' | 'supplierId' | 'bookingId' | 'campaignId'> & Partial<Expense>) =>
    expenses.push({ id: id('x'), number: '', supplierId: '', bookingId: '', campaignId: '', ...e });
  for (let m = 11; m >= 0; m--) {
    const first = new Date();
    first.setDate(1);
    first.setMonth(first.getMonth() - m);
    const iso = (day: number) => {
      const x = new Date(first);
      x.setDate(day);
      const s = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return s > now ? now : s;
    };
    addExp({ date: iso(1), category: 'rent', amount: 6500, method: 'bank', description: 'إيجار المكتب' });
    const month = iso(1).slice(0, 7);
    if (iso(28) < now || m > 0) {
      addExp({ date: iso(28), category: 'salaries', amount: 34500, method: 'bank', description: `رواتب ${month}` });
      salaryExpenses.push({ month, id: expenses[expenses.length - 1].id, date: iso(28) });
    }
    addExp({ date: iso(12), category: 'utilities', amount: int(900, 1600), method: 'card', description: 'كهرباء وإنترنت واتصالات' });
    if (r() < 0.4) addExp({ date: iso(int(3, 25)), category: 'government', amount: int(500, 3000), method: 'bank', description: 'رسوم حكومية / تراخيص' });
  }
  for (const c of campaigns) {
    if (c.status === 'planned') continue;
    const parts = c.status === 'done' ? 3 : 2;
    for (let i = 0; i < parts; i++) {
      const date = addDays(c.startDate, i * 15);
      addExp({ date: date > now ? now : date, category: 'marketing', amount: round2((c.budget / 3) * (0.8 + r() * 0.3)), method: 'card', description: `${c.name}`, campaignId: c.id });
    }
  }
  // Settle most supplier costs of past bookings.
  const owed = new Map<string, number>();
  for (const b of bookings) {
    if (b.status !== 'completed') continue;
    for (const l of b.lines) owed.set(l.supplierId, (owed.get(l.supplierId) || 0) + l.qty * l.unitCost);
  }
  for (const [sid, amount] of owed) {
    const chunks = 3;
    for (let i = 0; i < chunks; i++) {
      addExp({ date: d(-int(5, 300)), category: 'supplier', amount: round2((amount * 0.92) / chunks), method: 'bank', description: `دفعة للمورد ${suppliers.find((s) => s.id === sid)?.name || ''}`, supplierId: sid });
    }
  }
  // Pay each supplier settlement from the account with the most money left, so no account ends negative
  // (customers pay by card and online too, while operating costs go out of the bank).
  const left: Record<string, number> = { ...settings.openingBalances };
  for (const p of payments) left[p.method] = (left[p.method] || 0) + p.amount;
  for (const e of expenses) if (e.category !== 'supplier') left[e.method] = (left[e.method] || 0) - e.amount;
  for (const e of [...expenses].filter((x) => x.category === 'supplier').sort((a, b) => b.amount - a.amount)) {
    const m = (['bank', 'card', 'online', 'cash'] as PaymentMethod[]).reduce((a, b) => (left[b] > left[a] ? b : a));
    e.method = m;
    left[m] -= e.amount;
  }
  expenses.sort((a, b) => a.date.localeCompare(b.date));
  expenses.forEach((e, i) => (e.number = `${settings.expensePrefix}${String(i + 1).padStart(4, '0')}`));

  // Leads.
  const leadStatuses: LeadStatus[] = ['new', 'new', 'contacted', 'contacted', 'quoted', 'won', 'won', 'lost'];
  const leads: Lead[] = [];
  for (let i = 0; i < 34; i++) {
    const status = pick(leadStatuses);
    const camp = r() < 0.7 ? pick(campaigns.filter((c) => c.status !== 'planned')) : null;
    const won = status === 'won' ? pick(customers) : null;
    leads.push({
      id: id('ld'),
      name: won ? won.name : personName(),
      phone: won ? won.phone : `+971 5${int(0, 8)} ${int(100, 999)} ${int(1000, 9999)}`,
      email: '',
      interest: pick(['visa', 'umrah', 'package', 'flight', 'tour', 'hotel'] as const),
      destination: pick(['مكة', 'Georgia', 'Europe', 'Egypt', 'Turkey', 'London', 'Maldives', 'دبي']),
      travelers: int(1, 6),
      budget: int(2, 30) * 500,
      source: camp ? (camp.channel === 'influencer' ? 'instagram' : (camp.channel as Source)) : pick(sources),
      campaignId: camp?.id || '',
      status,
      assigneeId: pick(sales),
      followUp: status === 'won' || status === 'lost' ? '' : d(int(-3, 10)),
      notes: '',
      customerId: won?.id || '',
      createdAt: d(-int(1, 120))
    });
  }

  const tasks: Task[] = [
    { id: id('tk'), title: 'تأكيد أسماء المعتمرين مع الفندق - فوج رجب', due: d(3), assigneeId: 'e2', priority: 'high', done: false, customerId: '', bookingId: '', notes: '' },
    { id: id('tk'), title: 'Submit Schengen visa files to VFS', due: d(1), assigneeId: 'e3', priority: 'high', done: false, customerId: '', bookingId: '', notes: '' },
    { id: id('tk'), title: 'متابعة العملاء المتأخرين في السداد', due: d(0), assigneeId: 'e4', priority: 'normal', done: false, customerId: '', bookingId: '', notes: '' },
    { id: id('tk'), title: 'Prepare Georgia trip flyer', due: d(5), assigneeId: 'e6', priority: 'normal', done: false, customerId: '', bookingId: '', notes: '' },
    { id: id('tk'), title: 'حجز الباصات لجولة الإمارات', due: d(-1), assigneeId: 'e1', priority: 'high', done: false, customerId: '', bookingId: '', notes: '' },
    { id: id('tk'), title: 'تسوية حساب مورد الفنادق', due: d(7), assigneeId: 'e4', priority: 'low', done: false, customerId: '', bookingId: '', notes: '' },
    { id: id('tk'), title: 'Call back corporate client about team trip', due: d(-4), assigneeId: 'e2', priority: 'normal', done: true, customerId: '', bookingId: '', notes: '' }
  ];

  // Payroll runs for the months already paid (base salaries only).
  const payrolls: Payroll[] = salaryExpenses.map((x) => ({
    id: id('pr'),
    month: x.month,
    lines: employees.map((e) => ({ employeeId: e.id, base: e.salary, commission: 0, allowances: 0, deductions: 0, net: e.salary })),
    total: employees.reduce((a, e) => a + e.salary, 0),
    expenseId: x.id,
    postedOn: x.date
  }));

  const promotions: Promotion[] = [
    { id: 'pm1', code: 'UMRAH10', name: 'خصم 10% على العمرة', type: 'percent', value: 10, minAmount: 2000, validFrom: d(-60), validTo: d(45), maxUses: 100, campaignId: 'c1', active: true, notes: '' },
    { id: 'pm2', code: 'WINTER500', name: 'Winter trips AED 500 off', type: 'fixed', value: 500, minAmount: 4000, validFrom: d(-30), validTo: d(30), maxUses: 50, campaignId: 'c4', active: true, notes: '' },
    { id: 'pm3', code: 'VISA50', name: 'خصم 50 درهم على التأشيرات', type: 'fixed', value: 50, minAmount: 500, validFrom: d(-120), validTo: d(-10), maxUses: 0, campaignId: 'c3', active: false, notes: 'انتهى' },
    { id: 'pm4', code: 'FAMILY5', name: 'Family 5% (4+ travelers)', type: 'percent', value: 5, minAmount: 8000, validFrom: d(-200), validTo: d(200), maxUses: 0, campaignId: '', active: true, notes: '' }
  ];
  // Apply promotions to some recent bookings that qualify.
  for (const b of bookings) {
    if (b.status === 'cancelled' || b.date < d(-60) || r() > 0.25) continue;
    const sub = b.lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
    const promo = b.tripId?.startsWith('t4') || b.lines.some((l) => l.serviceId === 'sv13' || l.serviceId === 'sv14') ? promotions[0] : sub >= 8000 ? promotions[3] : null;
    const disc = promoDiscount(promo || undefined, sub, b.date);
    if (!promo || !disc) continue;
    b.promoId = promo.id;
    b.discount = disc;
    // Payments were made on the full price: trim the last one so the booking is not overpaid.
    const tot = bookingTotals(tmpDb(), b);
    if (tot.balance < 0) {
      const last = [...payments].reverse().find((p) => p.bookingId === b.id);
      if (last) last.amount = round2(last.amount + tot.balance);
    }
  }

  const countries = ['Schengen (France)', 'Schengen (Italy)', 'United Kingdom', 'Saudi Arabia', 'Georgia', 'Turkey', 'USA', 'Japan'];
  const visaStatuses: VisaStatus[] = ['documents', 'submitted', 'in_process', 'approved', 'rejected', 'delivered', 'delivered', 'delivered'];
  const visas: Visa[] = [];
  const byDate = [...bookings].sort((a, b) => a.date.localeCompare(b.date));
  const visaBookings = byDate.filter((b) => b.lines.some((l) => /تأشيرة|Visa/i.test(l.description))).slice(-24);
  visaBookings.forEach((b, i) => {
    const c = customers.find((x) => x.id === b.customerId)!;
    const past = b.travelDate < now;
    const status: VisaStatus = past ? (r() < 0.08 ? 'rejected' : 'delivered') : pick(visaStatuses.slice(0, 5));
    const line = b.lines.find((l) => /تأشيرة|Visa/i.test(l.description))!;
    const country = /UK/.test(line.description) ? 'United Kingdom' : /عمرة/.test(line.description) ? 'Saudi Arabia' : pick(countries.slice(0, 2));
    visas.push({
      id: id('vs'), number: `VS-${String(i + 1).padStart(4, '0')}`, customerId: c.id, bookingId: b.id, applicant: c.name, passportNo: c.passportNo,
      country, visaType: country === 'Saudi Arabia' ? 'umrah' : 'tourist', status,
      submittedOn: status === 'documents' ? '' : addDays(b.date, 2), expectedOn: addDays(b.date, 16), decisionOn: ['approved', 'rejected', 'delivered'].includes(status) ? addDays(b.date, int(8, 15)) : '',
      supplierId: 's6', assigneeId: pick(sales), notes: '', createdAt: b.date
    });
  });

  const routes = [['DXB', 'CAI'], ['DXB', 'LHR'], ['DXB', 'JED'], ['DXB', 'TBS'], ['DXB', 'IST'], ['SHJ', 'CAI'], ['DXB', 'FCO']];
  const tickets: Ticket[] = [];
  const flightBookings = byDate.filter((b) => b.lines.some((l) => /طيران|Flight/i.test(l.description))).slice(-30);
  flightBookings.forEach((b) => {
    const c = customers.find((x) => x.id === b.customerId)!;
    const l = b.lines.find((x) => /طيران|Flight/i.test(x.description))!;
    const [from, to] = /London/.test(l.description) ? routes[1] : /جدة/.test(l.description) ? routes[2] : routes[0];
    const status: TicketStatus = b.status === 'cancelled' ? pick(['void', 'refunded'] as const) : b.status === 'draft' ? 'booked' : r() < 0.08 ? 'reissued' : 'issued';
    for (let k = 0; k < Math.min(l.qty, 3); k++) {
      tickets.push({
        id: id('tk'), pnr: Math.random().toString(36).slice(2, 8).toUpperCase(), ticketNo: status === 'booked' ? '' : `176-${int(1000000000, 9999999999)}`,
        customerId: c.id, bookingId: b.id, passenger: k === 0 ? c.name : `${c.name.split(' ')[0]} (${k + 1})`, airlineId: l.supplierId,
        from, to, departOn: b.travelDate, returnOn: addDays(b.travelDate, int(5, 14)), cabin: r() < 0.85 ? 'economy' : 'business',
        status, fare: l.unitPrice, cost: l.unitCost, notes: '', createdAt: b.date
      });
    }
  });

  const subjects = ['تأخير في استلام التأشيرة', 'Hotel room not as described', 'الباص تأخر عن موعد الانطلاق', 'Excellent Umrah service', 'رحلة رائعة والمرشد ممتاز', 'Refund request for cancelled ticket', 'استفسار عن رحلة تركيا', 'Great value Georgia trip', 'مشكلة في حجز الفندق بمكة'];
  const complaints: Complaint[] = subjects.map((subject, i) => {
    const kind = /Excellent|رائعة|Great/.test(subject) ? 'feedback' : /استفسار/.test(subject) ? 'inquiry' : 'complaint';
    const b = pick(bookings.filter((x) => x.status === 'completed'));
    const status: ComplaintStatus = kind === 'feedback' ? 'closed' : pick(['open', 'in_progress', 'resolved', 'resolved', 'closed'] as const);
    const opened = d(-int(1, 90));
    return {
      id: id('cs'), number: `CS-${String(i + 1).padStart(4, '0')}`, kind, customerId: b.customerId, bookingId: b.id, subject,
      channel: pick(['whatsapp', 'website', 'walk_in', 'google'] as const), rating: kind === 'feedback' ? int(4, 5) : status === 'resolved' || status === 'closed' ? int(2, 4) : 0,
      status, priority: kind === 'complaint' ? pick(['normal', 'high'] as const) : 'low', assigneeId: pick(sales), openedOn: opened,
      resolvedOn: status === 'resolved' || status === 'closed' ? addDays(opened, int(1, 6)) : '', resolution: status === 'resolved' || status === 'closed' ? 'تم التواصل مع العميل وحل المشكلة' : '', notes: ''
    };
  });

  const leaves: Leave[] = [
    { id: id('lv'), employeeId: 'e2', type: 'annual', from: d(-80), to: d(-71), status: 'approved', notes: '', createdAt: d(-100) },
    { id: id('lv'), employeeId: 'e3', type: 'sick', from: d(-20), to: d(-19), status: 'approved', notes: '', createdAt: d(-20) },
    { id: id('lv'), employeeId: 'e5', type: 'annual', from: d(40), to: d(50), status: 'pending', notes: 'بعد فوج رجب', createdAt: d(-2) },
    { id: id('lv'), employeeId: 'e6', type: 'unpaid', from: d(-5), to: d(-3), status: 'approved', notes: '', createdAt: d(-10) },
    { id: id('lv'), employeeId: 'e4', type: 'emergency', from: d(3), to: d(4), status: 'pending', notes: '', createdAt: d(-1) }
  ];

  return {
    version: 1,
    customers, leads, campaigns, suppliers, services, trips, bookings, payments, expenses, employees, tasks,
    visas, tickets, complaints, promotions, leaves, payrolls,
    users: [
      { ...defaultAdmin(), name: 'أحمد خالد', employeeId: 'e1' },
      { id: 'u2', name: 'سارة محمود', username: 'sara', passwordHash: hashPassword('sara', 'sara123'), role: 'staff', employeeId: 'e2', active: true }
    ],
    settings
  };
}
