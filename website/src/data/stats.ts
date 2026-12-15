import type { Localized } from '../types/i18n';

/** Icon names a stat can use (mapped to lucide icons in Stats.tsx). */
export const STAT_ICONS = ['award', 'users', 'map-pinned', 'headphones', 'plane', 'star', 'globe', 'heart'] as const;
export type StatIcon = (typeof STAT_ICONS)[number];

export type Stat = {
  id: string;
  icon: StatIcon;
  /** Set a real number to enable the animated count-up. While null, the placeholder is shown. */
  value: number | null;
  prefix?: string;
  suffix?: string;
  unit?: Localized;
  placeholder: string;
  label: Localized;
};

// Edit with REAL values only.
export const stats: Stat[] = [
{
  id: 'years',
  icon: 'award',
  value: 5,
  prefix: '+',
  unit: { ar: 'سنة', en: 'years' },
  placeholder: '[+00]',
  label: { ar: 'من الخبرة في السياحة والسفر', en: 'of experience in travel & tourism' }
},
{
  id: 'clients',
  icon: 'users',
  value: null,
  prefix: '+',
  placeholder: '[+0000]',
  label: { ar: 'عميل سافر معنا', en: 'clients have traveled with us' }
},
{
  id: 'destinations',
  icon: 'map-pinned',
  value: null,
  prefix: '+',
  placeholder: '[+00]',
  label: { ar: 'وجهة داخل الإمارات وخارجها', en: 'destinations in the UAE and abroad' }
},
{
  id: 'support',
  icon: 'headphones',
  value: null,
  placeholder: '[24/7]',
  label: { ar: 'دعم ومتابعة أثناء الرحلة', en: 'support and follow-up during your trip' }
}];