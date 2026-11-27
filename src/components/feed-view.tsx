'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';
import { PostCard } from '@/components/post-card';
import { Avatar } from '@/components/user-row';
import { FeedSidebar, RecommendationList, useRecommendations } from '@/components/feed-sidebar';
import type { Post } from '@/lib/types';

type Scope = 'all' | 'following';

/** 게시물 목록 — 피드 화면과 프로필(사람별)에서 같이 쓴다 */
export function PostList({ scope, empty, insertAfterThird }: { scope: string; empty: React.ReactNode; insertAfterThird?: React.ReactNode }) {
  const { loading } = useAuth();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (loading) return;
    api<{ posts: Post[]; hasMore: boolean }>('GET', `/feed/posts?scope=${scope}`)
      .then(r => {
        setPosts(r.posts);
        setHasMore(r.hasMore);
      })
      .catch(() => setPosts([]));
  }, [scope, loading]);

  const more = async () => {
    if (!posts?.length) return;
    setBusy(true);
    try {
      const r = await api<{ posts: Post[]; hasMore: boolean }>('GET', `/feed/posts?scope=${scope}&before=${posts[posts.length - 1].id}`);
      setPosts([...posts, ...r.posts]);
      setHasMore(r.hasMore);
    } finally {
      setBusy(false);
    }
  };

  if (!posts) return <div className="mt-6 h-96 animate-pulse rounded-2xl bg-sheet" />;
  if (!posts.length) return <>{empty}</>;

  return (
    <div className="space-y-6">
      {posts.map((post, index) => (
        <div key={post.id} className="space-y-6">
          <PostCard post={post} onDeleted={() => setPosts(posts.filter(p => p.id !== post.id))} />
          {index === Math.min(2, posts.length - 1) && insertAfterThird}
        </div>
      ))}
      {hasMore && (
        <button onClick={more} disabled={busy} className="w-full rounded-lg bg-surface py-3 text-sm font-semibold disabled:opacity-60">
          {t.bible.loadMore}
        </button>
      )}
    </div>
  );
}

export function FeedView() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const [scope, setScope] = useState<Scope>('all');
  const recommendations = useRecommendations(5);

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-0 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="mx-auto w-full max-w-xl lg:mx-0">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-0">
          <div role="tablist" aria-label={t.feed.title} className="inline-flex rounded-lg bg-surface p-1">
            {(['all', 'following'] as const).map(key => (
              <button
                key={key}
                role="tab"
                aria-selected={scope === key}
                onClick={() => setScope(key)}
                disabled={key === 'following' && !user}
                className={`rounded-md px-4 py-1.5 text-sm disabled:opacity-40 ${scope === key ? 'bg-paper font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.08)]' : 'text-ink-soft'}`}
              >
                {key === 'all' ? t.feed.all : t.feed.followingTab}
              </button>
            ))}
          </div>
          {/* 로그인하면 아래 입력줄이 글쓰기 버튼 역할을 하므로 위 버튼은 로그인 전에만 */}
          {!user && (
            <Link href={`/${lang}/login?next=/${lang}/feed/new`} className="rounded-lg bg-indigo px-4 py-2 text-sm font-semibold text-white hover:brightness-95">
              {t.feed.write}
            </Link>
          )}
        </div>

        {user && (
          <Link href={`/${lang}/feed/new`} className="mx-4 mt-5 flex items-center gap-3 rounded-2xl border border-rule px-4 py-3.5 hover:border-indigo sm:mx-0">
            <Avatar name={user.name} url={user.iconImageUrl} size={36} />
            <span className="flex-1 text-[15px] text-ink-soft">{t.feed.prompt}</span>
            <span className="text-[13px] font-semibold text-indigo">{t.feed.write}</span>
          </Link>
        )}

        <div className="mt-5">
          <PostList
            key={scope}
            scope={scope}
            insertAfterThird={recommendations && recommendations.length > 0 ? (
              <section className="mx-4 rounded-2xl bg-sheet p-5 sm:mx-0 lg:hidden">
                <h2 className="mb-3 text-[15px] font-bold">{t.social.recommend}</h2>
                <RecommendationList users={recommendations.slice(0, 4)} />
              </section>
            ) : null}
            empty={<p className="mx-4 rounded-xl bg-sheet px-5 py-10 text-center text-[15px] text-ink-soft sm:mx-0">{scope === 'all' ? t.feed.emptyAll : t.feed.emptyFollowing}</p>}
          />
        </div>
      </div>
      <FeedSidebar />
    </div>
  );
}
