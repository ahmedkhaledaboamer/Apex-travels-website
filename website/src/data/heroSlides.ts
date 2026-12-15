import type { Localized } from '../types/i18n';

export type HeroAction = 'inquiry' | 'domestic' | 'international' | 'umrah' | 'visas';

export type HeroSlide = {
  id: string;
  /** Image key or path/URL. */
  image: string;
  alt: Localized;
  title: Localized;
  text: Localized;
  cta: Localized;
  action: HeroAction;
};

export const heroSlides: HeroSlide[] = [
{
  id: 'start',
  image: 'dubai',
  alt: { ar: 'برج خليفة ونافورة دبي ليلًا', en: 'Burj Khalifa and the Dubai Fountain at night' },
  title: { ar: 'أبكس أورا… رحلتك تبدأ من الإمارات', en: 'Apex Aora… your journey starts in the UAE' },
  text: {
    ar: 'رحلات داخل الإمارات، ورحلات أوروبا ومصر والسعودية، وعمرة وتأشيرات… كل ما تحتاجه للسفر في مكان واحد وبأسعار واضحة.',
    en: 'Trips across the UAE, Europe, Egypt and Saudi Arabia, plus Umrah and visas — everything you need to travel, in one place, with clear prices.'
  },
  cta: { ar: 'احجز رحلتك الآن', en: 'Book your trip now' },
  action: 'inquiry'
},
{
  id: 'uae',
  image: 'uaeDesertDunes',
  alt: { ar: 'كثبان رملية وجمال وقت الغروب', en: 'Sand dunes and camels at sunset' },
  title: { ar: 'اكتشف الإمارات السبع', en: 'Discover the seven Emirates' },
  text: {
    ar: 'دبي، أبوظبي، سفاري الصحراء، جبل جيس في رأس الخيمة، شواطئ الفجيرة ومغامرات حتا.',
    en: 'Dubai, Abu Dhabi, desert safari, Jebel Jais in Ras Al Khaimah, the beaches of Fujairah and Hatta adventures.'
  },
  cta: { ar: 'شاهد رحلات الإمارات', en: 'View UAE trips' },
  action: 'domestic'
},
{
  id: 'abroad',
  image: 'santorini',
  alt: { ar: 'سانتوريني في اليونان وقت الغروب', en: 'Santorini, Greece at sunset' },
  title: { ar: 'أوروبا ومصر بخطوة واحدة', en: 'Europe and Egypt in one step' },
  text: {
    ar: 'تأشيرة شنغن للمقيمين وبرامج أوروبية متكاملة، ورحلات شرم الشيخ والغردقة والقاهرة.',
    en: 'Schengen visas for residents and complete European programs, plus trips to Sharm El Sheikh, Hurghada and Cairo.'
  },
  cta: { ar: 'شاهد الرحلات الخارجية', en: 'View international trips' },
  action: 'international'
},
{
  id: 'umrah',
  image: 'heroMakkah',
  alt: { ar: 'المسجد الحرام في مكة المكرمة', en: 'Masjid al-Haram in Makkah' },
  title: { ar: 'العمرة من الإمارات بكل راحة', en: 'Umrah from the UAE, with total comfort' },
  text: {
    ar: 'باقات عمرة برًا وجوًا بإقامة مريحة وإشراف كامل من الانطلاق حتى العودة.',
    en: 'Umrah packages by road or air with comfortable stays and full supervision from departure to return.'
  },
  cta: { ar: 'اعرف باقات العمرة', en: 'Explore Umrah packages' },
  action: 'umrah'
},
{
  id: 'visas',
  image: 'heroPassport',
  alt: { ar: 'جواز سفر وتأشيرات على مكتب', en: 'Passport with visa stamps on a desk' },
  title: { ar: 'تأشيراتك علينا', en: 'Leave your visas to us' },
  text: {
    ar: 'تأشيرات زيارة الإمارات لعائلتك وأصدقائك، وتأشيرات شنغن والسعودية بمراجعة دقيقة للمستندات.',
    en: 'UAE visit visas for your family and friends, plus Schengen and Saudi visas with careful document review.'
  },
  cta: { ar: 'ابدأ طلب التأشيرة', en: 'Start your visa application' },
  action: 'visas'
}];
