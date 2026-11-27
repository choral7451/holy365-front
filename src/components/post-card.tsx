"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, publicApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n-context";
import { bookName } from "@/lib/books";
import { fill } from "@/lib/i18n";
import { timeAgo } from "@/lib/time";
import { useIsDesktop } from "@/lib/use-media";
import { Avatar } from "@/components/user-row";
import { ImageCarousel } from "@/components/image-carousel";
import { Modal } from "@/components/modal";
import { CommentThread } from "@/components/comment-thread";
import type { Post, PostVerse } from "@/lib/types";

export function verseReference(verse: PostVerse, lang: string): string {
  const range =
    verse.verseStart === verse.verseEnd
      ? `${verse.verseStart}`
      : `${verse.verseStart}-${verse.verseEnd}`;
  return `${bookName(verse.book, lang)} ${verse.chapter}:${range}`;
}

/** 게시물에 붙은 구절들 — 예전 응답(verse 하나)도 받아 준다 */
export function postVerses(post: Post): PostVerse[] {
  if (Array.isArray(post.verses)) return post.verses;
  return post.verse ? [post.verse] : [];
}

const versionName = (code: string, lang: string) =>
  code === "NKRV" ? (lang === "en" ? "NKRV" : "개역개정") : code;

const BookIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    aria-hidden
  >
    <path
      d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"
      strokeLinejoin="round"
    />
  </svg>
);

/** 피드에서는 구절 위치만 칩으로 — 누르면 그 구절 본문이 뜬다 */
export function VerseChips({
  verses,
  onOpen,
}: {
  verses: PostVerse[];
  onOpen: (verse: PostVerse) => void;
}) {
  const { lang } = useI18n();
  if (!verses.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {verses.map((verse) => (
        <li
          key={`${verse.versionCode}-${verse.book}-${verse.chapter}-${verse.verseStart}-${verse.verseEnd}`}
        >
          <button
            onClick={() => onOpen(verse)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-soft px-3 py-1.5 text-[13px] font-semibold text-indigo hover:brightness-95"
          >
            <BookIcon />
            {verseReference(verse, lang)}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 구절 본문 — 절 번호를 붙여 보여 주고, 그 장 필사로 바로 갈 수 있다 */
function VerseModal({
  verse,
  onClose,
}: {
  verse: PostVerse | null;
  onClose: () => void;
}) {
  const { lang, t } = useI18n();
  const desktop = useIsDesktop();
  const [numbered, setNumbered] = useState<{
    key: string;
    verses: { verse: number; text: string }[];
  } | null>(null);
  const key = verse
    ? `${verse.versionCode}-${verse.book}-${verse.chapter}-${verse.verseStart}-${verse.verseEnd}`
    : "";

  useEffect(() => {
    if (!verse) return;
    publicApi<{ verses: { verse: number; text: string }[] }>(
      "GET",
      `/bible/versions/${verse.versionCode}/books/${verse.book}/chapters/${verse.chapter}`,
    )
      .then((r) =>
        setNumbered({
          key,
          verses: r.verses.filter(
            (v) => v.verse >= verse.verseStart && v.verse <= verse.verseEnd,
          ),
        }),
      )
      .catch(() => undefined);
  }, [verse, key]);

  const lines =
    numbered?.key === key && numbered.verses.length ? numbered.verses : null;

  return (
    <Modal
      open={!!verse}
      onClose={onClose}
      label={verse ? verseReference(verse, lang) : ""}
      variant={desktop ? "center" : "sheet"}
      className={desktop ? "w-[min(560px,100%)]" : ""}
    >
      {verse && (
        <>
          <header className="px-6 pb-2 pt-5 sm:pt-6">
            <h2 className="text-[18px] font-bold tracking-tight">
              {verseReference(verse, lang)}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-soft">
              {versionName(verse.versionCode, lang)}
            </p>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3">
            {lines ? (
              <ol className="space-y-2.5">
                {lines.map((line) => (
                  <li
                    key={line.verse}
                    className="flex gap-3 text-[16px] leading-[1.8] break-keep"
                  >
                    <span className="w-6 shrink-0 pt-[0.2em] text-right text-[13px] font-semibold text-indigo">
                      {line.verse}
                    </span>
                    <span>{line.text}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[16px] leading-[1.8] break-keep">
                {verse.text}
              </p>
            )}
          </div>
          <div className="px-6 pb-5 pt-3">
            <Link
              href={`/${lang}/write/${verse.versionCode}/${verse.book}/${verse.chapter}?v=${verse.verseStart}`}
              className="block rounded-lg bg-indigo py-3 text-center text-[15px] font-semibold text-white hover:brightness-95"
            >
              {t.home.writeChapter}
            </Link>
          </div>
        </>
      )}
    </Modal>
  );
}

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-6"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={1.8}
    aria-hidden
  >
    <path
      d="M12 20.5s-7.5-4.4-9.2-9.1C1.6 8 3.8 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.7 1.1-1.6 2.7-2.7 4.7-2.7 3.5 0 5.7 3.5 4.5 6.9-1.7 4.7-9.2 9.1-9.2 9.1z"
      strokeLinejoin="round"
    />
  </svg>
);

const CommentIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-6"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    aria-hidden
  >
    <path
      d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z"
      strokeLinejoin="round"
    />
  </svg>
);

function AuthorLine({ post, size = 38 }: { post: Post; size?: number }) {
  const { lang } = useI18n();
  return (
    <Link
      href={`/${lang}/u/${post.author.id}`}
      className="flex min-w-0 flex-1 items-center gap-3"
    >
      <Avatar
        name={post.author.name}
        url={post.author.iconImageUrl}
        size={size}
      />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold">
          {post.author.name}
        </span>
        <span className="block truncate text-[12px] text-ink-soft">
          {[post.author.church?.name, timeAgo(post.createdAt, lang)]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
    </Link>
  );
}

/**
 * 피드 게시물 — 작성자 · 사진 · 구절 칩 · 글 · 좋아요/댓글.
 * 댓글을 누르면 PC 는 가운데 상세 모달(사진 | 글·댓글), 모바일은 아래에서 댓글 시트가 올라온다.
 * detail 이면(게시물 주소로 바로 들어온 화면) 글을 접지 않고 댓글은 화면 아래에 이미 있다.
 */
export function PostCard({
  post,
  detail = false,
  onDeleted,
}: {
  post: Post;
  detail?: boolean;
  onDeleted?: () => void;
}) {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const desktop = useIsDesktop();
  const [state, setState] = useState(post);
  const [expanded, setExpanded] = useState(detail);
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [openVerse, setOpenVerse] = useState<PostVerse | null>(null);
  const [threadOpen, setThreadOpen] = useState(false);
  const isMine = user?.id === state.author.id;
  const long =
    state.content.length > 140 || state.content.split("\n").length > 4;
  const verses = postVerses(state);

  const closeThread = useCallback(() => setThreadOpen(false), []);
  const closeVerse = useCallback(() => setOpenVerse(null), []);
  const setCount = useCallback(
    (n: number) => setState((s) => ({ ...s, commentCount: n })),
    [],
  );

  const toggleLike = async () => {
    if (!user)
      return router.push(
        `/${lang}/login?next=${encodeURIComponent(window.location.pathname)}`,
      );
    const before = state;
    const liked = !state.likedByMe;
    setState({
      ...state,
      likedByMe: liked,
      likeCount: state.likeCount + (liked ? 1 : -1),
    });
    try {
      const next = await api<Post>(
        liked ? "POST" : "DELETE",
        `/feed/posts/${state.id}/like`,
      );
      setState((s) => ({ ...next, commentCount: s.commentCount }));
    } catch {
      setState(before);
    }
  };

  const openComments = () => {
    if (detail)
      return document.getElementById(`comment-input-${state.id}`)?.focus();
    setThreadOpen(true);
  };

  const remove = async () => {
    setMenu(false);
    await api("DELETE", `/feed/posts/${state.id}`);
    onDeleted?.();
  };

  const report = async () => {
    setMenu(false);
    if (!user) return router.push(`/${lang}/login`);
    await api("POST", "/feed/reports", {
      targetType: "post",
      targetId: Number(state.id),
      reason: "user report",
    }).catch(() => undefined);
    setNotice(t.feed.reported);
  };

  const actions = (
    <div className="-ml-1 flex items-center gap-3">
      <button
        onClick={toggleLike}
        aria-pressed={state.likedByMe}
        aria-label={t.feed.like}
        className={`flex items-center gap-1.5 rounded-lg p-1 ${state.likedByMe ? "text-seal" : "text-ink"}`}
      >
        <HeartIcon filled={state.likedByMe} />
        {state.likeCount > 0 && (
          <span className="text-sm font-semibold text-ink">
            {state.likeCount}
          </span>
        )}
      </button>
      <button
        onClick={openComments}
        aria-label={t.feed.comments}
        className="flex items-center gap-1.5 rounded-lg p-1"
      >
        <CommentIcon />
        {state.commentCount > 0 && (
          <span className="text-sm font-semibold">{state.commentCount}</span>
        )}
      </button>
    </div>
  );

  const body = (clamp: boolean) => (
    <>
      <VerseChips verses={verses} onOpen={setOpenVerse} />
      {state.content && (
        <p
          className={`whitespace-pre-line text-[15px] leading-[1.7] break-keep ${clamp && long ? "line-clamp-4" : ""}`}
        >
          {state.content}
        </p>
      )}
      {clamp && long && (
        <button
          onClick={() => setExpanded(true)}
          className="text-sm text-ink-soft"
        >
          {t.feed.readMore}
        </button>
      )}
    </>
  );

  return (
    <article className="border-b border-rule pb-5 sm:rounded-2xl sm:border sm:pb-0">
      <header className="flex items-center gap-3 px-4 py-3">
        <AuthorLine post={state} />
        <div className="relative">
          <button
            onClick={() => setMenu(!menu)}
            aria-label={t.feed.more}
            aria-expanded={menu}
            className="rounded-lg px-2 py-1 text-ink-soft hover:bg-sheet"
          >
            ⋯
          </button>
          {menu && (
            <div
              role="menu"
              className="absolute right-0 top-9 z-20 w-36 overflow-hidden rounded-xl border border-rule bg-paper py-1 shadow-lg"
            >
              {isMine ? (
                <button
                  role="menuitem"
                  onClick={remove}
                  className="block w-full px-4 py-2.5 text-left text-[15px] text-seal hover:bg-sheet"
                >
                  {t.feed.delete}
                </button>
              ) : (
                <button
                  role="menuitem"
                  onClick={report}
                  className="block w-full px-4 py-2.5 text-left text-[15px] hover:bg-sheet"
                >
                  {t.feed.report}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {state.images.length > 0 && (
        <ImageCarousel
          images={state.images}
          aspect={state.aspect}
          alt={state.author.name}
        />
      )}

      <div className="space-y-3 px-4 pt-3 sm:pb-4">
        {body(!expanded)}
        {actions}
        {!detail && state.commentCount > 0 && (
          <button
            onClick={openComments}
            className="block text-sm text-ink-soft"
          >
            {fill(t.feed.viewComments, { n: state.commentCount })}
          </button>
        )}
        {notice && (
          <p className="text-sm text-indigo" role="status">
            {notice}
          </p>
        )}
      </div>

      <VerseModal verse={openVerse} onClose={closeVerse} />

      {threadOpen && desktop && (
        <Modal
          open
          onClose={closeThread}
          label={t.feed.comments}
          variant="center"
          className={
            state.images.length
              ? "w-[min(1000px,100%)] flex-row"
              : "h-[min(720px,88dvh)] w-[min(600px,100%)]"
          }
        >
          {state.images.length > 0 && (
            <div
              className="shrink-0 self-center"
              style={{
                width:
                  state.aspect === "4:5"
                    ? "min(520px, calc(88dvh * 0.8))"
                    : "min(600px, 88dvh)",
              }}
            >
              <ImageCarousel
                images={state.images}
                aspect={state.aspect}
                alt={state.author.name}
              />
            </div>
          )}
          {/* 사진이 있으면 오른쪽 칸 높이를 사진에 맞춘다 (댓글이 많아도 창이 길어지지 않게) */}
          <div
            className={
              state.images.length
                ? "relative min-w-0 flex-1 border-l border-rule"
                : "flex min-h-0 flex-1 flex-col"
            }
          >
            <div
              className={
                state.images.length
                  ? "absolute inset-0 flex flex-col"
                  : "flex min-h-0 flex-1 flex-col"
              }
            >
              <header className="flex items-center gap-3 border-b border-rule px-4 py-3 pr-12">
                <AuthorLine post={state} size={34} />
              </header>
              <CommentThread
                post={state}
                scroll
                onCount={setCount}
                header={
                  <div className="space-y-3 border-b border-rule px-4 py-4">
                    {body(false)}
                    {actions}
                  </div>
                }
              />
            </div>
          </div>
        </Modal>
      )}

      {threadOpen && !desktop && (
        <Modal
          open
          onClose={closeThread}
          label={t.feed.comments}
          variant="sheet"
          className="h-[70dvh]"
        >
          <h2 className="border-b border-rule pb-3 pt-2 text-center text-[15px] font-semibold">
            {t.feed.comments}
          </h2>
          <CommentThread post={state} scroll onCount={setCount} />
        </Modal>
      )}
    </article>
  );
}
