'use client';

import { useEffect, useState } from 'react';
import { publicApi } from '@/lib/api';
import type { Version } from '@/lib/types';

/** 서비스 언어별 기본 번역본 — 한국어는 개역개정, 영어는 KJV */
export function defaultVersionCode(lang: string): string {
  return lang === 'en' ? 'KJV' : 'NKRV';
}

/**
 * 번역본 목록 + 고른 번역본. 화면을 열 때는 항상 서비스 언어의 기본 번역본(한국어 → 개역개정)으로 시작하고,
 * 그 화면 안에서만 바꿀 수 있다 (예전처럼 마지막 선택을 기억해 다음 화면에 끌고 가지 않는다).
 */
export function useVersions(lang: string) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    publicApi<{ versions: Version[] }>('GET', '/bible/versions')
      .then(({ versions }) => {
        setVersions(versions);
        const preferred = versions.find(v => v.code === defaultVersionCode(lang)) ?? versions.find(v => v.language === (lang === 'ko' ? 'ko' : 'en')) ?? versions[0];
        setSelected(preferred?.code ?? null);
      })
      .catch(setError);
  }, [lang]);

  return { versions, selected, select: setSelected, error };
}
