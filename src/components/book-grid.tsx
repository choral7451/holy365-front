'use client';

import { bookName } from '@/lib/books';
import { useI18n } from '@/lib/i18n-context';
import { fill } from '@/lib/i18n';

export interface BookTile {
  book: number;
  chapterCount: number;
  /** 이번 회차 진행 0~1 */
  ratio: number;
  passes: number;
}

/** 66권 타일 — 진행만큼 바닥이 차오르고, 완주한 권은 파랗게. 성경 화면과 프로필이 같이 쓴다 */
export function BookGrid({ books, onSelect, compact = false, doneLabel }: { books: BookTile[]; onSelect?: (book: number) => void; compact?: boolean; doneLabel?: string }) {
  const { lang, t } = useI18n();

  return (
    <ul className={`grid gap-2 ${compact ? 'grid-cols-3 sm:grid-cols-6 lg:grid-cols-8' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-5'}`}>
      {books.map(tile => {
        const done = tile.passes > 0;
        const status = done ? (doneLabel ?? fill(t.bible.passes, { n: tile.passes })) : tile.ratio > 0 ? `${Math.max(1, Math.floor(tile.ratio * 100))}%` : fill(t.bible.chapters, { n: tile.chapterCount });
        const body = (
          <>
            <span className={`block truncate font-semibold ${compact ? 'text-[13px]' : 'text-[15px]'}`}>{bookName(tile.book, lang)}</span>
            <span className={`mt-0.5 block text-xs ${done ? 'text-indigo' : 'text-ink-soft'}`}>{status}</span>
            {!done && tile.ratio > 0 && (
              <span className="absolute inset-x-0 bottom-0 h-[3px] bg-surface" aria-hidden>
                <span className="block h-full bg-indigo" style={{ width: `${Math.max(2, tile.ratio * 100)}%` }} />
              </span>
            )}
          </>
        );
        const cls = `relative block w-full overflow-hidden rounded-xl text-left ${compact ? 'px-3 py-2.5' : 'px-4 py-3.5'} ${done ? 'bg-indigo-soft' : 'bg-sheet'}`;
        return (
          <li key={tile.book}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(tile.book)} className={`${cls} hover:ring-1 hover:ring-indigo`}>
                {body}
              </button>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
