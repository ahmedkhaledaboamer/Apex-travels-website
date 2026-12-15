import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CloudUploadIcon,
  ExternalLinkIcon,
  GlobeIcon,
  HelpCircleIcon,
  ImagesIcon,
  KeyboardIcon,
  LayoutDashboardIcon,
  MenuIcon,
  MessageSquareQuoteIcon,
  MoonIcon,
  PhoneIcon,
  PresentationIcon,
  Redo2Icon,
  SearchIcon,
  SunIcon,
  TagIcon,
  TrendingUpIcon,
  TreePalmIcon,
  Undo2Icon,
  XIcon,
  type LucideIcon } from
'lucide-react';
import { CommandPalette, type PaletteCommand } from './components/CommandPalette';
import { Button, IconButton, Kbd, Modal, cx, useToast } from './components/ui';
import { collections, type CollectionKey } from './lib/catalog';
import { navigate, useLocation, type Route } from './lib/router';
import { exportContent, isTyping } from './lib/utils';
import { Contact } from './pages/Contact';
import { International } from './pages/International';
import { Overview } from './pages/Overview';
import { Pricing } from './pages/Pricing';
import { Publish } from './pages/Publish';
import { Faqs, Gallery, HeroSlides, Stats, Testimonials } from './pages/SiteContent';
import { UaeTrips } from './pages/UaeTrips';
import { Umrah } from './pages/Umrah';
import { useStore } from './store';
import { useTheme } from './theme';

type NavItem = {id: Route;label: string;icon: LucideIcon;count?: (c: ReturnType<typeof useStore>['content']) => number;};

const NAV: {title?: string;items: NavItem[];}[] = [
{ items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboardIcon }] },
{
  title: 'Trips',
  items: [
  { id: 'uae', label: 'UAE trips', icon: TreePalmIcon, count: (c) => c.destinations.length },
  { id: 'international', label: 'International', icon: GlobeIcon, count: (c) => c.programs.europe.length + c.programs.egypt.length + c.programs.saudi.length },
  { id: 'umrah', label: 'Umrah packages', icon: MoonIcon, count: (c) => c.umrah.length },
  { id: 'pricing', label: 'Pricing', icon: TagIcon }]

},
{
  title: 'Website',
  items: [
  { id: 'hero', label: 'Hero slides', icon: PresentationIcon, count: (c) => c.heroSlides.length },
  { id: 'gallery', label: 'Gallery', icon: ImagesIcon, count: (c) => c.gallery.length },
  { id: 'testimonials', label: 'Reviews', icon: MessageSquareQuoteIcon, count: (c) => c.testimonials.length },
  { id: 'faqs', label: 'FAQs', icon: HelpCircleIcon, count: (c) => c.faqs.length },
  { id: 'stats', label: 'Stats bar', icon: TrendingUpIcon, count: (c) => c.stats.length }]

},
{
  title: 'Settings',
  items: [
  { id: 'contact', label: 'Contact & social', icon: PhoneIcon },
  { id: 'publish', label: 'Publish', icon: CloudUploadIcon }]

}];


/** Website URL for "View site" (set VITE_SITE_URL in dashboard/.env for production). */
const SITE_URL = import.meta.env.VITE_SITE_URL || 'http://localhost:5173';

const SHORTCUTS: [string[], string][] = [
[['Ctrl', 'K'], 'Search everything'],
[['/'], 'Search on the current page'],
[['Ctrl', 'Z'], 'Undo'],
[['Ctrl', 'Shift', 'Z'], 'Redo'],
[['Ctrl', 'S'], 'Export content.json'],
[['Esc'], 'Close panel / dialog'],
[['?'], 'Show shortcuts']];


export function App() {
  const store = useStore();
  const { content, ready, changes, undo, redo, canUndo, canRedo, markPublished } = store;
  const { route } = useLocation();
  const { dark, toggle: toggleTheme } = useTheme();
  const toast = useToast();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const doUndo = useCallback(() => {
    const l = undo();
    toast(l ? `Undid: ${l}` : 'Nothing to undo', { tone: 'info' });
  }, [undo, toast]);
  const doRedo = useCallback(() => {
    const l = redo();
    toast(l ? `Redid: ${l}` : 'Nothing to redo', { tone: 'info' });
  }, [redo, toast]);
  const doExport = useCallback(async () => {
    const saved = await exportContent(content);
    if (saved) {
      markPublished(saved);
      toast('content.json exported — place it in website/public');
    }
  }, [content, markPublished, toast]);

  // Global keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (mod && k === 's') {
        e.preventDefault();
        doExport();
      } else if (mod && k === 'z' && !isTyping(e)) {
        e.preventDefault();
        if (e.shiftKey) doRedo();else
        doUndo();
      } else if (mod && k === 'y' && !isTyping(e)) {
        e.preventDefault();
        doRedo();
      } else if (!mod && e.key === '/' && !isTyping(e)) {
        const box = document.querySelector<HTMLInputElement>('[data-page-search]');
        if (box) {
          e.preventDefault();
          box.focus();
        }
      } else if (!mod && e.key === '?' && !isTyping(e)) {
        setHelpOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doExport, doUndo, doRedo]);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [route]);

  // Warn before closing the tab with unpublished work.
  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (changes.length) e.preventDefault();
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [changes.length]);

  const commands = useMemo<PaletteCommand[]>(
    () => [
    ...NAV.flatMap((g) => g.items).map((n) => ({ id: `go:${n.id}`, group: 'Pages', label: n.label, icon: n.icon, run: () => navigate(n.id) })),
    { id: 'a:export', group: 'Actions', label: 'Export content.json', icon: CloudUploadIcon, keywords: 'publish save download', run: doExport },
    { id: 'a:theme', group: 'Actions', label: dark ? 'Switch to light mode' : 'Switch to dark mode', icon: dark ? SunIcon : MoonIcon, keywords: 'theme dark light', run: toggleTheme },
    { id: 'a:undo', group: 'Actions', label: 'Undo last change', icon: Undo2Icon, run: doUndo },
    { id: 'a:redo', group: 'Actions', label: 'Redo', icon: Redo2Icon, run: doRedo },
    { id: 'a:site', group: 'Actions', label: 'Open the website', icon: ExternalLinkIcon, keywords: 'preview view', run: () => window.open(SITE_URL, '_blank', 'noopener') },
    { id: 'a:help', group: 'Actions', label: 'Keyboard shortcuts', icon: KeyboardIcon, keywords: 'help', run: () => setHelpOpen(true) }],

    [dark, doExport, toggleTheme, doUndo, doRedo]
  );

  const openItem = useCallback((key: string, id: string) => {
    const def = collections[key as CollectionKey];
    navigate(def.route, { tab: def.tab, edit: id });
  }, []);

  const sidebar =
  <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-6">
        <img src="/logo.webp" alt="Apex Aora Travels" className="h-14 w-auto" />
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">Content dashboard</p>
      </div>
      <button
      type="button"
      onClick={() => setPaletteOpen(true)}
      className="mx-4 mb-3 flex h-9 items-center gap-2 rounded-lg bg-white/[0.07] px-3 text-[13px] text-white/50 transition hover:bg-white/10">
        <SearchIcon className="h-4 w-4" /> Search…
        <span className="ml-auto text-[10px] font-semibold text-white/35">Ctrl K</span>
      </button>
      <nav aria-label="Dashboard sections" className="thin-scroll flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map((group, gi) =>
      <div key={gi} className="mt-3">
            {group.title && <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/30">{group.title}</p>}
            {group.items.map((n) => {
          const active = route === n.id;
          const badge = n.id === 'publish' ? changes.length : n.count?.(content);
          return (
            <a
              key={n.id}
              href={`#/${n.id}`}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition',
                active ? 'bg-brand text-white shadow-brand' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
              )}>
                  <n.icon className="h-[17px] w-[17px] shrink-0" />
                  {n.label}
                  {badge ?
              <span
                className={cx(
                  'ml-auto rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
                  n.id === 'publish' ? 'bg-amber-400 text-amber-950' : active ? 'bg-white/20 text-white' : 'text-white/35'
                )}>
                      {badge}
                    </span> :
              null}
                </a>);

        })}
          </div>
      )}
      </nav>
      <div className="border-t border-white/[0.07] p-3">
        <a
        href={SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-white/55 transition hover:bg-white/[0.06] hover:text-white">
          <ExternalLinkIcon className="h-4 w-4" /> View website
        </a>
      </div>
    </div>;


  return (
    <div className="min-h-screen lg:pl-64">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-primary-deep lg:block">{sidebar}</aside>

      {/* Sidebar (mobile) */}
      {menuOpen &&
      <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <aside className="relative h-full w-72 animate-slide-in bg-primary-deep">
            <IconButton label="Close menu" className="absolute right-3 top-3 !text-white/60" onClick={() => setMenuOpen(false)}>
              <XIcon className="h-5 w-5" />
            </IconButton>
            {sidebar}
          </aside>
        </div>
      }

      {/* Top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line/[0.07] bg-canvas/80 px-4 backdrop-blur-md sm:px-6">
        <IconButton label="Open menu" className="lg:hidden" onClick={() => setMenuOpen(true)}>
          <MenuIcon className="h-5 w-5" />
        </IconButton>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line/10 bg-surface px-3 text-[13px] text-ink/40 transition hover:border-primary/40 sm:max-w-md">
          <SearchIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">Search trips, prices, reviews…</span>
          <span className="ml-auto hidden gap-1 sm:flex">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <div className="flex-1" />
        <span className={cx('hidden items-center gap-1.5 text-xs md:flex', changes.length ? 'text-amber-600 dark:text-amber-400' : 'text-ink/40')}>
          <span className={cx('h-1.5 w-1.5 rounded-full', changes.length ? 'bg-amber-500' : 'bg-emerald-500')} />
          {changes.length ? 'Saved locally · not published' : 'All changes published'}
        </span>
        <IconButton label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={doUndo}>
          <Undo2Icon className="h-4 w-4" />
        </IconButton>
        <IconButton label="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={doRedo}>
          <Redo2Icon className="h-4 w-4" />
        </IconButton>
        <IconButton label={dark ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>
          {dark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
        </IconButton>
        <IconButton label="Keyboard shortcuts (?)" className="hidden sm:flex" onClick={() => setHelpOpen(true)}>
          <KeyboardIcon className="h-4 w-4" />
        </IconButton>
        <Button variant="brand" size="sm" className="ml-1 !h-9" onClick={() => navigate('publish')}>
          <CloudUploadIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Publish</span>
          {changes.length > 0 && <span className="rounded-full bg-white/25 px-1.5 text-[11px]">{changes.length}</span>}
        </Button>
      </header>

      <main className="px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          {!ready ?
          <div className="space-y-4">
              <div className="h-8 w-56 animate-pulse rounded-lg bg-muted" />
              <div className="grid gap-4 sm:grid-cols-4">
                {[0, 1, 2, 3].map((i) =>
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
              )}
              </div>
            </div> :

          <>
              {route === 'overview' && <Overview openSearch={() => setPaletteOpen(true)} />}
              {route === 'uae' && <UaeTrips />}
              {route === 'international' && <International />}
              {route === 'umrah' && <Umrah />}
              {route === 'pricing' && <Pricing />}
              {route === 'hero' && <HeroSlides />}
              {route === 'gallery' && <Gallery />}
              {route === 'testimonials' && <Testimonials />}
              {route === 'faqs' && <Faqs />}
              {route === 'stats' && <Stats />}
              {route === 'contact' && <Contact />}
              {route === 'publish' && <Publish />}
            </>
          }
        </div>
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} openItem={openItem} />

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Keyboard shortcuts" footer={<Button onClick={() => setHelpOpen(false)}>Close</Button>}>
        <ul className="mt-2 divide-y divide-line/[0.06]">
          {SHORTCUTS.map(([keys, label]) =>
          <li key={label} className="flex items-center justify-between py-2.5">
              <span className="text-ink/75">{label}</span>
              <span className="flex gap-1">
                {keys.map((k) =>
              <Kbd key={k}>{k}</Kbd>
              )}
              </span>
            </li>
          )}
        </ul>
      </Modal>
    </div>);

}
