import { CalendarHeartIcon, CrownIcon, MoonIcon, StarIcon, WalletIcon, type LucideIcon } from 'lucide-react';
import { UMRAH_ICONS, type UmrahIcon } from '@site/data/umrahPackages';
import type { UmrahPackage } from '@site/content/schema';
import { Collection } from '../components/Collection';
import { BiInput, Card, Field, ImagePicker, PageHeader, PriceInput, SectionTitle, cx } from '../components/ui';
import { bilingualWarnings, useCollection } from '../lib/useCollection';
import { newId } from '../lib/utils';

const icons: Record<UmrahIcon, LucideIcon> = { wallet: WalletIcon, star: StarIcon, crown: CrownIcon, moon: MoonIcon, 'calendar-heart': CalendarHeartIcon };

export const umrahWarnings = (p: UmrahPackage) => {
  const w = bilingualWarnings(p.name);
  if (!p.image) w.push('No image');
  return w;
};

export function Umrah() {
  const { items, setItems } = useCollection<UmrahPackage>('umrah');
  return (
    <div>
      <PageHeader eyebrow="Trips" title="Umrah packages" description="Packages shown in the “Umrah & Hajj” tab." />
      <Collection<UmrahPackage>
        items={items}
        setItems={setItems}
        noun="package"
        title={(p) => p.name.en || p.name.ar}
        subtitle={(p) => p.suitedFor.en || p.suitedFor.ar}
        image={(p) => p.image}
        price={(p) => p.priceFrom}
        warnings={umrahWarnings}
        searchText={(p) => [p.name.en, p.name.ar, p.suitedFor.en, p.suitedFor.ar, p.features.en, p.features.ar].join(' ')}
        create={() => ({ id: newId('umrah'), icon: 'star', image: 'heroMakkah', name: { ar: '', en: '' }, suitedFor: { ar: '', en: '' }, features: { ar: '', en: '' }, priceFrom: null })}
        duplicate={(p) => ({ ...structuredClone(p), id: newId('umrah'), name: { ar: `${p.name.ar} (نسخة)`, en: `${p.name.en} (copy)` } })}
        renderEditor={(p, patch) =>
        <div className="space-y-5">
            <Card>
              <SectionTitle>Package</SectionTitle>
              <div className="space-y-5">
                <BiInput label="Package name" value={p.name} onChange={(name) => patch({ name })} />
                <BiInput label="Ideal for" value={p.suitedFor} onChange={(suitedFor) => patch({ suitedFor })} />
                <BiInput label="Highlights" multiline rows={2} value={p.features} onChange={(features) => patch({ features })} />
                <Field label="Starting price per person" hint="Leave empty to hide the price.">
                  {() => <PriceInput value={p.priceFrom} onChange={(priceFrom) => patch({ priceFrom })} />}
                </Field>
              </div>
            </Card>
            <Card>
              <SectionTitle>Icon & image</SectionTitle>
              <div className="mb-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Icon">
                {UMRAH_ICONS.map((name) => {
                const Icon = icons[name];
                return (
                  <button
                    key={name}
                    type="button"
                    role="radio"
                    aria-checked={p.icon === name}
                    aria-label={name}
                    title={name}
                    onClick={() => patch({ icon: name })}
                    className={cx('flex h-11 w-11 items-center justify-center rounded-xl transition', p.icon === name ? 'bg-brand text-white shadow-brand' : 'bg-muted text-ink/55 hover:text-ink')}>
                      <Icon className="h-5 w-5" />
                    </button>);

              })}
              </div>
              <ImagePicker value={p.image} onChange={(image) => patch({ image })} />
            </Card>
          </div>
        } />
    </div>);

}
