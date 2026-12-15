import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { uid } from './lib/calc';
import { defaultAdmin } from './lib/password';
import { emptyDb, seedDb } from './seed';
import type { CollectionName, Db, EntityOf, ID, Settings } from './types';

/**
 * Front-end only store: the whole database is one object, autosaved to localStorage.
 * Use Settings → Backup to move it to another computer.
 */
const KEY = 'apex-erp:db';
const LOG_KEY = 'apex-erp:log';
export const DB_VERSION = 1;

export type LogEntry = { at: string; text: string; by?: string };

/** Name of the signed-in user, written into each log entry (set by the AuthProvider). */
let actor = '';
export const setLogActor = (name: string) => {
  actor = name;
};

type StoreValue = {
  db: Db;
  log: LogEntry[];
  /** Insert or update a record (matched by id; a missing id creates a new record). Returns the id. */
  save: <K extends CollectionName>(col: K, item: Partial<EntityOf<K>> & { id?: ID }, logText?: string) => ID;
  remove: <K extends CollectionName>(col: K, ids: ID[], logText?: string) => void;
  /** Apply several changes at once (e.g. convert a lead into a customer and a booking). */
  transact: (fn: (db: Db) => Db, logText?: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  replaceDb: (db: Db, logText: string) => void;
};

const Ctx = createContext<StoreValue | null>(null);

/** Fill in collections/settings missing from an older or partial backup. */
export function normalizeDb(raw: Partial<Db> | null | undefined): Db {
  const base = emptyDb();
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base } as Db;
  for (const k of Object.keys(base) as (keyof Db)[]) {
    if (k === 'version') continue;
    if (k === 'settings') out.settings = { ...base.settings, ...(raw.settings || {}) };
    else if (Array.isArray(raw[k])) (out as Record<string, unknown>)[k] = raw[k];
  }
  // Never leave the system without a way to sign in.
  if (!out.users.some((u) => u.active && u.role === 'admin')) out.users = [...out.users, { ...defaultAdmin(), id: uid() }];
  out.version = DB_VERSION;
  return out;
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalizeDb(JSON.parse(raw));
  } catch {
    /* corrupted storage: fall through to demo data */
  }
  return seedDb();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<Db>(load);
  const [log, setLog] = useState<LogEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const dbRef = useRef(db);
  dbRef.current = db;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* storage full or disabled */
    }
  }, [db]);
  useEffect(() => {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(log));
    } catch {
      /* ignore */
    }
  }, [log]);

  // Keep tabs in sync: another tab saved the database.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          setDb(normalizeDb(JSON.parse(e.newValue)));
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addLog = useCallback((text?: string) => {
    if (!text) return;
    setLog((l) => [{ at: new Date().toISOString(), text, by: actor || undefined }, ...l].slice(0, 200));
  }, []);

  const save = useCallback<StoreValue['save']>(
    (col, item, logText) => {
      const id = item.id || uid();
      setDb((d) => {
        const list = d[col] as { id: ID }[];
        const i = list.findIndex((x) => x.id === id);
        const next = i >= 0 ? list.map((x) => (x.id === id ? { ...x, ...item, id } : x)) : [{ ...item, id }, ...list];
        return { ...d, [col]: next };
      });
      addLog(logText);
      return id;
    },
    [addLog]
  );

  const remove = useCallback<StoreValue['remove']>(
    (col, ids, logText) => {
      const set = new Set(ids);
      setDb((d) => ({ ...d, [col]: (d[col] as { id: ID }[]).filter((x) => !set.has(x.id)) }));
      addLog(logText);
    },
    [addLog]
  );

  const transact = useCallback<StoreValue['transact']>(
    (fn, logText) => {
      setDb((d) => fn(d));
      addLog(logText);
    },
    [addLog]
  );

  const setSettings = useCallback((s: Partial<Settings>) => setDb((d) => ({ ...d, settings: { ...d.settings, ...s } })), []);

  const replaceDb = useCallback(
    (next: Db, logText: string) => {
      setDb(normalizeDb(next));
      addLog(logText);
    },
    [addLog]
  );

  const value = useMemo(() => ({ db, log, save, remove, transact, setSettings, replaceDb }), [db, log, save, remove, transact, setSettings, replaceDb]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}

/** Lookup helpers: id → record, for rendering names in tables. */
export function useLookup() {
  const { db } = useStore();
  return useMemo(() => {
    const map = <T extends { id: ID }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]));
    return {
      customer: map(db.customers),
      supplier: map(db.suppliers),
      service: map(db.services),
      trip: map(db.trips),
      booking: map(db.bookings),
      campaign: map(db.campaigns),
      employee: map(db.employees)
    };
  }, [db]);
}
