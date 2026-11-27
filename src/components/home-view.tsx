'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { api, publicApi } from '@/lib/api';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { dailyVerseRef } from '@/lib/daily-verse';
import { useHydrated } from '@/lib/use-hydrated';
import type { Summary } from '@/lib/types';

type Period = 'day' | 'week' | 'month';

interface Ranking {
  rows: { rank: number; userId: string; name: string; verses: number }[];
  me: { rank: number; verses: number } | null;
}

interface CommunityStats {
  todayWriters: number;
  todayVerses: number;
  totalWriters: number;
  totalVerses: number;
  popularChapters: { versionCode: string; book: number; chapter: number; writers: number }[];
}

function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="whitespace-nowrap text-xl font-bold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

function DailyVerse() {
  const { lang, t } = useI18n();
  const hydrated = useHydrated();
  const [verse, setVerse] = useState<{ code: string; text: string } | null>(null);
  const ref = dailyVerseRef();

  useEffect(() => {
    const code = lang === 'en' ? 'KJV' : 'NKRV';
    publicApi<{ verses: { verse: number; text: string }[] }>('GET', `/bible/versions/${code}/books/${ref.book}/chapters/${ref.chapter}`)
      .then(r => setVerse({ code, text: r.verses.find(v => v.verse === ref.verse)?.text ?? '' }))
      .catch(() => setVerse(null));
  }, [lang, ref.book, ref.chapter, ref.verse]);

  return (
    <section className="rounded-2xl bg-indigo-soft px-6 py-7 sm:px-9 sm:py-9">
      <p className="text-sm font-semibold text-indigo">{t.home.dailyVerse}</p>
      <p className="mt-3 min-h-[1.7em] text-[20px] font-medium leading-[1.7] tracking-[-0.02em] break-keep sm:text-[24px]">{hydrated && verse ? verse.text : ''}</p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[15px] text-ink-soft">
          {bookName(ref.book, lang)} {ref.chapter}:{ref.verse}
        </span>
        {verse && (
          <Link href={`/${lang}/write/${verse.code}/${ref.book}/${ref.chapter}`} className="rounded-lg bg-indigo px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95">
            {t.home.writeChapter}
          </Link>
        )}
      </div>
    </section>
  );
}

function Rankings() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const [period, setPeriod] = useState<Period>('week');
  const [data, setData] = useState<Ranking | null>(null);
  const fmt = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR');

  useEffect(() => {
    api<Ranking>('GET', `/community/rankings?period=${period}&limit=10`)
      .then(setData)
      .catch(() => setData({ rows: [], me: null }));
  }, [period, user]);

  const tabs: { key: Period; label: string }[] = [
    { key: 'day', label: t.home.daily },
    { key: 'week', label: t.home.weekly },
    { key: 'month', label: t.home.monthly },
  ];

  return (
    <section>
      <SectionTitle
        title={t.home.ranking}
        action={
          <div role="tablist" aria-label={t.home.ranking} className="inline-flex rounded-lg bg-surface p-1">
            {tabs.map(tab => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={period === tab.key}
                onClick={() => setPeriod(tab.key)}
                className={`whitespace-nowrap rounded-md px-3 py-1 text-sm ${period === tab.key ? 'bg-paper font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.08)]' : 'text-ink-soft'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />
      <ol className="mt-4 divide-y divide-rule border-y border-rule" role="tabpanel">
        {data === null ? (
          Array.from({ length: 5 }, (_, i) => <li key={i} className="h-[52px] animate-pulse" />)
        ) : data.rows.length === 0 ? (
          <li className="py-8 text-center text-[15px] text-ink-soft">{t.home.rankingEmpty}</li>
        ) : (
          data.rows.map(row => (
            <li key={row.userId} className="flex items-center gap-4 py-3.5">
              <span className={`w-7 text-center text-[15px] font-bold ${row.rank <= 3 ? 'text-indigo' : 'text-ink-soft'}`}>{row.rank}</span>
              <Link href={`/${lang}/u/${row.userId}`} className="flex-1 truncate text-[15px] font-medium hover:text-indigo">
                {row.name}
              </Link>
              <span className="whitespace-nowrap text-[15px] text-ink-soft">{fill(t.home.verses, { n: fmt(row.verses) })}</span>
            </li>
          ))
        )}
      </ol>
      {user && data && (
        <p className="mt-3 text-sm text-ink-soft">{data.me ? fill(t.home.myRank, { rank: data.me.rank, n: fmt(data.me.verses) }) : t.home.myRankNone}</p>
      )}
    </section>
  );
}

export function HomeView() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [stats, setStats] = useState<CommunityStats | null>(null);
  const fmt = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR');

  useEffect(() => {
    publicApi<CommunityStats>('GET', '/community/stats').then(setStats).catch(() => setStats(null));
  }, []);

  useEffect(() => {
    if (!user) return;
    api<Summary>('GET', '/progress/summary').then(setSummary).catch(() => setSummary(null));
  }, [user]);

  const last = summary?.versions.find(v => v.last);
  const resumeHref = last?.last ? `/${lang}/write/${last.code}/${last.last.book}/${last.last.chapter}` : `/${lang}/bible`;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <section className="pb-10 pt-10 sm:pt-14">
        <h1 className="max-w-xl text-[30px] font-bold leading-[1.35] tracking-[-0.03em] break-keep sm:text-[38px]">{t.home.title}</h1>
        <p className="mt-3 max-w-lg text-[16px] leading-[1.7] text-ink-soft break-keep">{t.home.lead}</p>

        {user && summary ? (
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl border border-rule px-6 py-5">
            <div>
              <p className="text-sm text-ink-soft">{t.home.myToday}</p>
              <p className="mt-0.5 text-lg font-bold">
                {fill(t.progress.today, { n: summary.today.verses })} · {fill(t.progress.streak, { n: summary.streak.current })}
              </p>
            </div>
            <Link href={resumeHref} className="ml-auto rounded-lg bg-indigo px-5 py-3 text-[15px] font-semibold text-white hover:brightness-95">
              {last?.last ? fill(t.bible.resume, { book: bookName(last.last.book, lang), chapter: last.last.chapter }) : t.home.start}
            </Link>
          </div>
        ) : (
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href={`/${lang}/bible`} className="rounded-lg bg-indigo px-5 py-3 text-[15px] font-semibold text-white hover:brightness-95">
              {t.home.start}
            </Link>
            {!user && (
              <Link href={`/${lang}/login`} className="rounded-lg bg-surface px-5 py-3 text-[15px] font-semibold text-ink hover:brightness-95">
                {t.home.signup}
              </Link>
            )}
          </div>
        )}
      </section>

      <DailyVerse />

      {stats && (
        <section className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-rule bg-rule">
          {[
            [t.home.todayWriters, fill(t.home.people, { n: fmt(stats.todayWriters) }), fill(t.home.verses, { n: fmt(stats.todayVerses) })],
            [t.home.together, fill(t.home.people, { n: fmt(stats.totalWriters) }), fill(t.home.verses, { n: fmt(stats.totalVerses) })],
          ].map(([label, main, sub]) => (
            <div key={label} className="bg-paper px-5 py-5 sm:px-7">
              <p className="text-sm text-ink-soft">{label}</p>
              <p className="mt-1 text-[22px] font-bold tracking-tight">{main}</p>
              <p className="text-sm text-ink-soft">{sub}</p>
            </div>
          ))}
        </section>
      )}

      <div className="mt-14 grid gap-14 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
        <Rankings />

        <section>
          <SectionTitle title={t.home.popular} />
          {stats && stats.popularChapters.length > 0 ? (
            <ul className="mt-4 divide-y divide-rule border-y border-rule">
              {stats.popularChapters.map(item => (
                <li key={`${item.versionCode}-${item.book}-${item.chapter}`}>
                  <Link href={`/${lang}/write/${item.versionCode}/${item.book}/${item.chapter}`} className="flex items-center gap-3 py-3.5 hover:text-indigo">
                    <span className="flex-1 text-[15px] font-medium">
                      {bookName(item.book, lang)} {fill(t.home.chapterSuffix, { n: item.chapter })}
                    </span>
                    <span className="text-xs text-ink-soft">{item.versionCode === 'NKRV' ? (lang === 'en' ? 'NKRV' : '개역개정') : item.versionCode}</span>
                    <span className="whitespace-nowrap pl-2 text-right text-sm text-ink-soft">{fill(t.home.people, { n: item.writers })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 border-y border-rule py-8 text-center text-[15px] text-ink-soft">{t.home.popularEmpty}</p>
          )}
        </section>
      </div>

      <section className="mt-16 grid gap-x-10 gap-y-8 border-t border-rule py-12 sm:grid-cols-3">
        {[
          [t.home.point1Title, t.home.point1],
          [t.home.point2Title, t.home.point2],
          [t.home.point3Title, t.home.point3],
        ].map(([title, body]) => (
          <div key={title}>
            <h2 className="text-[16px] font-bold">{title}</h2>
            <p className="mt-2 text-[15px] leading-[1.7] text-ink-soft break-keep">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
