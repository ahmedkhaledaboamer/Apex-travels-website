/**
 * Editable site content.
 *
 * Shared by the website and the dashboard (../dashboard imports this file), so keep it free of
 * React / icon imports. The dashboard exports a `content.json` in this shape; dropping that file
 * into `website/public/` makes the live site use it instead of the built-in defaults.
 */
import type { Destination } from '../data/destinations';
import type { Faq } from '../data/faqs';
import type { GalleryItem } from '../data/gallery';
import type { HeroSlide } from '../data/heroSlides';
import type { Program } from '../data/international';
import type { Stat } from '../data/stats';
import type { Testimonial } from '../data/testimonials';
import type { UmrahPackage } from '../data/umrahPackages';
import type { Localized } from '../types/i18n';

export const CONTENT_VERSION = 1;

export type ProgramGroup = 'europe' | 'egypt' | 'saudi';

/** Items in these lists can be hidden from the site without deleting them. */
export type Hideable<T> = T & {hidden?: boolean;};

export type GalleryEntry = Hideable<GalleryItem & {id: string;}>;

export type ContactSettings = {
  /** Shown on the site, e.g. "04 123 4567". */
  phoneDisplay: string;
  /** International format used for the call link, e.g. "+97141234567". */
  phone: string;
  whatsappDisplay: string;
  /** Digits only with country code, e.g. "971501234567". */
  whatsappNumber: string;
  whatsappMessage: Localized;
  email: string;
  address: Localized;
  hours: Localized;
  mapsUrl: string;
  /** "lat,lng" or a place name for the embedded map. */
  mapEmbedQuery: string;
  googleReviewUrl: string;
  social: {facebook: string;instagram: string;tiktok: string;};
};

export type SiteContent = {
  version: typeof CONTENT_VERSION;
  /** ISO date of the last export (set by the dashboard). */
  updatedAt: string;
  /** Currency label shown next to prices. */
  currency: Localized;
  /** Trips inside the UAE. */
  destinations: Destination[];
  /** Sample programs per international tab. */
  programs: Record<ProgramGroup, Program[]>;
  umrah: UmrahPackage[];
  heroSlides: Hideable<HeroSlide>[];
  gallery: GalleryEntry[];
  testimonials: Hideable<Testimonial>[];
  faqs: Hideable<Faq>[];
  stats: Hideable<Stat>[];
  settings: ContactSettings;
};

export type { Destination, Program, UmrahPackage, HeroSlide, GalleryItem, Testimonial, Faq, Stat, Localized };
