import { AwardIcon, GlobeIcon, HeadphonesIcon, HeartIcon, MapPinnedIcon, PlaneIcon, StarIcon, UsersIcon, type LucideIcon } from 'lucide-react';
import type { Faq, GalleryItem, HeroSlide, Stat, Testimonial } from '@site/content/schema';
import type { HeroAction } from '@site/data/heroSlides';
import { STAT_ICONS, type StatIcon } from '@site/data/stats';
import { Collection } from '../components/Collection';
import { Badge, BiInput, Card, Field, ImagePicker, NumberInput, PageHeader, SectionTitle, Select, StarsInput, TextArea, TextInput, cx } from '../components/ui';
import { bilingualWarnings, useCollection } from '../lib/useCollection';
import { newId } from '../lib/utils';

const blank = () => ({ ar: '', en: '' });
const copyOf = (l: {ar: string;en: string;}) => ({ ar: l.ar ? `${l.ar} (نسخة)` : '', en: l.en ? `${l.en} (copy)` : '' });

/* ───────────── Hero slides ───────────── */

const actionLabels: Record<HeroAction, string> = {
  inquiry: 'Open the inquiry form',
  domestic: 'Go to UAE trips',
  international: 'Go to international trips',
  umrah: 'Go to Umrah packages',
  visas: 'Go to the visas section'
};

type Slide = HeroSlide & {hidden?: boolean;};

export function HeroSlides() {
  const { items, setItems } = useCollection<Slide>('heroSlides');
  return (
    <div>
      <PageHeader eyebrow="Website" title="Hero slides" description="The full-screen slider at the top of the homepage. The first visible slide loads first, so keep your best photo there." />
      <Collection<Slide>
        items={items}
        setItems={setItems}
        noun="slide"
        defaultView="grid"
        title={(s) => s.title.en || s.title.ar}
        subtitle={(s) => s.title.ar}
        image={(s) => s.image}
        badges={(s) => <Badge tone="info">{actionLabels[s.action]?.replace(/^(Open|Go to) (the )?/, '→ ')}</Badge>}
        warnings={(s) => [...bilingualWarnings(s.title, 'title'), ...(s.image ? [] : ['No image'])]}
        searchText={(s) => [s.title.en, s.title.ar, s.text.en, s.text.ar].join(' ')}
        create={() => ({ id: newId('slide'), image: '', alt: blank(), title: blank(), text: blank(), cta: { ar: 'احجز رحلتك الآن', en: 'Book your trip now' }, action: 'inquiry' })}
        duplicate={(s) => ({ ...structuredClone(s), id: newId('slide'), title: copyOf(s.title) })}
        renderEditor={(s, patch) =>
        <div className="space-y-5">
            <Card>
              <SectionTitle>Text</SectionTitle>
              <div className="space-y-5">
                <BiInput label="Headline" value={s.title} onChange={(title) => patch({ title })} />
                <BiInput label="Supporting text" multiline rows={2} value={s.text} onChange={(text) => patch({ text })} />
              </div>
            </Card>
            <Card>
              <SectionTitle>Button</SectionTitle>
              <div className="space-y-5">
                <BiInput label="Button label" value={s.cta} onChange={(cta) => patch({ cta })} />
                <Field label="When clicked">
                  {(id) => <Select<HeroAction> id={id} value={s.action} onChange={(action) => patch({ action })} options={(Object.keys(actionLabels) as HeroAction[]).map((a) => ({ value: a, label: actionLabels[a] }))} />}
                </Field>
              </div>
            </Card>
            <Card>
              <SectionTitle>Background</SectionTitle>
              <div className="space-y-5">
                <ImagePicker value={s.image} onChange={(image) => patch({ image })} />
                <BiInput label="Image description (alt text)" value={s.alt} onChange={(alt) => patch({ alt })} />
              </div>
            </Card>
          </div>
        } />
    </div>);

}

/* ───────────── Gallery ───────────── */

type Photo = GalleryItem & {id: string;hidden?: boolean;};
const ratios: {value: GalleryItem['ratio'];label: string;}[] = [
{ value: 'tall', label: 'Tall (portrait)' },
{ value: 'wide', label: 'Wide (landscape)' },
{ value: 'square', label: 'Square' }];


export function Gallery() {
  const { items, setItems } = useCollection<Photo>('gallery');
  return (
    <div>
      <PageHeader eyebrow="Website" title="Photo gallery" description="The photo wall in the gallery section. Mix tall, wide and square photos for the best layout." />
      <Collection<Photo>
        items={items}
        setItems={setItems}
        noun="photo"
        defaultView="grid"
        title={(g) => g.alt.en || g.alt.ar || g.key}
        subtitle={(g) => g.alt.ar}
        image={(g) => g.key}
        badges={(g) => <Badge>{ratios.find((r) => r.value === g.ratio)?.label.split(' ')[0]}</Badge>}
        warnings={(g) => [...(g.key ? [] : ['No image']), ...bilingualWarnings(g.alt, 'caption')]}
        searchText={(g) => [g.alt.en, g.alt.ar, g.key].join(' ')}
        create={() => ({ id: newId('gallery'), key: '', alt: blank(), ratio: 'square' })}
        duplicate={(g) => ({ ...structuredClone(g), id: newId('gallery') })}
        renderEditor={(g, patch) =>
        <div className="space-y-5">
            <Card>
              <SectionTitle>Photo</SectionTitle>
              <div className="space-y-5">
                <ImagePicker value={g.key} onChange={(key) => patch({ key })} />
                <BiInput label="Caption / description" value={g.alt} onChange={(alt) => patch({ alt })} />
                <Field label="Shape in the grid">
                  {(id) => <Select id={id} value={g.ratio} onChange={(ratio) => patch({ ratio })} options={ratios} />}
                </Field>
              </div>
            </Card>
          </div>
        } />
    </div>);

}

/* ───────────── Testimonials ───────────── */

type Review = Testimonial & {hidden?: boolean;};

export function Testimonials() {
  const { items, setItems } = useCollection<Review>('testimonials');
  return (
    <div>
      <PageHeader
        eyebrow="Website"
        title="Customer reviews"
        description="Only real reviews, copied exactly as the customer wrote them. Reviews without text are not shown on the site." />
      <Collection<Review>
        items={items}
        setItems={setItems}
        noun="review"
        title={(r) => r.name || 'Unnamed customer'}
        subtitle={(r) => r.review?.text ?? ''}
        image={(r) => r.photo}
        badges={(r) =>
        <>
            {r.rating ? <Badge tone="warn">★ {r.rating}</Badge> : null}
            {r.service ? <Badge tone="brand">{r.service}</Badge> : null}
          </>
        }
        warnings={(r) => [...(r.review?.text.trim() ? [] : ['No review text (not shown)']), ...(r.name ? [] : ['No name'])]}
        searchText={(r) => [r.name, r.service, r.review?.text].join(' ')}
        create={() => ({ id: newId('review'), name: '', service: '', rating: 5, photo: null, review: { text: '', lang: 'ar' } })}
        duplicate={(r) => ({ ...structuredClone(r), id: newId('review') })}
        renderEditor={(r, patch) =>
        <div className="space-y-5">
            <Card>
              <SectionTitle>Customer</SectionTitle>
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Name – city" hint="e.g. أحمد – دبي">
                  {(id) => <TextInput id={id} dir="auto" value={r.name ?? ''} onChange={(name) => patch({ name })} />}
                </Field>
                <Field label="Trip / service">
                  {(id) => <TextInput id={id} dir="auto" value={r.service ?? ''} onChange={(service) => patch({ service })} />}
                </Field>
              </div>
              <div className="mt-5">
                <p className="mb-1.5 text-[13px] font-semibold text-ink/75">Rating</p>
                <StarsInput value={r.rating} onChange={(rating) => patch({ rating })} />
              </div>
            </Card>
            <Card>
              <SectionTitle>Review</SectionTitle>
              <div className="space-y-5">
                <Field label="Review text (exactly as written by the customer)">
                  {(id) =>
                <TextArea
                  id={id}
                  rows={4}
                  dir="auto"
                  value={r.review?.text ?? ''}
                  onChange={(text) => patch({ review: { text, lang: r.review?.lang ?? 'ar' } })} />
                }
                </Field>
                <Field label="Language the customer wrote in">
                  {(id) =>
                <Select
                  id={id}
                  value={r.review?.lang ?? 'ar'}
                  onChange={(lang) => patch({ review: { text: r.review?.text ?? '', lang } })}
                  options={[
                  { value: 'ar', label: 'Arabic' },
                  { value: 'en', label: 'English' }]
                  } />
                }
                </Field>
              </div>
            </Card>
            <Card>
              <SectionTitle>Photo (with the customer’s permission)</SectionTitle>
              <ImagePicker value={r.photo ?? ''} onChange={(photo) => patch({ photo: photo || null })} />
            </Card>
          </div>
        } />
    </div>);

}

/* ───────────── FAQs ───────────── */

type Question = Faq & {hidden?: boolean;};

export function Faqs() {
  const { items, setItems } = useCollection<Question>('faqs');
  return (
    <div>
      <PageHeader eyebrow="Website" title="FAQs" description="Questions shown next to the inquiry form. The first one opens by default." />
      <Collection<Question>
        items={items}
        setItems={setItems}
        noun="question"
        title={(f) => f.q.en || f.q.ar}
        subtitle={(f) => f.q.ar}
        warnings={(f) => [...bilingualWarnings(f.q, 'question'), ...(f.a.en.trim() && f.a.ar.trim() ? [] : ['Answer incomplete'])]}
        searchText={(f) => [f.q.en, f.q.ar, f.a.en, f.a.ar].join(' ')}
        create={() => ({ id: newId('faq'), q: blank(), a: blank() })}
        duplicate={(f) => ({ ...structuredClone(f), id: newId('faq'), q: copyOf(f.q) })}
        renderEditor={(f, patch) =>
        <Card>
            <div className="space-y-5">
              <BiInput label="Question" value={f.q} onChange={(q) => patch({ q })} />
              <BiInput label="Answer" multiline rows={5} value={f.a} onChange={(a) => patch({ a })} />
            </div>
          </Card>
        } />
    </div>);

}

/* ───────────── Stats ───────────── */

const statIcons: Record<StatIcon, LucideIcon> = {
  award: AwardIcon,
  users: UsersIcon,
  'map-pinned': MapPinnedIcon,
  headphones: HeadphonesIcon,
  plane: PlaneIcon,
  star: StarIcon,
  globe: GlobeIcon,
  heart: HeartIcon
};
type Figure = Stat & {hidden?: boolean;};

export function Stats() {
  const { items, setItems } = useCollection<Figure>('stats');
  return (
    <div>
      <PageHeader eyebrow="Website" title="Stats bar" description="The numbers under the hero (years of experience, clients…). Use real numbers only — leave a value empty to show the placeholder text." />
      <Collection<Figure>
        items={items}
        setItems={setItems}
        noun="stat"
        title={(s) => `${s.prefix ?? ''}${s.value ?? s.placeholder}${s.suffix ?? ''} ${s.unit?.en ?? ''} · ${s.label.en}`}
        subtitle={(s) => s.label.ar}
        warnings={(s) => [...bilingualWarnings(s.label, 'label'), ...(s.value === null ? ['No real value yet'] : [])]}
        searchText={(s) => [s.label.en, s.label.ar, s.placeholder].join(' ')}
        create={() => ({ id: newId('stat'), icon: 'award', value: null, prefix: '+', placeholder: '[+00]', label: blank() })}
        duplicate={(s) => ({ ...structuredClone(s), id: newId('stat') })}
        renderEditor={(s, patch) =>
        <div className="space-y-5">
            <Card>
              <SectionTitle>Number</SectionTitle>
              <div className="grid gap-5 md:grid-cols-3">
                <Field label="Prefix" hint="e.g. +">
                  {(id) => <TextInput id={id} value={s.prefix ?? ''} onChange={(prefix) => patch({ prefix: prefix || undefined })} />}
                </Field>
                <Field label="Value" hint="Animated count-up on the site.">
                  {(id) => <NumberInput id={id} min={0} value={s.value} onChange={(value) => patch({ value })} />}
                </Field>
                <Field label="Suffix" hint="e.g. %">
                  {(id) => <TextInput id={id} value={s.suffix ?? ''} onChange={(suffix) => patch({ suffix: suffix || undefined })} />}
                </Field>
              </div>
              <div className="mt-5 space-y-5">
                <Field label="Placeholder (shown while value is empty)">
                  {(id) => <TextInput id={id} value={s.placeholder} onChange={(placeholder) => patch({ placeholder })} />}
                </Field>
                <BiInput label="Unit (optional)" value={s.unit ?? blank()} onChange={(unit) => patch({ unit: unit.ar || unit.en ? unit : undefined })} hint="e.g. years / سنة" />
                <BiInput label="Label" value={s.label} onChange={(label) => patch({ label })} />
              </div>
            </Card>
            <Card>
              <SectionTitle>Icon</SectionTitle>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Icon">
                {STAT_ICONS.map((name) => {
                const Icon = statIcons[name];
                return (
                  <button
                    key={name}
                    type="button"
                    role="radio"
                    aria-checked={s.icon === name}
                    aria-label={name}
                    title={name}
                    onClick={() => patch({ icon: name })}
                    className={cx('flex h-11 w-11 items-center justify-center rounded-xl transition', s.icon === name ? 'bg-brand text-white shadow-brand' : 'bg-muted text-ink/55 hover:text-ink')}>
                      <Icon className="h-5 w-5" />
                    </button>);

              })}
              </div>
            </Card>
          </div>
        } />
    </div>);

}
