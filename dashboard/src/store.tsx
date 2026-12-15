import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { defaultContent, normalizeContent } from '@site/content/defaults';
import type { SiteContent } from '@site/content/schema';
import { diffContent, type Change } from './lib/catalog';

/**
 * Front-end only store.
 * - `content`: the working copy, autosaved to localStorage.
 * - `published`: what the live site runs (website/public/content.json, or the built-in defaults);
 *   comparing the two gives the "unpublished changes" list.
 * - Undo/redo history (in memory) and an activity log (persisted).
 */
const K = {
  content: 'apex-aora:content',
  published: 'apex-aora:published',
  activity: 'apex-aora:activity',
  exportedAt: 'apex-aora:exported-at'
};
const HISTORY_LIMIT = 80;
const ACTIVITY_LIMIT = 60;

export type Activity = {at: string;label: string;};

type StoreValue = {
  ready: boolean;
  content: SiteContent;
  published: SiteContent;
  changes: Change[];
  /** Apply an immutable update. `label` describes it in the activity log and undo tooltip. */
  update: (fn: (c: SiteContent) => SiteContent, label: string) => void;
  replace: (next: SiteContent, label: string) => void;
  undo: () => string | null;
  redo: () => string | null;
  canUndo: boolean;
  canRedo: boolean;
  activity: Activity[];
  exportedAt: string | null;
  markPublished: (c: SiteContent) => void;
  discardChanges: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

const read = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : null;
  } catch {
    return null;
  }
};
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {

    /* storage full / disabled */}
};

type History = {past: {c: SiteContent;label: string;}[];future: {c: SiteContent;label: string;}[];};

export function StoreProvider({ children }: {children: React.ReactNode;}) {
  const [ready, setReady] = useState(false);
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [published, setPublished] = useState<SiteContent>(defaultContent);
  const [history, setHistory] = useState<History>({ past: [], future: [] });
  const [activity, setActivity] = useState<Activity[]>(() => read<Activity[]>(K.activity) ?? []);
  const [exportedAt, setExportedAt] = useState<string | null>(() => read<string>(K.exportedAt));
  const contentRef = useRef(content);
  contentRef.current = content;
  // Typing in one field fires many updates: merge them into one undo step / log entry.
  const lastEdit = useRef<{label: string;at: number;}>({ label: '', at: 0 });

  useEffect(() => {
    (async () => {
      let live: SiteContent | null = null;
      try {
        const r = await fetch('/content.json', { cache: 'no-store', headers: { Accept: 'application/json' } });
        if (r.ok) live = normalizeContent(await r.json());
      } catch {

        /* not published yet */}
      const base = live ?? normalizeContent(read(K.published)) ?? defaultContent;
      setPublished(base);
      setContent(normalizeContent(read(K.content)) ?? base);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) write(K.content, content);
  }, [content, ready]);
  useEffect(() => write(K.activity, activity), [activity]);

  const log = useCallback((label: string, merge: boolean) => {
    setActivity((a) => merge && a[0]?.label === label ? [{ at: new Date().toISOString(), label }, ...a.slice(1)] : [{ at: new Date().toISOString(), label }, ...a].slice(0, ACTIVITY_LIMIT));
  }, []);

  const commit = useCallback((next: SiteContent, label: string) => {
    const now = Date.now();
    const merge = lastEdit.current.label === label && now - lastEdit.current.at < 1200;
    lastEdit.current = { label, at: now };
    const prev = contentRef.current;
    if (next === prev) return;
    setHistory((h) => ({
      past: merge && h.past.length ? h.past : [...h.past, { c: prev, label }].slice(-HISTORY_LIMIT),
      future: []
    }));
    setContent(next);
    log(label, merge);
  }, [log]);

  const update = useCallback((fn: (c: SiteContent) => SiteContent, label: string) => commit(fn(contentRef.current), label), [commit]);
  const replace = useCallback((next: SiteContent, label: string) => {
    lastEdit.current = { label: '', at: 0 };
    commit(next, label);
  }, [commit]);

  const undo = useCallback(() => {
    const step = history.past[history.past.length - 1];
    if (!step) return null;
    setHistory({ past: history.past.slice(0, -1), future: [{ c: contentRef.current, label: step.label }, ...history.future] });
    setContent(step.c);
    lastEdit.current = { label: '', at: 0 };
    log(`Undo: ${step.label}`, false);
    return step.label;
  }, [history, log]);

  const redo = useCallback(() => {
    const step = history.future[0];
    if (!step) return null;
    setHistory({ past: [...history.past, { c: contentRef.current, label: step.label }], future: history.future.slice(1) });
    setContent(step.c);
    lastEdit.current = { label: '', at: 0 };
    log(`Redo: ${step.label}`, false);
    return step.label;
  }, [history, log]);

  const markPublished = useCallback((c: SiteContent) => {
    const at = new Date().toISOString();
    setPublished(c);
    write(K.published, c);
    setExportedAt(at);
    write(K.exportedAt, at);
    log('Exported content.json', false);
  }, [log]);

  const discardChanges = useCallback(() => replace(published, 'Discarded unpublished changes'), [published, replace]);

  const changes = useMemo(() => ready ? diffContent(published, content) : [], [published, content, ready]);

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      content,
      published,
      changes,
      update,
      replace,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      activity,
      exportedAt,
      markPublished,
      discardChanges
    }),
    [ready, content, published, changes, update, replace, undo, redo, history, activity, exportedAt, markPublished, discardChanges]
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
