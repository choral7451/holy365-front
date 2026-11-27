'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { useRequireAuth } from '@/lib/use-require-auth';
import { FollowButton } from '@/components/follow-button';
import { Avatar } from '@/components/user-row';
import { useVersions } from '@/lib/use-versions';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { VersionSwitch } from '@/components/version-switch';
import { CALENDAR_WEEKS, ContributionCalendar, type CalendarDay } from '@/components/contribution-calendar';
import type { BookProgress, Profile } from '@/lib/types';


function mapCellClass(passes: number, inPass: number): string {
  if (passes >= 3) return 'bg-indigo';
  if (passes === 2) return 'bg-indigo/70';
  if (passes === 1) return 'bg-indigo/40';
  if (inPass > 0) return 'bg-indigo/15 ring-1 ring-inset ring-indigo/50';
  return 'bg-surface';
}

/** 내 필사(/me) — 로그인 필수 */
export function ProgressView() {
  const { user } = useRequireAuth();
  if (!user) return <div className="mx-auto mt-10 h-72 max-w-4xl animate-pulse rounded-2xl bg-sheet px-4" />;
  return <ProfileProgress userId={user.id} />;
}

/** 프로필 + 진행 상황 — 내 필사와 다른 사람 프로필(/u/[id])이 같은 화면을 쓴다 */
export function ProfileProgress({ userId }: { userId: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading } = useAuth();
  const { versions, selected, select } = useVersions(lang);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [books, setBooks] = useState<BookProgress[] | null>(null);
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
    api<{ books: BookProgress[] }>('GET', `/users/${userId}/progress/books?version=${selected}`).then(r => setBooks(r.books)).catch(() => setBooks(null));
  }, [profile?.visible, userId, selected]);

  const summary = profile?.summary ?? null;

  const version = summary?.versions.find(v => v.code === selected);
  const percent = version && version.totalVerses ? Math.floor((version.currentRoundVerses / version.totalVerses) * 1000) / 10 : 0;
  const started = useMemo(() => books?.filter(b => b.doneForRound > 0 || b.passes > 0) ?? [], [books]);

  if (error) return <p className="mx-auto max-w-4xl px-4 py-16 text-seal">{errorText(error)}</p>;
  if (!profile) return <div className="mx-auto mt-10 h-72 max-w-4xl animate-pulse rounded-2xl bg-sheet px-4" />;

  const header = (
    <section className="flex flex-wrap items-center gap-4 border-b border-rule pb-7">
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
        <Link href={`/${lang}/settings`} className="rounded-lg bg-surface px-4 py-2 text-sm font-semibold">
          {t.nav.settings}
        </Link>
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
      <div className="mx-auto max-w-4xl px-4 py-10">
        {header}
        <p className="py-16 text-center text-ink-soft">{t.social.privateProfile}</p>
      </div>
    );
  }

  const hours = Math.floor(summary.totals.seconds / 3600);
  const minutes = Math.floor((summary.totals.seconds % 3600) / 60);
  const fmt = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR');

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {header}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-bold">{profile.isMe ? t.progress.title : t.social.progressTitle}</h2>
        {versions && <VersionSwitch versions={versions} selected={selected} onSelect={select} label={t.bible.version} />}
      </div>

      {summary.totals.verses === 0 && profile.isMe && (
        <div className="mt-8 rounded-xl border border-rule p-6">
          <p>{t.progress.empty}</p>
          <Link href={`/${lang}/write/${selected ?? 'NKRV'}/1/1`} className="mt-4 inline-block rounded-lg bg-indigo px-5 py-2.5 font-semibold text-white">
            {t.home.start}
          </Link>
        </div>
      )}

      {version && (
        <section className="mt-8 grid gap-8 border-b border-rule pb-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-[34px] font-bold leading-tight tracking-[-0.03em]">
              {version.completedRounds > 0 ? fill(t.progress.rounds, { n: version.completedRounds }) : t.progress.roundsZero}
            </p>
            <p className="mt-3 text-lg text-ink-soft">{fill(t.progress.roundProgress, { round: version.completedRounds + 1, percent })}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface" aria-hidden>
              <div className="h-full rounded-lg bg-indigo" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-sm text-ink-soft">{fill(t.progress.versesOf, { done: fmt(version.currentRoundVerses), total: fmt(version.totalVerses) })}</p>
            {version.last && (
              <Link href={`/${lang}/write/${version.code}/${version.last.book}/${version.last.chapter}`} className="mt-5 inline-block text-[15px] font-medium text-indigo underline-offset-4 hover:underline">
                {fill(t.progress.last, { book: bookName(version.last.book, lang), chapter: version.last.chapter, verse: version.last.verse })}
              </Link>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 self-start">
            {[
              [fill(t.progress.streak, { n: summary.streak.current }), fill(t.progress.longest, { n: summary.streak.longest })],
              [fill(t.progress.today, { n: summary.today.verses }), fill(t.progress.totalVerses, { n: fmt(summary.totals.verses) })],
              [fill(t.progress.totalTime, { h: hours, m: minutes }), fill(t.progress.totalChars, { n: fmt(summary.totals.chars) })],
            ].map(([main, sub]) => (
              <div key={main} className="col-span-2 flex items-baseline justify-between border-b border-rule pb-3 sm:col-span-1 sm:block sm:border-0 sm:pb-0">
                <dt className="text-xl font-bold">{main}</dt>
                <dd className="text-sm text-ink-soft">{sub}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-bold">{t.progress.calendar}</h2>
        <div className="mt-2">
          <ContributionCalendar days={days} />
        </div>
      </section>

      {books && (
        <section className="mt-12">
          <h2 className="text-xl font-bold">{t.progress.map}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t.progress.mapHint}</p>
          <div className="mt-4 space-y-1.5">
            {books.map(book => (
              <div key={book.book} className="flex items-start gap-3">
                <span className="w-24 shrink-0 truncate pt-px text-xs text-ink-soft sm:w-28">{bookName(book.book, lang)}</span>
                <div className="flex flex-1 flex-wrap gap-[3px]">
                  {book.chapters.map(c => (
                    <Link
                      key={c.chapter}
                      href={`/${lang}/write/${selected}/${book.book}/${c.chapter}`}
                      title={`${bookName(book.book, lang)} ${c.chapter}${c.passes ? ` (${fill(t.write.count, { n: c.passes })})` : ''}`}
                      aria-label={`${bookName(book.book, lang)} ${c.chapter}`}
                      className={`size-3.5 rounded-[3px] hover:ring-2 hover:ring-indigo ${mapCellClass(c.passes, c.inPass)}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}


      {started.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold">{t.progress.books}</h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {started.map(book => (
              <li key={book.book} className="flex items-center gap-4 py-3">
                <span className="w-32 shrink-0 ">{bookName(book.book, lang)}</span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surface" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-lg bg-indigo" style={{ width: `${(book.doneForRound / book.verseCount) * 100}%` }} />
                </span>
                <span className="w-36 shrink-0 text-right text-sm text-ink-soft">
                  {fill(t.progress.completedChapters, { done: book.completedChapters, total: book.chapters.length })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
