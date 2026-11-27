'use client';

import { useEffect, useState } from 'react';
import { publicApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n-context';
import { BOOK_CHAPTERS, bookName } from '@/lib/books';
import { useVersions } from '@/lib/use-versions';
import { versionLabel } from '@/components/version-switch';

export interface VerseSelection {
  versionCode: string;
  book: number;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  text: string;
}

const MAX_VERSES = 30;
const selectClass = 'h-11 w-full rounded-lg border border-rule bg-sheet px-3 text-[15px]';

/** 번역본 · 권 · 장 · 절(시작~끝, 최대 30절)을 고르면 본문 미리보기와 함께 돌려준다 */
export function VersePicker({ onChange }: { onChange: (selection: VerseSelection | null) => void }) {
  const { lang, t } = useI18n();
  const { versions, selected, select } = useVersions(lang);
  const [book, setBook] = useState(43);
  const [chapter, setChapter] = useState(3);
  const [verses, setVerses] = useState<{ verse: number; text: string }[]>([]);
  const [start, setStart] = useState(16);
  const [end, setEnd] = useState(16);

  useEffect(() => {
    if (!selected) return;
    publicApi<{ verses: { verse: number; text: string }[] }>('GET', `/bible/versions/${selected}/books/${book}/chapters/${chapter}`)
      .then(r => setVerses(r.verses))
      .catch(() => setVerses([]));
  }, [selected, book, chapter]);

  const picked = verses.filter(v => v.verse >= start && v.verse <= end);

  useEffect(() => {
    if (!selected || !picked.length) return onChange(null);
    onChange({ versionCode: selected, book, chapter, verseStart: picked[0].verse, verseEnd: picked[picked.length - 1].verse, text: picked.map(v => v.text).join(' ') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, book, chapter, start, end, verses]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <select aria-label={t.bible.version} value={selected ?? ''} onChange={e => select(e.target.value)} className={selectClass}>
          {versions?.map(v => (
            <option key={v.code} value={v.code}>
              {versionLabel(v, lang)}
            </option>
          ))}
        </select>
        <select
          aria-label={t.feed.book}
          value={book}
          onChange={e => {
            setBook(Number(e.target.value));
            setChapter(1);
            setStart(1);
            setEnd(1);
          }}
          className={selectClass}
        >
          {BOOK_CHAPTERS.map((_, i) => (
            <option key={i} value={i + 1}>
              {bookName(i + 1, lang)}
            </option>
          ))}
        </select>
        <select
          aria-label={t.feed.chapter}
          value={chapter}
          onChange={e => {
            setChapter(Number(e.target.value));
            setStart(1);
            setEnd(1);
          }}
          className={selectClass}
        >
          {Array.from({ length: BOOK_CHAPTERS[book - 1] }, (_, i) => (
            <option key={i} value={i + 1}>
              {lang === 'en' ? `Ch. ${i + 1}` : `${i + 1}장`}
            </option>
          ))}
        </select>
        <select
          aria-label={t.feed.verseFrom}
          value={start}
          onChange={e => {
            const value = Number(e.target.value);
            setStart(value);
            if (end < value || end - value >= MAX_VERSES) setEnd(value);
          }}
          className={selectClass}
        >
          {verses.map(v => (
            <option key={v.verse} value={v.verse}>
              {lang === 'en' ? `v. ${v.verse}` : `${v.verse}절`}
            </option>
          ))}
        </select>
        <select aria-label={t.feed.verseTo} value={end} onChange={e => setEnd(Number(e.target.value))} className={selectClass}>
          {verses
            .filter(v => v.verse >= start && v.verse < start + MAX_VERSES)
            .map(v => (
              <option key={v.verse} value={v.verse}>
                {lang === 'en' ? `to v. ${v.verse}` : `~ ${v.verse}절`}
              </option>
            ))}
        </select>
      </div>
      {picked.length > 0 && <p className="max-h-44 overflow-y-auto rounded-xl bg-indigo-soft/60 px-4 py-3 text-[15px] leading-[1.7] break-keep">{picked.map(v => v.text).join(' ')}</p>}
    </div>
  );
}
