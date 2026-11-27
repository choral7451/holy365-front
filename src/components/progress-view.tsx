'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { useRequireAuth } from '@/lib/use-require-auth';
import { useVersions } from '@/lib/use-versions';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { VersionSwitch } from '@/components/version-switch';
import type { BookProgress, Summary } from '@/lib/types';

interface Day {
  day: string;
  verses: number;
}

const WEEKS = 26;

function mapCellClass(passes: number, inPass: number): string {
  if (passes >= 3) return 'bg-indigo';
  if (passes === 2) return 'bg-indigo/70';
  if (passes === 1) return 'bg-indigo/45';
  if (inPass > 0) return 'bg-indigo/15 ring-1 ring-inset ring-indigo/50';
  return 'bg-rule';
}

function kstToday(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

/** 최근 26주 — 열이 한 주(일~토), 칸이 하루 */
function Calendar({ days, label }: { days: Day[]; label: (day: string, verses: number) => string }) {
  const byDay = new Map(days.map(d => [d.day, d.verses]));
  const today = kstToday();
  const todayDow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const start = addDays(today, -(WEEKS - 1) * 7 - todayDow);
  const max = Math.max(1, ...days.map(d => d.verses));

  return (
    <div className="overflow-x-auto">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
        {Array.from({ length: WEEKS * 7 }, (_, i) => {
          const day = addDays(start, i);
          if (day > today) return <span key={day} className="size-3" />;
          const verses = byDay.get(day) ?? 0;
          const level = verses === 0 ? 0 : Math.ceil((verses / max) * 4);
          const cls = ['bg-rule', 'bg-indigo/30', 'bg-indigo/55', 'bg-indigo/80', 'bg-indigo'][level];
          return <span key={day} title={label(day, verses)} className={`size-3 rounded-[3px] ${cls}`} />;
        })}
      </div>
    </div>
  );
}

export function ProgressView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user } = useRequireAuth();
  const { versions, selected, select } = useVersions(lang);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [books, setBooks] = useState<BookProgress[] | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!user) return;
    api<Summary>('GET', '/progress/summary').then(setSummary).catch(setError);
    api<{ days: Day[] }>('GET', `/progress/daily?days=${WEEKS * 7}`).then(r => setDays(r.days)).catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!user || !selected) return;
    api<{ books: BookProgress[] }>('GET', `/progress/books?version=${selected}`).then(r => setBooks(r.books)).catch(() => setBooks(null));
  }, [user, selected]);

  const version = summary?.versions.find(v => v.code === selected);
  const percent = version && version.totalVerses ? Math.floor((version.currentRoundVerses / version.totalVerses) * 1000) / 10 : 0;
  const started = useMemo(() => books?.filter(b => b.doneForRound > 0 || b.passes > 0) ?? [], [books]);

  if (error) return <p className="mx-auto max-w-4xl px-4 py-16 text-seal">{errorText(error)}</p>;
  if (!user || !summary) return <div className="mx-auto mt-10 h-72 max-w-4xl animate-pulse rounded-2xl bg-sheet px-4" />;

  const hours = Math.floor(summary.totals.seconds / 3600);
  const minutes = Math.floor((summary.totals.seconds % 3600) / 60);
  const fmt = (n: number) => n.toLocaleString(lang === 'zh' ? 'zh-CN' : 'ko-KR');

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-3xl font-bold">{t.progress.title}</h1>
        {versions && <VersionSwitch versions={versions} selected={selected} onSelect={select} label={t.bible.version} />}
      </div>

      {summary.totals.verses === 0 && (
        <div className="mt-8 rounded-xl border border-rule bg-sheet p-6">
          <p>{t.progress.empty}</p>
          <Link href={`/${lang}/write/${selected ?? 'NKRV'}/1/1`} className="mt-4 inline-block rounded-full bg-indigo px-5 py-2.5 font-medium text-sheet">
            {t.home.start}
          </Link>
        </div>
      )}

      {version && (
        <section className="mt-8 grid gap-8 border-b border-rule pb-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="font-serif text-[2.6rem] font-bold leading-tight">
              {version.completedRounds > 0 ? fill(t.progress.rounds, { n: version.completedRounds }) : t.progress.roundsZero}
            </p>
            <p className="mt-3 text-lg text-ink-soft">{fill(t.progress.roundProgress, { round: version.completedRounds + 1, percent })}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-rule" aria-hidden>
              <div className="h-full rounded-full bg-indigo" style={{ width: `${percent}%` }} />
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
                <dt className="font-serif text-xl font-bold">{main}</dt>
                <dd className="text-sm text-ink-soft">{sub}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {books && (
        <section className="mt-10">
          <h2 className="font-serif text-xl font-bold">{t.progress.map}</h2>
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

      <section className="mt-12">
        <h2 className="font-serif text-xl font-bold">{t.progress.calendar}</h2>
        <div className="mt-4">
          <Calendar days={days} label={(day, verses) => `${day}: ${fill(t.progress.today, { n: verses }).replace(/^\S+\s/, '')}`} />
        </div>
      </section>

      {started.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-xl font-bold">{t.progress.books}</h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {started.map(book => (
              <li key={book.book} className="flex items-center gap-4 py-3">
                <span className="w-32 shrink-0 font-serif">{bookName(book.book, lang)}</span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-rule" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-full bg-indigo" style={{ width: `${(book.doneForRound / book.verseCount) * 100}%` }} />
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
