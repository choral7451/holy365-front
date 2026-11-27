"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, uploadForm } from "@/lib/api";
import { useErrorText, useI18n } from "@/lib/i18n-context";
import { useRequireAuth } from "@/lib/use-require-auth";
import { fill } from "@/lib/i18n";
import { Avatar } from "@/components/user-row";
import { VersePicker, type VerseSelection } from "@/components/verse-picker";
import { verseReference } from "@/components/post-card";
import type { Post } from "@/lib/types";

const MAX_IMAGES = 10;
const MAX_CONTENT = 2000;
const MAX_PASSAGES = 5;
const sameVerse = (a: VerseSelection, b: VerseSelection) =>
  a.versionCode === b.versionCode &&
  a.book === b.book &&
  a.chapter === b.chapter &&
  a.verseStart === b.verseStart &&
  a.verseEnd === b.verseEnd;

interface Picked {
  file: File;
  preview: string;
}

/** 글쓰기 — 글 · 사진(비율 하나 골라 최대 10장) · 성경 구절. 사진은 올리기 직전에 서버로 보내 비율대로 잘린다 */
export function ComposeView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user } = useRequireAuth();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState("");
  const [aspect, setAspect] = useState<"1:1" | "4:5">("1:1");
  const [images, setImages] = useState<Picked[]>([]);
  const [withVerse, setWithVerse] = useState(false);
  const [verse, setVerse] = useState<VerseSelection | null>(null);
  const [passages, setPassages] = useState<VerseSelection[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 미리보기용 주소는 화면을 떠날 때 정리
  useEffect(
    () => () => images.forEach((image) => URL.revokeObjectURL(image.preview)),
    [images],
  );

  if (!user) return null;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_IMAGES - images.length;
    const next = [...files]
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, room)
      .map((file) => ({ file, preview: URL.createObjectURL(file) }));
    if (files.length > room)
      setError(fill(t.feed.maxImages, { n: MAX_IMAGES }));
    setImages([...images, ...next]);
  };

  const move = (index: number, step: -1 | 1) => {
    const next = [...images];
    const target = index + step;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setImages(next);
  };

  // 구절을 골라 두고 '추가'를 안 눌렀으면 고른 것 하나를 붙인다
  const attached = withVerse
    ? passages.length
      ? passages
      : verse
        ? [verse]
        : []
    : [];
  const canAdd =
    !!verse &&
    passages.length < MAX_PASSAGES &&
    !passages.some((p) => sameVerse(p, verse));
  const canSubmit =
    !busy &&
    (content.trim().length > 0 || images.length > 0 || attached.length > 0) &&
    content.length <= MAX_CONTENT;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      let urls: string[] = [];
      if (images.length) {
        const form = new FormData();
        images.forEach((image) => form.append("files", image.file));
        urls = (
          await uploadForm<{ urls: string[] }>(
            `/feed/images?aspect=${encodeURIComponent(aspect)}`,
            form,
          )
        ).urls;
      }
      const post = await api<Post>("POST", "/feed/posts", {
        content,
        aspect,
        images: urls,
        verses: attached.map(
          ({ versionCode, book, chapter, verseStart, verseEnd }) => ({
            versionCode,
            book,
            chapter,
            verseStart,
            verseEnd,
          }),
        ),
      });
      router.replace(`/${lang}/feed/${post.id}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const ratio = aspect === "4:5" ? "4 / 5" : "1 / 1";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between">
          <h1 className="text-[24px] font-bold tracking-tight">
            {t.feed.newPost}
          </h1>
          <button
            onClick={submit}
            disabled={!canSubmit}
            className="rounded-lg bg-indigo px-5 py-2.5 text-[15px] font-semibold text-white disabled:opacity-40"
          >
            {busy ? t.feed.posting : t.feed.post}
          </button>
        </div>

        <div className="mt-6 flex gap-3">
          <Avatar name={user.name} url={user.iconImageUrl} size={40} />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX_CONTENT}
            rows={5}
            placeholder={t.feed.placeholder}
            aria-label={t.feed.placeholder}
            className="min-h-32 flex-1 resize-y bg-transparent text-[16px] leading-[1.7] placeholder:text-ink-soft"
          />
        </div>
        <p className="mt-1 text-right text-xs text-ink-soft">
          {content.length.toLocaleString()} / {MAX_CONTENT.toLocaleString()}
        </p>

        {/* 사진 */}
        <section className="mt-6 border-t border-rule pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">{t.feed.photos}</h2>
            <div
              role="radiogroup"
              aria-label={t.feed.ratio}
              className="inline-flex rounded-lg bg-surface p-1"
            >
              {(["1:1", "4:5"] as const).map((value) => (
                <button
                  key={value}
                  role="radio"
                  aria-checked={aspect === value}
                  onClick={() => setAspect(value)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${aspect === value ? "bg-paper font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-ink-soft"}`}
                >
                  <span
                    aria-hidden
                    className={`inline-block border-[1.5px] border-current ${value === "1:1" ? "size-3" : "h-3.5 w-3"}`}
                  />
                  {value === "1:1" ? t.feed.square : t.feed.portrait}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            {fill(t.feed.photosHint, { n: MAX_IMAGES })}
          </p>

          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {images.map((image, index) => (
              <li
                key={image.preview}
                className="group relative overflow-hidden rounded-lg bg-surface"
                style={{ aspectRatio: ratio }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.preview}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-1.5 text-[11px] font-semibold text-white">
                  {index + 1}
                </span>
                <button
                  onClick={() =>
                    setImages(images.filter((_, i) => i !== index))
                  }
                  aria-label={t.feed.removePhoto}
                  className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-xs text-white"
                >
                  ✕
                </button>
                <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between">
                  <button
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={t.feed.moveLeft}
                    className="flex size-6 items-center justify-center rounded-full bg-black/60 text-xs text-white disabled:opacity-0"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => move(index, 1)}
                    disabled={index === images.length - 1}
                    aria-label={t.feed.moveRight}
                    className="flex size-6 items-center justify-center rounded-full bg-black/60 text-xs text-white disabled:opacity-0"
                  >
                    ›
                  </button>
                </div>
              </li>
            ))}
            {images.length < MAX_IMAGES && (
              <li style={{ aspectRatio: ratio }}>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-mist text-ink-soft hover:border-indigo hover:text-indigo"
                >
                  <span className="text-2xl leading-none">+</span>
                  <span className="text-xs">{t.feed.addPhoto}</span>
                </button>
              </li>
            )}
          </ul>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </section>

        {/* 성경 구절 */}
        <section className="mt-6 border-t border-rule pt-5">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="font-semibold">{t.feed.attachVerse}</span>
            <input
              type="checkbox"
              checked={withVerse}
              onChange={(e) => setWithVerse(e.target.checked)}
              className="size-5 accent-[var(--indigo)]"
            />
          </label>
          {withVerse && (
            <div className="mt-4 space-y-3">
              {passages.length > 0 && (
                <div>
                  <p className="mb-2 text-[13px] text-ink-soft">
                    {fill(t.feed.versesAttached, {
                      n: passages.length,
                      max: MAX_PASSAGES,
                    })}
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {passages.map((p, i) => (
                      <li
                        key={`${p.versionCode}-${p.book}-${p.chapter}-${p.verseStart}-${p.verseEnd}`}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-soft py-1.5 pl-3 pr-1.5 text-[13px] font-semibold text-indigo"
                      >
                        {verseReference(p, lang)}
                        <button
                          onClick={() =>
                            setPassages(passages.filter((_, k) => k !== i))
                          }
                          aria-label={`${t.feed.removeVerse} ${verseReference(p, lang)}`}
                          className="grid size-5 place-items-center rounded-full hover:bg-indigo/10"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <VersePicker onChange={setVerse} />
              <button
                onClick={() => verse && setPassages([...passages, verse])}
                disabled={!canAdd}
                className="w-full rounded-lg border border-indigo py-2.5 text-[15px] font-semibold text-indigo hover:bg-indigo-soft disabled:border-rule disabled:text-ink-soft disabled:hover:bg-transparent"
              >
                {passages.length >= MAX_PASSAGES
                  ? fill(t.feed.maxPassages, { n: MAX_PASSAGES })
                  : `+ ${t.feed.addVerse}`}
              </button>
            </div>
          )}
        </section>

        {error && (
          <p className="mt-4 text-sm text-seal" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
