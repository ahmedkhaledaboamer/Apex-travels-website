import type { Lang, Localized } from '../types/i18n';

/** "يبدأ من 1,250 درهم" / "From AED 1,250" — or null when no price is set. */
export function formatPrice(price: number | null | undefined, lang: Lang, currency: Localized): string | null {
  if (price === null || price === undefined || !Number.isFinite(price) || price <= 0) return null;
  const n = price.toLocaleString('en-US');
  return lang === 'ar' ? `يبدأ من ${n} ${currency.ar}` : `From ${currency.en} ${n}`;
}
