import { useState } from 'react';
import { BusIcon, EyeIcon, EyeOffIcon, InfoIcon, LockIcon, LogInIcon, PlaneIcon, StampIcon, UserIcon, WalletIcon } from 'lucide-react';
import { Checkbox, cx } from '../components/ui';
import { PrefsButtons } from '../components/TopBar';
import { useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { DEFAULT_ADMIN, usesDefaultPassword } from '../lib/password';
import { useStore } from '../store';

const inputCls =
  'h-12 w-full rounded-xl border border-line/10 bg-surface ps-11 pe-4 text-sm text-ink placeholder:text-ink/35 transition focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20';

export function Login() {
  const { t, lang } = useI18n();
  const { db } = useStore();
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  const companyName = lang === 'ar' ? db.settings.companyNameAr || db.settings.companyName : db.settings.companyName;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = signIn(username, password, remember);
    setError(!ok);
    if (!ok) setPassword('');
  };

  const features = [
    { icon: PlaneIcon, text: `${t('bookings')} · ${t('tickets')}` },
    { icon: StampIcon, text: t('visas') },
    { icon: BusIcon, text: t('trips') },
    { icon: WalletIcon, text: `${t('nav_finance')} · ${t('nav_reports')}` }
  ];

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Brand panel */}
      <aside className="brand-sidebar relative hidden w-[44%] max-w-[620px] flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <div className="pointer-events-none absolute -top-32 start-[-20%] h-96 w-96 rounded-full bg-[#A43BF5]/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 end-[-20%] h-96 w-96 rounded-full bg-[#2D8CFF]/30 blur-3xl" />
        <img src="/logo.png" alt={companyName} className="relative h-20 w-auto self-start object-contain drop-shadow-[0_6px_18px_rgba(106,75,255,0.45)]" />
        <div className="relative">
          <h1 className="max-w-md text-3xl font-extrabold leading-snug">{t('login_pitch')}</h1>
          <ul className="mt-8 grid max-w-md grid-cols-2 gap-3">
            {features.map((f) => (
              <li key={f.text} className="flex items-center gap-2.5 rounded-xl bg-white/[0.07] px-3 py-2.5 text-sm font-semibold text-white/85 ring-1 ring-white/10">
                <f.icon className="h-4 w-4 shrink-0 text-[#8CC8FF]" />
                <span className="truncate">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/45">© {new Date().getFullYear()} {companyName}</p>
      </aside>

      {/* Form */}
      <main className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 p-4 sm:p-6">
          <div className="brand-sidebar rounded-xl px-3 py-1.5 lg:invisible">
            <img src="/logo.png" alt={companyName} className="h-8 w-auto" />
          </div>
          <PrefsButtons />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-16 sm:px-6">
          <form onSubmit={submit} className="w-full max-w-sm" noValidate>
            <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white shadow-brand">
              <LockIcon className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-extrabold">{t('sign_in_title')}</h2>
            <p className="mt-1 text-sm text-ink/55">{t('sign_in_sub')}</p>

            <label className="mt-7 block text-xs font-bold text-ink/70" htmlFor="login-user">{t('username')}</label>
            <div className="relative mt-1.5">
              <UserIcon className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
              <input
                id="login-user"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(false); }}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                className={cx(inputCls, 'text-start', error && 'border-red-400')}
              />
            </div>

            <label className="mt-4 block text-xs font-bold text-ink/70" htmlFor="login-pass">{t('password')}</label>
            <div className="relative mt-1.5">
              <LockIcon className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
              <input
                id="login-pass"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(false); }}
                autoComplete="current-password"
                className={cx(inputCls, 'pe-12 text-start', error && 'border-red-400')}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute end-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink/45 hover:bg-muted hover:text-ink"
                aria-label={show ? t('hide_password') : t('show_password')}
                title={show ? t('hide_password') : t('show_password')}
              >
                {show ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p role="alert" className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-600">{t('invalid_login')}</p>
            )}

            <div className="mt-4">
              <Checkbox checked={remember} onChange={setRemember} label={t('remember_me')} />
            </div>

            <button
              type="submit"
              disabled={!username.trim() || !password}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-brand transition hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100"
            >
              <LogInIcon className="h-4 w-4 rtl:-scale-x-100" />
              {t('sign_in')}
            </button>

            {usesDefaultPassword(db.users) && (
              <p className="mt-5 flex gap-2 rounded-xl bg-primary-soft px-3 py-2.5 text-xs text-primary-dark">
                <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{t('demo_login', { user: DEFAULT_ADMIN.username, pass: DEFAULT_ADMIN.password })}</span>
              </p>
            )}
            <p className="mt-6 text-center text-[11px] text-ink/40">{t('login_note')}</p>
          </form>
        </div>
      </main>
    </div>
  );
}
