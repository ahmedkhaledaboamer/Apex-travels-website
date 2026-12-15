import type { Localized } from '../types/i18n';

/** Icon names an Umrah package can use (mapped to lucide icons in UmrahHajj.tsx). */
export const UMRAH_ICONS = ['wallet', 'star', 'crown', 'moon', 'calendar-heart'] as const;
export type UmrahIcon = (typeof UMRAH_ICONS)[number];

export type UmrahPackage = {
  id: string;
  icon: UmrahIcon;
  /** Image key or path/URL. */
  image: string;
  priceFrom?: number | null;
  hidden?: boolean;
  name: Localized;
  suitedFor: Localized;
  features: Localized;
};

export const umrahPackages: UmrahPackage[] = [
{
  id: 'economy',
  icon: 'wallet',
  image: 'haramNight',
  name: { ar: 'اقتصادية', en: 'Economy' },
  suitedFor: { ar: 'الأفراد والميزانيات المحدودة', en: 'Individuals and limited budgets' },
  features: { ar: 'إقامة مريحة بمسافة معقولة من الحرم', en: 'Comfortable stay at a reasonable distance from the Haram' }
},
{
  id: 'standard',
  icon: 'star',
  image: 'heroMakkah',
  name: { ar: '3 / 4 نجوم', en: '3 / 4 Stars' },
  suitedFor: { ar: 'العائلات', en: 'Families' },
  features: { ar: 'فنادق مناسبة وقريبة من الحرم وخدمات كاملة', en: 'Suitable hotels close to the Haram with full services' }
},
{
  id: 'vip',
  icon: 'crown',
  image: 'umrahHotel',
  name: { ar: '5 نجوم / VIP', en: '5 Stars / VIP' },
  suitedFor: { ar: 'من يريد أعلى مستوى راحة', en: 'Those seeking the highest level of comfort' },
  features: { ar: 'إقامة فاخرة قرب الحرم وخدمة مميزة', en: 'Luxury stay near the Haram with distinguished service' }
},
{
  id: 'ramadan',
  icon: 'moon',
  image: 'ramadan',
  name: { ar: 'عمرة رمضان', en: 'Ramadan Umrah' },
  suitedFor: { ar: 'من يفضل أداء العمرة في الشهر الكريم', en: 'Those who wish to perform Umrah in the holy month' },
  features: { ar: 'حجز مبكر مطلوب، أماكن محدودة', en: 'Early booking required — limited places' }
},
{
  id: 'holidays',
  icon: 'calendar-heart',
  image: 'haramDusk',
  name: { ar: 'عمرة الإجازات', en: 'Holiday Umrah' },
  suitedFor: { ar: 'العائلات في إجازة المدارس والأعياد', en: 'Families during school breaks and Eid holidays' },
  features: { ar: 'مواعيد مرنة وبرامج للعائلات والأطفال', en: 'Flexible dates and programs for families and children' }
}];