'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(min-width: 1024px)';

/** PC 화면(lg 이상)인지 — 서버 렌더에서는 false */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    callback => {
      const media = window.matchMedia(QUERY);
      media.addEventListener('change', callback);
      return () => media.removeEventListener('change', callback);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
