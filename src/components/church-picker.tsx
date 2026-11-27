'use client';

import { useEffect, useState } from 'react';
import { api, publicApi, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { fill } from '@/lib/i18n';

interface SearchResult {
  churches: { id: string; name: string; region: string; address: string | null; memberCount: number }[];
  places: { kakaoPlaceId: string; name: string; address: string; region: string }[];
}

const inputClass = 'block h-12 w-full rounded-xl border border-rule bg-sheet px-4 text-[16px]';

/** 교회 고르기 — 등록된 교회 / 카카오 지도 교회 / 직접 등록(이름+지역). 고르면 바로 내 교회로 저장 */
export function ChurchPicker({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { setUser } = useAuth();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [manual, setManual] = useState<{ name: string; region: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const timer = setTimeout(() => {
      publicApi<SearchResult>('GET', `/churches/search?q=${encodeURIComponent(q)}`).then(setResult).catch(() => setResult({ churches: [], places: [] }));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const choose = async (churchId: string) => {
    setUser(await api<User>('PUT', '/users/me', { churchId: Number(churchId) }));
    onDone();
  };

  const create = async (body: object) => {
    setError(null);
    try {
      const church = await api<{ id: string }>('POST', '/churches', body);
      await choose(church.id);
    } catch (e) {
      setError(errorText(e));
    }
  };

  const option = 'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left hover:bg-sheet';

  return (
    <div>
      <input
        type="search"
        autoFocus
        value={query}
        onChange={event => {
          setQuery(event.target.value);
          if (!event.target.value.trim()) setResult(null);
        }}
        placeholder={t.settings.churchSearch}
        aria-label={t.settings.churchSearch}
        className={inputClass}
      />

      {result && (
        <div className="mt-3 space-y-4">
          {result.churches.length > 0 && (
            <div>
              <p className="px-3 text-xs font-semibold text-ink-soft">{t.settings.churchRegistered}</p>
              <ul>
                {result.churches.map(church => (
                  <li key={church.id}>
                    <button className={option} onClick={() => choose(church.id)}>
                      <span>
                        <span className="block font-medium">{church.name}</span>
                        <span className="block text-[13px] text-ink-soft">{church.address || church.region}</span>
                      </span>
                      <span className="shrink-0 text-[13px] text-indigo">{fill(t.social.churchMembers, { n: church.memberCount })}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.places.length > 0 && (
            <div>
              <p className="px-3 text-xs font-semibold text-ink-soft">{t.settings.churchOnMap}</p>
              <ul>
                {result.places.map(place => (
                  <li key={place.kakaoPlaceId}>
                    <button className={option} onClick={() => create(place)}>
                      <span>
                        <span className="block font-medium">{place.name}</span>
                        <span className="block text-[13px] text-ink-soft">{place.address}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {manual ? (
        <form
          className="mt-4 space-y-3 rounded-xl border border-rule p-4"
          onSubmit={event => {
            event.preventDefault();
            create(manual);
          }}
        >
          <input required maxLength={80} value={manual.name} onChange={e => setManual({ ...manual, name: e.target.value })} placeholder={t.settings.churchName} aria-label={t.settings.churchName} className={inputClass} />
          <input required maxLength={80} value={manual.region} onChange={e => setManual({ ...manual, region: e.target.value })} placeholder={t.settings.churchRegion} aria-label={t.settings.churchRegion} className={inputClass} />
          <button className="rounded-lg bg-indigo px-4 py-2.5 text-sm font-semibold text-white">{t.settings.churchAdd}</button>
        </form>
      ) : (
        <button onClick={() => setManual({ name: query.trim(), region: '' })} className="mt-3 px-3 text-sm font-medium text-indigo">
          {t.settings.churchManual}
        </button>
      )}
      {error && (
        <p className="mt-2 text-sm text-seal" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
