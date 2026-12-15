import type { Localized, LocalizedList } from '../types/i18n';

export type Destination = {
  id: string;
  name: Localized;
  tagline: Localized;
  description: Localized;
  highlights: LocalizedList;
  addons: Localized;
  duration: Localized;
  season: Localized;
  /** Starting price per person (in the site currency). null/undefined = "price on request". */
  priceFrom?: number | null;
  /** Hidden items stay in the data (and the dashboard) but are not shown on the site. */
  hidden?: boolean;
  /** First image is the card cover; all images appear in the gallery. `src` = image key or path/URL. */
  images: {src: string;alt: Localized;}[];
};

/** Domestic trips = trips inside the United Arab Emirates. */
export const destinations: Destination[] = [
{
  id: 'dubai',
  name: { ar: 'دبي', en: 'Dubai' },
  tagline: { ar: 'مدينة الأرقام القياسية والفخامة', en: 'The city of records and luxury' },
  description: {
    ar: 'دبي تجمع ناطحات السحاب والشواطئ والأسواق التراثية والترفيه العائلي في مدينة واحدة، وتناسب العائلات والأزواج والمجموعات.',
    en: 'Dubai brings skyscrapers, beaches, heritage souks and family entertainment together in one city — perfect for families, couples and groups.'
  },
  highlights: {
    ar: [
    'الصعود إلى منصة المشاهدة في برج خليفة ومشاهدة نافورة دبي.',
    'رحلة عشاء بالمركب الشراعي (الداو) في مرسى دبي أو الخور.',
    'جولة في دبي القديمة وسوق الذهب وسوق التوابل بالعبرة.',
    'زيارة متحف المستقبل وإطار دبي وجزيرة النخلة.'],

    en: [
    'Go up to the Burj Khalifa observation deck and watch the Dubai Fountain.',
    'A dhow dinner cruise in Dubai Marina or along the Creek.',
    'A tour of Old Dubai, the Gold Souk and the Spice Souk by abra.',
    'Visit the Museum of the Future, the Dubai Frame and the Palm Jumeirah.']

  },
  addons: {
    ar: 'تذاكر المدن الترفيهية (IMG، دبي باركس)، والقرية العالمية في الموسم، ورحلة الهليكوبتر.',
    en: 'Theme park tickets (IMG, Dubai Parks), Global Village in season, and a helicopter tour.'
  },
  duration: { ar: 'من يوم واحد إلى 4 أيام / 3 ليالٍ', en: 'From a day trip to 4 days / 3 nights' },
  season: { ar: 'من أكتوبر إلى أبريل للأنشطة الخارجية، والمولات والأنشطة الداخلية طوال العام', en: 'October to April for outdoor activities; malls and indoor attractions all year' },
  images: [
  { src: 'dubai', alt: { ar: 'برج خليفة ونافورة دبي ليلًا', en: 'Burj Khalifa and the Dubai Fountain at night' } },
  { src: 'dubaiMarina', alt: { ar: 'مرسى دبي', en: 'Dubai Marina' } },
  { src: 'burjAlArabResort', alt: { ar: 'برج العرب على شاطئ جميرا', en: 'Burj Al Arab on Jumeirah Beach' } }]

},
{
  id: 'abudhabi',
  name: { ar: 'أبوظبي', en: 'Abu Dhabi' },
  tagline: { ar: 'العاصمة بين الثقافة والترفيه', en: 'The capital of culture and fun' },
  description: {
    ar: 'أبوظبي وجهة متكاملة تجمع المعالم الثقافية الكبرى والشواطئ الهادئة ومدن الألعاب العالمية في جزيرة ياس.',
    en: 'Abu Dhabi combines landmark cultural sites, calm beaches and world-class theme parks on Yas Island.'
  },
  highlights: {
    ar: [
    'زيارة جامع الشيخ زايد الكبير.',
    'متحف اللوفر أبوظبي وجزيرة السعديات.',
    'يوم في جزيرة ياس: عالم فيراري، وورنر براذرز، وياس ووتروورلد.',
    'التنزه على كورنيش أبوظبي وزيارة قصر الوطن.'],

    en: [
    'Visit the Sheikh Zayed Grand Mosque.',
    'The Louvre Abu Dhabi and Saadiyat Island.',
    'A day on Yas Island: Ferrari World, Warner Bros. World and Yas Waterworld.',
    'Stroll the Abu Dhabi Corniche and visit Qasr Al Watan.']

  },
  addons: {
    ar: 'رحلة إلى مدينة العين وجبل حفيت، أو صحراء ليوا ومخيم ليلي.',
    en: 'A trip to Al Ain and Jebel Hafeet, or the Liwa desert with an overnight camp.'
  },
  duration: { ar: 'يوم واحد من دبي، أو من ليلتين إلى 3 ليالٍ', en: 'A day trip from Dubai, or 2 to 3 nights' },
  season: { ar: 'طوال العام، والشتاء أفضل للأنشطة الخارجية', en: 'All year round — winter is best for outdoor activities' },
  images: [
  { src: 'abuDhabi', alt: { ar: 'جامع الشيخ زايد الكبير في أبوظبي', en: 'Sheikh Zayed Grand Mosque, Abu Dhabi' } },
  { src: 'abuDhabiResortPool', alt: { ar: 'منتجع شاطئي بحمام سباحة مطل على البحر', en: 'Beach resort pool overlooking the sea' } },
  { src: 'abuDhabiMarina', alt: { ar: 'مرسى يخوت وقت الغروب', en: 'Yacht marina at dusk' } }]

},
{
  id: 'desert',
  name: { ar: 'سفاري الصحراء', en: 'Desert Safari' },
  tagline: { ar: 'مغامرة الكثبان وسهرة تحت النجوم', en: 'Dune adventures and a night under the stars' },
  description: {
    ar: 'التجربة الإماراتية الأشهر: قيادة فوق الكثبان الرملية وغروب ذهبي ثم عشاء وعروض في مخيم صحراوي.',
    en: 'The classic Emirati experience: driving over the dunes, a golden sunset, then dinner and shows at a desert camp.'
  },
  highlights: {
    ar: [
    'التطعيس بسيارات الدفع الرباعي فوق الكثبان.',
    'ركوب الجمال والتزلج على الرمال والدراجات الرباعية.',
    'عشاء شواء في مخيم صحراوي مع عروض التنورة والحناء.',
    'مشاهدة الغروب والنجوم بعيدًا عن أضواء المدينة.'],

    en: [
    'Dune bashing in 4x4 vehicles.',
    'Camel rides, sandboarding and quad bikes.',
    'A barbecue dinner at a desert camp with Tanoura shows and henna.',
    'Sunset and stargazing far from the city lights.']

  },
  addons: {
    ar: 'سفاري صباحي، أو مبيت في الصحراء، أو رحلة منطاد الهواء الساخن عند الشروق.',
    en: 'Morning safari, an overnight desert stay, or a sunrise hot-air balloon ride.'
  },
  duration: { ar: 'نصف يوم (عصرًا حتى المساء) أو مبيت ليلة', en: 'Half a day (afternoon to evening) or an overnight stay' },
  season: { ar: 'من أكتوبر إلى أبريل', en: 'October to April' },
  images: [
  { src: 'uaeDesertSafari', alt: { ar: 'سيارات دفع رباعي ودراجات في الصحراء', en: '4x4s and quad bikes in the desert' } },
  { src: 'uaeDesertDunes', alt: { ar: 'كثبان رملية وقت الغروب', en: 'Sand dunes at sunset' } },
  { src: 'uaeDesertCamp', alt: { ar: 'جلسة عربية في مخيم صحراوي', en: 'Arabic seating at a desert camp' } }]

},
{
  id: 'rak',
  name: { ar: 'رأس الخيمة', en: 'Ras Al Khaimah' },
  tagline: { ar: 'قمة جبل جيس وشواطئ هادئة', en: 'The peak of Jebel Jais and calm beaches' },
  description: {
    ar: 'رأس الخيمة تجمع أعلى قمة في الإمارات وشواطئ ومنتجعات هادئة، وتناسب محبي المغامرة والاسترخاء معًا.',
    en: "Ras Al Khaimah pairs the UAE's highest peak with quiet beaches and resorts — for adventure and relaxation alike."
  },
  highlights: {
    ar: [
    'الصعود إلى جبل جيس ومشاهدة الإطلالات من القمة.',
    'تجربة زيبلاين جيس فلايت (من أطول مسارات الزيبلاين في العالم).',
    'الإقامة في منتجعات جزيرة المرجان على البحر.',
    'زيارة المواقع التراثية والقرى القديمة.'],

    en: [
    'Drive up Jebel Jais and enjoy the views from the top.',
    'Try the Jais Flight zipline (one of the longest in the world).',
    'Stay at the beach resorts of Al Marjan Island.',
    'Visit the heritage sites and old villages.']

  },
  addons: {
    ar: 'مسارات المشي الجبلية، ومطعم على القمة، ورحلة بحرية إلى مسندم.',
    en: 'Mountain hiking trails, a summit restaurant, and a sea trip to Musandam.'
  },
  duration: { ar: 'يوم واحد أو من ليلة إلى 3 ليالٍ', en: 'A day trip, or 1 to 3 nights' },
  season: { ar: 'من أكتوبر إلى أبريل، والجبل ألطف من المدن صيفًا', en: 'October to April — the mountain stays cooler than the cities in summer' },
  images: [
  { src: 'rakMountains', alt: { ar: 'الشروق فوق قمم الجبال', en: 'Sunrise over the mountain peaks' } },
  { src: 'rakBeach', alt: { ar: 'شاطئ هادئ بالنخيل', en: 'A calm beach with palm trees' } },
  { src: 'rakSunsetTerrace', alt: { ar: 'جلسة غروب مطلة على البحر', en: 'Sunset terrace overlooking the sea' } }]

},
{
  id: 'fujairah',
  name: { ar: 'الفجيرة', en: 'Fujairah' },
  tagline: { ar: 'حيث تلتقي الجبال بالبحر', en: 'Where the mountains meet the sea' },
  description: {
    ar: 'الفجيرة على الساحل الشرقي، بجبال الحجر ومياه صافية مثالية للغوص والسنوركلينج والاسترخاء.',
    en: 'Fujairah on the east coast offers the Hajar Mountains and clear water ideal for diving, snorkeling and relaxation.'
  },
  highlights: {
    ar: [
    'السنوركلينج والغوص عند جزيرة سنوبي ودبا.',
    'رحلة بحرية بالقارب على الساحل الشرقي.',
    'زيارة مسجد البدية (أقدم مسجد في الإمارات) وقلعة الفجيرة.',
    'الإقامة في منتجعات شاطئية بين الجبال والبحر.'],

    en: [
    'Snorkeling and diving at Snoopy Island and Dibba.',
    'A boat trip along the east coast.',
    'Visit Al Badiyah Mosque (the oldest in the UAE) and Fujairah Fort.',
    'Stay at beach resorts between the mountains and the sea.']

  },
  addons: {
    ar: 'رحلة خورفكان وشلالها، ودورة غوص للمبتدئين، وصيد السمك.',
    en: 'A trip to Khor Fakkan and its waterfall, a beginner diving course, and fishing.'
  },
  duration: { ar: 'يوم واحد أو من ليلتين إلى 3 ليالٍ', en: 'A day trip, or 2 to 3 nights' },
  season: { ar: 'طوال العام، والبحر في أفضل حالاته من أكتوبر إلى مايو', en: 'All year — the sea is at its best from October to May' },
  images: [
  { src: 'fujairahBoat', alt: { ar: 'قارب في مياه صافية بجوار الجبال', en: 'A boat in clear water beside the mountains' } },
  { src: 'fujairahReef', alt: { ar: 'شعاب مرجانية وأسماك ملونة', en: 'Coral reef and colorful fish' } },
  { src: 'fujairahResort', alt: { ar: 'منتجع شاطئي بين الجبال والبحر', en: 'Beach resort between the mountains and the sea' } }]

},
{
  id: 'hatta',
  name: { ar: 'حتا', en: 'Hatta' },
  tagline: { ar: 'مغامرات الجبال والسدود', en: 'Mountain and dam adventures' },
  description: {
    ar: 'حتا في قلب جبال الحجر، وجهة مثالية لعشاق الطبيعة والمغامرة والتخييم على بعد ساعة ونصف من دبي.',
    en: 'Hatta sits in the heart of the Hajar Mountains — perfect for nature, adventure and camping lovers, about 90 minutes from Dubai.'
  },
  highlights: {
    ar: [
    'التجديف بالكاياك في سد حتا.',
    'ركوب الدراجات الجبلية ومسارات المشي.',
    'زيارة قرية حتا التراثية.',
    'التخييم أو الإقامة في نُزل جبلية تحت النجوم.'],

    en: [
    'Kayaking on Hatta Dam.',
    'Mountain biking and hiking trails.',
    'A visit to Hatta Heritage Village.',
    'Camping or staying in mountain lodges under the stars.']

  },
  addons: {
    ar: 'الزيبلاين والتسلق في منتزه وادي حتا، وجلسة شواء.',
    en: 'Zipline and climbing at Hatta Wadi Hub, and a barbecue evening.'
  },
  duration: { ar: 'يوم واحد أو ليلة تخييم', en: 'A day trip or one night of camping' },
  season: { ar: 'من أكتوبر إلى أبريل', en: 'October to April' },
  images: [
  { src: 'hattaMountains', alt: { ar: 'واحة خضراء بين الجبال', en: 'A green oasis among the mountains' } },
  { src: 'uaeDesertStars', alt: { ar: 'تخييم تحت النجوم بين الجبال', en: 'Camping under the stars in the mountains' } }]

}];
