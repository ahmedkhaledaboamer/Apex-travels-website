import { Landmark, Moon, Pyramid, TreePalm, type LucideIcon } from 'lucide-react';
import type { ImageKey } from './images';
import type { IntlTab, TripTab } from '../types/booking';
import type { Localized } from '../types/i18n';

export type Service = {
  id: string;
  icon: LucideIcon;
  image: ImageKey;
  title: Localized;
  text: Localized;
  tab: TripTab;
  intlTab?: IntlTab;
};

export const services: Service[] = [
{
  id: 'domestic',
  icon: TreePalm,
  image: 'dubai',
  title: { ar: 'رحلات داخل الإمارات', en: 'Trips Across the UAE' },
  text: {
    ar: 'دبي، أبوظبي، سفاري الصحراء، رأس الخيمة، الفجيرة وحتا ببرامج يومية وإقامات تناسب الجميع.',
    en: 'Dubai, Abu Dhabi, desert safari, Ras Al Khaimah, Fujairah and Hatta — day trips and stays for everyone.'
  },
  tab: 'domestic'
},
{
  id: 'europe',
  icon: Landmark,
  image: 'paris',
  title: { ar: 'الرحلات الأوروبية', en: 'European Trips' },
  text: {
    ar: 'تأشيرة شنغن وبرامج سياحية لأشهر الوجهات الأوروبية للمقيمين في الإمارات، بمتابعة دقيقة لكل خطوة.',
    en: "Schengen visas and tour programs for Europe's top destinations for UAE residents, with careful follow-up at every step."
  },
  tab: 'international',
  intlTab: 'europe'
},
{
  id: 'egypt',
  icon: Pyramid,
  image: 'sharmResort',
  title: { ar: 'رحلات مصر', en: 'Egypt Trips' },
  text: {
    ar: 'شرم الشيخ، الغردقة، دهب، القاهرة والأقصر… طيران وفنادق وبرامج متكاملة من الإمارات.',
    en: 'Sharm El Sheikh, Hurghada, Dahab, Cairo and Luxor — flights, hotels and full programs from the UAE.'
  },
  tab: 'international',
  intlTab: 'egypt'
},
{
  id: 'saudi',
  icon: Moon,
  image: 'madinah',
  title: { ar: 'السعودية والعمرة', en: 'Saudi Arabia & Umrah' },
  text: {
    ar: 'باقات عمرة من الإمارات برًا وجوًا، ورحلات الرياض والعُلا وجدة.',
    en: 'Umrah packages from the UAE by road or air, plus trips to Riyadh, AlUla and Jeddah.'
  },
  tab: 'international',
  intlTab: 'saudi'
}];
