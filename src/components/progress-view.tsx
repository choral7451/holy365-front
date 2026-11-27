'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { useRequireAuth } from '@/lib/use-require-auth';
import { FollowButton } from '@/components/follow-button';
import { Avatar } from '@/components/user-row';
import { defaultVersionCode, useVersions } from '@/lib/use-versions';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { VersionSwitch } from '@/components/version-switch';
import { BookGrid } from '@/components/book-grid';
import { PostList } from '@/components/feed-view';
import { CALENDAR_WEEKS, ContributionCalendar, type CalendarDay } from '@/components/contribution-calendar';
import type { Profile } from '@/lib/types';



function ProfileTabs({ tab, onChange }: { tab: 'progress' | 'posts'; onChange: (tab: 'progress' | 'posts') => void }) {
  const { t } = useI18n();
  return (
    <div role="tablist" className="mt-2 flex border-b border-rule">
      {(['progress', 'posts'] as const).map(key => (
        <button
          key={key}
          role="tab"
          aria-selected={tab === key}
          onClick={() => onChange(key)}
          className={`-mb-px border-b-2 px-4 py-3 text-[15px] ${tab === key ? 'border-ink font-semibold text-ink' : 'border-transparent text-ink-soft'}`}
        >
          {key === 'progress' ? t.social.progressTitle : t.feed.posts}
        </button>
      ))}
    </div>
  );
}

/** 내 필사(/me) — 로그인 필수 */
export function ProgressView() {
  const { user } = useRequireAuth();
  if (!user) return <div className="mx-auto mt-10 h-72 max-w-5xl animate-pulse rounded-2xl bg-sheet px-4 sm:px-6" />;
  return <ProfileProgress userId={user.id} />;
}

/** 프로필 + 진행 상황 — 내 필사와 다른 사람 프로필(/u/[id])이 같은 화면을 쓴다 */
export function ProfileProgress({ userId }: { userId: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const { versions, selected, select } = useVersions(lang);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<'progress' | 'posts'>('progress');
  const [yearBooks, setYearBooks] = useState<{ year: number; totalVerses: number; done: number; books: { book: number; chapterCount: number; verseCount: number; done: number }[] } | null>(null);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (loading) return;
    api<Profile>('GET', `/users/${userId}/profile`)
      .then(next => {
        setProfile(next);
        if (next.visible) {
          api<{ days: CalendarDay[] }>('GET', `/users/${userId}/progress/daily?days=${CALENDAR_WEEKS * 7}`)
            .then(r => setDays(r.days))
            .catch(() => undefined);
        }
      })
      .catch(setError);
  }, [userId, loading, user]);

  useEffect(() => {
    if (!profile?.visible || !selected) return;
    api<typeof yearBooks>('GET', `/users/${userId}/progress/year-books?version=${selected}`).then(setYearBooks).catch(() => setYearBooks(null));
  }, [profile?.visible, userId, selected]);

  const summary = profile?.summary ?? null;

  const version = summary?.versions.find(v => v.code === selected);
  const percent = version && version.totalVerses ? Math.floor((version.currentRoundVerses / version.totalVerses) * 1000) / 10 : 0;

  if (error) return <p className="mx-auto max-w-5xl px-4 sm:px-6 py-16 text-seal">{errorText(error)}</p>;
  if (!profile) return <div className="mx-auto mt-10 h-72 max-w-5xl animate-pulse rounded-2xl bg-sheet px-4 sm:px-6" />;

  const header = (
    <section className="flex flex-wrap items-center gap-4 pb-5">
      <Avatar name={profile.user.name} url={profile.user.iconImageUrl} size={64} />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[26px] font-bold tracking-tight">{profile.user.name}</h1>
        {profile.user.church ? (
          <Link href={`/${lang}/church/${profile.user.church.id}`} className="text-[15px] text-indigo hover:underline">
            {profile.user.church.name}
          </Link>
        ) : (
          profile.isMe && (
            <Link href={`/${lang}/settings`} className="text-[15px] text-ink-soft hover:text-indigo">
              {t.social.addChurch}
            </Link>
          )
        )}
        <p className="mt-1 text-sm text-ink-soft">
          {fill(t.social.followers, { n: profile.follow.followers })} · {fill(t.social.followingCount, { n: profile.follow.following })}
          {profile.follow.followsMe && !profile.isMe ? ` · ${t.social.followsYou}` : ''}
        </p>
      </div>
      {profile.isMe ? (
        <div className="flex basis-full gap-2 sm:basis-auto">
          <Link href={`/${lang}/settings`} className="rounded-lg bg-surface px-4 py-2 text-sm font-semibold">
            {t.nav.settings}
          </Link>
          <button onClick={() => signOut().then(() => router.push(`/${lang}`))} className="rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-sheet">
            {t.nav.logout}
          </button>
        </div>
      ) : (
        <FollowButton
          userId={userId}
          initial={profile.follow.isFollowing}
          onChange={following => setProfile({ ...profile, follow: { ...profile.follow, isFollowing: following, followers: profile.follow.followers + (following ? 1 : -1) } })}
        />
      )}
    </section>
  );

  if (!profile.visible || !summary) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        {header}
        <ProfileTabs tab={tab} onChange={setTab} />
        {tab === 'posts' ? (
          <div className="mx-auto mt-6 max-w-xl">
            <PostList scope={`user:${userId}`} empty={<p className="rounded-xl bg-sheet px-5 py-10 text-center text-[15px] text-ink-soft">{t.feed.noPosts}</p>} />
          </div>
        ) : (
          <p className="py-16 text-center text-ink-soft">{t.social.privateProfile}</p>
        )}
      </div>
    );
  }

  const fmt = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR');

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {header}
      <ProfileTabs tab={tab} onChange={setTab} />
      {tab === 'posts' ? (
        <div className="mx-auto mt-6 max-w-xl">
          <PostList scope={`user:${userId}`} empty={<p className="rounded-xl bg-sheet px-5 py-10 text-center text-[15px] text-ink-soft">{t.feed.noPosts}</p>} />
        </div>
      ) : (
      <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{profile.isMe ? t.progress.title : t.social.progressTitle}</h2>
        {versions && <VersionSwitch versions={versions} selected={selected} onSelect={select} label={t.bible.version} />}
      </div>

      {summary.totals.verses === 0 && profile.isMe && (
        <div className="mt-8 rounded-xl border border-rule p-6">
          <p>{t.progress.empty}</p>
          <Link href={`/${lang}/write/${selected ?? defaultVersionCode(lang)}/1/1`} className="mt-4 inline-block rounded-lg bg-indigo px-5 py-2.5 font-semibold text-white">
            {t.home.start}
          </Link>
        </div>
      )}

      {version && (
        <section className="mt-6">
          <p className="text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[32px]">
            {version.completedRounds > 0 ? fill(t.progress.rounds, { n: version.completedRounds }) : t.progress.roundsZero}
          </p>
          <div className="mt-4 flex items-baseline justify-between text-sm text-ink-soft">
            <span>{fill(t.progress.roundProgress, { round: version.completedRounds + 1, percent })}</span>
            <span>{fill(t.progress.versesOf, { done: fmt(version.currentRoundVerses), total: fmt(version.totalVerses) })}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div className="h-full rounded-full bg-indigo" style={{ width: `${Math.max(percent, version.currentRoundVerses ? 0.5 : 0)}%` }} />
          </div>
          {version.last && profile.isMe && (
            <Link href={`/${lang}/write/${version.code}/${version.last.book}/${version.last.chapter}`} className="mt-4 inline-block text-[15px] font-semibold text-indigo">
              {fill(t.progress.last, { book: bookName(version.last.book, lang), chapter: version.last.chapter, verse: version.last.verse })} ›
            </Link>
          )}

          <dl className="mt-6 grid grid-cols-3 divide-x divide-rule rounded-xl bg-sheet py-4 text-center">
            {[
              [fill(t.progress.streakShort, { n: summary.streak.current }), t.progress.streakLabel],
              [fmt(summary.today.verses), t.progress.todayLabel],
              [fmt(summary.totals.verses), t.progress.totalLabel],
            ].map(([value, label]) => (
              <div key={label} className="px-2">
                <dt className="sr-only">{label}</dt>
                <dd className="text-[20px] font-bold tracking-tight">{value}</dd>
                <dd className="mt-0.5 text-xs text-ink-soft">{label}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-lg font-bold">{t.progress.calendar}</h2>
        <div className="mt-2">
          <ContributionCalendar days={days} />
        </div>
      </section>

      {yearBooks && (
        <section className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">{t.progress.map}</h2>
            <span className="text-sm text-ink-soft">{fill(t.progress.yearSummaryBooks, { done: fmt(yearBooks.done), total: fmt(yearBooks.totalVerses) })}</span>
          </div>
          <p className="mb-4 mt-1 text-sm text-ink-soft">{t.progress.mapHint}</p>
          <BookGrid
            compact
            doneLabel={t.progress.yearDone}
            books={yearBooks.books.map(book => ({ book: book.book, chapterCount: book.chapterCount, ratio: book.done / book.verseCount, passes: book.done >= book.verseCount ? 1 : 0 }))}
          />
        </section>
      )}
      </>
      )}
    </div>
  );
}
