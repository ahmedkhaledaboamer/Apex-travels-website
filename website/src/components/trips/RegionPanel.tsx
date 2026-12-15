import { m } from 'framer-motion';
import { MapPinIcon } from 'lucide-react';
import { useBooking } from '../../contexts/BookingContext';
import { useContent } from '../../contexts/ContentContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { images } from '../../data/images';
import type { Region } from '../../data/international';
import { fadeUp, stagger, viewportOnce } from '../../utils/motion';
import { inquiryWhatsappLink } from '../../utils/whatsapp';
import { WhatsAppIcon } from '../icons/BrandIcons';
import { Button } from '../ui/Button';
import { CheckList } from '../ui/CheckList';
import { SmartImage } from '../ui/SmartImage';
import { Disclaimer } from './Disclaimer';
import { ProgramCard } from './ProgramCard';

/** Trips from the UAE to one country (Egypt, Saudi Arabia): intro + collage, places, services, sample programs, CTA. */
export function RegionPanel({ region }: {region: Region;}) {
  const { t, pick, lang } = useLanguage();
  const { openInquiry, goToTrips } = useBooking();
  const { programs } = useContent();
  const r = t.trips.international[region.id];
  const [main, ...rest] = region.collage;

  return (
    <div className="space-y-16">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="flex items-center gap-3 text-2xl font-extrabold text-ink">
            <span aria-hidden="true" className="text-3xl leading-none">
              {region.flag}
            </span>
            {pick(region.name)}
          </p>
          <p className="mt-4 text-lg text-ink/75">{r.intro}</p>
          <h3 className="mt-8 text-xl font-extrabold text-ink">{r.placesTitle}</h3>
          <m.ul variants={stagger(0.03)} initial="hidden" whileInView="show" viewport={viewportOnce} className="mt-5 flex flex-wrap gap-2.5">
            {region.places.map((p) =>
            <m.li
              key={p.en}
              variants={fadeUp}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-soft ring-1 ring-ink/5">
                <MapPinIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                {pick(p)}
              </m.li>
            )}
          </m.ul>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <SmartImage src={images[main.key]} alt={pick(main.alt)} aspect="aspect-[3/4]" className="rounded-3xl shadow-lift" />
          <div className="grid gap-4 pt-10">
            {rest.map((img, i) =>
            <SmartImage
              key={img.key}
              src={images[img.key]}
              alt={pick(img.alt)}
              aspect={i === 0 ? 'aspect-square' : 'aspect-[4/3]'}
              className="rounded-3xl shadow-soft" />
            )}
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-8 shadow-soft ring-1 ring-ink/5 md:p-10">
        <h3 className="text-xl font-extrabold text-ink">{r.servicesTitle}</h3>
        <div className="mt-6">
          <CheckList items={r.services} columns={2} />
        </div>
      </div>

      <div>
        <h3 className="text-2xl font-extrabold text-ink">{r.programsTitle}</h3>
        <m.ul
          variants={stagger(0.06)}
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {programs[region.id].map((p) =>
          <ProgramCard key={p.id} program={p} />
          )}
        </m.ul>
      </div>

      <div className="space-y-6">
        <Disclaimer text={r.disclaimer} />
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="gold" size="lg" onClick={() => openInquiry({ service: 'international', destination: pick(region.name) })}>
            {r.cta}
          </Button>
          {region.id === 'saudi' &&
          <Button variant="outline" size="lg" onClick={() => goToTrips('umrah')}>
              {t.trips.international.saudi.umrahCta}
            </Button>
          }
          <Button
            variant="whatsapp"
            size="lg"
            href={inquiryWhatsappLink(lang, pick(region.name))}
            external
            icon={<WhatsAppIcon className="h-5 w-5" />}>
            {t.trips.common.askOnWhatsapp}
          </Button>
        </div>
      </div>
    </div>);

}
