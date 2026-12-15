import React, { useMemo, useState } from 'react';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  LayoutGridIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  SearchXIcon,
  Trash2Icon,
  TriangleAlertIcon } from
'lucide-react';
import { setParams, useLocation } from '../lib/router';
import { fmtMoney, matchesQuery, move } from '../lib/utils';
import { useStore } from '../store';
import { Badge, Button, Checkbox, Drawer, EmptyState, IconButton, SearchInput, Select, Thumb, Toggle, cx, useConfirm, useToast } from './ui';

type Item = {id: string;hidden?: boolean;};

export type CollectionProps<T extends Item> = {
  items: T[];
  setItems: (fn: (l: T[]) => T[], label: string) => void;
  /** Singular noun: "trip", "slide"… */
  noun: string;
  title: (t: T) => string;
  subtitle?: (t: T) => string;
  image?: (t: T) => string | undefined | null;
  price?: (t: T) => number | null | undefined;
  warnings?: (t: T) => string[];
  /** Extra badges on the row/card. */
  badges?: (t: T) => React.ReactNode;
  searchText: (t: T) => string;
  create: () => T;
  duplicate: (t: T) => T;
  renderEditor: (t: T, patch: (p: Partial<T>) => void) => React.ReactNode;
  defaultView?: 'list' | 'grid';
  toolbarExtra?: React.ReactNode;
};

type Filter = 'all' | 'visible' | 'hidden' | 'attention' | 'noprice';
type Sort = 'manual' | 'name' | 'price-asc' | 'price-desc';

export function Collection<T extends Item>(p: CollectionProps<T>) {
  const { params } = useLocation();
  const { undo } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('manual');
  const [view, setView] = useState<'list' | 'grid'>(p.defaultView ?? 'list');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const editId = params.get('edit');
  const editing = p.items.find((x) => x.id === editId) ?? null;
  const openEditor = (id: string | null) => setParams({ edit: id });

  const warn = (t: T) => p.warnings?.(t) ?? [];
  const counts = {
    all: p.items.length,
    visible: p.items.filter((x) => !x.hidden).length,
    hidden: p.items.filter((x) => x.hidden).length,
    attention: p.items.filter((x) => warn(x).length).length,
    noprice: p.price ? p.items.filter((x) => !p.price!(x)).length : 0
  };

  const shown = useMemo(() => {
    let list = p.items.filter((x) => matchesQuery(p.searchText(x), q));
    if (filter === 'visible') list = list.filter((x) => !x.hidden);
    if (filter === 'hidden') list = list.filter((x) => x.hidden);
    if (filter === 'attention') list = list.filter((x) => (p.warnings?.(x) ?? []).length);
    if (filter === 'noprice' && p.price) list = list.filter((x) => !p.price!(x));
    if (sort === 'name') list = [...list].sort((a, b) => p.title(a).localeCompare(p.title(b)));
    if (sort.startsWith('price') && p.price) {
      const dir = sort === 'price-asc' ? 1 : -1;
      list = [...list].sort((a, b) => ((p.price!(a) ?? Infinity) - (p.price!(b) ?? Infinity)) * dir);
    }
    return list;
  }, [p, q, filter, sort]);

  const canReorder = sort === 'manual' && filter === 'all' && !q;
  const allShownSelected = shown.length > 0 && shown.every((x) => selected.has(x.id));
  const someSelected = shown.some((x) => selected.has(x.id));

  const toggleSel = (id: string, on: boolean) =>
  setSelected((s) => {
    const n = new Set(s);
    if (on) n.add(id);else
    n.delete(id);
    return n;
  });

  const add = () => {
    const item = p.create();
    p.setItems((l) => [...l, item], `Added ${p.noun}`);
    openEditor(item.id);
  };

  const dup = (id: string) => {
    let copyId = '';
    p.setItems((l) => {
      const i = l.findIndex((x) => x.id === id);
      const copy = p.duplicate(l[i]);
      copyId = copy.id;
      return [...l.slice(0, i + 1), copy, ...l.slice(i + 1)];
    }, `Duplicated ${p.noun}`);
    toast(`${cap(p.noun)} duplicated`, { action: { label: 'Edit', run: () => openEditor(copyId) } });
  };

  const remove = async (ids: string[]) => {
    const names = p.items.filter((x) => ids.includes(x.id)).map((x) => p.title(x) || `Untitled ${p.noun}`);
    const ok = await confirm({
      title: ids.length > 1 ? `Delete ${ids.length} ${p.noun}s?` : `Delete “${names[0]}”?`,
      text: 'You can undo this with Ctrl+Z until you leave the dashboard. Tip: hide items instead to keep them for later.',
      confirmLabel: 'Delete',
      danger: true
    });
    if (!ok) return;
    if (ids.includes(editId ?? '')) openEditor(null);
    p.setItems((l) => l.filter((x) => !ids.includes(x.id)), ids.length > 1 ? `Deleted ${ids.length} ${p.noun}s` : `Deleted ${p.noun} “${names[0]}”`);
    setSelected(new Set());
    toast(ids.length > 1 ? `${ids.length} ${p.noun}s deleted` : `“${names[0]}” deleted`, { action: { label: 'Undo', run: undo } });
  };

  const setHidden = (ids: string[], hidden: boolean) => {
    p.setItems((l) => l.map((x) => ids.includes(x.id) ? { ...x, hidden } : x), `${hidden ? 'Hid' : 'Showed'} ${ids.length > 1 ? `${ids.length} ${p.noun}s` : p.noun}`);
    if (ids.length > 1) {
      setSelected(new Set());
      toast(`${ids.length} ${p.noun}s ${hidden ? 'hidden' : 'visible'}`);
    }
  };

  const reorder = (id: string, delta: -1 | 1) =>
  p.setItems((l) => move(l, l.findIndex((x) => x.id === id), delta), `Reordered ${p.noun}s`);

  const patch = (part: Partial<T>) =>
  editing && p.setItems((l) => l.map((x) => x.id === editing.id ? { ...x, ...part } : x), `Edited ${p.noun} “${p.title(editing) || 'untitled'}”`);

  const idx = editing ? p.items.findIndex((x) => x.id === editing.id) : -1;

  const filters: {value: Filter;label: string;count: number;}[] = [
  { value: 'all', label: 'All', count: counts.all },
  { value: 'visible', label: 'Visible', count: counts.visible },
  { value: 'hidden', label: 'Hidden', count: counts.hidden },
  { value: 'attention', label: 'Needs attention', count: counts.attention },
  ...(p.price ? [{ value: 'noprice' as Filter, label: 'No price', count: counts.noprice }] : [])];

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <SearchInput value={q} onChange={setQ} placeholder={`Search ${p.noun}s…`} className="w-full sm:w-72" />
        {p.toolbarExtra}
        <div className="flex-1" />
        <Select<Sort>
          aria-label="Sort"
          className="!h-10 !w-auto !py-0 text-[13px]"
          value={sort}
          onChange={setSort}
          options={[
          { value: 'manual', label: 'Sort: Site order' },
          { value: 'name', label: 'Sort: Name A–Z' },
          ...(p.price ?
          [
          { value: 'price-asc' as Sort, label: 'Sort: Price low → high' },
          { value: 'price-desc' as Sort, label: 'Sort: Price high → low' }] :

          [])]
          } />
        <div className="flex rounded-xl border border-line/10 bg-surface p-0.5">
          <IconButton label="List view" className={cx('!h-8 !w-8', view === 'list' && '!bg-primary-soft !text-primary-dark')} onClick={() => setView('list')}>
            <ListIcon className="h-4 w-4" />
          </IconButton>
          <IconButton label="Grid view" className={cx('!h-8 !w-8', view === 'grid' && '!bg-primary-soft !text-primary-dark')} onClick={() => setView('grid')}>
            <LayoutGridIcon className="h-4 w-4" />
          </IconButton>
        </div>
        <Button variant="brand" onClick={add}>
          <PlusIcon className="h-4 w-4" aria-hidden="true" /> Add {p.noun}
        </Button>
      </div>

      {/* Filter chips */}
      <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
        {filters.map((f) =>
        <button
          key={f.value}
          type="button"
          onClick={() => setFilter(f.value)}
          className={cx(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold transition',
            filter === f.value ? 'border-primary/40 bg-primary-soft text-primary-dark' : 'border-line/10 text-ink/55 hover:text-ink'
          )}>
            {f.value === 'attention' && f.count > 0 && <TriangleAlertIcon className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />}
            {f.label}
            <span className="text-[11px] opacity-60">{f.count}</span>
          </button>
        )}
      </div>

      {/* Bulk bar */}
      {shown.length > 0 &&
      <div className={cx('mb-3 flex min-h-[44px] flex-wrap items-center gap-3 rounded-xl px-3 py-1.5 transition', someSelected ? 'bg-primary-soft' : '')}>
          <Checkbox
          label="Select all"
          checked={allShownSelected}
          indeterminate={someSelected && !allShownSelected}
          onChange={(on) => setSelected(on ? new Set(shown.map((x) => x.id)) : new Set())} />
          {someSelected ?
        <>
              <span className="text-[13px] font-semibold text-primary-dark">{shown.filter((x) => selected.has(x.id)).length} selected</span>
              <Button size="sm" onClick={() => setHidden([...selected], false)}>
                <EyeIcon className="h-3.5 w-3.5" /> Show
              </Button>
              <Button size="sm" onClick={() => setHidden([...selected], true)}>
                <EyeOffIcon className="h-3.5 w-3.5" /> Hide
              </Button>
              <Button size="sm" variant="danger" onClick={() => remove([...selected])}>
                <Trash2Icon className="h-3.5 w-3.5" /> Delete
              </Button>
              <button type="button" className="text-[13px] font-semibold text-ink/50 hover:text-ink" onClick={() => setSelected(new Set())}>
                Clear
              </button>
            </> :

        <span className="text-[13px] text-ink/40">
              {shown.length} of {p.items.length} shown{!canReorder && p.items.length > 1 ? ' · clear search/filters and use “Site order” to reorder' : ''}
            </span>
        }
        </div>
      }

      {/* Items */}
      {!p.items.length ?
      <EmptyState icon={<PlusIcon className="h-5 w-5" />} title={`No ${p.noun}s yet`} text={`Add your first ${p.noun} to show it on the website.`} action={<Button variant="brand" onClick={add}>Add {p.noun}</Button>} /> :
      !shown.length ?
      <EmptyState
        icon={<SearchXIcon className="h-5 w-5" />}
        title="No matches"
        text="Try another search or filter."
        action={
        <Button onClick={() => {
          setQ('');
          setFilter('all');
        }}>
              Clear filters
            </Button>
        } /> :

      view === 'list' ?
      <ul className="space-y-2">
          {shown.map((item, i) =>
        <li
          key={item.id}
          className={cx(
            'group flex items-center gap-3 rounded-2xl border bg-surface p-2.5 pr-3 shadow-soft transition hover:border-primary/30',
            selected.has(item.id) ? 'border-primary/40' : 'border-line/[0.07]',
            item.hidden && 'opacity-60'
          )}>
              <span className="pl-1.5">
                <Checkbox label={`Select ${p.title(item)}`} checked={selected.has(item.id)} onChange={(on) => toggleSel(item.id, on)} />
              </span>
              {canReorder &&
          <div className="flex flex-col">
                  <IconButton label="Move up" className="!h-6 !w-7" disabled={i === 0} onClick={() => reorder(item.id, -1)}>
                    <ArrowUpIcon className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton label="Move down" className="!h-6 !w-7" disabled={i === shown.length - 1} onClick={() => reorder(item.id, 1)}>
                    <ArrowDownIcon className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
          }
              <button type="button" onClick={() => openEditor(item.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                {p.image && <Thumb src={p.image(item)} className="h-14 w-20 shrink-0 rounded-xl" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-semibold text-ink">{p.title(item) || <span className="text-ink/35">Untitled {p.noun}</span>}</span>
                    {item.hidden && <Badge><EyeOffIcon className="h-3 w-3" /> Hidden</Badge>}
                    {warn(item).map((w) =>
                <Badge key={w} tone="warn">
                        {w}
                      </Badge>
                )}
                    {p.badges?.(item)}
                  </div>
                  {p.subtitle && <p className="mt-0.5 truncate text-[13px] text-ink/45" dir="auto">{p.subtitle(item)}</p>}
                </div>
                {p.price &&
            <span className={cx('hidden shrink-0 text-sm font-bold tabular-nums sm:block', p.price(item) ? 'text-ink' : 'text-ink/30')}>
                    {p.price(item) ? fmtMoney(p.price(item)) : 'On request'}
                  </span>
            }
              </button>
              <div className="flex shrink-0 items-center opacity-70 transition group-hover:opacity-100">
                <IconButton label={item.hidden ? 'Show on site' : 'Hide from site'} onClick={() => setHidden([item.id], !item.hidden)}>
                  {item.hidden ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                </IconButton>
                <IconButton label="Edit" onClick={() => openEditor(item.id)}>
                  <PencilIcon className="h-4 w-4" />
                </IconButton>
                <IconButton label="Duplicate" onClick={() => dup(item.id)}>
                  <CopyIcon className="h-4 w-4" />
                </IconButton>
                <IconButton label="Delete" className="hover:!bg-red-500/10 hover:!text-red-600" onClick={() => remove([item.id])}>
                  <Trash2Icon className="h-4 w-4" />
                </IconButton>
              </div>
            </li>
        )}
        </ul> :

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((item) =>
        <li
          key={item.id}
          className={cx(
            'group overflow-hidden rounded-2xl border bg-surface shadow-soft transition hover:-translate-y-0.5 hover:border-primary/30',
            selected.has(item.id) ? 'border-primary/40' : 'border-line/[0.07]',
            item.hidden && 'opacity-60'
          )}>
              <div className="relative">
                {p.image ? <Thumb src={p.image(item)} className="aspect-[16/10] w-full" /> : <div className="h-2 bg-brand" />}
                <span className="absolute left-3 top-3 rounded-md bg-white/90 p-1">
                  <Checkbox label={`Select ${p.title(item)}`} checked={selected.has(item.id)} onChange={(on) => toggleSel(item.id, on)} />
                </span>
                {p.price && p.price(item) ?
            <span className="absolute bottom-3 right-3 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">{fmtMoney(p.price(item))}</span> :
            null}
              </div>
              <button type="button" className="block w-full p-4 text-left" onClick={() => openEditor(item.id)}>
                <p className="truncate font-semibold text-ink">{p.title(item) || <span className="text-ink/35">Untitled {p.noun}</span>}</p>
                {p.subtitle && <p className="mt-0.5 truncate text-[13px] text-ink/45" dir="auto">{p.subtitle(item)}</p>}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {item.hidden ? <Badge><EyeOffIcon className="h-3 w-3" /> Hidden</Badge> : <Badge tone="ok">Visible</Badge>}
                  {warn(item).map((w) =>
              <Badge key={w} tone="warn">
                      {w}
                    </Badge>
              )}
                  {p.badges?.(item)}
                </div>
              </button>
              <div className="flex justify-end border-t border-line/[0.06] px-2 py-1">
                <IconButton label={item.hidden ? 'Show on site' : 'Hide from site'} onClick={() => setHidden([item.id], !item.hidden)}>
                  {item.hidden ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                </IconButton>
                <IconButton label="Duplicate" onClick={() => dup(item.id)}>
                  <CopyIcon className="h-4 w-4" />
                </IconButton>
                <IconButton label="Delete" className="hover:!bg-red-500/10 hover:!text-red-600" onClick={() => remove([item.id])}>
                  <Trash2Icon className="h-4 w-4" />
                </IconButton>
              </div>
            </li>
        )}
        </ul>
      }

      {/* Editor */}
      <Drawer
        open={Boolean(editing)}
        onClose={() => openEditor(null)}
        title={editing ? p.title(editing) || `New ${p.noun}` : ''}
        subtitle={editing ? `${cap(p.noun)} ${idx + 1} of ${p.items.length} · changes save automatically` : undefined}
        footer={
        editing &&
        <>
              <div className="flex items-center gap-4">
                <Toggle checked={!editing.hidden} onChange={(v) => patch({ hidden: !v } as Partial<T>)} label={editing.hidden ? 'Hidden from site' : 'Visible on site'} />
                <button type="button" className="text-[13px] font-semibold text-red-600 hover:underline" onClick={() => remove([editing.id])}>
                  Delete
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <IconButton label="Previous" disabled={idx <= 0} onClick={() => openEditor(p.items[idx - 1].id)}>
                  <ChevronLeftIcon className="h-4 w-4" />
                </IconButton>
                <IconButton label="Next" disabled={idx >= p.items.length - 1} onClick={() => openEditor(p.items[idx + 1].id)}>
                  <ChevronRightIcon className="h-4 w-4" />
                </IconButton>
                <Button variant="brand" onClick={() => openEditor(null)}>
                  Done
                </Button>
              </div>
            </>

        }>
        {editing &&
        <React.Fragment key={editing.id}>
            {warn(editing).length > 0 &&
          <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-amber-500/10 px-4 py-3 text-[13px] text-amber-800 dark:text-amber-200">
                <TriangleAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <b>Needs attention:</b> {warn(editing).join(' · ')}
                </span>
              </div>
          }
            {p.renderEditor(editing, patch)}
          </React.Fragment>
        }
      </Drawer>
    </div>);

}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
