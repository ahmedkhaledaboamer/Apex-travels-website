import { useCallback, useEffect, useState } from 'react';

const KEY = 'apex-aora:theme';

const initial = () => {
  const saved = localStorage.getItem(KEY);
  if (saved) return saved === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

/** Light/dark mode: toggles the `dark` class on <html> (all colors are CSS variables). */
export function useTheme() {
  const [dark, setDark] = useState(initial);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem(KEY, dark ? 'dark' : 'light');
  }, [dark]);
  const toggle = useCallback(() => setDark((d) => !d), []);
  return { dark, toggle };
}
