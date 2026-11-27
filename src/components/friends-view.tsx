'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, publicApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n-context';
import { useRequireAuth } from '@/lib/use-require-auth';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { FollowButton } from '@/components/follow-button';
import { UserRow } from '@/components/user-row';
import type { UserCard } from '@/lib/types';

type Recommendation = UserCard & { reason: 'church' | 'followsYou' | 'active' };
type FeedItem = UserCard & { todayVerses: number; last: { versionCode: string; book: number; chapter: number; at: string } | null };

export function FriendsView() {
  const { lang, t } = useI18n();
  const { user } = useRequireAuth();
  const [recommendations, setRecommendations] = useState<Recommendation[] | null>(null);
  const [feed, setFeed] = useState<FeedItem[] | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserCard[] | null>(null);

  useEffect(() => {
    if (!user) return;
    api<{ users: Recommendation[] }>('GET', '/social/recommendations?limit=10').then(r => setRecommendations(r.users)).catch(() => setRecommendations([]));
    api<{ users: FeedItem[] }>('GET', '/social/feed').then(r => setFeed(r.users)).catch(() => setFeed([]));
  }, [user]);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const timer = setTimeout(() => {
      publicApi<{ users: UserCard[] }>('GET', `/social/users?q=${encodeURIComponent(q)}`).then(r => setResults(r.users)).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  if (!user) return null;
  const showResults = query.trim().length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <h1 className="text-[28px] font-bold tracking-tight">{t.social.friendsTitle}</h1>

      <input
        type="search"
        value={query}
        onChange={event => {
          setQuery(event.target.value);
          if (!event.target.value.trim()) setResults(null);
        }}
        placeholder={t.social.search}
        aria-label={t.social.search}
        className="mt-6 block h-12 w-full rounded-xl border border-rule bg-sheet px-4 text-[16px]"
      />

      {showResults ? (
        <section className="mt-4">
          {results && results.length === 0 && <p className="py-8 text-center text-ink-soft">{t.social.noResults}</p>}
          <ul className="divide-y divide-rule">
            {results?.filter(card => card.id !== user.id).map(card => <UserRow key={card.id} user={card} />)}
          </ul>
        </section>
      ) : (
        <>
          <section className="mt-10">
            <h2 className="text-xl font-bold">{t.social.recommend}</h2>
            {recommendations && recommendations.length === 0 ? (
              <p className="mt-3 rounded-xl bg-sheet px-5 py-6 text-[15px] text-ink-soft">
                {t.social.recommendEmpty}{' '}
                {!user.church && (
                  <Link href={`/${lang}/settings`} className="font-semibold text-indigo">
                    {t.social.addChurch}
                  </Link>
                )}
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-rule">
                {(recommendations ?? []).map(card => (
                  <UserRow
                    key={card.id}
                    user={card}
                    detail={[t.social.reason[card.reason], card.church?.name, fill(t.social.weekVerses, { n: card.weekVerses })].filter(Boolean).join(' · ')}
                    action={<FollowButton userId={card.id} initial={false} size="sm" />}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="mt-12">
            <h2 className="text-xl font-bold">{t.social.feed}</h2>
            {feed && feed.length === 0 ? (
              <p className="mt-3 rounded-xl bg-sheet px-5 py-6 text-[15px] text-ink-soft">{t.social.feedEmpty}</p>
            ) : (
              <ul className="mt-2 divide-y divide-rule">
                {(feed ?? []).map(item => (
                  <UserRow
                    key={item.id}
                    user={item}
                    detail={[
                      item.todayVerses > 0 ? fill(t.social.todayVerses, { n: item.todayVerses }) : t.social.notToday,
                      item.last ? fill(t.social.lastWrote, { book: bookName(item.last.book, lang), chapter: item.last.chapter }) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    action={
                      item.last ? (
                        <Link href={`/${lang}/write/${item.last.versionCode}/${item.last.book}/${item.last.chapter}`} className="shrink-0 rounded-lg bg-surface px-3 py-1.5 text-[13px] font-semibold">
                          {t.home.writeChapter}
                        </Link>
                      ) : undefined
                    }
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
