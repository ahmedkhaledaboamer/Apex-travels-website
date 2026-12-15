import { useEffect, useState } from 'react';
import { ChevronDownIcon, KeyRoundIcon, LanguagesIcon, LogOutIcon, MoonIcon, SunIcon, UsersIcon } from 'lucide-react';
import { useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { navigate } from '../lib/router';
import { useTheme } from '../lib/theme';
import { Badge, Button, Field, Input, Modal, cx, useDialogs } from './ui';

const iconBtn =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line/10 bg-surface text-ink/70 transition hover:border-primary/30 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

/** Language and light/dark switches (top bar and login page). */
export function PrefsButtons({ onDark, className }: { onDark?: boolean; className?: string }) {
  const { t, lang, setLang } = useI18n();
  const { dark, toggle } = useTheme();
  const btn = onDark ? 'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20' : iconBtn;
  return (
    <div className={cx('flex shrink-0 items-center gap-2', className)}>
      <button type="button" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className={cx(btn, onDark ? 'px-2.5' : 'w-10 sm:w-auto sm:px-3')} title={t('language')} aria-label={t('language')}>
        <LanguagesIcon className="h-4 w-4" />
        <span className={cx('text-xs font-bold', !onDark && 'hidden sm:inline')}>{lang === 'ar' ? 'EN' : 'ع'}</span>
      </button>
      <button type="button" onClick={toggle} className={cx(btn, onDark ? 'w-9' : 'w-10')} title={dark ? t('theme_light') : t('theme_dark')} aria-label={dark ? t('theme_light') : t('theme_dark')}>
        {dark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
      </button>
    </div>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/** Signed-in user: account menu with change password and sign out. */
export function UserMenu() {
  const { t, te } = useI18n();
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [open]);
  if (!user) return null;
  const item = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold text-ink/75 hover:bg-muted hover:text-ink';

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="flex h-10 items-center gap-2 rounded-xl border border-line/10 bg-surface pe-2 ps-1 transition hover:border-primary/30"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('my_account')}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-xs font-bold text-white">{initials(user.name)}</span>
        <span className="hidden max-w-[120px] truncate text-sm font-semibold xl:block">{user.name}</span>
        <ChevronDownIcon className="hidden h-4 w-4 text-ink/40 sm:block" />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-40 mt-2 w-64 rounded-2xl border border-line/10 bg-surface p-1.5 shadow-pop animate-pop-in" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3 px-3 pb-3 pt-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">{initials(user.name)}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.name}</span>
              <span className="flex items-center gap-1.5 text-xs text-ink/50">
                <span dir="ltr">@{user.username}</span>
                <Badge tone={user.role === 'admin' ? 'violet' : 'gray'}>{te('user_role', user.role)}</Badge>
              </span>
            </span>
          </div>
          <div className="my-1 h-px bg-line/[0.07]" />
          <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); setPw(true); }}>
            <KeyRoundIcon className="h-4 w-4 text-primary" />
            {t('change_password')}
          </button>
          {user.role === 'admin' && (
            <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); navigate('users'); }}>
              <UsersIcon className="h-4 w-4 text-primary" />
              {t('users')}
            </button>
          )}
          <div className="my-1 h-px bg-line/[0.07]" />
          <button type="button" role="menuitem" className={cx(item, 'text-red-600 hover:bg-red-500/10 hover:text-red-600')} onClick={signOut}>
            <LogOutIcon className="h-4 w-4 rtl:-scale-x-100" />
            {t('sign_out')}
          </button>
        </div>
      )}
      <ChangePassword open={pw} onClose={() => setPw(false)} />
    </div>
  );
}

function ChangePassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { changePassword } = useAuth();
  const { toast } = useDialogs();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) { setCurrent(''); setNext(''); setError(''); }
  }, [open]);

  const submit = () => {
    if (next.length < 6) return setError(t('password_short'));
    if (!changePassword(current, next)) return setError(t('wrong_password'));
    toast(t('password_changed'));
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('change_password')}
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>{t('cancel')}</Button>
          <Button variant="primary" onClick={submit}>{t('save')}</Button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        <Field label={t('current_password')}>
          <Input type="password" value={current} onChange={(e) => { setCurrent(e.target.value); setError(''); }} autoComplete="current-password" dir="ltr" />
        </Field>
        <Field label={t('new_password')} hint={t('password_short')} error={error || undefined}>
          <Input type="password" value={next} onChange={(e) => { setNext(e.target.value); setError(''); }} autoComplete="new-password" dir="ltr" />
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
