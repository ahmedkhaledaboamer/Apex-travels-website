import type { Program, ProgramGroup } from '@site/content/schema';
import { Collection } from '../components/Collection';
import { BiInput, Card, Field, ImagePicker, PageHeader, PriceInput, SectionTitle, Segmented } from '../components/ui';
import { setParams, useLocation } from '../lib/router';
import { bilingualWarnings, useCollection } from '../lib/useCollection';
import { newId } from '../lib/utils';
import { useStore } from '../store';

export const groupLabels: Record<ProgramGroup, string> = { europe: 'Europe', egypt: 'Egypt', saudi: 'Saudi Arabia' };
const groups = Object.keys(groupLabels) as ProgramGroup[];

export const programWarnings = (p: Program) => {
  const w = bilingualWarnings(p.title, 'title');
  if (!p.image) w.push('No image');
  return w;
};

export function International() {
  const { params } = useLocation();
  const { content } = useStore();
  const tab = params.get('tab') as ProgramGroup;
  const group: ProgramGroup = groups.includes(tab) ? tab : 'europe';

  return (
    <div>
      <PageHeader
        eyebrow="Trips"
        title="International programs"
        description="Sample programs shown in the Europe, Egypt and Saudi Arabia tabs. Each card opens a WhatsApp quote request on the site."
        actions={
        <Segmented<ProgramGroup>
          label="Destination"
          value={group}
          onChange={(g) => setParams({ tab: g, edit: null })}
          options={groups.map((g) => ({ value: g, label: groupLabels[g], count: content.programs[g].length }))} />
        } />
      <GroupList key={group} group={group} />
    </div>);

}

function GroupList({ group }: {group: ProgramGroup;}) {
  const { items, setItems } = useCollection<Program>(group);
  return (
    <Collection<Program>
      items={items}
      setItems={setItems}
      noun="program"
      defaultView="grid"
      title={(p) => p.title.en || p.title.ar}
      subtitle={(p) => p.text.en || p.text.ar}
      image={(p) => p.image}
      price={(p) => p.priceFrom}
      warnings={programWarnings}
      searchText={(p) => [p.title.en, p.title.ar, p.text.en, p.text.ar].join(' ')}
      create={() => ({ id: newId(group), image: '', title: { ar: '', en: '' }, text: { ar: '', en: '' }, priceFrom: null })}
      duplicate={(p) => ({ ...structuredClone(p), id: newId(group), title: { ar: `${p.title.ar} (نسخة)`, en: `${p.title.en} (copy)` } })}
      renderEditor={(p, patch) =>
      <div className="space-y-5">
          <Card>
            <SectionTitle>Program · {groupLabels[group]}</SectionTitle>
            <div className="space-y-5">
              <BiInput label="Title" value={p.title} onChange={(title) => patch({ title })} />
              <BiInput label="Short description" multiline rows={2} value={p.text} onChange={(text) => patch({ text })} />
              <Field label="Starting price per person" hint="Leave empty to hide the price on the card.">
                {() => <PriceInput value={p.priceFrom} onChange={(priceFrom) => patch({ priceFrom })} />}
              </Field>
            </div>
          </Card>
          <Card>
            <SectionTitle>Image</SectionTitle>
            <ImagePicker value={p.image} onChange={(image) => patch({ image })} />
          </Card>
        </div>
      } />);

}
