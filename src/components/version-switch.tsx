'use client';

import type { Version } from '@/lib/types';
import { useI18n } from '@/lib/i18n-context';

/** 번역본 표시 이름 — 개역개정은 중국어 화면에서 중국어 이름으로 */
export function versionLabel(version: Version, lang: string): string {
  if (version.code === 'NKRV') return lang === 'zh' ? '改译改正版' : version.name;
  return version.language === 'ko' ? version.name : version.code;
}

export function VersionSwitch({ versions, selected, onSelect, label }: { versions: Version[]; selected: string | null; onSelect: (code: string) => void; label: string }) {
  const { lang } = useI18n();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-rule bg-sheet p-1">
      {versions.map(version => (
        <button
          key={version.code}
          role="radio"
          aria-checked={version.code === selected}
          onClick={() => onSelect(version.code)}
          className={`rounded-full px-4 py-1.5 text-sm ${version.code === selected ? 'bg-ink text-paper font-medium' : 'text-ink-soft hover:text-ink'}`}
        >
          {versionLabel(version, lang)}
        </button>
      ))}
    </div>
  );
}
