import { ExternalLinkIcon, MailIcon, MapPinIcon, PhoneIcon, Share2Icon } from 'lucide-react';
import type { ContactSettings } from '@site/content/schema';
import { BiInput, Card, Field, PageHeader, SectionTitle, TextInput } from '../components/ui';
import { WhatsAppGlyph } from '../components/icons';
import { useStore } from '../store';

const isUrl = (v: string) => !v || v === '#' || /^https?:\/\/\S+\.\S+/.test(v);

export function Contact() {
  const { content, update } = useStore();
  const s = content.settings;
  const set = (patch: Partial<ContactSettings>, label: string) => update((c) => ({ ...c, settings: { ...c.settings, ...patch } }), label);
  const waDigits = s.whatsappNumber.replace(/\D/g, '');

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Contact & social" description="Phone numbers, WhatsApp, email, address, opening hours and social links used across the whole website." />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <SectionTitle>
            <span className="inline-flex items-center gap-2">
              <PhoneIcon className="h-4 w-4" /> Phone
            </span>
          </SectionTitle>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Number as displayed" hint="e.g. 04 123 4567">
              {(id) => <TextInput id={id} value={s.phoneDisplay} onChange={(phoneDisplay) => set({ phoneDisplay }, 'Edited phone')} />}
            </Field>
            <Field label="International format (for the call button)" hint={s.phone.startsWith('+971') ? '✓ UAE number' : 'UAE numbers start with +971'}>
              {(id) => <TextInput id={id} placeholder="+9714…" value={s.phone} onChange={(phone) => set({ phone }, 'Edited phone')} />}
            </Field>
          </div>
        </Card>

        <Card>
          <SectionTitle>
            <span className="inline-flex items-center gap-2">
              <WhatsAppGlyph className="h-4 w-4" /> WhatsApp
            </span>
          </SectionTitle>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Number as displayed">
              {(id) => <TextInput id={id} value={s.whatsappDisplay} onChange={(whatsappDisplay) => set({ whatsappDisplay }, 'Edited WhatsApp')} />}
            </Field>
            <Field
              label="Number with country code (digits only)"
              hint={
              waDigits ?
              <a className="inline-flex items-center gap-1 font-semibold text-primary-dark hover:underline" href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer">
                    Test wa.me/{waDigits} <ExternalLinkIcon className="h-3 w-3" />
                  </a> :
              'e.g. 971501234567'
              }>
              {(id) => <TextInput id={id} inputMode="numeric" value={s.whatsappNumber} onChange={(whatsappNumber) => set({ whatsappNumber }, 'Edited WhatsApp')} />}
            </Field>
          </div>
          <div className="mt-5">
            <BiInput label="Pre-filled message" value={s.whatsappMessage} onChange={(whatsappMessage) => set({ whatsappMessage }, 'Edited WhatsApp message')} />
          </div>
        </Card>

        <Card>
          <SectionTitle>
            <span className="inline-flex items-center gap-2">
              <MailIcon className="h-4 w-4" /> Email & hours
            </span>
          </SectionTitle>
          <div className="space-y-5">
            <Field label="Email" hint={/^\S+@\S+\.\S+$/.test(s.email) ? undefined : '⚠ This doesn’t look like a valid email'}>
              {(id) => <TextInput id={id} type="email" value={s.email} onChange={(email) => set({ email }, 'Edited email')} />}
            </Field>
            <BiInput label="Opening hours" value={s.hours} onChange={(hours) => set({ hours }, 'Edited opening hours')} />
          </div>
        </Card>

        <Card>
          <SectionTitle>
            <span className="inline-flex items-center gap-2">
              <MapPinIcon className="h-4 w-4" /> Office location
            </span>
          </SectionTitle>
          <div className="space-y-5">
            <BiInput label="Address" value={s.address} onChange={(address) => set({ address }, 'Edited address')} />
            <Field label="Google Maps link" hint={isUrl(s.mapsUrl) ? 'Used by “Open in Google Maps” and “Get directions”.' : '⚠ Must start with https://'}>
              {(id) => <TextInput id={id} value={s.mapsUrl} onChange={(mapsUrl) => set({ mapsUrl }, 'Edited map link')} />}
            </Field>
            <Field label="Embedded map location" hint="“lat,lng” (most precise, e.g. 25.2048,55.2708) or a place name.">
              {(id) => <TextInput id={id} value={s.mapEmbedQuery} onChange={(mapEmbedQuery) => set({ mapEmbedQuery }, 'Edited map location')} />}
            </Field>
            {s.mapEmbedQuery &&
            <iframe
              title="Map preview"
              className="h-48 w-full rounded-xl border border-line/10"
              loading="lazy"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(s.mapEmbedQuery)}&z=14&output=embed`} />
            }
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <SectionTitle>
            <span className="inline-flex items-center gap-2">
              <Share2Icon className="h-4 w-4" /> Social & reviews
            </span>
          </SectionTitle>
          <div className="grid gap-5 md:grid-cols-2">
            {(
            [
            ['facebook', 'Facebook page'],
            ['instagram', 'Instagram profile'],
            ['tiktok', 'TikTok profile']] as
            const).
            map(([key, label]) =>
            <Field key={key} label={label} hint={isUrl(s.social[key]) ? 'Leave empty to hide the link.' : '⚠ Must start with https://'}>
                {(id) =>
              <TextInput
                id={id}
                placeholder="https://…"
                value={s.social[key] === '#' ? '' : s.social[key]}
                onChange={(v) => set({ social: { ...s.social, [key]: v } }, `Edited ${label}`)} />
              }
              </Field>
            )}
            <Field label="Google review link" hint={isUrl(s.googleReviewUrl) ? 'Used by the “Rate us on Google” button.' : '⚠ Must start with https://'}>
              {(id) =>
              <TextInput id={id} placeholder="https://g.page/r/…" value={s.googleReviewUrl === '#' ? '' : s.googleReviewUrl} onChange={(googleReviewUrl) => set({ googleReviewUrl }, 'Edited Google review link')} />
              }
            </Field>
          </div>
        </Card>
      </div>
    </div>);

}
