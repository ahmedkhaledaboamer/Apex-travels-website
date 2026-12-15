import { useEffect, useState } from 'react';

export type Route =
'overview' |
'uae' |
'international' |
'umrah' |
'pricing' |
'hero' |
'gallery' |
'testimonials' |
'faqs' |
'stats' |
'contact' |
'publish';

export const ROUTES: Route[] = ['overview', 'uae', 'international', 'umrah', 'pricing', 'hero', 'gallery', 'testimonials', 'faqs', 'stats', 'contact', 'publish'];

export type Location = {route: Route;params: URLSearchParams;};

/** Hash router: `#/uae?edit=dubai` → { route: 'uae', params: edit=dubai }. */
function parse(): Location {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const route = (ROUTES as string[]).includes(path) ? path as Route : 'overview';
  return { route, params: new URLSearchParams(query) };
}

export function useLocation(): Location {
  const [loc, setLoc] = useState(parse);
  useEffect(() => {
    const on = () => setLoc(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return loc;
}

export function navigate(route: Route, params?: Record<string, string | null | undefined>) {
  const q = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => v && q.set(k, v));
  const qs = q.toString();
  const next = `#/${route}${qs ? `?${qs}` : ''}`;
  if (window.location.hash !== next) window.location.hash = next;
}

/** Change query params on the current route without adding noise to the URL. */
export function setParams(params: Record<string, string | null | undefined>) {
  const { route, params: current } = parse();
  const merged: Record<string, string | null | undefined> = Object.fromEntries(current.entries());
  navigate(route, { ...merged, ...params });
}
