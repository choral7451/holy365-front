'use client';

import { useEffect, useState } from 'react';
import { publicApi } from '@/lib/api';
import type { Version } from '@/lib/types';

const VERSION_KEY = 'holy365.version';

export function rememberVersion(code: string) {
  try {
    localStorage.setItem(VERSION_KEY, code);
  } catch {
    // 기억하지 못해도 기본 번역본으로 동작
  }
}

/** 번역본 목록 + 고른 번역본 (지난번 고른 것 → 서비스 언어에 맞는 것 → 첫 번째) */
export function useVersions(lang: string) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    publicApi<{ versions: Version[] }>('GET', '/bible/versions')
      .then(({ versions }) => {
        setVersions(versions);
        let saved: string | null = null;
        try {
          saved = localStorage.getItem(VERSION_KEY);
        } catch {}
        const preferred = versions.find(v => v.code === saved) ?? versions.find(v => v.language === (lang === 'ko' ? 'ko' : 'en')) ?? versions[0];
        setSelected(preferred?.code ?? null);
      })
      .catch(setError);
  }, [lang]);

  const select = (code: string) => {
    rememberVersion(code);
    setSelected(code);
  };

  return { versions, selected, select, error };
}
