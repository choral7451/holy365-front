'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, publicApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { bookName, OLD_TESTAMENT_BOOKS } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { useVersions } from '@/lib/use-versions';
import { VersionSwitch } from '@/components/version-switch';
import { BookGrid, type BookTile } from '@/components/book-grid';
import { BibleSearch } from '@/components/bible-search';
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
  return 'bg-sheet text-ink';
}

/** 권을 누르면 뜨는 장 선택 창 — 모바일은 아래에서, PC 는 가운데 */
function ChapterSheet({ book, row, progress, version, onClose }: { book: number; row: BookRow; progress?: BookProgress; version: string; onClose: () => void }) {
  const { lang, t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={bookName(book, lang)}
        onClick={event => event.stopPropagation()}
        className="max-h-[80dvh] w-full overflow-y-auto rounded-t-2xl bg-paper p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{bookName(book, lang)}</h2>
          <button ref={closeRef} onClick={onClose} className="rounded-lg px-2 py-1 text-ink-soft hover:bg-sheet" aria-label="Close">
            ✕
          </button>
        </div>
        <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
          {row.verseCounts.map((_, index) => {
            const chapter = index + 1;
            const cp = progress?.chapters.find(c => c.chapter === chapter);
            return (
              <Link
                key={chapter}
                href={`/${lang}/write/${version}/${book}/${chapter}`}
                title={cp?.passes ? fill(t.write.count, { n: cp.passes }) : undefined}
                className={`flex h-11 items-center justify-center rounded-lg text-sm hover:ring-2 hover:ring-indigo ${chapterCellClass(cp?.passes ?? 0, cp?.inPass ?? 0)}`}
              >
                {chapter}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BibleView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading } = useAuth();
  const { versions, selected, select, error } = useVersions(lang);
  const [books, setBooks] = useState<BookRow[] | null>(null);
  const [progress, setProgress] = useState<BookProgress[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const closeSheet = useCallback(() => setOpen(null), []);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!selected) return;
    publicApi<{ books: BookRow[] }>('GET', `/bible/versions/${selected}/books`)
      .then(r => setBooks(r.books))
      .catch(() => setBooks([]));
  }, [selected]);

  useEffect(() => {
    if (!selected || !user) return;
    api<{ books: BookProgress[] }>('GET', `/progress/books?version=${selected}`)
      .then(r => setProgress(r.books))
      .catch(() => setProgress(null));
    api<Summary>('GET', '/progress/summary').then(setSummary).catch(() => setSummary(null));
  }, [selected, user]);

  if (error) return <p className="mx-auto max-w-5xl px-4 sm:px-6 py-16 text-seal">{errorText(error)}</p>;
  if (versions && versions.length === 0) return <p className="mx-auto max-w-5xl px-4 sm:px-6 py-16 text-ink-soft">{t.bible.noVersions}</p>;

  const last = summary?.versions.find(v => v.code === selected)?.last;
  const progressOf = (book: number) => (user ? progress?.find(item => item.book === book) : undefined);
  const tiles = (rows: BookRow[]): BookTile[] =>
    rows.map(row => {
      const p = progressOf(row.book);
      const total = row.verseCounts.reduce((a, b) => a + b, 0);
      return { book: row.book, chapterCount: row.verseCounts.length, ratio: p ? p.doneForRound / total : 0, passes: p?.passes ?? 0 };
    });
  const openRow = books?.find(row => row.book === open);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold tracking-tight">{t.bible.title}</h1>
        {versions && <VersionSwitch versions={versions} selected={selected} onSelect={select} label={t.bible.version} />}
      </div>

      {!loading && !user && (
        <p className="mt-4 text-[15px] text-ink-soft">
          <Link href={`/${lang}/login?next=/${lang}/bible`} className="font-semibold text-indigo">
            {t.nav.login}
          </Link>{' '}
          {t.bible.loginToTrack}
        </p>
      )}

      {selected && (
        <div className="mt-6">
          <BibleSearch version={selected} onActiveChange={setSearching} onSwitchVersion={code => versions?.some(v => v.code === code) && select(code)} />
        </div>
      )}
      {!searching && user && last && (
        <Link href={`/${lang}/write/${selected}/${last.book}/${last.chapter}`} className="mt-4 flex items-center justify-between rounded-xl bg-indigo px-5 py-4 text-white hover:brightness-95">
          <span className="font-semibold">{fill(t.bible.resume, { book: bookName(last.book, lang), chapter: last.chapter })}</span>
          <span aria-hidden>›</span>
        </Link>
      )}

      {searching ? null : books ? (
        <>
          <h2 className="mb-3 mt-10 text-sm font-semibold text-ink-soft">{t.bible.oldTestament}</h2>
          <BookGrid books={tiles(books.filter(b => b.book <= OLD_TESTAMENT_BOOKS))} onSelect={setOpen} />
          {books.some(b => b.book > OLD_TESTAMENT_BOOKS) && (
            <>
              <h2 className="mb-3 mt-10 text-sm font-semibold text-ink-soft">{t.bible.newTestament}</h2>
              <BookGrid books={tiles(books.filter(b => b.book > OLD_TESTAMENT_BOOKS))} onSelect={setOpen} />
            </>
          )}
        </>
      ) : (
        <div className="mt-10 h-64 animate-pulse rounded-xl bg-sheet" />
      )}

      {open !== null && openRow && selected && <ChapterSheet book={open} row={openRow} progress={progressOf(open)} version={selected} onClose={closeSheet} />}
    </div>
  );
}
