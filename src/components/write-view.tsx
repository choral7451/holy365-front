'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, publicApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { BOOK_CHAPTERS, bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { rememberVersion } from '@/lib/use-versions';
import { TypingBox } from '@/components/typing-box';
import { Seal } from '@/components/seal';
import type { ChapterState } from '@/lib/types';

interface Verse {
  verse: number;
  text: string;
}

function neighbour(book: number, chapter: number, step: 1 | -1): { book: number; chapter: number } | null {
  if (step === 1) {
    if (chapter < BOOK_CHAPTERS[book - 1]) return { book, chapter: chapter + 1 };
    return book < 66 ? { book: book + 1, chapter: 1 } : null;
  }
  if (chapter > 1) return { book, chapter: chapter - 1 };
  return book > 1 ? { book: book - 1, chapter: BOOK_CHAPTERS[book - 2] } : null;
}

export function WriteView({ version, book, chapter }: { version: string; book: number; chapter: number }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading } = useAuth();
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [state, setState] = useState<ChapterState | null>(null);
  /** 사용자가 고른 절 — null 이면 자동(이번 회차에서 안 쓴 첫 절), 'none' 이면 입력칸 없음 */
  const startVerse = Number(useSearchParams().get('v')) || null;
  const [picked, setPicked] = useState<number | 'none' | null>(startVerse);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<number | null>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    rememberVersion(version);
    publicApi<{ verses: Verse[] }>('GET', `/bible/versions/${version}/books/${book}/chapters/${chapter}`)
      .then(r => setVerses(r.verses))
      .catch(setLoadError);
  }, [version, book, chapter]);

  useEffect(() => {
    if (!user) return;
    api<ChapterState>('GET', `/transcriptions/chapter?version=${version}&book=${book}&chapter=${chapter}`)
      .then(setState)
      .catch(() => setState(null));
  }, [user, version, book, chapter]);

  const countOf = useMemo(() => new Map(state?.counts.map(c => [c.verse, c.count]) ?? []), [state]);
  const passes = state?.passes ?? 0;
  const isDone = (verse: number) => (countOf.get(verse) ?? 0) > passes;

  // 처음 열 때는 이번 회차에서 아직 안 쓴 첫 절부터
  const firstOpen = !verses || (user && !state) ? null : (verses.find(v => !isDone(v.verse))?.verse ?? verses[0]?.verse ?? null);
  // 검색 결과 등으로 받은 절이 이 번역본에 없으면(개역개정의 합쳐진 절 등) 자동 선택으로
  const pickedExists = typeof picked !== 'number' || !verses || verses.some(v => v.verse === picked);
  const current = picked === 'none' ? null : ((pickedExists ? picked : null) ?? firstOpen);
  const setCurrent = (verse: number | null) => setPicked(verse ?? 'none');

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [current]);

  const submit = async (verse: number, typed: string, seconds: number) => {
    if (!verses) return;
    setSaveError(null);
    try {
      const result = await api<{ counted: boolean; chapter: ChapterState }>('POST', '/transcriptions/verses', { versionCode: version, book, chapter, verse, typed, seconds });
      const next = result.chapter;
      setState(next);
      if (next.passes > passes) {
        setCompleted(next.passes);
        setCurrent(null);
        window.scrollTo({ top: 0 });
        return;
      }
      const doneNow = new Set(next.counts.filter(c => c.count > next.passes).map(c => c.verse));
      const after = verses.find(v => v.verse > verse && !doneNow.has(v.verse)) ?? verses.find(v => !doneNow.has(v.verse));
      setCurrent(after?.verse ?? null);
    } catch (e) {
      setSaveError(`${errorText(e)} ${t.write.saveFailed}`);
      // 같은 절을 다시 입력할 수 있게 입력칸을 새로 만든다
      setCurrent(null);
      setTimeout(() => setCurrent(verse), 0);
    }
  };

  const title = fill(t.bible.chapterOf, { book: bookName(book, lang), chapter });
  const prev = neighbour(book, chapter, -1);
  const next = neighbour(book, chapter, 1);
  const href = (target: { book: number; chapter: number }) => `/${lang}/write/${version}/${target.book}/${target.chapter}`;

  if (loadError) return <p className="mx-auto max-w-2xl px-4 py-16 text-seal">{errorText(loadError)}</p>;

  const doneCount = verses ? verses.filter(v => isDone(v.verse)).length : 0;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-8">
      <div className="sticky top-16 z-10 -mx-4 border-b border-rule bg-paper px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold">
            <Link href={`/${lang}/bible`} className="hover:text-indigo">
              {title}
            </Link>
            <span className="ml-2 align-middle text-sm font-normal text-ink-soft">{version}</span>
          </h1>
          {verses && user && <span className="shrink-0 text-sm text-ink-soft">{fill(t.write.verseProgress, { done: doneCount, total: verses.length })}</span>}
        </div>
        {verses && user && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div className="h-full rounded-lg bg-indigo transition-[width] duration-300" style={{ width: `${(doneCount / verses.length) * 100}%` }} />
          </div>
        )}
        {user && state && <p className="mt-2 text-sm text-ink-soft">{passes > 0 ? fill(t.write.passes, { n: passes }) : t.write.noPasses}</p>}
      </div>

      {!loading && !user && (
        <div className="mt-6 rounded-xl border border-rule p-5">
          <p className="text-ink">{t.write.loginRequired}</p>
          <Link
            href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/write/${version}/${book}/${chapter}`)}`}
            className="mt-3 inline-block rounded-lg bg-indigo px-4 py-2 text-sm font-semibold text-white"
          >
            {t.nav.login}
          </Link>
        </div>
      )}

      {completed !== null && (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-rule px-6 py-10 text-center" role="status">
          <Seal n={completed} label={lang === 'en' ? (completed === 1 ? 'pass' : 'passes') : '회'} />
          <h2 className="mt-6 text-2xl font-bold">{fill(t.write.complete, { n: completed })}</h2>
          <p className="mt-2 text-ink-soft">{fill(t.write.completeLead, { book: bookName(book, lang), chapter })}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {next && (
              <Link href={href(next)} className="rounded-lg bg-indigo px-5 py-2.5 font-semibold text-white">
                {t.write.next}
              </Link>
            )}
            <button
              onClick={() => {
                setCompleted(null);
                setCurrent(verses?.[0]?.verse ?? null);
              }}
              className="rounded-lg bg-surface px-5 py-2.5 font-medium"
            >
              {t.write.again}
            </button>
          </div>
        </div>
      )}

      {saveError && (
        <p className="mt-4 text-sm text-seal" role="alert">
          {saveError}
        </p>
      )}

      {verses ? (
        <ol className="mt-6 space-y-1">
          {verses.map(v => {
            const active = v.verse === current && completed === null;
            const count = countOf.get(v.verse) ?? 0;
            const done = isDone(v.verse);
            if (active) {
              return (
                <li key={v.verse} ref={currentRef} className="-mx-4 my-4 scroll-mt-48 rounded-2xl border border-indigo bg-paper px-4 py-5 sm:-mx-6 sm:px-6">
                  <div className="mb-2 flex items-center gap-2 text-sm text-indigo">
                    <span className="font-semibold">{v.verse}</span>
                    {count > 0 && <span className="text-ink-soft">{fill(t.write.count, { n: count })}</span>}
                  </div>
                  <TypingBox text={v.text} disabled={!user} autoFocus={!!user} onComplete={(typed, seconds) => submit(v.verse, typed, seconds)} label={`${title} ${v.verse}`} />
                </li>
              );
            }
            return (
              <li key={v.verse}>
                <button
                  onClick={() => {
                    setCompleted(null);
                    setCurrent(v.verse);
                  }}
                  className={`flex w-full gap-3 rounded-lg px-2 py-2 text-left text-[16px] leading-[1.8] break-keep hover:bg-sheet ${done ? 'text-ink' : 'text-ink-soft/80'}`}
                >
                  <span className={`w-7 shrink-0 pt-0.5 text-right font-sans text-xs ${done ? 'text-indigo font-semibold' : 'text-mist'}`}>{v.verse}</span>
                  <span className="flex-1">{v.text}</span>
                  {count > 0 && <span className="shrink-0 self-start pt-1 font-sans text-xs text-ink-soft">{fill(t.write.count, { n: count })}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="mt-8 space-y-3">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-6 animate-pulse rounded bg-sheet" />
          ))}
        </div>
      )}

      <nav className="mt-12 flex justify-between text-[15px]">
        {prev ? (
          <Link href={href(prev)} className="text-ink-soft hover:text-ink">
            {t.write.prev}: {bookName(prev.book, lang)} {prev.chapter}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={href(next)} className="text-ink-soft hover:text-ink">
            {t.write.nextShort}: {bookName(next.book, lang)} {next.chapter}
          </Link>
        )}
      </nav>
    </div>
  );
}
