'use client';

import { createContext, useContext } from 'react';
import { dictionaries, type Dictionary, type Locale } from '@/lib/i18n';

const I18nContext = createContext<{ lang: Locale; t: Dictionary }>({ lang: 'ko', t: dictionaries.ko });

export function I18nProvider({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  return <I18nContext.Provider value={{ lang, t: dictionaries[lang] }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function useErrorText() {
  const { t } = useI18n();
  return (error: unknown) => {
    const code = (error as { code?: string })?.code;
    return (code && t.errors[code]) || t.errors.unknown;
  };
}
