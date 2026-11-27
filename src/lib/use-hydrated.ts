'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** 서버 렌더와 하이드레이션 중에는 false — 로그인 상태처럼 브라우저에서만 아는 값을 그릴 때 쓴다 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
