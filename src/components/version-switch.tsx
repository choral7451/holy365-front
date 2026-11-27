'use client';

import type { Version } from '@/lib/types';
import { useI18n } from '@/lib/i18n-context';

/** 번역본 표시 이름 — 개역개정은 영어 화면에서 영어 이름으로 */
export function versionLabel(version: Version, lang: string): string {
  if (version.code === 'NKRV') return lang === 'en' ? 'Korean (NKRV)' : version.name;
  return version.code;
}

export function VersionSwitch({ versions, selected, onSelect, label }: { versions: Version[]; selected: string | null; onSelect: (code: string) => void; label: string }) {
  const { lang } = useI18n();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-surface p-1">
      {versions.map(version => (
        <button
          key={version.code}
          role="radio"
          aria-checked={version.code === selected}
          onClick={() => onSelect(version.code)}
          className={`rounded-md px-3.5 py-1.5 text-sm ${version.code === selected ? 'bg-paper font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]' : 'text-ink-soft hover:text-ink'}`}
        >
          {versionLabel(version, lang)}
        </button>
      ))}
    </div>
  );
}
