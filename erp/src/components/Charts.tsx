import { useState } from 'react';
import { useI18n } from '../i18n';
import { cx } from './ui';

/**
 * Small HTML charts (flex layout, so they mirror automatically in RTL).
 * Colors: categorical slots 1–3 of the validated reference palette (--series-1..3 in index.css).
 */

export type Series = { key: string; label: string; color: string; values: number[] };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Grouped vertical bars, one group per category (e.g. month). Hover a group for exact values. */
export function GroupedBars({ labels, series, height = 220, format }: { labels: string[]; series: Series[]; height?: number; format: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);

  return (
    <div>
      {/* Legend */}
      <div className="mb-3 flex flex-wrap gap-4 text-xs text-ink/65">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        {/* Y axis */}
        <div className="relative w-12 shrink-0 text-[10px] text-ink/40 tabular" style={{ height }}>
          {ticks.map((v) => (
            <span key={v} className="absolute end-0" style={{ bottom: `${(v / max) * 100}%`, transform: 'translateY(50%)' }} dir="ltr">
              {format(v)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {/* Grid */}
          <div className="pointer-events-none absolute inset-0" style={{ height }}>
            {ticks.map((v) => (
              <div key={v} className={cx('absolute inset-x-0 border-t', v === 0 ? 'border-line/20' : 'border-line/[0.06]')} style={{ bottom: `${(v / max) * 100}%` }} />
            ))}
          </div>
          <div className="relative flex items-end" style={{ height }}>
            {labels.map((label, i) => (
              <div
                key={label + i}
                className={cx('relative flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] rounded-md px-[3px] transition sm:px-2', hover === i && 'bg-ink/[0.04]')}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                {series.map((s) => (
                  <div key={s.key} className="w-full max-w-[14px] rounded-t-[4px]" style={{ height: `${Math.max(0, s.values[i] / max) * 100}%`, background: s.color, minHeight: s.values[i] > 0 ? 2 : 0 }} />
                ))}
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-full z-10 mb-2 min-w-[160px] rounded-xl border border-line/10 bg-surface p-3 text-xs shadow-pop">
                    <div className="mb-1.5 font-bold">{label}</div>
                    {series.map((s) => (
                      <div key={s.key} className="flex items-center justify-between gap-4 py-0.5">
                        <span className="inline-flex items-center gap-1.5 text-ink/65">
                          <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                          {s.label}
                        </span>
                        <span className="font-semibold tabular" dir="ltr">
                          {format(s.values[i])}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {/* X labels */}
          <div className="mt-1.5 flex">
            {labels.map((l, i) => (
              <div key={l + i} className="min-w-0 flex-1 truncate text-center text-[10px] text-ink/45">
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Ranked horizontal bars for one measure (single hue), with the value written at the end. */
export function BarList({ items, format, color = 'var(--series-1)' }: { items: { label: string; value: number; sub?: string }[]; format: (n: number) => string; color?: string }) {
  const { t } = useI18n();
  const max = Math.max(0, ...items.map((i) => i.value));
  const total = items.reduce((a, i) => a + i.value, 0);
  if (!items.length) return <p className="py-6 text-center text-sm text-ink/45">{t('empty')}</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label} title={`${it.label}: ${format(it.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate font-semibold">{it.label}</span>
            <span className="shrink-0 text-ink/60 tabular" dir="ltr">
              {format(it.value)}
              {total > 0 && <span className="ms-1.5 text-ink/35">{Math.round((it.value / total) * 100)}%</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink/[0.06]">
            <div className="h-full rounded-full" style={{ width: `${max ? (it.value / max) * 100 : 0}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
