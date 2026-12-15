import { collections, type AnyItem, type CollectionKey } from './catalog';
import { useStore } from '../store';

/** Typed access to one list in the content, with an undoable setter. */
export function useCollection<T extends {id: string;hidden?: boolean;}>(key: CollectionKey) {
  const { content, update } = useStore();
  const def = collections[key];
  const items = def.get(content) as unknown as T[];
  const setItems = (fn: (l: T[]) => T[], label: string) =>
  update((c) => def.set(c, fn(def.get(c) as unknown as T[]) as unknown as AnyItem[]), label);
  return { items, setItems };
}

/** Common checks shown as "Needs attention" badges. */
export function bilingualWarnings(l: {ar: string;en: string;}, what = 'name'): string[] {
  const w: string[] = [];
  if (!l.en.trim() && !l.ar.trim()) w.push(`Missing ${what}`);else
  if (!l.en.trim()) w.push('English missing');else
  if (!l.ar.trim()) w.push('Arabic missing');
  return w;
}
