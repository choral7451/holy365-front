'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { publicApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n-context';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { bookMatches, parseReference } from '@/lib/bible-ref';

interface Hit {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}

interface SearchResult {
  total: number;
  terms: string[];
  verses: Hit[];
}

/** 찾은 단어를 굵게 — 정규식 특수문자는 글자 그대로 */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const pattern = new RegExp(`(${terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return (
    <>
      {text.split(pattern).map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="rounded-[3px] bg-indigo-soft px-0.5 font-semibold text-indigo">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/**
 * 성경 검색 — 입력에 따라 ① 장절 바로 가기("요 3:16") ② 권 이름 ③ 본문 키워드(2글자 이상) 를 함께 보여준다.
 * 검색어가 있으면 부모가 권 목록을 숨긴다 (onActiveChange).
 */
export function BibleSearch({
  version,
  onActiveChange,
  onSwitchVersion,
}: {
  version: string;
  onActiveChange: (active: boolean) => void;
  /** 검색어 글자와 번역본 언어가 다를 때(영어 단어로 개역개정 검색 등) 다른 번역본을 권한다 */
  onSwitchVersion?: (code: string) => void;
}) {
  const { lang, t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const trimmed = query.trim();
  const reference = useMemo(() => parseReference(trimmed), [trimmed]);
  const books = useMemo(() => (reference ? [] : bookMatches(trimmed, lang)), [trimmed, lang, reference]);
  const searchable = !reference && trimmed.length >= 2;

  useEffect(() => onActiveChange(trimmed.length > 0), [trimmed, onActiveChange]);

  useEffect(() => {
    if (!searchable) return;
    const timer = setTimeout(() => {
      publicApi<SearchResult>('GET', `/bible/versions/${version}/search?q=${encodeURIComponent(trimmed)}`)
        .then(setResult)
        .catch(() => setResult({ total: 0, terms: [], verses: [] }));
    }, 300);
    return () => clearTimeout(timer);
  }, [trimmed, version, searchable]);

  const refHref = reference ? `/${lang}/write/${version}/${reference.book}/${reference.chapter}${reference.verse ? `?v=${reference.verse}` : ''}` : null;
  const shown = searchable ? result : null;
  const suggested = /[a-z]/i.test(trimmed) && version !== 'KJV' ? 'KJV' : /[가-힣]/.test(trimmed) && version === 'KJV' ? 'NKRV' : null;

  const loadMore = async () => {
    if (!shown) return;
    setLoadingMore(true);
    try {
      const next = await publicApi<SearchResult>('GET', `/bible/versions/${version}/search?q=${encodeURIComponent(trimmed)}&offset=${shown.verses.length}`);
      setResult({ ...shown, verses: [...shown.verses, ...next.verses] });
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div>
      <form
        role="search"
        onSubmit={event => {
          event.preventDefault();
          if (refHref) router.push(refHref);
        }}
      >
        <div className="relative">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-soft" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              if (event.target.value.trim().length < 2) setResult(null);
            }}
            placeholder={t.bible.searchPlaceholder}
            aria-label={t.bible.searchPlaceholder}
            enterKeyHint="search"
            className="block h-12 w-full rounded-xl border border-rule bg-sheet pl-12 pr-4 text-[16px] placeholder:text-ink-soft"
          />
        </div>
      </form>

      {trimmed && (
        <div className="mt-5 space-y-6">
          {reference && refHref && (
            <Link href={refHref} className="flex items-center justify-between rounded-xl bg-indigo-soft px-5 py-4 text-indigo hover:brightness-95">
              <span className="font-semibold">
                {fill(reference.verse ? t.bible.goVerse : t.bible.goChapter, { book: bookName(reference.book, lang), chapter: reference.chapter, verse: reference.verse ?? '' })}
              </span>
              <span aria-hidden>›</span>
            </Link>
          )}

          {books.length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-ink-soft">{t.bible.booksFound}</h2>
              <div className="flex flex-wrap gap-2">
                {books.map(book => (
                  <Link key={book} href={`/${lang}/write/${version}/${book}/1`} className="rounded-lg bg-sheet px-3.5 py-2 text-[15px] font-medium hover:ring-1 hover:ring-indigo">
                    {bookName(book, lang)}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {searchable && (
            <div>
              <h2 className="mb-1 text-sm font-semibold text-ink-soft">
                {shown ? fill(t.bible.versesFound, { n: shown.total.toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR') }) : t.bible.searching}
              </h2>
              {shown && shown.total === 0 && (
                <div className="py-8 text-center text-[15px] text-ink-soft">
                  <p>{t.bible.noResults}</p>
                  {onSwitchVersion && suggested && (
                    <button onClick={() => onSwitchVersion(suggested)} className="mt-3 rounded-lg bg-surface px-4 py-2 text-sm font-semibold text-ink">
                      {fill(t.bible.tryVersion, { v: suggested === 'NKRV' ? (lang === 'en' ? 'Korean (NKRV)' : '개역개정') : suggested })}
                    </button>
                  )}
                </div>
              )}
              <ul className="divide-y divide-rule">
                {shown?.verses.map(hit => (
                  <li key={`${hit.book}-${hit.chapter}-${hit.verse}`}>
                    <Link href={`/${lang}/write/${version}/${hit.book}/${hit.chapter}?v=${hit.verse}`} className="block py-3.5 hover:bg-sheet">
                      <span className="text-[13px] font-semibold text-indigo">
                        {bookName(hit.book, lang)} {hit.chapter}:{hit.verse}
                      </span>
                      <span className="mt-1 block text-[15px] leading-[1.7] break-keep">
                        <Highlight text={hit.text} terms={shown.terms} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {shown && shown.verses.length < shown.total && (
                <button onClick={loadMore} disabled={loadingMore} className="mt-3 w-full rounded-lg bg-surface py-3 text-sm font-semibold disabled:opacity-60">
                  {t.bible.loadMore}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
