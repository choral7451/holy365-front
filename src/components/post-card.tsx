'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';
import { bookName } from '@/lib/books';
import { fill } from '@/lib/i18n';
import { timeAgo } from '@/lib/time';
import { Avatar } from '@/components/user-row';
import { ImageCarousel } from '@/components/image-carousel';
import type { Post, PostVerse } from '@/lib/types';

export function verseReference(verse: PostVerse, lang: string): string {
  const range = verse.verseStart === verse.verseEnd ? `${verse.verseStart}` : `${verse.verseStart}-${verse.verseEnd}`;
  return `${bookName(verse.book, lang)} ${verse.chapter}:${range}`;
}

/** 붙인 성경 구절 — 누르면 그 절 필사로 */
export function VerseQuote({ verse }: { verse: PostVerse }) {
  const { lang } = useI18n();
  return (
    <Link
      href={`/${lang}/write/${verse.versionCode}/${verse.book}/${verse.chapter}?v=${verse.verseStart}`}
      className="block rounded-xl border-l-[3px] border-indigo bg-indigo-soft/60 px-4 py-3.5 hover:bg-indigo-soft"
    >
      <span className="block text-[15px] leading-[1.75] break-keep">{verse.text}</span>
      <span className="mt-1.5 block text-[13px] font-semibold text-indigo">
        {verseReference(verse, lang)} · {verse.versionCode === 'NKRV' ? (lang === 'en' ? 'NKRV' : '개역개정') : verse.versionCode}
      </span>
    </Link>
  );
}

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} aria-hidden>
    <path d="M12 20.5s-7.5-4.4-9.2-9.1C1.6 8 3.8 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.7 1.1-1.6 2.7-2.7 4.7-2.7 3.5 0 5.7 3.5 4.5 6.9-1.7 4.7-9.2 9.1-9.2 9.1z" strokeLinejoin="round" />
  </svg>
);

const CommentIcon = () => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
    <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z" strokeLinejoin="round" />
  </svg>
);

/** 피드 게시물 — 작성자 · 사진 · 구절 · 글 · 좋아요/댓글. detail 이면 글을 접지 않는다 */
export function PostCard({ post, detail = false, onDeleted }: { post: Post; detail?: boolean; onDeleted?: () => void }) {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const [state, setState] = useState(post);
  const [expanded, setExpanded] = useState(detail);
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const isMine = user?.id === state.author.id;
  const long = state.content.length > 140 || state.content.split('\n').length > 4;

  const toggleLike = async () => {
    if (!user) return router.push(`/${lang}/login?next=${encodeURIComponent(window.location.pathname)}`);
    const liked = !state.likedByMe;
    setState({ ...state, likedByMe: liked, likeCount: state.likeCount + (liked ? 1 : -1) });
    try {
      setState(await api<Post>(liked ? 'POST' : 'DELETE', `/feed/posts/${state.id}/like`));
    } catch {
      setState(state);
    }
  };

  const remove = async () => {
    setMenu(false);
    await api('DELETE', `/feed/posts/${state.id}`);
    onDeleted?.();
  };

  const report = async () => {
    setMenu(false);
    if (!user) return router.push(`/${lang}/login`);
    await api('POST', '/feed/reports', { targetType: 'post', targetId: Number(state.id), reason: 'user report' }).catch(() => undefined);
    setNotice(t.feed.reported);
  };

  return (
    <article className="border-b border-rule pb-5 sm:rounded-2xl sm:border sm:pb-0">
      <header className="flex items-center gap-3 px-4 py-3">
        <Link href={`/${lang}/u/${state.author.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={state.author.name} url={state.author.iconImageUrl} size={38} />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold">{state.author.name}</span>
            <span className="block truncate text-[12px] text-ink-soft">{[state.author.church?.name, timeAgo(state.createdAt, lang)].filter(Boolean).join(' · ')}</span>
          </span>
        </Link>
        <div className="relative">
          <button onClick={() => setMenu(!menu)} aria-label={t.feed.more} aria-expanded={menu} className="rounded-lg px-2 py-1 text-ink-soft hover:bg-sheet">
            ⋯
          </button>
          {menu && (
            <div role="menu" className="absolute right-0 top-9 z-20 w-36 overflow-hidden rounded-xl border border-rule bg-paper py-1 shadow-lg">
              {isMine ? (
                <button role="menuitem" onClick={remove} className="block w-full px-4 py-2.5 text-left text-[15px] text-seal hover:bg-sheet">
                  {t.feed.delete}
                </button>
              ) : (
                <button role="menuitem" onClick={report} className="block w-full px-4 py-2.5 text-left text-[15px] hover:bg-sheet">
                  {t.feed.report}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {state.images.length > 0 && (
        <div className="sm:px-0">
          <ImageCarousel images={state.images} aspect={state.aspect} alt={state.author.name} />
        </div>
      )}

      <div className="space-y-3 px-4 pt-3 sm:pb-4">
        {state.verse && <VerseQuote verse={state.verse} />}

        {state.content && (
          <p className={`whitespace-pre-line text-[15px] leading-[1.7] break-keep ${!expanded && long ? 'line-clamp-4' : ''}`}>{state.content}</p>
        )}
        {!expanded && long && (
          <button onClick={() => setExpanded(true)} className="text-sm text-ink-soft">
            {t.feed.readMore}
          </button>
        )}
        <div className="-ml-1 flex items-center gap-3">
          <button onClick={toggleLike} aria-pressed={state.likedByMe} aria-label={t.feed.like} className={`flex items-center gap-1.5 rounded-lg p-1 ${state.likedByMe ? 'text-seal' : 'text-ink'}`}>
            <HeartIcon filled={state.likedByMe} />
            {state.likeCount > 0 && <span className="text-sm font-semibold text-ink">{state.likeCount}</span>}
          </button>
          <Link href={`/${lang}/feed/${state.id}`} aria-label={t.feed.comments} className="flex items-center gap-1.5 rounded-lg p-1">
            <CommentIcon />
            {state.commentCount > 0 && <span className="text-sm font-semibold">{state.commentCount}</span>}
          </Link>
        </div>

        {!detail && state.commentCount > 0 && (
          <Link href={`/${lang}/feed/${state.id}`} className="block text-sm text-ink-soft">
            {fill(t.feed.viewComments, { n: state.commentCount })}
          </Link>
        )}
        {notice && (
          <p className="text-sm text-indigo" role="status">
            {notice}
          </p>
        )}
      </div>
    </article>
  );
}
