import { contact } from '../data/contact';
import { destinations } from '../data/destinations';
import { faqs } from '../data/faqs';
import { galleryItems } from '../data/gallery';
import { heroSlides } from '../data/heroSlides';
import { egyptPrograms, europePrograms, saudiPrograms } from '../data/international';
import { stats } from '../data/stats';
import { testimonials } from '../data/testimonials';
import { umrahPackages } from '../data/umrahPackages';
import { ar } from '../locales/ar';
import { en } from '../locales/en';
import { CONTENT_VERSION, type ContactSettings, type SiteContent } from './schema';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const defaultSettings: ContactSettings = {
  phoneDisplay: contact.phoneDisplay,
  phone: contact.phoneHref.replace(/^tel:/, ''),
  whatsappDisplay: contact.whatsappDisplay,
  whatsappNumber: contact.whatsappNumber,
  whatsappMessage: { ...contact.whatsappMessage },
  email: contact.email,
  address: { ar: ar.contact.addressValue, en: en.contact.addressValue },
  hours: { ar: ar.contact.hoursValue, en: en.contact.hoursValue },
  mapsUrl: contact.mapsUrl,
  mapEmbedQuery: contact.mapEmbedQuery,
  googleReviewUrl: contact.googleReviewUrl,
  social: { ...contact.social }
};

/**
 * Built-in content: used when there is no `public/content.json`, and as the dashboard's "reset" state.
 * Deep-cloned so applying a content.json at startup (which updates the data modules in place) never alters it.
 */
export const defaultContent: SiteContent = clone({
  version: CONTENT_VERSION,
  updatedAt: '',
  currency: { ar: 'درهم', en: 'AED' },
  destinations,
  programs: { europe: europePrograms, egypt: egyptPrograms, saudi: saudiPrograms },
  umrah: umrahPackages,
  heroSlides,
  gallery: galleryItems.map((g, i) => ({ id: `gallery-${i + 1}`, ...g })),
  testimonials,
  faqs,
  stats,
  settings: defaultSettings
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback: string) => typeof v === 'string' ? v : fallback;
const loc = (v: unknown, fallback: {ar: string;en: string;}) =>
isObj(v) && typeof v.ar === 'string' && typeof v.en === 'string' ? { ar: v.ar, en: v.en } : fallback;

function normalizeSettings(raw: unknown): ContactSettings {
  const d = defaultContent.settings;
  if (!isObj(raw)) return d;
  const social = isObj(raw.social) ? raw.social : {};
  return {
    phoneDisplay: str(raw.phoneDisplay, d.phoneDisplay),
    phone: str(raw.phone, d.phone),
    whatsappDisplay: str(raw.whatsappDisplay, d.whatsappDisplay),
    whatsappNumber: str(raw.whatsappNumber, d.whatsappNumber),
    whatsappMessage: loc(raw.whatsappMessage, d.whatsappMessage),
    email: str(raw.email, d.email),
    address: loc(raw.address, d.address),
    hours: loc(raw.hours, d.hours),
    mapsUrl: str(raw.mapsUrl, d.mapsUrl),
    mapEmbedQuery: str(raw.mapEmbedQuery, d.mapEmbedQuery),
    googleReviewUrl: str(raw.googleReviewUrl, d.googleReviewUrl),
    social: {
      facebook: str(social.facebook, d.social.facebook),
      instagram: str(social.instagram, d.social.instagram),
      tiktok: str(social.tiktok, d.social.tiktok)
    }
  };
}

/**
 * Accept a parsed content.json only if it has the expected shape; any missing/invalid section
 * falls back to the default for that section. Returns null when the input is not content at all.
 */
export function normalizeContent(raw: unknown): SiteContent | null {
  if (!isObj(raw) || raw.version !== CONTENT_VERSION) return null;
  const d = defaultContent;
  const programs = isObj(raw.programs) ? raw.programs : {};
  const arr = <T,>(v: unknown, fallback: T[]): T[] => Array.isArray(v) ? v as T[] : fallback;
  return {
    version: CONTENT_VERSION,
    updatedAt: str(raw.updatedAt, ''),
    currency: loc(raw.currency, d.currency),
    destinations: arr(raw.destinations, d.destinations),
    programs: {
      europe: arr(programs.europe, d.programs.europe),
      egypt: arr(programs.egypt, d.programs.egypt),
      saudi: arr(programs.saudi, d.programs.saudi)
    },
    umrah: arr(raw.umrah, d.umrah),
    heroSlides: arr(raw.heroSlides, d.heroSlides),
    gallery: arr(raw.gallery, d.gallery),
    testimonials: arr(raw.testimonials, d.testimonials),
    faqs: arr(raw.faqs, d.faqs),
    stats: arr(raw.stats, d.stats),
    settings: normalizeSettings(raw.settings)
  };
}
