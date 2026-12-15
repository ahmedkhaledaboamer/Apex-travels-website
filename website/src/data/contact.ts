import type { Localized } from '../types/i18n';

/** Single source of truth for every contact detail used across the site. */
export const contact = {
  // TODO: replace the numbers below with the UAE office numbers (+971).
  phoneDisplay: '01117888955',
  phoneHref: 'tel:+201117888955',

  whatsappDisplay: '01019483858',
  whatsappNumber: '201019483858',
  whatsappUrl: 'https://wa.me/201019483858',
  whatsappMessage: {
    ar: 'مرحبًا أبكس أورا، أريد الاستفسار عن رحلة',
    en: 'Hello Apex Aora, I would like to inquire about a trip.'
  } as Localized,

  email: 'rahaltravel10@gmail.com',
  emailPlaceholder: '[info@yourdomain.com]',

  // TODO: replace with the Google Maps link of the UAE office.
  mapsUrl: 'https://maps.google.com/?q=Dubai,United+Arab+Emirates',
  // Replace with "lat,lng" of the office to pin it precisely on the embedded map.
  mapEmbedQuery: 'Dubai, United Arab Emirates',

  // TODO: add the Google Business review link.
  googleReviewUrl: '#',

  social: {
    facebook: 'https://www.facebook.com/share/1DcnpuBKmo/?mibextid=wwXIfr',
    // TODO: add the real Instagram profile link.
    instagram: '#',
    // TODO: add the real TikTok profile link.
    tiktok: '#'
  }
};