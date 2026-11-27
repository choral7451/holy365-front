'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { timeAgo } from '@/lib/time';
import { PostCard } from '@/components/post-card';
import { Avatar } from '@/components/user-row';
import type { Post, PostComment } from '@/lib/types';

/** 게시물 하나 + 댓글 */
export function PostDetail({ postId }: { postId: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (loading) return;
    api<Post>('GET', `/feed/posts/${postId}`).then(setPost).catch(setError);
    api<{ comments: PostComment[] }>('GET', `/feed/posts/${postId}/comments`)
      .then(r => setComments(r.comments))
      .catch(() => undefined);
  }, [postId, loading]);

  if (error) return <p className="mx-auto max-w-5xl px-4 py-16 text-seal sm:px-6">{errorText(error)}</p>;
  if (!post) return <div className="mx-auto mt-10 h-96 max-w-xl animate-pulse rounded-2xl bg-sheet" />;

  const send = async () => {
    setSending(true);
    try {
      const r = await api<{ comments: PostComment[] }>('POST', `/feed/posts/${postId}/comments`, { content: draft });
      setComments(r.comments);
      setDraft('');
    } catch (e) {
      setError(e);
    } finally {
      setSending(false);
    }
  };

  const removeComment = async (id: string) => {
    await api('DELETE', `/feed/comments/${id}`);
    setComments(comments.filter(c => c.id !== id));
  };

  return (
    <div className="mx-auto max-w-5xl px-0 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-xl">
        <PostCard post={post} detail onDeleted={() => router.replace(`/${lang}/feed`)} />

        <section className="px-4 pt-6 sm:px-0">
          <h2 className="text-[15px] font-semibold">{t.feed.comments}</h2>
          <ul className="mt-3 space-y-4">
            {comments.map(comment => (
              <li key={comment.id} className="flex gap-3">
                <Link href={`/${lang}/u/${comment.author.id}`}>
                  <Avatar name={comment.author.name} url={comment.author.iconImageUrl} size={32} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px]">
                    <Link href={`/${lang}/u/${comment.author.id}`} className="mr-1.5 font-semibold">
                      {comment.author.name}
                    </Link>
                    <span className="whitespace-pre-line break-keep">{comment.content}</span>
                  </p>
                  <p className="mt-0.5 flex gap-3 text-xs text-ink-soft">
                    {timeAgo(comment.createdAt, lang)}
                    {(user?.id === comment.author.id || user?.id === post.author.id) && (
                      <button onClick={() => removeComment(comment.id)} className="hover:text-seal">
                        {t.feed.delete}
                      </button>
                    )}
                  </p>
                </div>
              </li>
            ))}
            {comments.length === 0 && <li className="text-sm text-ink-soft">{t.feed.noComments}</li>}
          </ul>

          {user ? (
            <form
              className="sticky bottom-20 mt-6 flex gap-2 bg-paper py-2 sm:bottom-0"
              onSubmit={event => {
                event.preventDefault();
                if (draft.trim()) send();
              }}
            >
              <input
                value={draft}
                onChange={e => setDraft(e.target.value)}
                maxLength={500}
                placeholder={t.feed.commentPlaceholder}
                aria-label={t.feed.commentPlaceholder}
                className="h-11 flex-1 rounded-full border border-rule bg-sheet px-4 text-[15px]"
              />
              <button disabled={!draft.trim() || sending} className="rounded-full bg-indigo px-4 text-sm font-semibold text-white disabled:opacity-40">
                {t.feed.send}
              </button>
            </form>
          ) : (
            <Link href={`/${lang}/login?next=/${lang}/feed/${postId}`} className="mt-6 block text-sm font-semibold text-indigo">
              {t.feed.loginToComment}
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
