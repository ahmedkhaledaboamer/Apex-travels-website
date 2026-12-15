import type { Localized } from '../types/i18n';

/** `key` = image key or path/URL. */
export type GalleryItem = {key: string;alt: Localized;ratio: 'tall' | 'wide' | 'square';};

export const galleryItems: GalleryItem[] = [
{ key: 'dubai', ratio: 'tall', alt: { ar: 'برج خليفة في دبي', en: 'Burj Khalifa, Dubai' } },
{ key: 'santorini', ratio: 'square', alt: { ar: 'سانتوريني باليونان', en: 'Santorini, Greece' } },
{ key: 'uaeDesertSafari', ratio: 'wide', alt: { ar: 'سفاري الصحراء', en: 'Desert safari' } },
{ key: 'abuDhabi', ratio: 'tall', alt: { ar: 'جامع الشيخ زايد في أبوظبي', en: 'Sheikh Zayed Grand Mosque, Abu Dhabi' } },
{ key: 'madinah', ratio: 'wide', alt: { ar: 'المسجد النبوي في المدينة المنورة', en: "The Prophet's Mosque, Madinah" } },
{ key: 'burjAlArabResort', ratio: 'square', alt: { ar: 'برج العرب في دبي', en: 'Burj Al Arab, Dubai' } },
{ key: 'fujairahBoat', ratio: 'tall', alt: { ar: 'رحلة بحرية بين الجبال والبحر', en: 'A boat trip between the mountains and the sea' } },
{ key: 'dubaiMarina', ratio: 'wide', alt: { ar: 'مرسى دبي', en: 'Dubai Marina' } },
{ key: 'rome', ratio: 'square', alt: { ar: 'الكولوسيوم في روما', en: 'The Colosseum, Rome' } },
{ key: 'sharmReef', ratio: 'wide', alt: { ar: 'الشعاب المرجانية بالبحر الأحمر', en: 'Red Sea coral reef' } },
{ key: 'riyadh', ratio: 'tall', alt: { ar: 'الرياض ليلًا', en: 'Riyadh at night' } },
{ key: 'amsterdam', ratio: 'square', alt: { ar: 'قنوات أمستردام', en: 'Amsterdam canals' } },
{ key: 'uaeDesertCamp', ratio: 'wide', alt: { ar: 'مخيم صحراوي', en: 'Desert camp' } },
{ key: 'barcelona', ratio: 'square', alt: { ar: 'برشلونة وكنيسة ساغرادا فاميليا', en: 'Barcelona and the Sagrada Família' } }];
