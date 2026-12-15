import type { SiteContent } from '@site/content/schema';
import { normalizeContent } from '@site/content/defaults';

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Move an item one step up (-1) or down (+1). */
export function move<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export const fmtMoney = (n: number | null | undefined, currency = 'AED') =>
n && n > 0 ? `${currency} ${n.toLocaleString('en-US')}` : '—';

export const fmtDate = (iso: string | null | undefined) =>
iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never';

export function timeAgo(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

/** Lines textarea ⇄ string[] */
export const toLines = (list: string[]) => list.join('\n');
export const fromLines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);

/** Case/diacritic-insensitive match that also handles Arabic letter variants. */
export const normalize = (s: string) =>
s.
toLowerCase().
normalize('NFKD').
replace(/[̀-ًͯ-ٟ]/g, '').
replace(/[أإآ]/g, 'ا').
replace(/ة/g, 'ه').
replace(/ى/g, 'ي').
trim();

export const matchesQuery = (haystack: string, query: string) => {
  const q = normalize(query);
  if (!q) return true;
  const h = normalize(haystack);
  return q.split(/\s+/).every((word) => h.includes(word));
};

function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

type Writable = {write: (d: string) => Promise<void>;close: () => Promise<void>;};
type PickerWindow = Window & {showSaveFilePicker?: (opts: unknown) => Promise<{createWritable: () => Promise<Writable>;}>;};

/**
 * Save content.json. Chrome/Edge open a "Save as" dialog so it can go straight into website/public/;
 * other browsers download it. Resolves to the saved content, or null if cancelled.
 */
export async function exportContent(content: SiteContent): Promise<SiteContent | null> {
  const out: SiteContent = { ...content, updatedAt: new Date().toISOString() };
  const data = JSON.stringify(out, null, 2);
  const w = window as PickerWindow;
  if (w.showSaveFilePicker) {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: 'content.json',
        types: [{ description: 'Site content', accept: { 'application/json': ['.json'] } }]
      });
      const file = await handle.createWritable();
      await file.write(data);
      await file.close();
      return out;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return null;
    }
  }
  download('content.json', data, 'application/json');
  return out;
}

export async function readContentFile(file: File): Promise<SiteContent | null> {
  try {
    return normalizeContent(JSON.parse(await file.text()));
  } catch {
    return null;
  }
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel opens Arabic text correctly.
  download(name, '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n'), 'text/csv;charset=utf-8');
}

/** True when focus is in a text field (so global shortcuts should not fire). */
export const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable));
};
