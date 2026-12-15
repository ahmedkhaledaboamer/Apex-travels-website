import { useEffect, useMemo, useState } from 'react';
import {
  ArchiveIcon, BadgePercentIcon, BarChart3Icon, BookUserIcon, BriefcaseBusinessIcon, Building2Icon, BusIcon, CalendarDaysIcon,
  CalendarOffIcon, CheckSquareIcon, ChevronDownIcon, ClockIcon, ContactIcon, FileCheck2Icon, FileTextIcon, HistoryIcon,
  LandmarkIcon, LayoutDashboardIcon, LockIcon, MegaphoneIcon, MenuIcon, MessageSquareWarningIcon, PackageIcon,
  PieChartIcon, PlaneIcon, PlusIcon, ReceiptIcon, ReceiptTextIcon, ScaleIcon, SettingsIcon, StampIcon, TargetIcon,
  TicketIcon, TruckIcon, UserCogIcon, UsersIcon, WalletIcon, XIcon, type LucideIcon
} from 'lucide-react';
import { GlobalSearch } from './components/GlobalSearch';
import { PrefsButtons, UserMenu } from './components/TopBar';
import { canOpen, useAuth } from './lib/auth';
import { Users } from './pages/Users';
import { Empty, cx } from './components/ui';
import { useI18n, type Key } from './i18n';
import { daysBetween, openInvoices, today } from './lib/calc';
import { navigate, useRoute } from './lib/router';
import { useStore } from './store';
import { BookingEditor, Bookings } from './pages/Bookings';
import { Calendar } from './pages/Calendar';
import { Campaigns } from './pages/Campaigns';
import { Complaints } from './pages/Complaints';
import { CustomerDetail, Customers } from './pages/Customers';
import { Documents } from './pages/Documents';
import { Employees } from './pages/Employees';
import { Expenses } from './pages/Expenses';
import { Invoices } from './pages/Invoices';
import { Leads } from './pages/Leads';
import { Leaves } from './pages/Leaves';
import { Overview } from './pages/Overview';
import { Payments } from './pages/Payments';
import { Payroll } from './pages/Payroll';
import { Promotions } from './pages/Promotions';
import { AgingReport, ProfitLoss, SalesAnalysis, VatReport } from './pages/Reports';
import { Services } from './pages/Services';
import { ActivityLog, Backup, CompanySettings } from './pages/Settings';
import { Suppliers } from './pages/Suppliers';
import { Tasks } from './pages/Tasks';
import { Tickets } from './pages/Tickets';
import { Treasury } from './pages/Treasury';
import { TripDetail, Trips } from './pages/Trips';
import { Visas } from './pages/Visas';

type NavItem = { page: string; label: Key; icon: LucideIcon; badge?: number };
/** `flat`: the items are shown as top-level links, without a group heading. */
type NavGroup = { key: string; label: Key; icon: LucideIcon; items: NavItem[]; flat?: boolean };

const OPEN_KEY = 'apex-erp:nav-open';

export function App() {
  const { t, lang } = useI18n();
  const { db } = useStore();
  const { user } = useAuth();
  const route = useRoute();
  const [menu, setMenu] = useState(false);
  const now = today();

  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [route.page, route.id]);

  const badges = useMemo(
    () => ({
      tasks: db.tasks.filter((x) => !x.done && x.due && x.due <= now).length,
      leads: db.leads.filter((l) => l.status === 'new').length,
      quotations: db.bookings.filter((b) => b.status === 'draft').length,
      invoices: openInvoices(db, now).filter((x) => x.overdue > 0).length,
      visas: db.visas.filter((v) => !['approved', 'rejected', 'delivered'].includes(v.status) && v.expectedOn && v.expectedOn < now).length,
      complaints: db.complaints.filter((c) => c.status === 'open').length,
      leaves: db.leaves.filter((l) => l.status === 'pending').length,
      documents: db.customers.filter((c) => c.passportExpiry && daysBetween(now, c.passportExpiry) < 0).length
    }),
    [db, now]
  );

  const allGroups: NavGroup[] = [
    { key: 'main', label: 'nav_main', icon: LayoutDashboardIcon, flat: true, items: [
      { page: 'overview', label: 'overview', icon: LayoutDashboardIcon },
      { page: 'calendar', label: 'calendar', icon: CalendarDaysIcon },
      { page: 'tasks', label: 'tasks', icon: CheckSquareIcon, badge: badges.tasks }
    ] },
    { key: 'sales', label: 'nav_sales', icon: TicketIcon, items: [
      { page: 'bookings', label: 'bookings', icon: TicketIcon },
      { page: 'quotations', label: 'quotations', icon: FileTextIcon, badge: badges.quotations },
      { page: 'invoices', label: 'invoices', icon: ReceiptTextIcon, badge: badges.invoices }
    ] },
    { key: 'crm', label: 'nav_crm', icon: ContactIcon, items: [
      { page: 'customers', label: 'customers', icon: ContactIcon },
      { page: 'companies', label: 'companies', icon: Building2Icon },
      { page: 'documents', label: 'documents', icon: BookUserIcon, badge: badges.documents },
      { page: 'complaints', label: 'complaints', icon: MessageSquareWarningIcon, badge: badges.complaints }
    ] },
    { key: 'marketing', label: 'nav_marketing', icon: MegaphoneIcon, items: [
      { page: 'leads', label: 'leads', icon: TargetIcon, badge: badges.leads },
      { page: 'campaigns', label: 'campaigns', icon: MegaphoneIcon },
      { page: 'promotions', label: 'promotions', icon: BadgePercentIcon }
    ] },
    { key: 'operations', label: 'nav_operations', icon: BusIcon, items: [
      { page: 'trips', label: 'trips', icon: BusIcon },
      { page: 'visas', label: 'visas', icon: StampIcon, badge: badges.visas },
      { page: 'tickets', label: 'tickets', icon: PlaneIcon },
      { page: 'services', label: 'services', icon: PackageIcon },
      { page: 'suppliers', label: 'suppliers', icon: TruckIcon }
    ] },
    { key: 'finance', label: 'nav_finance', icon: WalletIcon, items: [
      { page: 'payments', label: 'payments', icon: WalletIcon },
      { page: 'expenses', label: 'expenses', icon: ReceiptIcon },
      { page: 'treasury', label: 'treasury', icon: LandmarkIcon }
    ] },
    { key: 'reports', label: 'nav_reports', icon: BarChart3Icon, items: [
      { page: 'reports', label: 'rep_pl', icon: BarChart3Icon },
      { page: 'sales-analysis', label: 'rep_sales', icon: PieChartIcon },
      { page: 'aging', label: 'rep_aging', icon: ClockIcon },
      { page: 'vat', label: 'rep_vat', icon: ScaleIcon }
    ] },
    { key: 'hr', label: 'nav_hr', icon: UsersIcon, items: [
      { page: 'employees', label: 'employees', icon: UsersIcon },
      { page: 'payroll', label: 'payroll', icon: BriefcaseBusinessIcon },
      { page: 'leaves', label: 'leaves', icon: CalendarOffIcon, badge: badges.leaves }
    ] },
    { key: 'settings', label: 'nav_settings', icon: SettingsIcon, items: [
      { page: 'settings', label: 'company_settings', icon: SettingsIcon },
      { page: 'users', label: 'users', icon: UserCogIcon },
      { page: 'backup', label: 'backup', icon: ArchiveIcon },
      { page: 'activity', label: 'activity_log', icon: HistoryIcon }
    ] }
  ];
  // Staff only see the pages their role allows.
  const groups = allGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => canOpen(user, i.page)) }))
    .filter((g) => g.items.length);

  const current = route.page || 'overview';
  const activeGroup = groups.find((g) => g.items.some((i) => i.page === current)) || groups[0];
  const activeItem = activeGroup.items.find((i) => i.page === current);

  // Which groups are expanded: remembered, and the active one always opens.
  const [open, setOpen] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || '["main","sales"]'));
    } catch {
      return new Set(['main', 'sales']);
    }
  });
  useEffect(() => {
    setOpen((o) => (o.has(activeGroup.key) ? o : new Set([...o, activeGroup.key])));
  }, [activeGroup.key]);
  useEffect(() => localStorage.setItem(OPEN_KEY, JSON.stringify([...open])), [open]);
  const toggleGroup = (k: string) =>
    setOpen((o) => {
      const n = new Set(o);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });

  const page = (() => {
    const id = route.id;
    if (!canOpen(user, current)) return <Empty icon={LockIcon} text={t('no_access')} />;
    switch (current) {
      case 'calendar': return <Calendar />;
      case 'tasks': return <Tasks openId={id} />;
      case 'bookings': return id ? <BookingEditor id={id} key={id} /> : <Bookings />;
      case 'quotations': return <Bookings preset="draft" />;
      case 'invoices': return <Invoices />;
      case 'customers': return id && id !== 'new' ? <CustomerDetail id={id} key={id} /> : <Customers openNew={id === 'new'} />;
      case 'companies': return <Customers preset="company" />;
      case 'documents': return <Documents />;
      case 'complaints': return <Complaints openId={id} />;
      case 'leads': return <Leads openId={id} />;
      case 'campaigns': return <Campaigns />;
      case 'promotions': return <Promotions />;
      case 'trips': return id ? <TripDetail id={id} key={id} /> : <Trips />;
      case 'visas': return <Visas openId={id} />;
      case 'tickets': return <Tickets openId={id} />;
      case 'services': return <Services />;
      case 'suppliers': return <Suppliers />;
      case 'payments': return <Payments openId={id} />;
      case 'expenses': return <Expenses openId={id} />;
      case 'treasury': return <Treasury />;
      case 'reports': return <ProfitLoss />;
      case 'sales-analysis': return <SalesAnalysis />;
      case 'aging': return <AgingReport />;
      case 'vat': return <VatReport />;
      case 'employees': return <Employees />;
      case 'payroll': return <Payroll />;
      case 'leaves': return <Leaves openId={id} />;
      case 'settings': return <CompanySettings />;
      case 'users': return <Users />;
      case 'backup': return <Backup />;
      case 'activity': return <ActivityLog />;
      default: return <Overview />;
    }
  })();

  const companyName = lang === 'ar' ? db.settings.companyNameAr || db.settings.companyName : db.settings.companyName;

  // Sidebar in the brand identity: deep navy with the violet → blue gradient of the logo.
  const sidebar = (
    <nav className="relative flex h-full flex-col overflow-hidden text-white">
      <div className="pointer-events-none absolute -top-24 start-[-30%] h-64 w-64 rounded-full bg-[#A43BF5]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 end-[-30%] h-64 w-64 rounded-full bg-[#2D8CFF]/25 blur-3xl" />

      <a href="#/overview" className="relative block px-5 pb-3 pt-5">
        <img src="/logo.png" alt={companyName} className="mx-auto h-[64px] w-auto object-contain drop-shadow-[0_6px_18px_rgba(106,75,255,0.45)]" />
        <div className="mt-2 text-center text-[11px] font-semibold tracking-wide text-white/55">{t('app_tagline')}</div>
      </a>
      <div className="relative mx-5 mb-2 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      <div className="sidebar-scroll relative flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {groups.map((g) => {
          if (g.flat)
            return (
              <div key={g.key} className="mb-2 space-y-0.5 border-b border-white/10 pb-2">
                {g.items.map((it) => {
                  const active = it.page === current;
                  return (
                    <a
                      key={it.page}
                      href={`#/${it.page}`}
                      aria-current={active ? 'page' : undefined}
                      className={cx(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-bold transition',
                        active ? 'bg-brand text-white shadow-brand' : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                      )}
                    >
                      <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', active ? 'bg-white/20' : 'bg-white/[0.06]')}>
                        <it.icon className={cx('h-4 w-4', active ? 'text-white' : 'text-[#B9A4FF]')} />
                      </span>
                      <span className="flex-1 truncate">{t(it.label)}</span>
                      {!!it.badge && (
                        <span className={cx('rounded-full px-1.5 text-[10px] font-bold tabular', active ? 'bg-white text-primary' : 'bg-[#2D8CFF] text-white')}>{it.badge}</span>
                      )}
                    </a>
                  );
                })}
              </div>
            );
          const isOpen = open.has(g.key);
          const hasActive = g.key === activeGroup.key;
          const groupBadge = g.items.reduce((a, i) => a + (i.badge || 0), 0);
          return (
            <div key={g.key}>
              <button
                type="button"
                onClick={() => toggleGroup(g.key)}
                aria-expanded={isOpen}
                className={cx(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-bold transition',
                  hasActive ? 'text-white' : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                )}
              >
                <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', hasActive ? 'bg-white/15' : 'bg-white/[0.06]')}>
                  <g.icon className="h-4 w-4 text-[#B9A4FF]" />
                </span>
                <span className="flex-1 truncate text-start">{t(g.label)}</span>
                {!isOpen && groupBadge > 0 && <span className="rounded-full bg-[#2D8CFF] px-1.5 text-[10px] font-bold tabular">{groupBadge}</span>}
                <ChevronDownIcon className={cx('h-4 w-4 shrink-0 text-white/45 transition-transform', !isOpen && 'ltr:-rotate-90 rtl:rotate-90')} />
              </button>
              {isOpen && (
                <div className="relative mb-1 ms-[26px] border-s border-white/10 ps-2 pt-0.5">
                  {g.items.map((it) => {
                    const active = it.page === current;
                    return (
                      <a
                        key={it.page}
                        href={`#/${it.page}`}
                        aria-current={active ? 'page' : undefined}
                        className={cx(
                          'mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition',
                          active ? 'bg-brand text-white shadow-brand' : 'text-white/65 hover:bg-white/[0.08] hover:text-white'
                        )}
                      >
                        <it.icon className={cx('h-3.5 w-3.5 shrink-0', active ? 'text-white' : 'text-[#8CC8FF]/70')} />
                        <span className="flex-1 truncate">{t(it.label)}</span>
                        {!!it.badge && (
                          <span className={cx('rounded-full px-1.5 text-[10px] font-bold tabular', active ? 'bg-white text-primary' : 'bg-[#2D8CFF] text-white')}>{it.badge}</span>
                        )}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );

  const quickAdd: { label: Key; to: string; icon: LucideIcon }[] = [
    { label: 'new_booking', to: 'bookings/new', icon: TicketIcon },
    { label: 'new_quotation', to: 'bookings/new:quote', icon: FileTextIcon },
    { label: 'new_customer', to: 'customers/new', icon: ContactIcon },
    { label: 'new_lead', to: 'leads/new', icon: TargetIcon },
    { label: 'new_visa', to: 'visas/new', icon: StampIcon },
    { label: 'new_ticket', to: 'tickets/new', icon: PlaneIcon },
    { label: 'new_payment', to: 'payments/new', icon: WalletIcon },
    { label: 'new_expense', to: 'expenses/new', icon: ReceiptIcon },
    { label: 'new_task', to: 'tasks/new', icon: FileCheck2Icon }
  ];

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="brand-sidebar fixed inset-y-0 start-0 z-30 hidden w-64 shadow-[0_0_40px_-12px_rgba(20,12,58,0.6)] lg:block no-print">{sidebar}</aside>

      {/* Mobile top bar + drawer */}
      <header className="brand-sidebar sticky top-0 z-30 flex items-center gap-3 px-4 py-2 text-white lg:hidden no-print">
        <button type="button" onClick={() => setMenu(true)} className="rounded-lg p-1.5 hover:bg-white/10" aria-label={t('menu')}>
          <MenuIcon className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => navigate('overview')} className="flex items-center" aria-label={companyName}>
          <img src="/logo.png" alt={companyName} className="h-9 w-auto" />
        </button>
        <PrefsButtons onDark className="ms-auto sm:hidden" />
      </header>
      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden no-print" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-black/40 animate-fade-in" />
          <aside className="brand-sidebar absolute inset-y-0 start-0 w-72 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setMenu(false)} className="absolute end-3 top-4 z-10 rounded-lg p-1.5 text-white hover:bg-white/10" aria-label={t('close')}>
              <XIcon className="h-4 w-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:ms-64">
        {/* Top bar: breadcrumb, search, quick add */}
        <div className="sticky top-0 z-20 border-b border-line/[0.07] bg-canvas/85 backdrop-blur no-print max-lg:top-[52px]">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <nav aria-label="breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-xs text-ink/50 md:flex">
              {!activeGroup.flat && <span className="truncate">{t(activeGroup.label)}</span>}
              {activeItem && (
                <>
                  {!activeGroup.flat && <span className="text-ink/25">/</span>}
                  <span className="truncate font-semibold text-ink">{t(activeItem.label)}</span>
                </>
              )}
            </nav>
            <GlobalSearch className="ms-auto w-full max-w-md" />
            <QuickAdd items={quickAdd.filter((q) => canOpen(user, q.to.split('/')[0]))} />
            <PrefsButtons className="hidden sm:flex" />
            <UserMenu />
          </div>
        </div>
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-7xl">{page}</div>
        </main>
      </div>
    </div>
  );
}

function QuickAdd({ items }: { items: { label: Key; to: string; icon: LucideIcon }[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [open]);
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-3 text-sm font-semibold text-white shadow-brand hover:brightness-110"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <PlusIcon className="h-4 w-4" />
        <span className="hidden sm:inline">{t('quick_add')}</span>
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-40 mt-2 w-56 rounded-2xl border border-line/10 bg-surface p-1.5 shadow-pop animate-pop-in">
          {items.map((it) => (
            <a key={it.to} role="menuitem" href={`#/${it.to}`} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink/75 hover:bg-muted hover:text-ink">
              <it.icon className="h-4 w-4 text-primary" />
              {t(it.label)}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
