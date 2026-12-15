import { useCallback, useEffect, useState } from 'react';

// New key: the old one saved the OS preference automatically, which could keep people in dark mode.
const KEY = 'apex-erp:theme-choice';

/** Light by default; dark only when the user picks it with the toggle. */
const initial = () => localStorage.getItem(KEY) === 'dark';

/** Light/dark mode: toggles the `dark` class on <html> (colors are CSS variables). */
export function useTheme() {
  const [dark, setDark] = useState(initial);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  const toggle = useCallback(() => {
    setDark((d) => {
      localStorage.setItem(KEY, d ? 'light' : 'dark');
      return !d;
    });
  }, []);
  return { dark, toggle };
}
