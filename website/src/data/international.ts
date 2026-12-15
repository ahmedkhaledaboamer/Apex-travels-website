import type { ImageKey } from './images';
import type { Localized } from '../types/i18n';

export type Country = {id: string;flag: string;name: Localized;detail?: Localized;image?: ImageKey;};
export type Program = {
  id: string;
  /** Image key or path/URL. */
  image: string;
  title: Localized;
  text: Localized;
  /** Starting price per person. null/undefined = "price on request". */
  priceFrom?: number | null;
  hidden?: boolean;
};

/** A trip region served from the UAE (Egypt, Saudi Arabia) — rendered by RegionPanel. */
export type Region = {
  id: 'egypt' | 'saudi';
  flag: string;
  name: Localized;
  /** Three photos for the intro collage. */
  collage: {key: ImageKey;alt: Localized;}[];
  /** Cities / areas we cover — shown as chips and used by the hero quick search. */
  places: Localized[];
};

export const egypt: Region = {
  id: 'egypt',
  flag: '🇪🇬',
  name: { ar: 'مصر', en: 'Egypt' },
  collage: [
  { key: 'heroRedSea', alt: { ar: 'ساحل البحر الأحمر وجبال سيناء', en: 'Red Sea coast and the Sinai mountains' } },
  { key: 'catherineMonastery', alt: { ar: 'دير سانت كاترين', en: "Saint Catherine's Monastery" } },
  { key: 'hurghadaGiftun', alt: { ar: 'جزيرة الجفتون بالغردقة', en: 'Giftun Island, Hurghada' } }],

  places: [
  { ar: 'القاهرة والجيزة', en: 'Cairo & Giza' },
  { ar: 'شرم الشيخ', en: 'Sharm El Sheikh' },
  { ar: 'الغردقة', en: 'Hurghada' },
  { ar: 'دهب', en: 'Dahab' },
  { ar: 'الأقصر وأسوان', en: 'Luxor & Aswan' },
  { ar: 'الإسكندرية والساحل الشمالي', en: 'Alexandria & the North Coast' },
  { ar: 'سانت كاترين', en: 'Saint Catherine' }]
};

export const egyptPrograms: Program[] = [
  {
    id: 'sharm',
    image: 'sharmResort',
    title: { ar: 'شرم الشيخ', en: 'Sharm El Sheikh' },
    text: { ar: 'منتجعات وشعاب مرجانية ورحلة رأس محمد.', en: 'Resorts, coral reefs and a Ras Mohammed trip.' }
  },
  {
    id: 'hurghada',
    image: 'hurghadaGiftun',
    title: { ar: 'الغردقة', en: 'Hurghada' },
    text: { ar: 'جزيرة الجفتون وسفاري الصحراء وإقامة عائلية.', en: 'Giftun Island, desert safari and family stays.' }
  },
  {
    id: 'dahab',
    image: 'dahabBlueHole',
    title: { ar: 'دهب + سانت كاترين', en: 'Dahab + Saint Catherine' },
    text: { ar: 'البلو هول وصعود جبل موسى لمشاهدة الشروق.', en: 'The Blue Hole and a sunrise climb of Mount Sinai.' }
  },
  {
    id: 'sinai',
    image: 'nuweibaCamp',
    title: { ar: 'نويبع وطابا', en: 'Nuweiba & Taba' },
    text: { ar: 'مخيمات بدوية وهدوء على شاطئ خليج العقبة.', en: 'Bedouin camps and calm on the Gulf of Aqaba.' }
  }];

export const saudi: Region = {
  id: 'saudi',
  flag: '🇸🇦',
  name: { ar: 'السعودية', en: 'Saudi Arabia' },
  collage: [
  { key: 'riyadh', alt: { ar: 'برج المملكة في الرياض', en: 'Kingdom Centre, Riyadh' } },
  { key: 'madinah', alt: { ar: 'المسجد النبوي في المدينة المنورة', en: "The Prophet's Mosque, Madinah" } },
  { key: 'haramDusk', alt: { ar: 'المسجد الحرام وقت الغروب', en: 'Masjid al-Haram at dusk' } }],

  places: [
  { ar: 'مكة المكرمة', en: 'Makkah' },
  { ar: 'المدينة المنورة', en: 'Madinah' },
  { ar: 'الرياض', en: 'Riyadh' },
  { ar: 'جدة', en: 'Jeddah' },
  { ar: 'العُلا', en: 'AlUla' },
  { ar: 'الطائف', en: 'Taif' }]
};

export const saudiPrograms: Program[] = [
  {
    id: 'umrah',
    image: 'heroMakkah',
    title: { ar: 'عمرة من الإمارات', en: 'Umrah from the UAE' },
    text: { ar: 'برًا أو جوًا، مكة والمدينة بإشراف كامل.', en: 'By road or air — Makkah and Madinah, fully supervised.' }
  },
  {
    id: 'riyadh',
    image: 'riyadh',
    title: { ar: 'الرياض', en: 'Riyadh' },
    text: { ar: 'موسم الرياض والبوليفارد والدرعية التاريخية.', en: 'Riyadh Season, Boulevard and historic Diriyah.' }
  },
  {
    id: 'alula',
    image: 'uaeDesertDunes',
    title: { ar: 'العُلا', en: 'AlUla' },
    text: { ar: 'الحِجر وجبل الفيل ومغامرات الصحراء.', en: 'Hegra, Elephant Rock and desert adventures.' }
  },
  {
    id: 'madinah',
    image: 'madinah',
    title: { ar: 'المدينة المنورة', en: 'Madinah' },
    text: { ar: 'زيارة المسجد النبوي والمزارات.', en: "Visit the Prophet's Mosque and historic sites." }
  }];

export const europeDestinations: Country[] = [
{ id: 'it', flag: '🇮🇹', name: { ar: 'إيطاليا', en: 'Italy' } },
{ id: 'fr', flag: '🇫🇷', name: { ar: 'فرنسا', en: 'France' } },
{ id: 'es', flag: '🇪🇸', name: { ar: 'إسبانيا', en: 'Spain' } },
{ id: 'de', flag: '🇩🇪', name: { ar: 'ألمانيا', en: 'Germany' } },
{ id: 'gr', flag: '🇬🇷', name: { ar: 'اليونان', en: 'Greece' } },
{ id: 'at', flag: '🇦🇹', name: { ar: 'النمسا', en: 'Austria' } },
{ id: 'nl', flag: '🇳🇱', name: { ar: 'هولندا', en: 'Netherlands' } },
{ id: 'ch', flag: '🇨🇭', name: { ar: 'سويسرا', en: 'Switzerland' } },
{ id: 'pt', flag: '🇵🇹', name: { ar: 'البرتغال', en: 'Portugal' } }];


export const europeOnRequest: Country[] = [
{ id: 'uk', flag: '🇬🇧', name: { ar: 'بريطانيا', en: 'United Kingdom' } },
{ id: 'cy', flag: '🇨🇾', name: { ar: 'قبرص', en: 'Cyprus' } },
{ id: 'tr', flag: '🇹🇷', name: { ar: 'تركيا', en: 'Türkiye' } }];


export const europePrograms: Program[] = [
{
  id: 'classic',
  image: 'paris',
  title: { ar: 'باريس وروما وبرشلونة', en: 'Paris, Rome & Barcelona' },
  text: { ar: 'جولة المدن الكلاسيكية.', en: 'The classic cities tour.' }
},
{
  id: 'italy',
  image: 'rome',
  title: { ar: 'إيطاليا', en: 'Italy' },
  text: { ar: 'روما وفلورنسا والبندقية.', en: 'Rome, Florence and Venice.' }
},
{
  id: 'central',
  image: 'vienna',
  title: { ar: 'جولة أوروبا الوسطى', en: 'Central Europe tour' },
  text: { ar: 'فيينا وبراغ وبودابست.', en: 'Vienna, Prague and Budapest.' }
},
{
  id: 'greece',
  image: 'santorini',
  title: { ar: 'جزر اليونان', en: 'Greek islands' },
  text: { ar: 'جزر اليونان والرحلات الصيفية.', en: 'The Greek islands and summer getaways.' }
},
{
  id: 'northwest',
  image: 'amsterdam',
  title: { ar: 'هولندا وبلجيكا وفرنسا', en: 'Netherlands, Belgium & France' },
  text: { ar: 'جولة شمال غرب أوروبا.', en: 'A tour of north-western Europe.' }
}];