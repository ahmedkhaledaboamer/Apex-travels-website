import React, { createContext, useContext, useMemo } from 'react';
import { getSiteContent } from '../content/apply';
import type { SiteContent } from '../content/schema';

const ContentContext = createContext<SiteContent | null>(null);

/** Trips & prices for the components, with items hidden in the dashboard filtered out. */
export function ContentProvider({ children }: {children: React.ReactNode;}) {
  const value = useMemo<SiteContent>(() => {
    const c = getSiteContent();
    return {
      ...c,
      destinations: c.destinations.filter((d) => !d.hidden),
      programs: {
        europe: c.programs.europe.filter((p) => !p.hidden),
        egypt: c.programs.egypt.filter((p) => !p.hidden),
        saudi: c.programs.saudi.filter((p) => !p.hidden)
      },
      umrah: c.umrah.filter((p) => !p.hidden)
    };
  }, []);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): SiteContent {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used inside ContentProvider');
  return ctx;
}
