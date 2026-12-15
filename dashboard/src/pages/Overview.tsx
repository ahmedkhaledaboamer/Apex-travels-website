import { ArrowRightIcon, CloudUploadIcon, GlobeIcon, ImagesIcon, MoonIcon, PlusIcon, SearchIcon, StarIcon, TagIcon, TreePalmIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import { collections, priceRows, pricedKeys } from '../lib/catalog';
import { findIssues, healthScore } from '../lib/health';
import { navigate, type Route } from '../lib/router';
import { fmtMoney, timeAgo } from '../lib/utils';
import { useStore } from '../store';
import { Badge, Button, Card, Kbd, SectionTitle, cx } from '../components/ui';

export function Overview({ openSearch }: {openSearch: () => void;}) {
  const { content, changes, activity } = useStore();
  const issues = findIssues(content);
  const score = healthScore(content);
  const rows = priceRows(content);
  const priced = rows.filter((r) => r.price);
  const intl = content.programs.europe.length + content.programs.egypt.length + content.programs.saudi.length;
  const reviews = content.testimonials.filter((t) => t.review?.text.trim() && !t.hidden);
  const avgRating = reviews.length ? reviews.reduce((a, t) => a + (t.rating ?? 0), 0) / reviews.length : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const kpis: {label: string;value: string;sub: string;icon: LucideIcon;route: Route;}[] = [
  { label: 'UAE trips', value: String(content.destinations.length), sub: `${content.destinations.filter((d) => !d.hidden).length} visible`, icon: TreePalmIcon, route: 'uae' },
  { label: 'International', value: String(intl), sub: `EU ${content.programs.europe.length} · EG ${content.programs.egypt.length} · SA ${content.programs.saudi.length}`, icon: GlobeIcon, route: 'international' },
  { label: 'Umrah packages', value: String(content.umrah.length), sub: `${content.umrah.filter((p) => !p.hidden).length} visible`, icon: MoonIcon, route: 'umrah' },
  { label: 'Reviews', value: avgRating ? avgRating.toFixed(1) : '—', sub: `${reviews.length} published reviews`, icon: StarIcon, route: 'testimonials' }];


  // Price range per section, scaled to the overall max for a simple range chart.
  const ranges = pricedKeys.map((k) => {
    const ps = rows.filter((r) => r.key === k && r.price).map((r) => r.price as number);
    return { key: k, label: collections[k].label, min: ps.length ? Math.min(...ps) : 0, max: ps.length ? Math.max(...ps) : 0, count: ps.length, total: rows.filter((r) => r.key === k).length };
  });
  const top = Math.max(1, ...ranges.map((r) => r.max));

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-primary-dark">Overview</p>
          <h1 className="text-2xl font-bold tracking-tight text-ink md:text-[28px]">{greeting} 👋</h1>
          <p className="mt-1.5 text-[15px] text-ink/55">Here’s how the Apex Aora website looks right now.</p>
        </div>
        <button
          type="button"
          onClick={openSearch}
          className="flex h-11 w-full items-center gap-3 rounded-xl border border-line/10 bg-surface px-4 text-sm text-ink/40 shadow-soft transition hover:border-primary/40 sm:w-80">
          <SearchIcon className="h-4 w-4" /> Search trips, prices, pages…
          <span className="ml-auto flex gap-1">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      {changes.length > 0 &&
      <button
        type="button"
        onClick={() => navigate('publish')}
        className="mb-6 flex w-full items-center gap-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-left transition hover:bg-amber-500/15">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-white">
            <CloudUploadIcon className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold text-ink">
              {changes.length} unpublished change{changes.length > 1 ? 's' : ''}
            </span>
            <span className="text-sm text-ink/55">Export content.json to make them live on the website.</span>
          </span>
          <ArrowRightIcon className="h-5 w-5 text-ink/40" />
        </button>
      }

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) =>
        <button key={k.label} type="button" onClick={() => navigate(k.route)} className="text-left">
            <Card className="h-full transition hover:-translate-y-0.5 hover:border-primary/30">
              <div className="flex items-start justify-between">
                <p className="text-[13px] font-semibold text-ink/50">{k.label}</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary-dark">
                  <k.icon className="h-[18px] w-[18px]" />
                </span>
              </div>
              <p className="mt-1 text-3xl font-bold tabular-nums text-ink">{k.value}</p>
              <p className="mt-1 text-xs text-ink/45">{k.sub}</p>
            </Card>
          </button>
        )}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <SectionTitle
            action={
            <Button size="sm" variant="ghost" onClick={() => navigate('pricing')}>
                <TagIcon className="h-3.5 w-3.5" /> Edit prices
              </Button>
            }>
            Price ranges ({content.currency.en})
          </SectionTitle>
          <div className="space-y-4">
            {ranges.map((r) =>
            <div key={r.key}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold text-ink">{r.label}</span>
                  <span className="tabular-nums text-ink/50">
                    {r.count ? <>{fmtMoney(r.min, '')} – {fmtMoney(r.max, '')}</> : 'No prices yet'}
                    <span className="ml-2 text-xs text-ink/35">
                      {r.count}/{r.total} priced
                    </span>
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-muted">
                  {r.count > 0 &&
                <div className="absolute inset-y-0 rounded-full bg-brand" style={{ left: `${r.min / top * 100}%`, width: `${Math.max(2, (r.max - r.min) / top * 100)}%` }} />
                }
                </div>
              </div>
            )}
          </div>
          <p className="mt-5 text-xs text-ink/40">
            {priced.length} of {rows.length} items have a price. Items without a price show “Price on request”.
          </p>
        </Card>

        <Card>
          <SectionTitle>Content health</SectionTitle>
          <div className="flex items-center gap-5">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 36 36" className="h-24 w-24 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.2" className="stroke-muted" />
                <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.2" strokeLinecap="round" stroke="url(#g)" strokeDasharray={`${score} 100`} />
                <defs>
                  <linearGradient id="g" x1="0" x2="1">
                    <stop offset="0" stopColor="#A43BF5" />
                    <stop offset="1" stopColor="#2D8CFF" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-ink">{score}%</span>
            </div>
            <div>
              <p className="font-semibold text-ink">{issues.length ? `${issues.length} item${issues.length > 1 ? 's' : ''} need attention` : 'Everything looks complete'}</p>
              <p className="mt-1 text-sm text-ink/50">Missing translations, photos or text.</p>
            </div>
          </div>
          {issues.length > 0 &&
          <ul className="mt-4 space-y-1">
              {issues.slice(0, 5).map((x) =>
            <li key={`${x.key}-${x.id}`}>
                  <button
                type="button"
                onClick={() => navigate(collections[x.key].route, { tab: collections[x.key].tab, edit: x.id })}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-muted/60">
                    <TriangleAlertIcon className="h-4 w-4 shrink-0 text-amber-500" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink" dir="auto">
                        {x.name || 'Untitled'}
                      </span>
                      <span className="block truncate text-xs text-ink/45">
                        {collections[x.key].label} · {x.warnings.join(', ')}
                      </span>
                    </span>
                  </button>
                </li>
            )}
              {issues.length > 5 && <li className="px-2.5 pt-1 text-xs text-ink/40">+{issues.length - 5} more</li>}
            </ul>
          }
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.5fr]">
        <Card>
          <SectionTitle>Quick actions</SectionTitle>
          <div className="grid gap-2">
            {(
            [
            ['Add a UAE trip', 'uae', TreePalmIcon],
            ['Add an international program', 'international', GlobeIcon],
            ['Add a hero slide', 'hero', ImagesIcon],
            ['Add a customer review', 'testimonials', StarIcon]] as
            const).
            map(([label, route, Icon]) =>
            <button
              key={label}
              type="button"
              onClick={() => navigate(route)}
              className="flex items-center gap-3 rounded-xl border border-line/[0.07] px-3.5 py-2.5 text-left text-sm font-semibold text-ink transition hover:border-primary/30 hover:bg-primary-soft/40">
                <Icon className="h-4 w-4 text-primary-dark" />
                {label}
                <PlusIcon className="ml-auto h-4 w-4 text-ink/30" />
              </button>
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle
            action={
            <Button size="sm" variant="ghost" onClick={() => navigate('publish')}>
                View all
              </Button>
            }>
            Recent activity
          </SectionTitle>
          {activity.length ?
          <ol className="relative space-y-4 border-l border-line/10 pl-5">
              {activity.slice(0, 7).map((a, i) =>
            <li key={i} className="relative">
                  <span className={cx('absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface', i === 0 ? 'bg-primary' : 'bg-line/20')} />
                  <p className="text-sm text-ink/80" dir="auto">
                    {a.label}
                  </p>
                  <p className="text-xs text-ink/40">{timeAgo(a.at)}</p>
                </li>
            )}
            </ol> :

          <p className="text-sm text-ink/45">Your edits will show up here.</p>
          }
          {changes.length === 0 && activity.length > 0 && <Badge tone="ok" className="mt-4">Website is up to date</Badge>}
        </Card>
      </div>
    </div>);

}
