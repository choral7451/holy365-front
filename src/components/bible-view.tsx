'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, publicApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { bookName, OLD_TESTAMENT_BOOKS } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { useVersions } from '@/lib/use-versions';
import { VersionSwitch } from '@/components/version-switch';
import type { BookProgress, Summary } from '@/lib/types';

interface BookRow {
  book: number;
  verseCounts: number[];
}

/** 장 칸의 색 — 완주 횟수가 많을수록 진하게, 쓰는 중이면 테두리만 */
export function chapterCellClass(passes: number, inPass: number): string {
  if (passes >= 3) return 'bg-indigo text-white font-semibold';
  if (passes === 2) return 'bg-indigo/75 text-white font-semibold';
  if (passes === 1) return 'bg-indigo-soft text-indigo font-semibold';
  if (inPass > 0) return 'bg-paper text-indigo ring-1 ring-inset ring-indigo';
  return 'bg-surface text-ink';
}

export function BibleView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading } = useAuth();
  const { versions, selected, select, error } = useVersions(lang);
  const [books, setBooks] = useState<BookRow[] | null>(null);
  const [progress, setProgress] = useState<{ completedRounds: number; books: BookProgress[] } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (!selected) return;
    setBooks(null);
    publicApi<{ books: BookRow[] }>('GET', `/bible/versions/${selected}/books`).then(r => setBooks(r.books)).catch(() => setBooks([]));
  }, [selected]);

  useEffect(() => {
    if (!selected || !user) return setProgress(null);
    api<{ completedRounds: number; books: BookProgress[] }>('GET', `/progress/books?version=${selected}`).then(setProgress).catch(() => setProgress(null));
    api<Summary>('GET', '/progress/summary').then(setSummary).catch(() => setSummary(null));
  }, [selected, user]);

  if (error) return <p className="mx-auto max-w-5xl px-4 py-16 text-seal">{errorText(error)}</p>;
  if (versions && versions.length === 0) return <p className="mx-auto max-w-5xl px-4 py-16 text-ink-soft">{t.bible.noVersions}</p>;

  const version = versions?.find(v => v.code === selected);
  const versionSummary = summary?.versions.find(v => v.code === selected);
  const last = versionSummary?.last;
  const progressOf = (book: number) => progress?.books.find(item => item.book === book);

  const section = (title: string, rows: BookRow[]) => (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-3 divide-y divide-rule border-y border-rule">
        {rows.map(row => {
          const p = progressOf(row.book);
          const total = row.verseCounts.reduce((a, b) => a + b, 0);
          const ratio = p ? p.doneForRound / total : 0;
          const isOpen = open === row.book;
          return (
            <li key={row.book}>
              <button onClick={() => setOpen(isOpen ? null : row.book)} aria-expanded={isOpen} className="flex w-full items-center gap-4 py-3.5 text-left hover:bg-sheet">
                <span className="w-32 shrink-0 text-[16px] font-medium sm:w-40">{bookName(row.book, lang)}</span>
                <span className="hidden w-14 shrink-0 text-sm text-ink-soft sm:block">{fill(t.bible.chapters, { n: row.verseCounts.length })}</span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surface" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-lg bg-indigo" style={{ width: `${Math.round(ratio * 100)}%` }} />
                </span>
                <span className="w-20 shrink-0 text-right text-sm text-ink-soft">{p && p.passes > 0 ? fill(t.bible.passes, { n: p.passes }) : ratio > 0 ? `${Math.floor(ratio * 100)}%` : ''}</span>
              </button>
              {isOpen && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5 pb-5 pt-1">
                  {row.verseCounts.map((_, index) => {
                    const chapter = index + 1;
                    const cp = p?.chapters.find(c => c.chapter === chapter);
                    return (
                      <Link
                        key={chapter}
                        href={`/${lang}/write/${selected}/${row.book}/${chapter}`}
                        title={cp?.passes ? fill(t.write.count, { n: cp.passes }) : undefined}
                        className={`flex h-11 items-center justify-center rounded-lg text-sm hover:ring-2 hover:ring-indigo ${chapterCellClass(cp?.passes ?? 0, cp?.inPass ?? 0)}`}
                      >
                        {chapter}
                      </Link>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold">{t.bible.title}</h1>
        {versions && <VersionSwitch versions={versions} selected={selected} onSelect={select} label={t.bible.version} />}
      </div>

      {user && last && (
        <Link href={`/${lang}/write/${selected}/${last.book}/${last.chapter}`} className="mt-6 flex items-center justify-between rounded-xl bg-indigo-soft px-5 py-4 text-indigo hover:brightness-95">
          <span className="font-medium">{fill(t.bible.resume, { book: bookName(last.book, lang), chapter: last.chapter })}</span>
          {versionSummary && (
            <span className="text-sm opacity-80">
              {fill(t.bible.progressRound, {
                round: versionSummary.completedRounds + 1,
                percent: Math.floor((versionSummary.currentRoundVerses / versionSummary.totalVerses) * 100),
              })}
            </span>
          )}
        </Link>
      )}
      {!loading && !user && (
        <p className="mt-6 text-ink-soft">
          <Link href={`/${lang}/login?next=/${lang}/bible`} className="font-medium text-indigo underline-offset-4 hover:underline">
            {t.nav.login}
          </Link>{' '}
          {t.bible.loginToTrack}
        </p>
      )}

      {books ? (
        <>
          {section(t.bible.oldTestament, books.filter(b => b.book <= OLD_TESTAMENT_BOOKS))}
          {books.some(b => b.book > OLD_TESTAMENT_BOOKS) && section(t.bible.newTestament, books.filter(b => b.book > OLD_TESTAMENT_BOOKS))}
        </>
      ) : (
        <div className="mt-10 h-64 animate-pulse rounded-xl bg-sheet" />
      )}

      {version && <p className="mt-10 text-xs text-ink-soft">{version.copyright}</p>}
    </div>
  );
}
