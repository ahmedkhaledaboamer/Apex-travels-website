import { contact } from '../data/contact';
import { faqs } from '../data/faqs';
import { galleryItems } from '../data/gallery';
import { heroSlides } from '../data/heroSlides';
import { stats } from '../data/stats';
import { testimonials } from '../data/testimonials';
import { ar } from '../locales/ar';
import { en } from '../locales/en';
import { defaultContent, normalizeContent } from './defaults';
import type { SiteContent } from './schema';

let current: SiteContent = defaultContent;

/** The content the site is running with (defaults, or the published content.json). */
export const getSiteContent = () => current;

const replaceAll = <T,>(target: T[], next: T[]) => {
  target.splice(0, target.length, ...next);
};
const visible = <T extends {hidden?: boolean;},>(list: T[]) => list.filter((x) => !x.hidden);
const stripUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

/**
 * Point the site's data modules at `c`. Runs once, before React renders, so every component
 * (and helpers such as the WhatsApp link builder) sees the published values with no extra wiring.
 */
function applyContent(c: SiteContent) {
  current = c;
  replaceAll(heroSlides, visible(c.heroSlides));
  replaceAll(galleryItems, visible(c.gallery));
  replaceAll(testimonials, visible(c.testimonials));
  replaceAll(faqs, visible(c.faqs));
  replaceAll(stats, visible(c.stats));

  const s = c.settings;
  const digits = s.whatsappNumber.replace(/\D/g, '');
  Object.assign(contact, {
    phoneDisplay: s.phoneDisplay,
    phoneHref: `tel:${s.phone.replace(/[^\d+]/g, '')}`,
    whatsappDisplay: s.whatsappDisplay,
    whatsappNumber: digits,
    whatsappUrl: `https://wa.me/${digits}`,
    whatsappMessage: s.whatsappMessage,
    email: s.email,
    mapsUrl: s.mapsUrl,
    mapEmbedQuery: s.mapEmbedQuery,
    googleReviewUrl: s.googleReviewUrl || '#',
    social: {
      facebook: s.social.facebook || '#',
      instagram: s.social.instagram || '#',
      tiktok: s.social.tiktok || '#'
    }
  });

  for (const [dict, lang] of [[ar, 'ar'], [en, 'en']] as const) {
    dict.map.address = s.address[lang];
    dict.contact.addressValue = s.address[lang];
    dict.map.hours = s.hours[lang];
    dict.topbar.hours = s.hours[lang];
    dict.contact.hoursValue = s.hours[lang];
    if (s.social.instagram && s.social.instagram !== '#') dict.contact.instagramValue = stripUrl(s.social.instagram);
    if (s.social.tiktok && s.social.tiktok !== '#') dict.contact.tiktokValue = stripUrl(s.social.tiktok);
  }
}

/** Fetch /content.json (if published) and apply it. Never waits longer than `timeoutMs`. */
export async function loadSiteContent(timeoutMs = 2500): Promise<void> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('/content.json', { cache: 'no-store', headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!res.ok) return;
    const next = normalizeContent(await res.json());
    if (next) applyContent(next);
  } catch {

    /* no content.json, invalid JSON or timeout: keep the built-in content */} finally {
    window.clearTimeout(timer);
  }
}
