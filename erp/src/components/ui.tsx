import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertTriangleIcon, CheckCircle2Icon, SearchIcon, XIcon, type LucideIcon } from 'lucide-react';
import { useI18n } from '../i18n';

export const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ buttons */

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap';
const btnVariant: Record<BtnVariant, string> = {
  primary: 'bg-brand text-white shadow-brand hover:brightness-110',
  secondary: 'bg-surface text-ink border border-line/10 hover:bg-muted',
  ghost: 'text-ink/70 hover:bg-muted hover:text-ink',
  danger: 'bg-red-600 text-white hover:bg-red-700'
};

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md'; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      className={cx(btnBase, btnVariant[variant], size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm', className)}
      {...rest}
    >
      {Icon && <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  className,
  tone,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; tone?: 'danger' }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
        tone === 'danger' ? 'text-ink/50 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10' : 'text-ink/60 hover:bg-muted hover:text-ink',
        className
      )}
      {...rest}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

/* ------------------------------------------------------------------ form controls */

/** Full width unless the caller sets its own width class. */
const widthCls = (className?: string) => (className && /(^|\s)(w-|max-w-)/.test(className) ? '' : 'w-full');
const inputCls =
  'rounded-xl border border-line/10 bg-surface px-3 text-sm text-ink placeholder:text-ink/35 transition focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref
) {
  return <input ref={ref} className={cx(inputCls, widthCls(className), 'h-10', className)} {...rest} />;
});

export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputCls, widthCls(className), 'min-h-[84px] py-2', className)} {...rest} />;
}

export type Option = { value: string; label: string };

export function Select({
  options,
  placeholder,
  className,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & { options: Option[]; placeholder?: string }) {
  return (
    <select className={cx(inputCls, widthCls(className), 'h-10 pe-8', className)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Field({
  label,
  children,
  hint,
  error,
  className,
  required
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  error?: string;
  className?: string;
  required?: boolean;
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-xs font-semibold text-ink/65">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink/45">{hint}</span> : null}
    </label>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded accent-[#7B2FF2]" />
      {label}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cx('relative', className)}>
      <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="ps-9" data-search />
    </div>
  );
}

/** Segmented control. */
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
            value === o.value ? 'bg-surface text-ink shadow-soft' : 'text-ink/55 hover:text-ink'
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ms-1.5 text-ink/40 tabular">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ display */

export type Tone = 'gray' | 'violet' | 'blue' | 'green' | 'amber' | 'red';
const toneCls: Record<Tone, string> = {
  gray: 'bg-ink/[0.06] text-ink/70',
  violet: 'bg-primary-soft text-primary-dark',
  blue: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  green: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  red: 'bg-red-500/10 text-red-700 dark:text-red-300'
};

export function Badge({ tone = 'gray', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold', toneCls[tone], className)}>{children}</span>;
}

/** Badge color for each stored status value. */
const statusTones: Record<string, Record<string, Tone>> = {
  booking_status: { draft: 'gray', confirmed: 'blue', completed: 'green', cancelled: 'red' },
  lead_status: { new: 'violet', contacted: 'blue', quoted: 'amber', won: 'green', lost: 'red' },
  trip_status: { planned: 'gray', open: 'blue', full: 'amber', completed: 'green', cancelled: 'red' },
  campaign_status: { planned: 'gray', active: 'green', done: 'violet' },
  priority: { low: 'gray', normal: 'blue', high: 'red' },
  visa_status: { documents: 'gray', submitted: 'blue', in_process: 'amber', approved: 'green', rejected: 'red', delivered: 'violet' },
  ticket_status: { booked: 'amber', issued: 'green', reissued: 'blue', void: 'gray', refunded: 'red' },
  complaint_status: { open: 'red', in_progress: 'amber', resolved: 'green', closed: 'gray' },
  complaint_kind: { complaint: 'red', feedback: 'green', inquiry: 'blue' },
  leave_status: { pending: 'amber', approved: 'green', rejected: 'red' },
  user_role: { admin: 'violet', staff: 'gray' },
  aging: { current: 'green', d30: 'amber', d60: 'amber', d90: 'red', d90p: 'red' },
  doc_status: { valid: 'green', expiring: 'amber', expired: 'red', missing: 'gray' }
};

export function StatusBadge({ group, value }: { group: string; value: string }) {
  const { te } = useI18n();
  return <Badge tone={statusTones[group]?.[value] || 'gray'}>{te(group, value)}</Badge>;
}

export function Card({ title, action, children, className, padded = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cx('min-w-0 rounded-2xl border border-line/[0.07] bg-surface shadow-soft', className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line/[0.06] px-5 py-3.5">
          <h2 className="text-sm font-bold">{title}</h2>
          {action}
        </header>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, icon: Icon, tone = 'violet', onClick }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: LucideIcon; tone?: Tone; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="group flex w-full items-start gap-3 rounded-2xl border border-line/[0.07] bg-surface p-4 text-start shadow-soft transition enabled:hover:-translate-y-0.5 enabled:hover:shadow-pop disabled:cursor-default"
    >
      {Icon && (
        <span className={cx('hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex', toneCls[tone])}>
          <Icon className="h-5 w-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-ink/55">{label}</span>
        <span className="mt-1 block truncate text-lg font-extrabold tabular sm:text-xl">{value}</span>
        {sub && <span className="mt-0.5 block text-xs text-ink/50">{sub}</span>}
      </span>
    </button>
  );
}

export function Progress({ value, tone }: { value: number; tone?: 'auto' | 'violet' }) {
  const v = Math.max(0, Math.min(1, value || 0));
  const color = tone === 'violet' ? 'bg-primary' : v >= 1 ? 'bg-red-500' : v >= 0.8 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
      <div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export function Empty({ icon: Icon, text, action }: { icon?: LucideIcon; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center text-sm text-ink/50">
      {Icon && <Icon className="h-8 w-8 text-ink/25" />}
      <p>{text}</p>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Money in the company currency, colored when negative. */
export function Money({ value, currency, className, signed }: { value: number; currency?: string; className?: string; signed?: boolean }) {
  const { money } = useI18n();
  const neg = value < -0.004;
  return (
    <span className={cx('tabular whitespace-nowrap', signed && neg && 'text-red-600', signed && value > 0.004 && 'text-emerald-600', className)} dir="ltr">
      {money(value, { currency })}
    </span>
  );
}

/* ------------------------------------------------------------------ overlays */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md'
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.activeElement as HTMLElement | null;
    // Focus the first field so typing can start right away.
    requestAnimationFrame(() => {
      const el = ref.current?.querySelector<HTMLElement>('input:not([type=checkbox]),select,textarea,button[data-autofocus]');
      el?.focus();
    });
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0b0820]/50 p-3 backdrop-blur-sm animate-fade-in sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={cx('my-auto w-full rounded-2xl bg-surface shadow-pop animate-pop-in', w)}>
        <header className="flex items-center justify-between gap-3 border-b border-line/[0.07] px-5 py-4 no-print">
          <h2 id={titleId} className="text-base font-bold">
            {title}
          </h2>
          <IconButton icon={XIcon} label={t('close')} onClick={onClose} />
        </header>
        <div className="max-h-[calc(100vh-11rem)] overflow-y-auto px-5 py-5 thin-scroll">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line/[0.07] px-5 py-3.5 no-print">{footer}</footer>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ toast + confirm */

type ToastItem = { id: number; text: string; tone: 'ok' | 'error' };
type DialogCtx = {
  toast: (text: string, tone?: 'ok' | 'error') => void;
  confirm: (opts: { title: string; body?: string; danger?: boolean; okLabel?: string }) => Promise<boolean>;
};
const DCtx = createContext<DialogCtx | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [ask, setAsk] = useState<null | { title: string; body?: string; danger?: boolean; okLabel?: string; resolve: (v: boolean) => void }>(null);

  const toast = useCallback((text: string, tone: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts, { id, text, tone }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), tone === 'error' ? 5000 : 2600);
  }, []);
  const confirm = useCallback<DialogCtx['confirm']>((opts) => new Promise((resolve) => setAsk({ ...opts, resolve })), []);
  const answer = (v: boolean) => {
    ask?.resolve(v);
    setAsk(null);
  };

  return (
    <DCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 no-print">
        {toasts.map((x) => (
          <div key={x.id} className={cx('pointer-events-auto flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-pop animate-pop-in', x.tone === 'error' ? 'bg-red-600' : 'bg-[#1d1640]')}>
            {x.tone === 'error' ? <AlertTriangleIcon className="h-4 w-4" /> : <CheckCircle2Icon className="h-4 w-4 text-emerald-400" />}
            {x.text}
          </div>
        ))}
      </div>
      <Modal
        open={!!ask}
        onClose={() => answer(false)}
        title={ask?.title}
        size="sm"
        footer={
          <>
            <Button onClick={() => answer(false)}>{t('cancel')}</Button>
            <Button variant={ask?.danger ? 'danger' : 'primary'} onClick={() => answer(true)} data-autofocus>
              {ask?.okLabel || t('yes')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink/70">{ask?.body}</p>
      </Modal>
    </DCtx.Provider>
  );
}

export function useDialogs() {
  const v = useContext(DCtx);
  if (!v) throw new Error('useDialogs outside ToastProvider');
  return v;
}
