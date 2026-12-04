'use client';

import { createContext, useCallback, useContext } from 'react';
import { dictionaries, type Dictionary, type Locale } from '@/lib/i18n';

const I18nContext = createContext<{ lang: Locale; t: Dictionary }>({ lang: 'ko', t: dictionaries.ko });

export function I18nProvider({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  return <I18nContext.Provider value={{ lang, t: dictionaries[lang] }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

/** 서버 에러 코드 → 문구. 언어가 바뀔 때만 새 함수 — effect 의존성에 넣어도 렌더마다 다시 돌지 않는다 */
export function useErrorText() {
  const { t } = useI18n();
  return useCallback(
    (error: unknown) => {
      const code = (error as { code?: string })?.code;
      return (code && t.errors[code]) || t.errors.unknown;
    },
    [t],
  );
}
