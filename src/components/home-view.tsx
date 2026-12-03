"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useAuth } from "@/lib/auth-context";
import { api, publicApi } from "@/lib/api";
import { bookName } from "@/lib/books";
import { fill } from "@/lib/i18n";
import { dailyVerseRef } from "@/lib/daily-verse";
import { defaultVersionCode } from "@/lib/use-versions";
import { useHydrated } from "@/lib/use-hydrated";
import type { Post, Summary } from "@/lib/types";
import { Avatar } from "@/components/user-row";
import { HomeBanner } from "@/components/home-banner";
import { QtPreview } from "@/components/qt-views";
import { postVerses, verseReference } from "@/components/post-card";

type Period = "day" | "week" | "month" | "year";

interface Ranking {
  rows: { rank: number; userId: string; name: string; verses: number }[];
  me: { rank: number; verses: number } | null;
}

interface CommunityStats {
  todayWriters: number;
  todayVerses: number;
  totalWriters: number;
  totalVerses: number;
  popularChapters: {
    versionCode: string;
    book: number;
    chapter: number;
    writers: number;
  }[];
}

function useFmt() {
  const { lang } = useI18n();
  return (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "ko-KR");
}

/** 오른쪽 칸 상자 — 피드 사이드바와 같은 모양 */
function Box({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-sheet p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="whitespace-nowrap text-[16px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** 배너 옆 — 로그인하면 내 오늘 기록과 이어 쓰기, 아니면 시작 안내 */
function MeCard({ summary }: { summary: Summary | null }) {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const fmt = useFmt();

  if (!user) {
    return (
      <section className="flex h-full flex-col justify-between rounded-2xl border border-rule p-6">
        <div>
          <h1 className="text-[20px] font-bold leading-snug tracking-[-0.02em] break-keep">
            {t.home.guestTitle}
          </h1>
          <p className="mt-2 text-[14px] leading-[1.65] text-ink-soft break-keep">
            {t.home.guestLead}
          </p>
        </div>
        <div className="mt-5 grid gap-2">
          <Link
            href={`/${lang}/bible`}
            className="rounded-lg bg-indigo py-2.5 text-center text-[15px] font-semibold text-white hover:brightness-95"
          >
            {t.home.start}
          </Link>
          <Link
            href={`/${lang}/login`}
            className="rounded-lg bg-surface py-2.5 text-center text-[15px] font-semibold hover:brightness-95"
          >
            {t.home.signup}
          </Link>
        </div>
      </section>
    );
  }

  const last = summary?.versions.find((v) => v.last);
  const href = last?.last
    ? `/${lang}/write/${last.code}/${last.last.book}/${last.last.chapter}`
    : `/${lang}/bible`;

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-rule p-6">
      <Link href={`/${lang}/me`} className="flex items-center gap-3">
        <Avatar name={user.name} url={user.iconImageUrl} size={44} />
        <span className="min-w-0">
          <span className="block truncate text-[16px] font-bold">
            {fill(t.home.greeting, { name: user.name })}
          </span>
          <span className="block truncate text-[13px] text-ink-soft">
            {user.church?.name ?? t.social.addChurch}
          </span>
        </span>
      </Link>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-sheet py-2.5">
          <dd className="text-[18px] font-bold">
            {summary
              ? fill(t.progress.streakShort, { n: summary.streak.current })
              : "–"}
          </dd>
          <dt className="text-[12px] text-ink-soft">
            {t.progress.streakLabel}
          </dt>
        </div>
        <div className="rounded-xl bg-sheet py-2.5">
          <dd className="text-[18px] font-bold">
            {summary ? fmt(summary.today.verses) : "–"}
          </dd>
          <dt className="text-[12px] text-ink-soft">{t.progress.todayLabel}</dt>
        </div>
      </dl>
      <Link
        href={href}
        className="mt-3 block rounded-lg bg-indigo py-2.5 text-center text-[15px] font-semibold text-white hover:brightness-95"
      >
        {last?.last
          ? fill(t.bible.resume, {
              book: bookName(last.last.book, lang),
              chapter: last.last.chapter,
            })
          : t.home.start}
      </Link>
    </section>
  );
}

function DailyVerse() {
  const { lang, t } = useI18n();
  const hydrated = useHydrated();
  const [text, setText] = useState<string | null>(null);
  const ref = dailyVerseRef();
  const code = defaultVersionCode(lang);

  useEffect(() => {
    publicApi<{ verses: { verse: number; text: string }[] }>(
      "GET",
      `/bible/versions/${code}/books/${ref.book}/chapters/${ref.chapter}`,
    )
      .then((r) =>
        setText(r.verses.find((v) => v.verse === ref.verse)?.text ?? null),
      )
      .catch(() => setText(null));
  }, [code, ref.book, ref.chapter, ref.verse]);

  return (
    <section className="rounded-2xl bg-indigo-soft px-6 py-7 sm:px-8">
      <p className="text-sm font-semibold text-indigo">{t.home.dailyVerse}</p>
      <p className="mt-3 min-h-[3.4em] text-[19px] font-medium leading-[1.7] tracking-[-0.02em] break-keep sm:text-[22px]">
        {hydrated && text ? text : ""}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[15px] text-ink-soft">
          {bookName(ref.book, lang)} {ref.chapter}:{ref.verse}
        </span>
        <Link
          href={`/${lang}/write/${code}/${ref.book}/${ref.chapter}?v=${ref.verse}`}
          className="rounded-lg bg-indigo px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95"
        >
          {t.home.writeChapter}
        </Link>
      </div>
    </section>
  );
}

function TextTile({ post }: { post: Post }) {
  const { lang } = useI18n();
  const verse = postVerses(post)[0];
  return (
    <span className="flex size-full flex-col justify-between p-3 sm:p-4">
      <span className="line-clamp-3 text-[12px] leading-[1.55] break-keep sm:line-clamp-5 sm:text-[14px]">
        {post.content || verse?.text}
      </span>
      {verse && (
        <span className="truncate text-[11px] font-semibold text-indigo sm:text-[12px]">
          {verseReference(verse, lang)}
        </span>
      )}
    </span>
  );
}

/** 피드 새 글 — 사진이 있으면 사진, 없으면 구절이나 글을 정사각형 칸에 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 피드는 당분간 숨김, 다시 열 때 쓴다
function FeedPreview() {
  const { lang, t } = useI18n();
  const { loading } = useAuth();
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    if (loading) return;
    api<{ posts: Post[] }>("GET", "/feed/posts?scope=all")
      .then((r) => setPosts(r.posts.slice(0, 6)))
      .catch(() => setPosts([]));
  }, [loading]);

  if (posts && posts.length === 0) return null;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[18px] font-bold tracking-tight">
          {t.home.feedTitle}
        </h2>
        <Link
          href={`/${lang}/feed`}
          className="text-[14px] text-ink-soft hover:text-indigo"
        >
          {t.home.seeFeed} ›
        </Link>
      </div>
      <ul className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
        {posts === null
          ? Array.from({ length: 6 }, (_, i) => (
              <li
                key={i}
                className="aspect-square animate-pulse rounded-xl bg-sheet"
              />
            ))
          : posts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/${lang}/feed/${post.id}`}
                  className="group relative block aspect-square overflow-hidden rounded-xl bg-indigo-soft"
                >
                  {post.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.images[0]}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <TextTile post={post} />
                  )}
                  {post.images[0] && (
                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/55 to-transparent px-2.5 pb-2 pt-6 text-[12px] font-semibold text-white">
                      <span className="truncate">{post.author.name}</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}

function TodayStats({ stats }: { stats: CommunityStats | null }) {
  const { t } = useI18n();
  const fmt = useFmt();
  const items = [
    [
      t.home.todayWriters,
      stats ? fill(t.home.people, { n: fmt(stats.todayWriters) }) : "–",
    ],
    [
      t.home.todayVerses,
      stats ? fill(t.home.verses, { n: fmt(stats.todayVerses) }) : "–",
    ],
  ];
  return (
    <section className="grid grid-cols-2 gap-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-2xl bg-sheet px-4 py-4">
          <p className="text-[12px] text-ink-soft">{label}</p>
          <p className="mt-1 text-[20px] font-bold tracking-tight">{value}</p>
        </div>
      ))}
      {stats && stats.totalVerses > 0 && (
        <p className="col-span-2 px-1 text-[12px] text-ink-soft">
          {t.home.together} ·{" "}
          {fill(t.home.people, { n: fmt(stats.totalWriters) })} ·{" "}
          {fill(t.home.verses, { n: fmt(stats.totalVerses) })}
        </p>
      )}
    </section>
  );
}

function Rankings() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const fmt = useFmt();
  const [period, setPeriod] = useState<Period>("week");
  const [data, setData] = useState<Ranking | null>(null);

  useEffect(() => {
    api<Ranking>("GET", `/community/rankings?period=${period}&limit=5`)
      .then(setData)
      .catch(() => setData({ rows: [], me: null }));
  }, [period, user]);

  const tabs: { key: Period; label: string }[] = [
    { key: "day", label: t.home.daily },
    { key: "week", label: t.home.weekly },
    { key: "month", label: t.home.monthly },
    { key: "year", label: t.home.yearly },
  ];

  return (
    <Box title={t.home.ranking}>
      <div
        role="tablist"
        aria-label={t.home.ranking}
        className="mb-3 grid grid-cols-4 rounded-lg bg-paper p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={period === tab.key}
            onClick={() => setPeriod(tab.key)}
            className={`rounded-md py-1 text-[13px] ${period === tab.key ? "bg-indigo-soft font-semibold text-indigo" : "text-ink-soft"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <ol role="tabpanel" className="space-y-2.5">
        {data === null ? (
          Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="h-5 animate-pulse rounded bg-paper" />
          ))
        ) : data.rows.length === 0 ? (
          <li className="py-3 text-[14px] leading-[1.6] text-ink-soft break-keep">
            {t.home.rankingEmpty}
          </li>
        ) : (
          data.rows.map((row) => (
            <li
              key={row.userId}
              className="flex items-center gap-3 text-[14px]"
            >
              <span
                className={`w-4 text-center font-bold ${row.rank <= 3 ? "text-indigo" : "text-ink-soft"}`}
              >
                {row.rank}
              </span>
              <Link
                href={`/${lang}/u/${row.userId}`}
                className="flex-1 truncate font-medium hover:text-indigo"
              >
                {row.name}
              </Link>
              <span className="whitespace-nowrap text-[13px] text-ink-soft">
                {fill(t.home.verses, { n: fmt(row.verses) })}
              </span>
            </li>
          ))
        )}
      </ol>
      {user && data && (
        <p className="mt-3 border-t border-rule pt-3 text-[13px] text-ink-soft">
          {data.me
            ? fill(t.home.myRank, {
                rank: data.me.rank,
                n: fmt(data.me.verses),
              })
            : t.home.myRankNone}
        </p>
      )}
    </Box>
  );
}

function PopularChapters({ stats }: { stats: CommunityStats | null }) {
  const { lang, t } = useI18n();
  return (
    <Box title={t.home.popular}>
      {stats && stats.popularChapters.length > 0 ? (
        <ul className="space-y-2.5">
          {stats.popularChapters.slice(0, 5).map((item) => (
            <li
              key={`${item.versionCode}-${item.book}-${item.chapter}`}
              className="flex items-center justify-between gap-3 text-[14px]"
            >
              <Link
                href={`/${lang}/write/${item.versionCode}/${item.book}/${item.chapter}`}
                className="truncate font-medium hover:text-indigo"
              >
                {bookName(item.book, lang)}{" "}
                {fill(t.home.chapterSuffix, { n: item.chapter })}
                <span className="ml-1.5 text-[12px] font-normal text-ink-soft">
                  {item.versionCode === "NKRV" ? "개역개정" : item.versionCode}
                </span>
              </Link>
              <span className="whitespace-nowrap text-[13px] text-ink-soft">
                {fill(t.home.people, { n: item.writers })}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-[14px] text-ink-soft">{t.home.popularEmpty}</p>
      )}
    </Box>
  );
}

/**
 * 홈 — 위: 배너 | 내 카드(또는 시작 안내)
 *       아래: 오늘의 말씀 · 피드 새 글 | 오늘 통계 · 랭킹 · 많이 쓰는 장
 * 모바일은 배너 → 내 카드 → 말씀 → 통계 → 피드 → 랭킹 → 많이 쓰는 장 순서
 */
export function HomeView() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [stats, setStats] = useState<CommunityStats | null>(null);

  useEffect(() => {
    publicApi<CommunityStats>("GET", "/community/stats")
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  useEffect(() => {
    if (!user) return;
    api<Summary>("GET", "/progress/summary")
      .then(setSummary)
      .catch(() => setSummary(null));
  }, [user]);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-14 pt-5 sm:px-6 sm:pt-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <HomeBanner />
        <MeCard summary={summary} />
      </div>

      <div className="mt-6 grid gap-6 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="space-y-6 lg:space-y-12">
          <DailyVerse />
          <div className="lg:hidden">
            <TodayStats stats={stats} />
          </div>
          {/* 피드는 당분간 숨기고 그 자리에 최근 QT */}
          <div className="pt-6 lg:pt-0">
            <QtPreview />
          </div>
        </div>
        <aside className="space-y-6 pt-6 lg:pt-0">
          <div className="hidden lg:block">
            <TodayStats stats={stats} />
          </div>
          <Rankings />
          <PopularChapters stats={stats} />
        </aside>
      </div>
    </div>
  );
}
