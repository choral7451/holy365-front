'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, publicApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { dailyVerseRef } from '@/lib/daily-verse';
import { defaultVersionCode } from '@/lib/use-versions';
import { Avatar } from '@/components/user-row';
import { FollowButton } from '@/components/follow-button';
import type { Summary, UserCard } from '@/lib/types';

type Recommendation = UserCard & { reason: 'church' | 'followsYou' | 'active' };

interface CommunityStats {
  popularChapters: { versionCode: string; book: number; chapter: number; writers: number }[];
}

interface Ranking {
  rows: { rank: number; userId: string; name: string; verses: number }[];
}

function Box({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-sheet p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** 팔로우 추천 — 사이드바와 모바일 피드 중간에서 같이 쓴다 */
export function useRecommendations(limit: number) {
  const { user } = useAuth();
  const [users, setUsers] = useState<Recommendation[] | null>(null);
  useEffect(() => {
    if (!user) return;
    api<{ users: Recommendation[] }>('GET', `/social/recommendations?limit=${limit}`)
      .then(r => setUsers(r.users))
      .catch(() => setUsers([]));
  }, [user, limit]);
  return user ? users : null;
}

export function RecommendationList({ users }: { users: Recommendation[] }) {
  const { lang, t } = useI18n();
  return (
    <ul className="space-y-3">
      {users.map(card => (
        <li key={card.id} className="flex items-center gap-3">
          <Link href={`/${lang}/u/${card.id}`} className="flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar name={card.name} url={card.iconImageUrl} size={34} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold">{card.name}</span>
              <span className="block truncate text-[12px] text-ink-soft">{t.social.reason[card.reason]}</span>
            </span>
          </Link>
          <FollowButton userId={card.id} initial={false} size="sm" />
        </li>
      ))}
    </ul>
  );
}

/** 피드 오른쪽 — 내 카드 · 오늘의 말씀 · 추천 · 이번 주 랭킹 · 많이 쓰는 장 (PC 에서만) */
export function FeedSidebar() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [verse, setVerse] = useState<string | null>(null);
  const [ranking, setRanking] = useState<Ranking | null>(null);
  const [stats, setStats] = useState<CommunityStats | null>(null);
  const recommendations = useRecommendations(5);
  const ref = dailyVerseRef();
  const version = defaultVersionCode(lang);
  const fmt = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR');

  useEffect(() => {
    publicApi<{ verses: { verse: number; text: string }[] }>('GET', `/bible/versions/${version}/books/${ref.book}/chapters/${ref.chapter}`)
      .then(r => setVerse(r.verses.find(v => v.verse === ref.verse)?.text ?? null))
      .catch(() => setVerse(null));
    api<Ranking>('GET', '/community/rankings?period=week&limit=5').then(setRanking).catch(() => setRanking(null));
    publicApi<CommunityStats>('GET', '/community/stats').then(setStats).catch(() => setStats(null));
  }, [version, ref.book, ref.chapter, ref.verse]);

  useEffect(() => {
    if (!user) return;
    api<Summary>('GET', '/progress/summary').then(setSummary).catch(() => setSummary(null));
  }, [user]);

  const last = summary?.versions.find(v => v.last)?.last;

  return (
    <aside className="sticky top-20 hidden space-y-4 self-start lg:block">
      {user && (
        <section className="rounded-2xl bg-sheet p-5">
          <Link href={`/${lang}/me`} className="flex items-center gap-3">
            <Avatar name={user.name} url={user.iconImageUrl} size={44} />
            <span className="min-w-0">
              <span className="block truncate font-bold">{user.name}</span>
              <span className="block truncate text-[13px] text-ink-soft">{user.church?.name ?? t.social.addChurch}</span>
            </span>
          </Link>
          {summary && (
            <dl className="mt-4 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-paper py-2.5">
                <dd className="text-[17px] font-bold">{fill(t.progress.streakShort, { n: summary.streak.current })}</dd>
                <dt className="text-[11px] text-ink-soft">{t.progress.streakLabel}</dt>
              </div>
              <div className="rounded-xl bg-paper py-2.5">
                <dd className="text-[17px] font-bold">{fmt(summary.today.verses)}</dd>
                <dt className="text-[11px] text-ink-soft">{t.progress.todayLabel}</dt>
              </div>
            </dl>
          )}
          <Link
            href={last ? `/${lang}/write/${summary?.versions.find(v => v.last)?.code}/${last.book}/${last.chapter}` : `/${lang}/bible`}
            className="mt-3 block rounded-lg bg-indigo py-2.5 text-center text-sm font-semibold text-white hover:brightness-95"
          >
            {last ? fill(t.bible.resume, { book: bookName(last.book, lang), chapter: last.chapter }) : t.home.start}
          </Link>
        </section>
      )}

      {verse && (
        <Box title={t.home.dailyVerse}>
          <p className="text-[14px] leading-[1.7] break-keep">{verse}</p>
          <Link href={`/${lang}/write/${version}/${ref.book}/${ref.chapter}?v=${ref.verse}`} className="mt-2 inline-block text-[13px] font-semibold text-indigo">
            {bookName(ref.book, lang)} {ref.chapter}:{ref.verse} ›
          </Link>
        </Box>
      )}

      {recommendations && recommendations.length > 0 && (
        <Box
          title={t.social.recommend}
          action={
            <Link href={`/${lang}/friends`} className="text-[13px] text-ink-soft hover:text-indigo">
              {t.feed.seeAll}
            </Link>
          }
        >
          <RecommendationList users={recommendations} />
        </Box>
      )}

      {ranking && ranking.rows.length > 0 && (
        <Box title={t.feed.weeklyRanking}>
          <ol className="space-y-2.5">
            {ranking.rows.map(row => (
              <li key={row.userId} className="flex items-center gap-3 text-[14px]">
                <span className={`w-4 text-center font-bold ${row.rank <= 3 ? 'text-indigo' : 'text-ink-soft'}`}>{row.rank}</span>
                <Link href={`/${lang}/u/${row.userId}`} className="flex-1 truncate font-medium hover:text-indigo">
                  {row.name}
                </Link>
                <span className="text-[13px] text-ink-soft">{fill(t.home.verses, { n: fmt(row.verses) })}</span>
              </li>
            ))}
          </ol>
        </Box>
      )}

      {stats && stats.popularChapters.length > 0 && (
        <Box title={t.home.popular}>
          <ul className="space-y-2.5">
            {stats.popularChapters.slice(0, 5).map(item => (
              <li key={`${item.versionCode}-${item.book}-${item.chapter}`} className="flex items-center justify-between text-[14px]">
                <Link href={`/${lang}/write/${item.versionCode}/${item.book}/${item.chapter}`} className="font-medium hover:text-indigo">
                  {bookName(item.book, lang)} {fill(t.home.chapterSuffix, { n: item.chapter })}
                </Link>
                <span className="text-[13px] text-ink-soft">{fill(t.home.people, { n: item.writers })}</span>
              </li>
            ))}
          </ul>
        </Box>
      )}
    </aside>
  );
}
