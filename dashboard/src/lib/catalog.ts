import type { SiteContent } from '@site/content/schema';
import type { Route } from './router';

/**
 * Every editable list in the content, described once. Used by global search,
 * the change tracker (Publish) and the Pricing table.
 */
export type CollectionKey =
'destinations' |
'europe' |
'egypt' |
'saudi' |
'umrah' |
'heroSlides' |
'gallery' |
'testimonials' |
'faqs' |
'stats';

export type AnyItem = {id: string;hidden?: boolean;[k: string]: unknown;};

type CollectionDef = {
  label: string;
  /** Singular noun for buttons ("Add trip"). */
  noun: string;
  route: Route;
  /** Extra route param (international tab). */
  tab?: string;
  priced?: boolean;
  get: (c: SiteContent) => AnyItem[];
  set: (c: SiteContent, list: AnyItem[]) => SiteContent;
  name: (item: AnyItem) => string;
  sub?: (item: AnyItem) => string;
  image?: (item: AnyItem) => string | undefined;
};

const L = (v: unknown) => v as {ar: string;en: string;};

export const collections: Record<CollectionKey, CollectionDef> = {
  destinations: {
    label: 'UAE trips',
    noun: 'trip',
    route: 'uae',
    priced: true,
    get: (c) => c.destinations as unknown as AnyItem[],
    set: (c, l) => ({ ...c, destinations: l as unknown as SiteContent['destinations'] }),
    name: (i) => L(i.name).en || L(i.name).ar,
    sub: (i) => L(i.name).ar,
    image: (i) => (i.images as {src: string;}[])[0]?.src
  },
  europe: {
    label: 'Europe programs',
    noun: 'program',
    route: 'international',
    tab: 'europe',
    priced: true,
    get: (c) => c.programs.europe as unknown as AnyItem[],
    set: (c, l) => ({ ...c, programs: { ...c.programs, europe: l as unknown as SiteContent['programs']['europe'] } }),
    name: (i) => L(i.title).en || L(i.title).ar,
    sub: (i) => L(i.title).ar,
    image: (i) => i.image as string
  },
  egypt: {
    label: 'Egypt programs',
    noun: 'program',
    route: 'international',
    tab: 'egypt',
    priced: true,
    get: (c) => c.programs.egypt as unknown as AnyItem[],
    set: (c, l) => ({ ...c, programs: { ...c.programs, egypt: l as unknown as SiteContent['programs']['egypt'] } }),
    name: (i) => L(i.title).en || L(i.title).ar,
    sub: (i) => L(i.title).ar,
    image: (i) => i.image as string
  },
  saudi: {
    label: 'Saudi programs',
    noun: 'program',
    route: 'international',
    tab: 'saudi',
    priced: true,
    get: (c) => c.programs.saudi as unknown as AnyItem[],
    set: (c, l) => ({ ...c, programs: { ...c.programs, saudi: l as unknown as SiteContent['programs']['saudi'] } }),
    name: (i) => L(i.title).en || L(i.title).ar,
    sub: (i) => L(i.title).ar,
    image: (i) => i.image as string
  },
  umrah: {
    label: 'Umrah packages',
    noun: 'package',
    route: 'umrah',
    priced: true,
    get: (c) => c.umrah as unknown as AnyItem[],
    set: (c, l) => ({ ...c, umrah: l as unknown as SiteContent['umrah'] }),
    name: (i) => L(i.name).en || L(i.name).ar,
    sub: (i) => L(i.name).ar,
    image: (i) => i.image as string
  },
  heroSlides: {
    label: 'Hero slides',
    noun: 'slide',
    route: 'hero',
    get: (c) => c.heroSlides as unknown as AnyItem[],
    set: (c, l) => ({ ...c, heroSlides: l as unknown as SiteContent['heroSlides'] }),
    name: (i) => L(i.title).en || L(i.title).ar,
    sub: (i) => L(i.title).ar,
    image: (i) => i.image as string
  },
  gallery: {
    label: 'Gallery',
    noun: 'photo',
    route: 'gallery',
    get: (c) => c.gallery as unknown as AnyItem[],
    set: (c, l) => ({ ...c, gallery: l as unknown as SiteContent['gallery'] }),
    name: (i) => L(i.alt).en || L(i.alt).ar || String(i.key),
    sub: (i) => L(i.alt).ar,
    image: (i) => i.key as string
  },
  testimonials: {
    label: 'Reviews',
    noun: 'review',
    route: 'testimonials',
    get: (c) => c.testimonials as unknown as AnyItem[],
    set: (c, l) => ({ ...c, testimonials: l as unknown as SiteContent['testimonials'] }),
    name: (i) => (i.name as string | null) || 'Unnamed customer',
    sub: (i) => (i.review as {text: string;} | null)?.text ?? '',
    image: (i) => (i.photo as string | null) ?? undefined
  },
  faqs: {
    label: 'FAQs',
    noun: 'question',
    route: 'faqs',
    get: (c) => c.faqs as unknown as AnyItem[],
    set: (c, l) => ({ ...c, faqs: l as unknown as SiteContent['faqs'] }),
    name: (i) => L(i.q).en || L(i.q).ar,
    sub: (i) => L(i.q).ar
  },
  stats: {
    label: 'Stats',
    noun: 'stat',
    route: 'stats',
    get: (c) => c.stats as unknown as AnyItem[],
    set: (c, l) => ({ ...c, stats: l as unknown as SiteContent['stats'] }),
    name: (i) => L(i.label).en || L(i.label).ar,
    sub: (i) => L(i.label).ar
  }
};

export const collectionKeys = Object.keys(collections) as CollectionKey[];
export const pricedKeys = collectionKeys.filter((k) => collections[k].priced);

/* ───────────── Pricing ───────────── */

export type PriceRow = {key: CollectionKey;id: string;name: string;nameAr: string;image?: string;price: number | null;hidden: boolean;};

export const priceRows = (c: SiteContent): PriceRow[] =>
pricedKeys.flatMap((key) =>
collections[key].get(c).map((item) => ({
  key,
  id: item.id,
  name: collections[key].name(item),
  nameAr: collections[key].sub?.(item) ?? '',
  image: collections[key].image?.(item),
  price: (item.priceFrom as number | null | undefined) ?? null,
  hidden: Boolean(item.hidden)
}))
);

export function patchItem(c: SiteContent, key: CollectionKey, id: string, patch: Record<string, unknown>): SiteContent {
  const def = collections[key];
  return def.set(c, def.get(c).map((x) => x.id === id ? { ...x, ...patch } : x));
}

/** Multiply every set price by (1 + percent/100), rounded to the nearest `roundTo`. Only `keys` are touched. */
export function adjustPrices(c: SiteContent, percent: number, keys: CollectionKey[], roundTo = 5): SiteContent {
  return keys.reduce((acc, key) => {
    const def = collections[key];
    return def.set(
      acc,
      def.get(acc).map((x) => {
        const p = x.priceFrom as number | null | undefined;
        if (!p || p <= 0) return x;
        return { ...x, priceFrom: Math.max(roundTo, Math.round(p * (1 + percent / 100) / roundTo) * roundTo) };
      })
    );
  }, c);
}

/* ───────────── Change tracking ───────────── */

export type Change = {key: CollectionKey | 'settings' | 'currency';kind: 'added' | 'removed' | 'edited';name: string;id?: string;};

/** What differs between the published content and the working copy. */
export function diffContent(published: SiteContent, working: SiteContent): Change[] {
  const changes: Change[] = [];
  for (const key of collectionKeys) {
    const def = collections[key];
    const before = new Map(def.get(published).map((x) => [x.id, x]));
    const after = def.get(working);
    const afterIds = new Set(after.map((x) => x.id));
    let orderChanged = false;
    after.forEach((item, i) => {
      const old = before.get(item.id);
      if (!old) changes.push({ key, kind: 'added', name: def.name(item), id: item.id });else
      if (JSON.stringify(old) !== JSON.stringify(item)) changes.push({ key, kind: 'edited', name: def.name(item), id: item.id });
      if (def.get(published)[i]?.id !== item.id) orderChanged = true;
    });
    for (const [id, old] of before) if (!afterIds.has(id)) changes.push({ key, kind: 'removed', name: def.name(old), id });
    if (orderChanged && !changes.some((ch) => ch.key === key)) changes.push({ key, kind: 'edited', name: 'Order changed' });
  }
  if (JSON.stringify(published.settings) !== JSON.stringify(working.settings)) changes.push({ key: 'settings', kind: 'edited', name: 'Contact & social' });
  if (JSON.stringify(published.currency) !== JSON.stringify(working.currency)) changes.push({ key: 'currency', kind: 'edited', name: 'Currency label' });
  return changes;
}
