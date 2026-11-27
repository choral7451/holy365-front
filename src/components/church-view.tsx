'use client';

import { useEffect, useState } from 'react';
import { api, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { fill } from '@/lib/i18n';
import { UserRow } from '@/components/user-row';
import type { UserCard } from '@/lib/types';

interface ChurchPage {
  church: { id: string; name: string; region: string; address: string | null; memberCount: number };
  members: (UserCard & { monthVerses: number })[];
}

export function ChurchView({ churchId }: { churchId: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, setUser } = useAuth();
  const [data, setData] = useState<ChurchPage | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = () => api<ChurchPage>('GET', `/churches/${churchId}`).then(setData).catch(setError);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churchId]);

  if (error) return <p className="mx-auto max-w-5xl px-4 sm:px-6 py-16 text-seal">{errorText(error)}</p>;
  if (!data) return <div className="mx-auto mt-10 h-72 max-w-5xl animate-pulse rounded-2xl bg-sheet" />;

  const isMine = user?.church?.id === data.church.id;
  const fmt = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR');

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-7">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">{data.church.name}</h1>
          <p className="mt-1 text-[15px] text-ink-soft">{[data.church.address || data.church.region, fill(t.social.churchMembers, { n: data.church.memberCount })].filter(Boolean).join(' · ')}</p>
        </div>
        {user &&
          (isMine ? (
            <span className="rounded-lg bg-indigo-soft px-4 py-2 text-sm font-semibold text-indigo">{t.social.myChurch}</span>
          ) : (
            <button
              onClick={async () => {
                setUser(await api<User>('PUT', '/users/me', { churchId: Number(data.church.id) }));
                load();
              }}
              className="rounded-lg bg-indigo px-4 py-2 text-sm font-semibold text-white"
            >
              {t.social.setMyChurch}
            </button>
          ))}
      </section>

      <h2 className="mt-8 text-xl font-bold">{t.social.monthRanking}</h2>
      {data.members.length ? (
        <ol className="mt-3 divide-y divide-rule border-y border-rule">
          {data.members.map((member, index) => (
            <div key={member.id} className="flex items-center gap-3">
              <span className={`w-6 text-center text-sm font-bold ${index < 3 && member.monthVerses > 0 ? 'text-indigo' : 'text-ink-soft'}`}>{index + 1}</span>
              <ul className="flex-1">
                <UserRow user={member} action={<span className="whitespace-nowrap text-sm text-ink-soft">{fill(t.social.monthVerses, { n: fmt(member.monthVerses) })}</span>} />
              </ul>
            </div>
          ))}
        </ol>
      ) : (
        <p className="mt-3 border-y border-rule py-10 text-center text-ink-soft">{t.social.noMembers}</p>
      )}
    </div>
  );
}
