import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownIcon, ArrowUpIcon, DownloadIcon, InboxIcon, Trash2Icon } from 'lucide-react';
import { useI18n } from '../i18n';
import { downloadCsv } from '../lib/files';
import { Button, Empty, SearchInput, cx } from './ui';

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** Value used for sorting; omit to make the column unsortable. */
  sort?: (row: T) => string | number;
  /** Value written to the CSV export; defaults to the sort value. Return undefined to skip the column. */
  csv?: (row: T) => string | number;
  align?: 'start' | 'end' | 'center';
  className?: string;
  /** Hide on small screens. */
  hideSm?: boolean;
  /** Only in the CSV export, not shown in the table. */
  csvOnly?: boolean;
};

const PAGE = 60;

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  searchText,
  toolbar,
  onRowClick,
  onDelete,
  csvName,
  defaultSort,
  emptyText,
  emptyAction,
  footer,
  compact
}: {
  rows: T[];
  columns: Column<T>[];
  /** Text searched by the search box. Omit to hide the search box. */
  searchText?: (row: T) => string;
  toolbar?: React.ReactNode;
  onRowClick?: (row: T) => void;
  /** Enables row selection and bulk delete. */
  onDelete?: (ids: string[]) => void;
  csvName?: string;
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  emptyText?: string;
  emptyAction?: React.ReactNode;
  footer?: React.ReactNode;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(defaultSort || null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    let out = rows;
    const query = q.trim().toLowerCase();
    if (query && searchText) {
      const words = query.split(/\s+/);
      out = out.filter((r) => {
        const s = searchText(r).toLowerCase();
        return words.every((w) => s.includes(w));
      });
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort) {
        const f = col.sort;
        out = [...out].sort((a, b) => {
          const x = f(a);
          const y = f(b);
          const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
          return sort.dir === 'asc' ? c : -c;
        });
      }
    }
    return out;
  }, [rows, q, sort, columns, searchText]);

  useEffect(() => setLimit(PAGE), [q, sort]);
  // Drop selections of rows that no longer exist.
  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(rows.map((r) => r.id));
      const next = new Set([...s].filter((id) => ids.has(id)));
      return next.size === s.size ? s : next;
    });
  }, [rows]);

  const visible = filtered.slice(0, limit);
  const allSelected = visible.length > 0 && visible.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(visible.map((r) => r.id)));
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const exportCsv = () => {
    const cols = columns.filter((c) => c.csv || c.sort);
    const data = filtered.map((r) => cols.map((c) => (c.csv ? c.csv(r) : c.sort!(r))));
    downloadCsv(csvName || 'export', [cols.map((c) => c.header), ...data]);
  };

  const shownCols = columns.filter((c) => !c.csvOnly);
  const align = (a?: string) => (a === 'end' ? 'text-end' : a === 'center' ? 'text-center' : 'text-start');
  const pad = compact ? 'px-3 py-2' : 'px-4 py-3';

  return (
    <div className="rounded-2xl border border-line/[0.07] bg-surface shadow-soft">
      {(searchText || toolbar || csvName || selected.size > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line/[0.06] p-3">
          {searchText && <SearchInput value={q} onChange={setQ} placeholder={t('search')} className="w-full sm:w-64" />}
          {toolbar}
          <div className="ms-auto flex items-center gap-2">
            {onDelete && selected.size > 0 && (
              <Button
                size="sm"
                variant="danger"
                icon={Trash2Icon}
                onClick={() => {
                  onDelete([...selected]);
                }}
              >
                {t('delete_selected')} ({selected.size})
              </Button>
            )}
            <span className="text-xs text-ink/45 tabular">{t('rows', { n: filtered.length })}</span>
            {csvName && <Button size="sm" variant="ghost" icon={DownloadIcon} onClick={exportCsv}>{t('export_csv')}</Button>}
          </div>
        </div>
      )}
      <div className="overflow-x-auto thin-scroll">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line/[0.06] text-xs text-ink/50">
              {onDelete && (
                <th className={cx(pad, 'w-10')}>
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-[#7B2FF2]" aria-label="select all" />
                </th>
              )}
              {shownCols.map((c) => (
                <th key={c.key} className={cx(pad, 'whitespace-nowrap font-semibold', align(c.align), c.hideSm && 'hidden md:table-cell')}>
                  {c.sort ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-ink"
                      onClick={() => setSort((s) => (s?.key === c.key ? (s.dir === 'asc' ? { key: c.key, dir: 'desc' } : null) : { key: c.key, dir: 'asc' }))}
                    >
                      {c.header}
                      {sort?.key === c.key && (sort.dir === 'asc' ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />)}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr
                key={r.id}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={cx('border-b border-line/[0.05] last:border-0 transition', onRowClick && 'cursor-pointer hover:bg-muted/60', selected.has(r.id) && 'bg-primary-soft/50')}
              >
                {onDelete && (
                  <td className={pad} onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} className="h-4 w-4 accent-[#7B2FF2]" aria-label="select" />
                  </td>
                )}
                {shownCols.map((c) => (
                  <td key={c.key} className={cx(pad, align(c.align), c.className, c.hideSm && 'hidden md:table-cell')}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer && filtered.length > 0 && <tfoot>{footer}</tfoot>}
        </table>
      </div>
      {filtered.length === 0 && <Empty icon={InboxIcon} text={rows.length && q ? t('no_results') : emptyText || t('empty')} action={rows.length ? undefined : emptyAction} />}
      {filtered.length > limit && (
        <div className="border-t border-line/[0.06] p-3 text-center">
          <Button size="sm" variant="ghost" onClick={() => setLimit((l) => l + PAGE)}>
            {t('more')} ({filtered.length - limit})
          </Button>
        </div>
      )}
    </div>
  );
}
