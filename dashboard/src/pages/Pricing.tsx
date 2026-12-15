import { useMemo, useState } from 'react';
import { ArrowDownUpIcon, DownloadIcon, PencilIcon, PercentIcon } from 'lucide-react';
import { adjustPrices, collections, patchItem, priceRows, pricedKeys, type CollectionKey, type PriceRow } from '../lib/catalog';
import { navigate } from '../lib/router';
import { downloadCsv, fmtMoney, matchesQuery } from '../lib/utils';
import { useStore } from '../store';
import { BiInput, Button, Card, EmptyState, IconButton, NumberInput, PageHeader, PriceInput, SearchInput, SectionTitle, Select, Thumb, Toggle, cx, useConfirm, useToast } from '../components/ui';

type Scope = 'all' | CollectionKey;
type Sort = 'section' | 'name' | 'price-asc' | 'price-desc';

export function Pricing() {
  const { content, update, undo } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [sort, setSort] = useState<Sort>('section');
  const [pct, setPct] = useState<number | null>(null);
  const [pctScope, setPctScope] = useState<Scope>('all');

  const all = priceRows(content);
  const rows = useMemo(() => {
    let r = all.filter((x) => (scope === 'all' || x.key === scope) && matchesQuery(`${x.name} ${x.nameAr}`, q) && (!onlyMissing || !x.price));
    if (sort === 'name') r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'price-asc') r = [...r].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sort === 'price-desc') r = [...r].sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    return r;
  }, [all, scope, q, onlyMissing, sort]);

  const priced = all.filter((r) => r.price);
  const prices = priced.map((r) => r.price as number);
  const scopeOptions = [{ value: 'all' as Scope, label: 'All sections' }, ...pricedKeys.map((k) => ({ value: k as Scope, label: collections[k].label }))];

  const applyPct = async () => {
    if (!pct) return;
    const keys = pctScope === 'all' ? pricedKeys : [pctScope as CollectionKey];
    const affected = all.filter((r) => r.price && keys.includes(r.key)).length;
    const ok = await confirm({
      title: `${pct > 0 ? 'Increase' : 'Decrease'} ${affected} prices by ${Math.abs(pct)}%?`,
      text: `Applies to ${pctScope === 'all' ? 'every section' : collections[pctScope as CollectionKey].label}. Prices are rounded to the nearest 5. Items without a price are not changed.`,
      confirmLabel: 'Apply'
    });
    if (!ok) return;
    update((c) => adjustPrices(c, pct, keys), `Adjusted ${affected} prices by ${pct > 0 ? '+' : ''}${pct}%`);
    setPct(null);
    toast(`${affected} prices updated`, { action: { label: 'Undo', run: undo } });
  };

  const exportCsv = () =>
  downloadCsv('apex-aora-prices.csv', [
  ['Section', 'Name (EN)', 'Name (AR)', `Starting price (${content.currency.en})`, 'Visible'],
  ...all.map((r) => [collections[r.key].label, r.name, r.nameAr, r.price ?? '', r.hidden ? 'No' : 'Yes'])]
  );

  const setPrice = (r: PriceRow, priceFrom: number | null) => update((c) => patchItem(c, r.key, r.id, { priceFrom }), `Price: ${r.name}`);

  return (
    <div>
      <PageHeader
        eyebrow="Pricing"
        title="Prices"
        description="Every trip, program and package in one table. Prices are “starting from, per person”; an empty price shows “Price on request”."
        actions={
        <Button onClick={exportCsv}>
            <DownloadIcon className="h-4 w-4" /> Export CSV
          </Button>
        } />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Priced items" value={`${priced.length} / ${all.length}`} />
        <Kpi label="Lowest" value={prices.length ? fmtMoney(Math.min(...prices), content.currency.en) : '—'} />
        <Kpi label="Average" value={prices.length ? fmtMoney(Math.round(prices.reduce((a, b) => a + b, 0) / prices.length), content.currency.en) : '—'} />
        <Kpi label="Highest" value={prices.length ? fmtMoney(Math.max(...prices), content.currency.en) : '—'} />
      </div>

      <div className="mb-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <SectionTitle>Bulk price change</SectionTitle>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32">
              <p className="mb-1.5 text-[13px] font-semibold text-ink/75">Change by</p>
              <NumberInput suffix="%" placeholder="10" value={pct} onChange={setPct} aria-label="Percentage" />
            </div>
            <div className="min-w-[180px] flex-1">
              <p className="mb-1.5 text-[13px] font-semibold text-ink/75">Apply to</p>
              <Select<Scope> aria-label="Apply to" value={pctScope} onChange={setPctScope} options={scopeOptions} />
            </div>
            <Button variant="brand" disabled={!pct || pct <= -90 || pct > 500} onClick={applyPct}>
              <PercentIcon className="h-4 w-4" /> Apply
            </Button>
          </div>
          <p className="mt-3 text-xs text-ink/45">Use a negative number for a discount (e.g. −15). Rounded to the nearest 5. Undo with Ctrl+Z.</p>
        </Card>
        <Card>
          <SectionTitle>Currency label</SectionTitle>
          <BiInput label="Shown next to every price" value={content.currency} onChange={(currency) => update((c) => ({ ...c, currency }), 'Changed currency label')} />
        </Card>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <SearchInput value={q} onChange={setQ} placeholder="Search prices…" className="w-full sm:w-72" />
        <Select<Scope> aria-label="Section" className="!h-10 !w-auto !py-0 text-[13px]" value={scope} onChange={setScope} options={scopeOptions} />
        <Toggle checked={onlyMissing} onChange={setOnlyMissing} label="Only items without a price" />
        <div className="flex-1" />
        <Select<Sort>
          aria-label="Sort"
          className="!h-10 !w-auto !py-0 text-[13px]"
          value={sort}
          onChange={setSort}
          options={[
          { value: 'section', label: 'Sort: Section' },
          { value: 'name', label: 'Sort: Name' },
          { value: 'price-asc', label: 'Sort: Price ↑' },
          { value: 'price-desc', label: 'Sort: Price ↓' }]
          } />
      </div>

      {rows.length ?
      <div className="overflow-hidden rounded-2xl border border-line/[0.07] bg-surface shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line/[0.07] bg-muted/60 text-xs font-semibold uppercase tracking-wider text-ink/45">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">
                    <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-ink" onClick={() => setSort(sort === 'price-asc' ? 'price-desc' : 'price-asc')}>
                      Starting price <ArrowDownUpIcon className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Visible</th>
                  <th className="w-12 px-2 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line/[0.06]">
                {rows.map((r) =>
              <tr key={`${r.key}-${r.id}`} className={cx('transition hover:bg-muted/40', r.hidden && 'opacity-55')}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <Thumb src={r.image} className="h-10 w-14 shrink-0 rounded-lg" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{r.name || 'Untitled'}</p>
                          <p className="truncate font-arabic text-xs text-ink/40" dir="rtl">
                            {r.nameAr}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-ink/55">{collections[r.key].label}</td>
                    <td className="px-4 py-2.5">
                      <PriceInput compact currency={content.currency.en} value={r.price} onChange={(v) => setPrice(r, v)} />
                    </td>
                    <td className="px-4 py-2.5">
                      <Toggle hideLabel label={`Visible: ${r.name}`} checked={!r.hidden} onChange={(v) => update((c) => patchItem(c, r.key, r.id, { hidden: !v }), `${v ? 'Showed' : 'Hid'} ${r.name}`)} />
                    </td>
                    <td className="px-2 py-2.5">
                      <IconButton
                    label="Open editor"
                    onClick={() => navigate(collections[r.key].route, { tab: collections[r.key].tab, edit: r.id })}>
                        <PencilIcon className="h-4 w-4" />
                      </IconButton>
                    </td>
                  </tr>
              )}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line/[0.06] px-4 py-2.5 text-xs text-ink/40">
            Showing {rows.length} of {all.length}
          </p>
        </div> :

      <EmptyState icon={<PercentIcon className="h-5 w-5" />} title="Nothing matches" text="Try another search or section." />
      }
    </div>);

}

function Kpi({ label, value }: {label: string;value: string;}) {
  return (
    <Card className="!p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink/45">{label}</p>
      <p className="mt-1.5 text-xl font-bold tabular-nums text-ink">{value}</p>
    </Card>);

}
