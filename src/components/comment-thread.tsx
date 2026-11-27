"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useErrorText, useI18n } from "@/lib/i18n-context";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/user-row";
import type { Post, PostComment } from "@/lib/types";

/**
 * 댓글 목록 + 입력칸 — 상세 화면, PC 상세 모달, 모바일 댓글 시트에서 같이 쓴다.
 * scroll 이면 목록만 스크롤되고 입력칸은 아래에 붙는다 (모달 안에서).
 */
export function CommentThread({
  post,
  scroll = false,
  header,
  onCount,
}: {
  post: Post;
  scroll?: boolean;
  header?: React.ReactNode;
  onCount?: (n: number) => void;
}) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, loading } = useAuth();
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    api<{ comments: PostComment[] }>("GET", `/feed/posts/${post.id}/comments`)
      .then((r) => setComments(r.comments))
      .catch(() => setComments([]));
  }, [post.id, loading]);

  const update = (next: PostComment[]) => {
    setComments(next);
    onCount?.(next.length);
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const r = await api<{ comments: PostComment[] }>(
        "POST",
        `/feed/posts/${post.id}/comments`,
        { content: draft },
      );
      update(r.comments);
      setDraft("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: string) => {
    await api("DELETE", `/feed/comments/${id}`);
    update((comments ?? []).filter((c) => c.id !== id));
  };

  return (
    <div className={scroll ? "flex min-h-0 flex-1 flex-col" : ""}>
      <div
        className={
          scroll ? "min-h-24 flex-1 overflow-y-auto overscroll-contain" : ""
        }
      >
        {header}
        <ul className={`space-y-4 ${scroll ? "px-4 py-4" : "mt-3"}`}>
          {comments === null &&
            Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="h-9 animate-pulse rounded-lg bg-sheet" />
            ))}
          {comments?.map((comment) => (
            <li key={comment.id} className="flex gap-3">
              <Link
                href={`/${lang}/u/${comment.author.id}`}
                className="shrink-0"
              >
                <Avatar
                  name={comment.author.name}
                  url={comment.author.iconImageUrl}
                  size={32}
                />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] leading-[1.6]">
                  <Link
                    href={`/${lang}/u/${comment.author.id}`}
                    className="mr-1.5 font-semibold"
                  >
                    {comment.author.name}
                  </Link>
                  <span className="whitespace-pre-line break-keep">
                    {comment.content}
                  </span>
                </p>
                <p className="mt-0.5 flex gap-3 text-xs text-ink-soft">
                  {timeAgo(comment.createdAt, lang)}
                  {(user?.id === comment.author.id ||
                    user?.id === post.author.id) && (
                    <button
                      onClick={() => remove(comment.id)}
                      className="hover:text-seal"
                    >
                      {t.feed.delete}
                    </button>
                  )}
                </p>
              </div>
            </li>
          ))}
          {comments?.length === 0 && (
            <li className="py-6 text-center text-sm text-ink-soft">
              {t.feed.noComments}
            </li>
          )}
        </ul>
      </div>

      <div className={scroll ? "border-t border-rule px-4 py-3" : "mt-6"}>
        {error && (
          <p className="mb-2 text-sm text-seal" role="alert">
            {error}
          </p>
        )}
        {user ? (
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) send();
            }}
          >
            <input
              id={`comment-input-${post.id}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={500}
              placeholder={t.feed.commentPlaceholder}
              aria-label={t.feed.commentPlaceholder}
              className="h-11 min-w-0 flex-1 rounded-full border border-rule bg-sheet px-4 text-[16px] sm:text-[15px]"
            />
            <button
              disabled={!draft.trim() || sending}
              className="rounded-full bg-indigo px-4 text-sm font-semibold text-white disabled:opacity-40"
            >
              {t.feed.send}
            </button>
          </form>
        ) : (
          <Link
            href={`/${lang}/login?next=/${lang}/feed/${post.id}`}
            className="block text-sm font-semibold text-indigo"
          >
            {t.feed.loginToComment}
          </Link>
        )}
      </div>
    </div>
  );
}
