import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import type { Destination } from '@site/content/schema';
import { Collection } from '../components/Collection';
import { BiInput, BiLines, Button, Card, Field, IconButton, ImagePicker, PageHeader, PriceInput, SectionTitle } from '../components/ui';
import { bilingualWarnings, useCollection } from '../lib/useCollection';
import { move, newId } from '../lib/utils';

const blank = () => ({ ar: '', en: '' });

export const destinationWarnings = (d: Destination) => {
  const w = bilingualWarnings(d.name);
  if (!d.images.length) w.push('No photos');
  if (!d.description.en.trim() || !d.description.ar.trim()) w.push('Description incomplete');
  return w;
};

export function UaeTrips() {
  const { items, setItems } = useCollection<Destination>('destinations');
  return (
    <div>
      <PageHeader eyebrow="Trips" title="UAE trips" description="Domestic trips shown in the “UAE Trips” tab of the website. Site order is the order shown to visitors." />
      <Collection<Destination>
        items={items}
        setItems={setItems}
        noun="trip"
        defaultView="grid"
        title={(d) => d.name.en || d.name.ar}
        subtitle={(d) => d.name.ar + (d.tagline.en ? ` · ${d.tagline.en}` : '')}
        image={(d) => d.images[0]?.src}
        price={(d) => d.priceFrom}
        warnings={destinationWarnings}
        searchText={(d) => [d.name.en, d.name.ar, d.tagline.en, d.tagline.ar, d.description.en, d.description.ar].join(' ')}
        create={() => ({
          id: newId('uae'),
          name: blank(),
          tagline: blank(),
          description: blank(),
          highlights: { ar: [], en: [] },
          addons: blank(),
          duration: blank(),
          season: blank(),
          priceFrom: null,
          images: []
        })}
        duplicate={(d) => ({ ...structuredClone(d), id: newId('uae'), name: { ar: `${d.name.ar} (نسخة)`, en: `${d.name.en} (copy)` } })}
        renderEditor={(d, patch) => <DestinationForm d={d} patch={patch} />} />
    </div>);

}

function DestinationForm({ d, patch }: {d: Destination;patch: (p: Partial<Destination>) => void;}) {
  const setImage = (i: number, img: Partial<Destination['images'][number]>) => patch({ images: d.images.map((x, j) => j === i ? { ...x, ...img } : x) });
  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle>Basics</SectionTitle>
        <div className="space-y-5">
          <BiInput label="Trip name" value={d.name} onChange={(name) => patch({ name })} />
          <BiInput label="Tagline" value={d.tagline} onChange={(tagline) => patch({ tagline })} hint="Short line shown under the name on the card." />
          <BiInput label="Description" multiline rows={3} value={d.description} onChange={(description) => patch({ description })} />
        </div>
      </Card>

      <Card>
        <SectionTitle>Price & timing</SectionTitle>
        <div className="space-y-5">
          <Field label="Starting price per person" hint="Leave empty to show “Price on request”.">
            {() => <PriceInput value={d.priceFrom} onChange={(priceFrom) => patch({ priceFrom })} />}
          </Field>
          <BiInput label="Suggested duration" value={d.duration} onChange={(duration) => patch({ duration })} />
          <BiInput label="Best time to visit" value={d.season} onChange={(season) => patch({ season })} />
        </div>
      </Card>

      <Card>
        <SectionTitle>Program</SectionTitle>
        <div className="space-y-5">
          <BiLines label="Highlights" value={d.highlights} onChange={(highlights) => patch({ highlights })} />
          <BiInput label="Optional add-ons" multiline rows={2} value={d.addons} onChange={(addons) => patch({ addons })} />
        </div>
      </Card>

      <Card>
        <SectionTitle
          action={
          <Button size="sm" onClick={() => patch({ images: [...d.images, { src: '', alt: blank() }] })}>
              <PlusIcon className="h-3.5 w-3.5" /> Add photo
            </Button>
          }>
          Photos · {d.images.length}
        </SectionTitle>
        <p className="-mt-2 mb-4 text-[13px] text-ink/45">The first photo is the card cover; all photos appear in the trip gallery.</p>
        <div className="space-y-3">
          {d.images.map((img, i) =>
          <div key={i} className="rounded-xl border border-line/[0.08] p-4">
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <ImagePicker label={i === 0 ? 'Cover photo' : `Photo ${i + 1}`} value={img.src} onChange={(src) => setImage(i, { src })} />
                </div>
                <IconButton label="Move up" disabled={i === 0} onClick={() => patch({ images: move(d.images, i, -1) })}>
                  <ArrowUpIcon className="h-4 w-4" />
                </IconButton>
                <IconButton label="Move down" disabled={i === d.images.length - 1} onClick={() => patch({ images: move(d.images, i, 1) })}>
                  <ArrowDownIcon className="h-4 w-4" />
                </IconButton>
                <IconButton label="Remove photo" className="hover:!text-red-600" onClick={() => patch({ images: d.images.filter((_, j) => j !== i) })}>
                  <Trash2Icon className="h-4 w-4" />
                </IconButton>
              </div>
              <div className="mt-4">
                <BiInput label="Photo description (alt text)" value={img.alt} onChange={(alt) => setImage(i, { alt })} />
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>);

}
