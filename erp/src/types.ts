/** Data model of the ERP. Everything is stored in one `Db` object (see store.tsx). */

export type ID = string;

export const CUSTOMER_TYPES = ['individual', 'company'] as const;
export const SOURCES = ['website', 'whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'referral', 'walk_in', 'other'] as const;
export const LEAD_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'] as const;
export const CHANNELS = ['facebook', 'instagram', 'google', 'tiktok', 'whatsapp', 'email', 'offline', 'influencer'] as const;
export const CAMPAIGN_STATUSES = ['planned', 'active', 'done'] as const;
export const SUPPLIER_CATEGORIES = ['hotel', 'airline', 'transport', 'visa', 'insurance', 'guide', 'other'] as const;
export const SERVICE_CATEGORIES = ['flight', 'hotel', 'visa', 'transfer', 'insurance', 'tour', 'umrah', 'package', 'other'] as const;
export const UNITS = ['person', 'night', 'room', 'trip', 'vehicle', 'item'] as const;
export const TRIP_STATUSES = ['planned', 'open', 'full', 'completed', 'cancelled'] as const;
export const BOOKING_STATUSES = ['draft', 'confirmed', 'completed', 'cancelled'] as const;
export const PAYMENT_METHODS = ['cash', 'card', 'bank', 'online', 'cheque'] as const;
export const EXPENSE_CATEGORIES = ['supplier', 'salaries', 'rent', 'marketing', 'utilities', 'government', 'commission', 'other'] as const;
export const TASK_PRIORITIES = ['low', 'normal', 'high'] as const;
export const VISA_STATUSES = ['documents', 'submitted', 'in_process', 'approved', 'rejected', 'delivered'] as const;
export const VISA_TYPES = ['tourist', 'visit', 'business', 'umrah', 'transit', 'student'] as const;
export const TICKET_STATUSES = ['booked', 'issued', 'reissued', 'void', 'refunded'] as const;
export const CABIN_CLASSES = ['economy', 'premium', 'business', 'first'] as const;
export const COMPLAINT_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const COMPLAINT_KINDS = ['complaint', 'feedback', 'inquiry'] as const;
export const PROMO_TYPES = ['percent', 'fixed'] as const;
export const LEAVE_TYPES = ['annual', 'sick', 'unpaid', 'emergency', 'other'] as const;
export const LEAVE_STATUSES = ['pending', 'approved', 'rejected'] as const;
export const USER_ROLES = ['admin', 'staff'] as const;

export type CustomerType = (typeof CUSTOMER_TYPES)[number];
export type Source = (typeof SOURCES)[number];
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type Channel = (typeof CHANNELS)[number];
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export type SupplierCategory = (typeof SUPPLIER_CATEGORIES)[number];
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];
export type Unit = (typeof UNITS)[number];
export type TripStatus = (typeof TRIP_STATUSES)[number];
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type VisaStatus = (typeof VISA_STATUSES)[number];
export type VisaType = (typeof VISA_TYPES)[number];
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export type CabinClass = (typeof CABIN_CLASSES)[number];
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export type ComplaintKind = (typeof COMPLAINT_KINDS)[number];
export type PromoType = (typeof PROMO_TYPES)[number];
export type LeaveType = (typeof LEAVE_TYPES)[number];
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];
export type UserRole = (typeof USER_ROLES)[number];

export type Customer = {
  id: ID;
  code: string;
  name: string;
  type: CustomerType;
  phone: string;
  email: string;
  nationality: string;
  passportNo: string;
  passportExpiry: string;
  source: Source;
  notes: string;
  createdAt: string;
};

export type Lead = {
  id: ID;
  name: string;
  phone: string;
  email: string;
  interest: ServiceCategory;
  destination: string;
  travelers: number;
  budget: number;
  source: Source;
  campaignId: ID;
  status: LeadStatus;
  assigneeId: ID;
  followUp: string;
  notes: string;
  customerId: ID;
  createdAt: string;
};

export type Campaign = {
  id: ID;
  name: string;
  channel: Channel;
  startDate: string;
  endDate: string;
  budget: number;
  status: CampaignStatus;
  notes: string;
};

export type Supplier = {
  id: ID;
  name: string;
  category: SupplierCategory;
  contact: string;
  phone: string;
  email: string;
  notes: string;
};

export type Service = {
  id: ID;
  name: string;
  category: ServiceCategory;
  supplierId: ID;
  unit: Unit;
  cost: number;
  price: number;
  active: boolean;
  notes: string;
};

export type Trip = {
  id: ID;
  code: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  capacity: number;
  pricePerPerson: number;
  costPerPerson: number;
  supplierId: ID;
  guideId: ID;
  status: TripStatus;
  notes: string;
};

export type BookingLine = {
  id: ID;
  serviceId: ID;
  description: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
  supplierId: ID;
};

export type Booking = {
  id: ID;
  number: string;
  customerId: ID;
  tripId: ID;
  date: string;
  travelDate: string;
  travelers: number;
  status: BookingStatus;
  lines: BookingLine[];
  discount: number;
  /** Promotion applied (its discount is computed into `discount`). */
  promoId?: ID;
  vat: boolean;
  assigneeId: ID;
  notes: string;
};

export type Payment = {
  id: ID;
  number: string;
  bookingId: ID;
  customerId: ID;
  date: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  notes: string;
};

export type Expense = {
  id: ID;
  number: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  supplierId: ID;
  bookingId: ID;
  campaignId: ID;
  method: PaymentMethod;
  description: string;
};

export type Employee = {
  id: ID;
  name: string;
  role: string;
  phone: string;
  email: string;
  salary: number;
  commissionRate: number;
  active: boolean;
};

export type Task = {
  id: ID;
  title: string;
  due: string;
  assigneeId: ID;
  priority: TaskPriority;
  done: boolean;
  customerId: ID;
  bookingId: ID;
  notes: string;
};

/** Visa application tracked from documents to delivery. */
export type Visa = {
  id: ID;
  number: string;
  customerId: ID;
  bookingId: ID;
  applicant: string;
  passportNo: string;
  country: string;
  visaType: VisaType;
  status: VisaStatus;
  submittedOn: string;
  expectedOn: string;
  decisionOn: string;
  supplierId: ID;
  assigneeId: ID;
  notes: string;
  createdAt: string;
};

/** Flight ticket (PNR) issued for a passenger. */
export type Ticket = {
  id: ID;
  pnr: string;
  ticketNo: string;
  customerId: ID;
  bookingId: ID;
  passenger: string;
  airlineId: ID;
  from: string;
  to: string;
  departOn: string;
  returnOn: string;
  cabin: CabinClass;
  status: TicketStatus;
  fare: number;
  cost: number;
  notes: string;
  createdAt: string;
};

/** Customer service: complaints, feedback (with rating) and inquiries. */
export type Complaint = {
  id: ID;
  number: string;
  kind: ComplaintKind;
  customerId: ID;
  bookingId: ID;
  subject: string;
  channel: Source;
  rating: number;
  status: ComplaintStatus;
  priority: TaskPriority;
  assigneeId: ID;
  openedOn: string;
  resolvedOn: string;
  resolution: string;
  notes: string;
};

export type Promotion = {
  id: ID;
  code: string;
  name: string;
  type: PromoType;
  value: number;
  minAmount: number;
  validFrom: string;
  validTo: string;
  maxUses: number;
  campaignId: ID;
  active: boolean;
  notes: string;
};

export type Leave = {
  id: ID;
  employeeId: ID;
  type: LeaveType;
  from: string;
  to: string;
  status: LeaveStatus;
  notes: string;
  createdAt: string;
};

export type PayrollLine = {
  employeeId: ID;
  base: number;
  commission: number;
  allowances: number;
  deductions: number;
  net: number;
};

/** A month's payroll; posting it creates one salaries expense. */
export type Payroll = {
  id: ID;
  month: string;
  lines: PayrollLine[];
  total: number;
  expenseId: ID;
  postedOn: string;
};

/** A login. Admins see everything; staff do not see costs, finance, HR, reports or settings. */
export type User = {
  id: ID;
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  /** Optional link to the employee record. */
  employeeId: ID;
  active: boolean;
};

export type Settings = {
  companyName: string;
  companyNameAr: string;
  phone: string;
  email: string;
  address: string;
  trn: string;
  currency: string;
  vatRate: number;
  bookingPrefix: string;
  paymentPrefix: string;
  expensePrefix: string;
  customerPrefix: string;
  visaPrefix: string;
  complaintPrefix: string;
  /** Days a customer has to pay an invoice (used for the aging report). */
  paymentTermsDays: number;
  /** Opening balance of each cash/bank account (by payment method). */
  openingBalances: Record<string, number>;
};

export type Db = {
  version: number;
  customers: Customer[];
  leads: Lead[];
  campaigns: Campaign[];
  suppliers: Supplier[];
  services: Service[];
  trips: Trip[];
  bookings: Booking[];
  payments: Payment[];
  expenses: Expense[];
  employees: Employee[];
  tasks: Task[];
  visas: Visa[];
  tickets: Ticket[];
  complaints: Complaint[];
  promotions: Promotion[];
  leaves: Leave[];
  users: User[];
  payrolls: Payroll[];
  settings: Settings;
};

export type CollectionName = Exclude<keyof Db, 'version' | 'settings'>;
export type EntityOf<K extends CollectionName> = Db[K][number];
