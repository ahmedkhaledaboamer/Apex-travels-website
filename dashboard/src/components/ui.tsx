import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2Icon, CheckIcon, ImageIcon, ImageOffIcon, InfoIcon, SearchIcon, StarIcon, XIcon } from 'lucide-react';
import { imageUrl, images } from '@site/data/images';
import type { Localized } from '@site/content/schema';
import { fromLines, matchesQuery, toLines } from '../lib/utils';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ───────────── Buttons ───────────── */

type BtnVariant = 'brand' | 'outline' | 'ghost' | 'danger' | 'soft';
type BtnSize = 'sm' | 'md';
const btnVariants: Record<BtnVariant, string> = {
  brand: 'bg-brand text-white shadow-brand hover:brightness-110',
  outline: 'border border-line/10 bg-surface text-ink hover:border-primary/40 hover:bg-primary-soft/60',
  ghost: 'text-ink/70 hover:bg-line/5 hover:text-ink',
  soft: 'bg-primary-soft text-primary-dark hover:brightness-95',
  danger: 'border border-red-500/20 text-red-600 hover:bg-red-500/10'
};

export function Button({
  variant = 'outline',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?: BtnVariant;size?: BtnSize;}) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-45',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm',
        btnVariants[variant],
        className
      )}
      {...props} />);

}

export function IconButton({ label, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {label: string;}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/55 transition hover:bg-line/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-30 disabled:hover:bg-transparent',
        className
      )}
      {...props} />);

}

export function Kbd({ children }: {children: React.ReactNode;}) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line/15 bg-surface px-1 font-sans text-[10px] font-semibold text-ink/55">{children}</kbd>;
}

/* ───────────── Layout ───────────── */

export function Card({ className = '', children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-2xl border border-line/[0.07] bg-surface p-5 shadow-soft md:p-6', className)} {...rest}>
      {children}
    </div>);

}

export function PageHeader({ title, description, actions, eyebrow }: {title: string;description?: string;actions?: React.ReactNode;eyebrow?: string;}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary-dark">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-ink/55">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>);

}

export function SectionTitle({ children, action }: {children: React.ReactNode;action?: React.ReactNode;}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="text-sm font-bold uppercase tracking-wider text-ink/45">{children}</h3>
      {action}
    </div>);

}

type Tone = 'neutral' | 'warn' | 'ok' | 'brand' | 'danger' | 'info';
const tones: Record<Tone, string> = {
  neutral: 'bg-line/[0.06] text-ink/60',
  warn: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  ok: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  brand: 'bg-primary-soft text-primary-dark',
  danger: 'bg-red-500/15 text-red-600 dark:text-red-300',
  info: 'bg-accent/15 text-accent-dark dark:text-accent-light'
};
export function Badge({ tone = 'neutral', children, className = '' }: {tone?: Tone;children: React.ReactNode;className?: string;}) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', tones[tone], className)}>{children}</span>;
}

export function EmptyState({ icon, title, text, action }: {icon: React.ReactNode;title: string;text?: string;action?: React.ReactNode;}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line/10 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-dark">{icon}</span>
      <p className="mt-4 font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-ink/50">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>);

}

/** Segmented control. */
export function Segmented<T extends string>({ value, onChange, options, label }: {value: T;onChange: (v: T) => void;options: {value: T;label: React.ReactNode;count?: number;}[];label: string;}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl border border-line/[0.07] bg-surface p-1 shadow-soft">
      {options.map((o) =>
      <button
        key={o.value}
        type="button"
        role="tab"
        aria-selected={value === o.value}
        onClick={() => onChange(o.value)}
        className={cx(
          'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition',
          value === o.value ? 'bg-brand text-white shadow-brand' : 'text-ink/55 hover:text-ink'
        )}>
          {o.label}
          {o.count !== undefined && <span className={cx('text-[11px]', value === o.value ? 'text-white/75' : 'text-ink/35')}>{o.count}</span>}
        </button>
      )}
    </div>);

}

/* ───────────── Form fields ───────────── */

export const inputCls =
'w-full rounded-xl border border-line/10 bg-surface px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink/30 transition focus:border-primary/50 focus:outline-none focus:ring-4 focus:ring-primary/10';

export function Field({ label, hint, children, className = '' }: {label: string;hint?: React.ReactNode;children: (id: string) => React.ReactNode;className?: string;}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink/75">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-xs text-ink/45">{hint}</p>}
    </div>);

}

export function TextInput({ value, onChange, className = '', ...rest }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {value: string;onChange: (v: string) => void;}) {
  return <input className={cx(inputCls, className)} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function TextArea({ value, onChange, rows = 3, className = '', ...rest }: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {value: string;onChange: (v: string) => void;}) {
  return <textarea className={cx(inputCls, 'resize-y leading-relaxed', className)} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function NumberInput({ value, onChange, suffix, prefix, className = '', ...rest }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'prefix'> & {value: number | null | undefined;onChange: (v: number | null) => void;suffix?: string;prefix?: string;}) {
  return (
    <div className={cx('relative', className)}>
      {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-xs font-bold text-ink/40">{prefix}</span>}
      <input
        type="number"
        inputMode="numeric"
        className={cx(inputCls, 'font-semibold tabular-nums', prefix && 'pl-12', suffix && 'pr-12')}
        value={value ?? ''}
        onChange={(e) => {
          if (e.target.value === '') return onChange(null);
          const n = Number(e.target.value);
          onChange(Number.isFinite(n) ? n : null);
        }}
        {...rest} />
      {suffix && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-bold text-ink/40">{suffix}</span>}
    </div>);

}

export function PriceInput({ value, onChange, compact, currency = 'AED' }: {value: number | null | undefined;onChange: (v: number | null) => void;compact?: boolean;currency?: string;}) {
  return (
    <NumberInput
      prefix={currency}
      min={0}
      step={5}
      placeholder="On request"
      aria-label="Starting price per person"
      className={compact ? 'w-36' : ''}
      value={value}
      onChange={(n) => onChange(n === null ? null : Math.max(0, Math.round(n)))} />);

}

export function Select<T extends string>({ value, onChange, options, className = '', ...rest }: {value: T;onChange: (v: T) => void;options: {value: T;label: string;}[];className?: string;'aria-label'?: string;id?: string;}) {
  return (
    <select className={cx(inputCls, 'cursor-pointer pr-9', className)} value={value} onChange={(e) => onChange(e.target.value as T)} {...rest}>
      {options.map((o) =>
      <option key={o.value} value={o.value}>
          {o.label}
        </option>
      )}
    </select>);

}

/** Arabic + English side by side. */
export function BiInput({ label, value, onChange, multiline, rows, hint }: {label: string;value: Localized;onChange: (v: Localized) => void;multiline?: boolean;rows?: number;hint?: string;}) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink/75">{label}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <LangBox lang="en">
          {multiline ?
          <TextArea rows={rows} value={value.en} aria-label={`${label} (English)`} onChange={(en) => onChange({ ...value, en })} /> :
          <TextInput value={value.en} aria-label={`${label} (English)`} onChange={(en) => onChange({ ...value, en })} />}
        </LangBox>
        <LangBox lang="ar">
          {multiline ?
          <TextArea rows={rows} dir="rtl" lang="ar" value={value.ar} aria-label={`${label} (Arabic)`} onChange={(ar) => onChange({ ...value, ar })} /> :
          <TextInput dir="rtl" lang="ar" value={value.ar} aria-label={`${label} (Arabic)`} onChange={(ar) => onChange({ ...value, ar })} />}
        </LangBox>
      </div>
      {hint && <p className="mt-1.5 text-xs text-ink/45">{hint}</p>}
    </div>);

}

/** Bilingual bullet list, edited as one item per line. */
export function BiLines({ label, value, onChange }: {label: string;value: {ar: string[];en: string[];};onChange: (v: {ar: string[];en: string[];}) => void;}) {
  const [en, setEn] = useState(toLines(value.en));
  const [ar, setAr] = useState(toLines(value.ar));
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink/75">{label}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <LangBox lang="en">
          <TextArea rows={5} value={en} aria-label={`${label} (English)`} onChange={(t) => {
            setEn(t);
            onChange({ ...value, en: fromLines(t) });
          }} />
        </LangBox>
        <LangBox lang="ar">
          <TextArea rows={5} dir="rtl" lang="ar" value={ar} aria-label={`${label} (Arabic)`} onChange={(t) => {
            setAr(t);
            onChange({ ...value, ar: fromLines(t) });
          }} />
        </LangBox>
      </div>
      <p className="mt-1.5 text-xs text-ink/45">One bullet per line.</p>
    </div>);

}

function LangBox({ lang, children }: {lang: 'ar' | 'en';children: React.ReactNode;}) {
  return (
    <div className="relative">
      <span className={cx('pointer-events-none absolute -top-2 z-10 rounded bg-surface px-1.5 text-[10px] font-bold uppercase tracking-wide text-ink/35', lang === 'ar' ? 'left-3' : 'right-3')}>
        {lang === 'ar' ? 'AR' : 'EN'}
      </span>
      {children}
    </div>);

}

export function Toggle({ checked, onChange, label, hideLabel }: {checked: boolean;onChange: (v: boolean) => void;label: string;hideLabel?: boolean;}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={hideLabel ? label : undefined} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2.5 text-[13px] font-semibold text-ink/70">
      <span className={cx('relative h-[22px] w-10 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald-500' : 'bg-line/20')}>
        <span className={cx('absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all', checked ? 'left-[21px]' : 'left-[3px]')} />
      </span>
      {!hideLabel && label}
    </button>);

}

export function Checkbox({ checked, onChange, label, indeterminate }: {checked: boolean;onChange: (v: boolean) => void;label: string;indeterminate?: boolean;}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      className="h-4 w-4 cursor-pointer rounded border-line/30 accent-[#7B2FF2]" />);

}

export function StarsInput({ value, onChange }: {value: number | null;onChange: (v: number) => void;}) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) =>
      <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} stars`} onClick={() => onChange(n)} className="p-0.5">
          <StarIcon className={cx('h-6 w-6 transition', value && n <= value ? 'fill-amber-400 text-amber-400' : 'text-ink/20 hover:text-amber-300')} />
        </button>
      )}
    </div>);

}

/** Search box with clear button. Pressing "/" anywhere focuses the first one on the page. */
export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }: {value: string;onChange: (v: string) => void;placeholder?: string;className?: string;}) {
  return (
    <div className={cx('relative', className)}>
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" aria-hidden="true" />
      <input
        data-page-search
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onChange('')}
        className={cx(inputCls, 'h-10 py-0 pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden')} />
      {value ?
      <button type="button" aria-label="Clear search" onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink/40 hover:text-ink">
          <XIcon className="h-4 w-4" />
        </button> :
      <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 sm:block">
          <Kbd>/</Kbd>
        </span>
      }
    </div>);

}

/* ───────────── Images ───────────── */

export function Thumb({ src, className = '' }: {src: string | undefined | null;className?: string;}) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  if (!src || broken) {
    return (
      <div className={cx('flex items-center justify-center bg-muted text-ink/25', className)}>
        <ImageOffIcon className="h-5 w-5" aria-hidden="true" />
      </div>);

  }
  return <img src={imageUrl(src)} alt="" loading="lazy" onError={() => setBroken(true)} className={cx('object-cover', className)} />;
}

const imageKeys = Object.keys(images).filter((k) => !k.startsWith('logo'));

/** Pick one of the site's photos (searchable), or use a path/URL. */
export function ImagePicker({ value, onChange, label = 'Image' }: {value: string;onChange: (v: string) => void;label?: string;}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [custom, setCustom] = useState('');
  const list = imageKeys.filter((k) => matchesQuery(k.replace(/([A-Z])/g, ' $1'), q));

  return (
    <div className="flex items-center gap-4">
      <Thumb src={value} className="h-20 w-28 shrink-0 rounded-xl ring-1 ring-line/10" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink/75">{label}</p>
        <p className="truncate font-mono text-xs text-ink/45">{value || 'No image selected'}</p>
        <Button size="sm" className="mt-2" onClick={() => {
          setCustom(value in images ? '' : value);
          setOpen(true);
        }}>
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> Choose image
        </Button>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title="Choose an image" size="lg">
        <div className="mb-6 rounded-2xl border border-line/[0.07] bg-surface p-4">
          <p className="text-[13px] font-semibold text-ink/75">Use your own image</p>
          <p className="mt-1 text-xs text-ink/45">
            Put the file in <code className="font-mono">website/public</code> and enter its path (e.g. <code className="font-mono">/my-photo.webp</code>), or paste a full image URL.
          </p>
          <div className="mt-3 flex gap-2">
            <TextInput placeholder="/my-photo.webp or https://…" value={custom} onChange={setCustom} />
            <Button variant="brand" disabled={!custom.trim()} onClick={() => {
              onChange(custom.trim());
              setOpen(false);
            }}>
              Use
            </Button>
          </div>
        </div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold text-ink/75">Site library <span className="text-ink/35">({list.length})</span></p>
          <SearchInput value={q} onChange={setQ} placeholder="Search photos…" className="w-56" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((key) =>
          <button
            key={key}
            type="button"
            onClick={() => {
              onChange(key);
              setOpen(false);
            }}
            className={cx('group relative overflow-hidden rounded-xl ring-2 transition', value === key ? 'ring-primary' : 'ring-transparent hover:ring-primary/40')}>
              <Thumb src={key} className="aspect-[4/3] w-full transition group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-5 text-left text-[11px] font-semibold text-white">{key}</span>
              {value === key &&
            <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white">
                  <CheckIcon className="h-4 w-4" aria-hidden="true" />
                </span>
            }
            </button>
          )}
        </div>
      </Drawer>
    </div>);

}

/* ───────────── Overlays ───────────── */

function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

export function Drawer({ open, onClose, title, subtitle, children, footer, size = 'md' }: {open: boolean;onClose: () => void;title: string;subtitle?: React.ReactNode;children: React.ReactNode;footer?: React.ReactNode;size?: 'md' | 'lg';}) {
  useOverlay(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('relative flex h-full w-full animate-slide-in flex-col bg-canvas shadow-pop', size === 'lg' ? 'max-w-4xl' : 'max-w-3xl')}>
        <div className="flex items-center justify-between gap-4 border-b border-line/[0.07] bg-surface px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-ink">{title}</h2>
            {subtitle && <div className="mt-0.5 text-xs text-ink/45">{subtitle}</div>}
          </div>
          <IconButton label="Close (Esc)" onClick={onClose}>
            <XIcon className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="thin-scroll flex-1 overflow-y-auto px-6 py-6">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/[0.07] bg-surface px-6 py-3.5">{footer}</div>}
      </div>
    </div>);

}

export function Modal({ open, onClose, title, children, footer }: {open: boolean;onClose: () => void;title: string;children: React.ReactNode;footer?: React.ReactNode;}) {
  useOverlay(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-md animate-pop-in rounded-2xl border border-line/[0.07] bg-surface shadow-pop">
        <div className="px-6 pt-6">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <div className="mt-2 text-sm text-ink/60">{children}</div>
        </div>
        {footer && <div className="mt-6 flex justify-end gap-2 border-t border-line/[0.07] px-6 py-4">{footer}</div>}
      </div>
    </div>);

}

/* ───────────── Confirm dialog (promise based) ───────────── */

type ConfirmOpts = {title: string;text?: string;confirmLabel?: string;danger?: boolean;};
const ConfirmContext = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: {children: React.ReactNode;}) {
  const [state, setState] = useState<(ConfirmOpts & {resolve: (v: boolean) => void;}) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(state)}
        onClose={() => close(false)}
        title={state?.title ?? ''}
        footer={
        <>
            <Button variant="ghost" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button variant={state?.danger ? 'danger' : 'brand'} autoFocus onClick={() => close(true)}>
              {state?.confirmLabel ?? 'Confirm'}
            </Button>
          </>
        }>
        {state?.text}
      </Modal>
    </ConfirmContext.Provider>);

}
export const useConfirm = () => useContext(ConfirmContext);

/* ───────────── Toasts ───────────── */

type Toast = {id: number;text: string;tone: 'ok' | 'info' | 'error';action?: {label: string;run: () => void;};};
const ToastContext = createContext<(text: string, opts?: Partial<Omit<Toast, 'id' | 'text'>>) => void>(() => {});

export function ToastProvider({ children }: {children: React.ReactNode;}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, opts: Partial<Omit<Toast, 'id' | 'text'>> = {}) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, text, tone: opts.tone ?? 'ok', action: opts.action }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-[min(380px,calc(100vw-2.5rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) =>
        <div key={t.id} className="pointer-events-auto flex animate-pop-in items-center gap-3 rounded-xl border border-line/[0.08] bg-surface px-4 py-3 text-sm text-ink shadow-pop">
            {t.tone === 'error' ? <InfoIcon className="h-5 w-5 shrink-0 text-red-500" /> : t.tone === 'info' ? <InfoIcon className="h-5 w-5 shrink-0 text-accent" /> : <CheckCircle2Icon className="h-5 w-5 shrink-0 text-emerald-500" />}
            <span className="flex-1">{t.text}</span>
            {t.action &&
          <button type="button" className="text-sm font-bold text-primary-dark hover:underline" onClick={() => {
            t.action?.run();
            setToasts((all) => all.filter((x) => x.id !== t.id));
          }}>
                {t.action.label}
              </button>
          }
          </div>
        )}
      </div>
    </ToastContext.Provider>);

}
export const useToast = () => useContext(ToastContext);
