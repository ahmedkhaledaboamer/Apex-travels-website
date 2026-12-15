import { useEffect, useState } from 'react';

/** Hash router: #/page or #/page/id, e.g. #/bookings/b12. Works on any static host. */
export type Route = { page: string; id: string };

const parse = (): Route => {
  const [page = 'overview', id = ''] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'overview', id: decodeURIComponent(id) };
};

export function navigate(page: string, id?: string) {
  window.location.hash = `/${page}${id ? `/${encodeURIComponent(id)}` : ''}`;
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
