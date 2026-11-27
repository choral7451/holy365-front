'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { PostCard } from '@/components/post-card';
import { CommentThread } from '@/components/comment-thread';
import type { Post } from '@/lib/types';

/** 게시물 주소로 바로 들어왔을 때 — 게시물 하나 + 댓글 (피드 안에서는 모달·시트로 연다) */
export function PostDetail({ postId }: { postId: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { loading } = useAuth();
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (loading) return;
    api<Post>('GET', `/feed/posts/${postId}`).then(setPost).catch(setError);
  }, [postId, loading]);

  if (error) return <p className="mx-auto max-w-5xl px-4 py-16 text-seal sm:px-6">{errorText(error)}</p>;
  if (!post) return <div className="mx-auto mt-10 h-96 max-w-xl animate-pulse rounded-2xl bg-sheet" />;

  return (
    <div className="mx-auto max-w-5xl px-0 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-xl">
        <PostCard post={post} detail onDeleted={() => router.replace(`/${lang}/feed`)} />
        <section className="px-4 pt-6 sm:px-0">
          <h2 className="text-[15px] font-semibold">{t.feed.comments}</h2>
          <CommentThread post={post} />
        </section>
      </div>
    </div>
  );
}
