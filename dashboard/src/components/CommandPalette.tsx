import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeftIcon, SearchIcon, type LucideIcon } from 'lucide-react';
import { collectionKeys, collections } from '../lib/catalog';
import { matchesQuery } from '../lib/utils';
import { useStore } from '../store';
import { Kbd, Thumb, cx } from './ui';

export type PaletteCommand = {id: string;group: string;label: string;hint?: string;icon?: LucideIcon;keywords?: string;run: () => void;};

type Entry = PaletteCommand & {image?: string;};

/**
 * Ctrl+K palette: searches every page, action and item (trips, programs, slides, reviews, FAQs…),
 * in English and Arabic.
 */
export function CommandPalette({ open, onClose, commands, openItem }: {open: boolean;onClose: () => void;commands: PaletteCommand[];openItem: (key: string, id: string) => void;}) {
  const { content } = useStore();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo<Entry[]>(() => {
    const items: Entry[] = collectionKeys.flatMap((key) =>
    collections[key].get(content).map((item) => ({
      id: `${key}:${item.id}`,
      group: collections[key].label,
      label: collections[key].name(item) || 'Untitled',
      hint: collections[key].sub?.(item),
      image: collections[key].image?.(item) ?? undefined,
      keywords: JSON.stringify(item).slice(0, 1500),
      run: () => openItem(key, item.id)
    }))
    );
    const cmds = commands.filter((c) => matchesQuery(`${c.label} ${c.group} ${c.keywords ?? ''}`, q));
    if (!q.trim()) return cmds;
    const found = items.filter((i) => matchesQuery(`${i.label} ${i.hint ?? ''} ${i.group}`, q));
    // Fall back to a deeper search inside descriptions etc.
    const deep = found.length ? [] : items.filter((i) => matchesQuery(i.keywords ?? '', q));
    return [...cmds, ...found, ...deep].slice(0, 40);
  }, [q, content, commands, openItem]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const run = (e: Entry | undefined) => {
    if (!e) return;
    onClose();
    e.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = '';
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Search">
      <div className="absolute inset-0 animate-fade-in bg-black/45 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl animate-pop-in overflow-hidden rounded-2xl border border-line/[0.08] bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line/[0.07] px-4">
          <SearchIcon className="h-5 w-5 text-ink/35" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Search trips, programs, reviews, pages, actions… (English or Arabic)"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `pal-${active}` : undefined}
            className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink/35 focus:outline-none" />
          <Kbd>Esc</Kbd>
        </div>
        <div ref={listRef} id="palette-list" role="listbox" className="thin-scroll max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 &&
          <p className="px-4 py-10 text-center text-sm text-ink/45">
              No results for “<span className="font-semibold text-ink">{q}</span>”
            </p>
          }
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            const Icon = r.icon;
            return (
              <div key={r.id}>
                {header && <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-ink/35">{header}</p>}
                <button
                  type="button"
                  id={`pal-${i}`}
                  role="option"
                  aria-selected={i === active}
                  data-idx={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(r)}
                  className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition', i === active ? 'bg-primary-soft' : '')}>
                  {r.image !== undefined || !Icon ?
                  <Thumb src={r.image} className="h-9 w-12 shrink-0 rounded-lg" /> :

                  <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', i === active ? 'bg-brand text-white' : 'bg-muted text-ink/55')}>
                      <Icon className="h-4 w-4" />
                    </span>
                  }
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{r.label}</span>
                    {r.hint &&
                    <span className="block truncate text-xs text-ink/45" dir="auto">
                        {r.hint}
                      </span>
                    }
                  </span>
                  {i === active && <CornerDownLeftIcon className="h-4 w-4 shrink-0 text-primary-dark" />}
                </button>
              </div>);

          })}
        </div>
        <div className="flex items-center gap-4 border-t border-line/[0.07] px-4 py-2.5 text-[11px] text-ink/40">
          <span className="flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate
          </span>
          <span className="flex items-center gap-1">
            <Kbd>↵</Kbd> open
          </span>
          <span className="ml-auto">{results.length} results</span>
        </div>
      </div>
    </div>);

}
