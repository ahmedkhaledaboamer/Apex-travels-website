import type { SiteContent } from '@site/content/schema';
import { collectionKeys, collections, type AnyItem, type CollectionKey } from './catalog';
import { bilingualWarnings } from './useCollection';
import { destinationWarnings } from '../pages/UaeTrips';
import { programWarnings } from '../pages/International';
import { umrahWarnings } from '../pages/Umrah';

type L = {ar: string;en: string;};

/** "Needs attention" rules per collection (same ones the list badges use). */
const rules: Record<CollectionKey, (i: AnyItem) => string[]> = {
  destinations: (i) => destinationWarnings(i as never),
  europe: (i) => programWarnings(i as never),
  egypt: (i) => programWarnings(i as never),
  saudi: (i) => programWarnings(i as never),
  umrah: (i) => umrahWarnings(i as never),
  heroSlides: (i) => [...bilingualWarnings(i.title as L, 'title'), ...(i.image ? [] : ['No image'])],
  gallery: (i) => [...(i.key ? [] : ['No image']), ...bilingualWarnings(i.alt as L, 'caption')],
  testimonials: (i) => [...((i.review as {text: string;} | null)?.text.trim() ? [] : ['No review text (not shown)']), ...(i.name ? [] : ['No name'])],
  faqs: (i) => bilingualWarnings(i.q as L, 'question'),
  stats: (i) => [...bilingualWarnings(i.label as L, 'label'), ...(i.value === null ? ['No real value yet'] : [])]
};

export type Issue = {key: CollectionKey;id: string;name: string;warnings: string[];};

export function findIssues(c: SiteContent): Issue[] {
  return collectionKeys.flatMap((key) =>
  collections[key].
  get(c).
  map((item) => ({ key, id: item.id, name: collections[key].name(item), warnings: rules[key](item) })).
  filter((x) => x.warnings.length)
  );
}

/** Share of items with no warnings (0–100). */
export function healthScore(c: SiteContent): number {
  const total = collectionKeys.reduce((n, k) => n + collections[k].get(c).length, 0);
  if (!total) return 100;
  return Math.round((total - findIssues(c).length) / total * 100);
}
