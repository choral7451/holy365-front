'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, uploadForm } from '@/lib/api';
import { BOOK_CHAPTERS, bookName } from '@/lib/books';
import { useErrorText, useI18n } from '@/lib/i18n-context';

export interface QtSummary {
  id: string;
  reference: string;
  title: string;
  written: boolean;
  /** 서버가 태그를 지원하기 전 응답에는 없다 */
  tags?: string[];
  createdAt: string;
}

interface Verse {
  /** 예전 QT · 한 장짜리 성경 응답에는 없다 */
  chapter?: number;
  verse: number;
  text: string;
}

export interface Qt {
  id: string;
  reference: string;
  book: number;
  chapter: number;
  verseFrom: number;
  /** 끝 장 — 서버가 장을 넘는 본문을 지원하기 전 응답에는 없다 */
  chapterTo?: number;
  verseTo: number;
  versionCode: string;
  verses: Verse[];
  title: string;
  commentary: string;
  questions: string[];
  answers: string[];
  reflection: string;
  /** 서버가 사진을 지원하기 전 응답에는 없을 수 있다 */
  images?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

const MAX_IMAGES = 6;
const MAX_TAGS = 10;
const TAG_MAX_LENGTH = 20;

/** 서버와 같은 규칙 — 앞의 # · 공백을 떼고 영문 소문자, 글자 · 숫자 · _ 20자까지 */
function normalizeTag(value: string): string | null {
  const tag = value.normalize('NFC').replace(/^[\s#]+/, '').replace(/\s+/g, '').toLowerCase();
  return tag && tag.length <= TAG_MAX_LENGTH && /^[\p{L}\p{N}_]+$/u.test(tag) ? tag : null;
}
const selectClass = 'h-11 w-full rounded-lg border border-rule bg-sheet px-3 text-[15px]';
const textareaClass = 'block w-full resize-y rounded-xl border border-rule bg-sheet px-4 py-3 text-[16px] leading-[1.7] focus:border-indigo focus:outline-none';

function useDate() {
  const { lang } = useI18n();
  return (value: string) => new Date(value).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
}

function QtRow({ qt }: { qt: QtSummary }) {
  const { lang, t } = useI18n();
  const date = useDate();
  return (
    <li>
      <Link href={`/${lang}/qt/${qt.id}`} className="flex items-center gap-4 py-4 hover:bg-sheet sm:px-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold">{qt.title || qt.reference}</p>
          <p className="mt-0.5 truncate text-sm text-ink-soft">
            {qt.reference} · {date(qt.createdAt)}
          </p>
          {!!qt.tags?.length && <p className="mt-1 truncate text-sm text-indigo">{qt.tags.map(tag => `#${tag}`).join(' ')}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${qt.written ? 'bg-indigo-soft text-indigo' : 'bg-surface text-ink-soft'}`}>
          {qt.written ? t.qt.written : t.qt.notWritten}
        </span>
      </Link>
    </li>
  );
}

/** QT 목록 — 최근 순, 30개씩 더 보기 */
export function QtListView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const [qts, setQts] = useState<QtSummary[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** 고른 해시태그 — 주소의 ?tag= 와 맞춘다 (undefined = 아직 주소를 읽지 않음) */
  const [tag, setTag] = useState<string | null | undefined>(undefined);
  const [tags, setTags] = useState<{ tag: string; count: number }[]>([]);

  const load = useCallback(
    (selected: string | null, before?: string) => {
      const query = new URLSearchParams();
      if (before) query.set('before', before);
      if (selected) query.set('tag', selected);
      const qs = query.toString();
      return api<{ qts: QtSummary[] }>('GET', `/qts${qs ? `?${qs}` : ''}`)
        .then(result => {
          setQts(list => (before ? [...(list ?? []), ...result.qts] : result.qts));
          setMore(result.qts.length === 30);
        })
        .catch(e => setError(errorText(e)));
    },
    [errorText],
  );

  useEffect(() => {
    void Promise.resolve().then(() => setTag(new URLSearchParams(window.location.search).get('tag')));
    api<{ tags: { tag: string; count: number }[] }>('GET', '/qts/tags')
      .then(result => setTags(result.tags))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (tag === undefined) return;
    void Promise.resolve().then(() => load(tag));
  }, [tag, load]);

  const selectTag = (next: string | null) => {
    setQts(null);
    setTag(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set('tag', next);
    else url.searchParams.delete('tag');
    window.history.replaceState(null, '', url);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">{t.qt.title}</h1>
          <p className="mt-2 max-w-xl text-ink-soft break-keep">{t.qt.lead}</p>
        </div>
        <Link href={`/${lang}/qt/new`} className="rounded-xl bg-indigo px-5 py-3 text-[15px] font-semibold text-white">
          {t.qt.newQt}
        </Link>
      </div>

      {(tags.length > 0 || tag) && (
        <div className="mt-8 flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t.qt.tags}>
          <button
            type="button"
            onClick={() => selectTag(null)}
            aria-pressed={!tag}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${!tag ? 'bg-indigo text-white' : 'bg-surface text-ink-soft hover:text-indigo'}`}
          >
            {t.qt.allTags}
          </button>
          {tag && !tags.some(item => item.tag === tag) && (
            <button type="button" aria-pressed className="shrink-0 rounded-full bg-indigo px-3.5 py-1.5 text-sm font-medium text-white">
              #{tag}
            </button>
          )}
          {tags.map(item => (
            <button
              key={item.tag}
              type="button"
              onClick={() => selectTag(item.tag === tag ? null : item.tag)}
              aria-pressed={item.tag === tag}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${item.tag === tag ? 'bg-indigo text-white' : 'bg-surface text-ink-soft hover:text-indigo'}`}
            >
              #{item.tag} <span className="opacity-70">{item.count}</span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="mt-8 text-sm text-seal" role="alert">
          {error}
        </p>
      )}
      {qts === null ? (
        !error && <p className="mt-10 text-ink-soft">…</p>
      ) : qts.length === 0 ? (
        <p className="mt-10 text-ink-soft">{tag ? t.qt.emptyTag.replace('{tag}', tag) : t.qt.empty}</p>
      ) : (
        <ul className="mt-8 divide-y divide-rule border-y border-rule">
          {qts.map(qt => (
            <QtRow key={qt.id} qt={qt} />
          ))}
        </ul>
      )}
      {more && qts && (
        <button onClick={() => load(tag ?? null, qts.at(-1)?.id)} className="mt-6 w-full rounded-xl bg-surface py-3 text-sm font-semibold">
          …
        </button>
      )}
    </div>
  );
}

/** 새 QT — 지난 QT 다음 본문을 골라 두고, 권 · 시작 장:절 · 끝 장:절을 바꿀 수 있다 (장을 넘어도 된다) */
export function QtNewView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const router = useRouter();
  const [book, setBook] = useState<number | null>(null);
  const [chapter, setChapter] = useState(1);
  const [from, setFrom] = useState(1);
  const [chapterTo, setChapterTo] = useState(1);
  const [to, setTo] = useState(1);
  const [suggested, setSuggested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** `${book}:${chapter}` → 그 장의 절 */
  const [loaded, setLoaded] = useState<Record<string, Verse[]>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    api<{ book: number; chapter: number; verseFrom: number; verseTo: number }>('GET', '/qts/suggestion')
      .then(s => {
        setBook(s.book);
        setChapter(s.chapter);
        setChapterTo(s.chapter);
        setFrom(s.verseFrom);
        setTo(s.verseTo);
        setSuggested(true);
      })
      .catch(() => {
        setBook(40);
        setChapter(1);
        setChapterTo(1);
        setTo(15);
      });
  }, []);

  // 시작 장 ~ 끝 장 중 아직 읽지 않은 장의 절을 읽는다
  useEffect(() => {
    if (book === null) return;
    for (let c = chapter; c <= chapterTo; c++) {
      const key = `${book}:${c}`;
      if (loaded[key] || requested.current.has(key)) continue;
      requested.current.add(key);
      api<{ verses: Verse[] }>('GET', `/bible/versions/NKRV/books/${book}/chapters/${c}`)
        .then(r => setLoaded(map => ({ ...map, [key]: r.verses })))
        .catch(() => requested.current.delete(key));
    }
  }, [book, chapter, chapterTo, loaded]);

  const versesOf = (c: number) => (book === null ? undefined : loaded[`${book}:${c}`]);
  const countOf = (c: number) => versesOf(c)?.length ?? 0;
  const lastChapter = book === null ? 1 : BOOK_CHAPTERS[book - 1];

  const changeBook = (value: number) => {
    setBook(value);
    setChapter(1);
    setFrom(1);
    setChapterTo(1);
    setTo(15);
    setSuggested(false);
  };
  const changeChapter = (value: number) => {
    setChapter(value);
    setFrom(1);
    setChapterTo(value);
    setTo(15);
    setSuggested(false);
  };
  const changeFrom = (value: number) => {
    setFrom(value);
    if (chapterTo === chapter && to < value) setTo(value);
    setSuggested(false);
  };
  const changeChapterTo = (value: number) => {
    setChapterTo(value);
    setTo(value === chapter ? Math.max(from, Math.min(to, countOf(value) || to)) : 1);
    setSuggested(false);
  };

  // 끝 절은 끝 장의 절 수를 넘지 않게
  const end = chapterTo === chapter ? Math.max(from, Math.min(to, countOf(chapterTo) || to)) : Math.min(to, countOf(chapterTo) || to);
  const allLoaded = book !== null && Array.from({ length: chapterTo - chapter + 1 }, (_, i) => chapter + i).every(c => !!versesOf(c));
  const picked: (Verse & { chapter: number })[] = [];
  if (allLoaded) {
    for (let c = chapter; c <= chapterTo; c++) {
      for (const v of versesOf(c)!) {
        if ((c > chapter || v.verse >= from) && (c < chapterTo || v.verse <= end)) picked.push({ ...v, chapter: c });
      }
    }
  }
  const crossChapter = chapterTo !== chapter;
  const label =
    book === null ? '' : `${bookName(book, lang)} ${chapter}:${from}${crossChapter ? `-${chapterTo}:${end}` : end > from ? `-${end}` : ''}`;

  const create = async () => {
    if (book === null) return;
    setBusy(true);
    setError(null);
    try {
      const qt = await api<Qt>('POST', '/qts', { book, chapter, verseFrom: from, chapterTo, verseTo: end });
      router.push(`/${lang}/qt/${qt.id}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const numbers = (n: number, min = 1) => Array.from({ length: Math.max(0, n - min + 1) }, (_, i) => min + i);
  const chapterToOptions = numbers(lastChapter, chapter);
  const toOptions = numbers(countOf(chapterTo), crossChapter ? 1 : from);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href={`/${lang}/qt`} className="text-sm text-ink-soft hover:text-indigo">
        ‹ {t.qt.back}
      </Link>
      <h1 className="mt-3 text-[28px] font-bold tracking-tight">{t.qt.pickTitle}</h1>
      {suggested && <p className="mt-2 text-ink-soft">{t.qt.suggested}</p>}

      {book !== null && (
        <div className="mt-8 space-y-4">
          <label className="block text-sm font-medium">
            {t.qt.book}
            <select value={book} onChange={e => changeBook(Number(e.target.value))} className={`${selectClass} mt-1.5`} disabled={busy}>
              {BOOK_CHAPTERS.map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  {bookName(i + 1, lang)}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="text-sm font-medium">{t.qt.start}</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <select value={chapter} onChange={e => changeChapter(Number(e.target.value))} className={selectClass} disabled={busy} aria-label={t.qt.startChapter}>
                {numbers(lastChapter).map(c => (
                  <option key={c} value={c}>
                    {t.qt.chapterN.replace('{n}', String(c))}
                  </option>
                ))}
              </select>
              <select value={from} onChange={e => changeFrom(Number(e.target.value))} className={selectClass} disabled={busy} aria-label={t.qt.startVerse}>
                {numbers(countOf(chapter) || from).map(v => (
                  <option key={v} value={v}>
                    {t.qt.verseN.replace('{n}', String(v))}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-medium">{t.qt.end}</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <select value={chapterTo} onChange={e => changeChapterTo(Number(e.target.value))} className={selectClass} disabled={busy} aria-label={t.qt.endChapter}>
                {chapterToOptions.map(c => (
                  <option key={c} value={c}>
                    {t.qt.chapterN.replace('{n}', String(c))}
                  </option>
                ))}
              </select>
              <select value={end} onChange={e => setTo(Number(e.target.value))} className={selectClass} disabled={busy} aria-label={t.qt.endVerse}>
                {(toOptions.length ? toOptions : [end]).map(v => (
                  <option key={v} value={v}>
                    {t.qt.verseN.replace('{n}', String(v))}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
        </div>
      )}
      <p className="mt-2 text-xs text-ink-soft">{t.qt.maxVerses}</p>

      {picked.length > 0 && (
        <div className="mt-6 max-h-72 overflow-y-auto rounded-2xl bg-sheet px-5 py-4 text-[15px] leading-[1.8]">
          <p className="mb-2 text-sm font-semibold text-indigo">
            {label} · {t.qt.verseCount.replace('{n}', String(picked.length))}
          </p>
          <VerseLines verses={picked} showChapter={crossChapter} />
        </div>
      )}

      {error && (
        <p className="mt-6 text-sm text-seal" role="alert">
          {error}
        </p>
      )}
      <button
        onClick={create}
        disabled={busy || book === null || picked.length === 0}
        className="mt-8 h-[52px] w-full rounded-xl bg-indigo text-[16px] font-semibold text-white disabled:opacity-60"
      >
        {busy ? t.qt.generating : t.qt.generate}
      </button>
    </div>
  );
}

/** 절 목록 — 장을 넘는 본문이면 장이 바뀌는 곳에 장 표시 */
function VerseLines({ verses, showChapter }: { verses: Verse[]; showChapter: boolean }) {
  const { t } = useI18n();
  return (
    <>
      {verses.map((v, i) => {
        const chapterStarts = showChapter && v.chapter !== undefined && (i === 0 || verses[i - 1].chapter !== v.chapter);
        return (
          <Fragment key={`${v.chapter ?? 0}:${v.verse}`}>
            {chapterStarts && <p className={`text-sm font-semibold text-indigo ${i > 0 ? 'mt-3' : ''}`}>{t.qt.chapterN.replace('{n}', String(v.chapter))}</p>}
            <p>
              <sup className="mr-1.5 text-ink-soft">{v.verse}</sup>
              {v.text}
            </p>
          </Fragment>
        );
      })}
    </>
  );
}

/** QT 하나 — 본문 · 해설 · 묵상 질문, 질문마다 내 답과 생각 정리를 적어 저장한다 */
export function QtDetailView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const router = useRouter();
  const date = useDate();
  const { id } = useParams<{ id: string }>();
  const [qt, setQt] = useState<Qt | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [reflection, setReflection] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [tagError, setTagError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Qt>('GET', `/qts/${id}`)
      .then(result => {
        setQt(result);
        setAnswers(result.questions.map((_, i) => result.answers[i] ?? ''));
        setReflection(result.reflection);
        setImages(result.images ?? []);
        setTags(result.tags ?? []);
      })
      .catch(e => setError(errorText(e)));
  }, [id, errorText]);

  const dirty = useMemo(
    () =>
      !!qt &&
      (reflection !== qt.reflection ||
        answers.some((answer, i) => answer !== (qt.answers[i] ?? '')) ||
        images.join('\n') !== (qt.images ?? []).join('\n') ||
        tags.join('\n') !== (qt.tags ?? []).join('\n')),
    [qt, answers, reflection, images, tags],
  );

  // 저장하지 않고 나가려 하면 브라우저가 한 번 묻는다
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const save = async () => {
    setStatus('saving');
    setError(null);
    try {
      // 입력 중인 태그도 함께 저장
      const pending = tagDraft.trim() ? normalizeTag(tagDraft) : null;
      const nextTags = pending && !tags.includes(pending) && tags.length < MAX_TAGS ? [...tags, pending] : tags;
      const result = await api<Qt>('PUT', `/qts/${id}`, { answers, reflection, images, tags: nextTags });
      setTags(result.tags ?? nextTags);
      if (pending) setTagDraft('');
      setQt(result);
      setStatus('saved');
    } catch (e) {
      setError(errorText(e));
      setStatus('idle');
    }
  };

  /** 입력한 글을 태그로 — 쉼표 · 띄어쓰기로 여러 개를 한 번에 넣을 수 있다 */
  const addTags = (text: string) => {
    const parts = text.split(/[\s,]+/).filter(part => part.replace(/#/g, '').trim());
    if (!parts.length) return;
    const next = [...tags];
    for (const part of parts) {
      const tag = normalizeTag(part);
      if (!tag) {
        setTagError(t.qt.tagInvalid);
        return;
      }
      if (next.includes(tag)) continue;
      if (next.length >= MAX_TAGS) {
        setTagError(t.qt.tagTooMany);
        break;
      }
      next.push(tag);
    }
    setTags(next);
    setTagDraft('');
    setStatus('idle');
  };

  /** 고르면 바로 올리고, 받은 주소는 저장할 때 QT 에 붙는다 */
  const addPhotos = async (files: FileList | null) => {
    const picked = Array.from(files ?? []).slice(0, MAX_IMAGES - images.length);
    if (fileRef.current) fileRef.current.value = '';
    if (!picked.length) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      picked.forEach(file => form.append('files', file));
      const { urls } = await uploadForm<{ urls: string[] }>('/qts/images', form);
      setImages(list => [...list, ...urls].slice(0, MAX_IMAGES));
      setStatus('idle');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(t.qt.confirmDelete)) return;
    try {
      await api('DELETE', `/qts/${id}`);
      router.replace(`/${lang}/qt`);
    } catch (e) {
      setError(errorText(e));
    }
  };

  if (!qt) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        {error ? (
          <p className="text-seal" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-ink-soft">…</p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href={`/${lang}/qt`} className="text-sm text-ink-soft hover:text-indigo">
        ‹ {t.qt.back}
      </Link>
      <p className="mt-4 text-sm text-ink-soft">{date(qt.createdAt)}</p>
      <h1 className="mt-1 text-[28px] font-bold tracking-tight break-keep">{qt.title || qt.reference}</h1>
      <p className="mt-1 font-semibold text-indigo">{qt.reference}</p>

      <section className="mt-8 rounded-2xl bg-indigo-soft px-6 py-6 sm:px-8">
        <h2 className="text-sm font-semibold text-indigo">{t.qt.passage}</h2>
        <div className="mt-3 space-y-1 text-[17px] leading-[1.85]">
          <VerseLines verses={qt.verses} showChapter={(qt.chapterTo ?? qt.chapter) !== qt.chapter} />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold">{t.qt.commentary}</h2>
        <div className="mt-3 space-y-4 text-[16px] leading-[1.85] break-keep">
          {qt.commentary.split(/\n\s*\n/).map((paragraph, i) => (
            <p key={i} className="whitespace-pre-line">
              {paragraph.trim()}
            </p>
          ))}
        </div>
        <p className="mt-4 text-xs text-ink-soft">{t.qt.aiNote}</p>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-bold">{t.qt.questions}</h2>
        <ol className="mt-4 space-y-7">
          {qt.questions.map((question, i) => (
            <li key={i}>
              <label htmlFor={`answer-${i}`} className="flex gap-2 text-[16px] font-semibold leading-[1.6] break-keep">
                <span className="text-indigo">{i + 1}.</span>
                <span>{question}</span>
              </label>
              <textarea
                id={`answer-${i}`}
                rows={4}
                maxLength={3000}
                value={answers[i] ?? ''}
                onChange={e => {
                  setAnswers(list => list.map((answer, j) => (j === i ? e.target.value : answer)));
                  setStatus('idle');
                }}
                placeholder={t.qt.answerPlaceholder}
                className={`${textareaClass} mt-3`}
              />
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <label htmlFor="reflection" className="text-lg font-bold">
          {t.qt.reflection}
        </label>
        <textarea
          id="reflection"
          rows={8}
          maxLength={5000}
          value={reflection}
          onChange={e => {
            setReflection(e.target.value);
            setStatus('idle');
          }}
          placeholder={t.qt.reflectionPlaceholder}
          className={`${textareaClass} mt-3`}
        />
      </section>

      <section className="mt-12">
        <label htmlFor="qt-tag" className="text-lg font-bold">
          {t.qt.tags}
        </label>
        <p className="mt-1 text-sm text-ink-soft">{t.qt.tagsHint}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rule bg-sheet px-3 py-2.5 focus-within:border-indigo">
          {tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-indigo-soft py-1 pr-1 pl-3 text-sm font-medium text-indigo">
              <Link href={`/${lang}/qt?tag=${encodeURIComponent(tag)}`} className="hover:underline">
                #{tag}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setTags(list => list.filter(item => item !== tag));
                  setStatus('idle');
                }}
                aria-label={t.qt.removeTag.replace('{tag}', tag)}
                className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-indigo hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3} aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </span>
          ))}
          {tags.length < MAX_TAGS && (
            <input
              id="qt-tag"
              value={tagDraft}
              onChange={e => {
                const value = e.target.value;
                setTagError(null);
                // 띄어쓰기 · 쉼표를 치면 거기까지를 태그로
                if (/[\s,]$/.test(value)) addTags(value);
                else setTagDraft(value);
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  addTags(tagDraft);
                } else if (e.key === 'Backspace' && !tagDraft && tags.length) {
                  setTags(list => list.slice(0, -1));
                  setStatus('idle');
                }
              }}
              onBlur={() => tagDraft.trim() && addTags(tagDraft)}
              placeholder={tags.length ? '' : t.qt.tagPlaceholder}
              maxLength={TAG_MAX_LENGTH + 1}
              className="min-w-[8rem] flex-1 bg-transparent py-1 text-[16px] focus:outline-none"
            />
          )}
        </div>
        {tagError && (
          <p className="mt-2 text-sm text-seal" role="alert">
            {tagError}
          </p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-bold">{t.qt.photos}</h2>
        <p className="mt-1 text-sm text-ink-soft">{t.qt.photosHint}</p>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {images.map(src => (
            <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-indigo-soft">
              <a href={src} target="_blank" rel="noreferrer" className="block h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={t.qt.photoAlt} loading="lazy" className="h-full w-full object-cover" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setImages(list => list.filter(url => url !== src));
                  setStatus('idle');
                }}
                aria-label={t.qt.removePhoto}
                className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}
          {images.length < MAX_IMAGES && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-rule text-sm text-ink-soft hover:border-indigo hover:text-indigo disabled:opacity-60"
            >
              {uploading ? (
                <span className="animate-pulse">{t.qt.uploading}</span>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                  </svg>
                  {t.qt.addPhoto}
                  <span className="text-xs">
                    {images.length}/{MAX_IMAGES}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={e => addPhotos(e.target.files)} />
      </section>

      <div className="mt-8">
        <button onClick={save} disabled={status === 'saving' || uploading || !dirty} className="h-[52px] w-full rounded-xl bg-indigo text-[16px] font-semibold text-white disabled:opacity-50">
          {status === 'saving' ? t.qt.saving : status === 'saved' && !dirty ? t.qt.saved : t.qt.save}
        </button>
        <p className="mt-2 min-h-5 text-center text-sm" role="status">
          {error ? <span className="text-seal">{error}</span> : dirty ? <span className="text-ink-soft">{t.qt.unsaved}</span> : null}
        </p>
      </div>

      <button onClick={remove} className="mt-8 text-sm text-ink-soft underline-offset-4 hover:text-seal hover:underline">
        {t.qt.delete}
      </button>
    </div>
  );
}

/** 홈 — 최근 QT 3개와 새 QT 버튼 */
export function QtPreview() {
  const { lang, t } = useI18n();
  const [qts, setQts] = useState<QtSummary[] | null>(null);

  useEffect(() => {
    api<{ qts: QtSummary[] }>('GET', '/qts')
      .then(result => setQts(result.qts.slice(0, 3)))
      .catch(() => setQts([]));
  }, []);

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{t.qt.recent}</h2>
        <Link href={`/${lang}/qt`} className="text-sm text-ink-soft hover:text-indigo">
          {t.qt.seeAll} ›
        </Link>
      </div>
      {qts && qts.length > 0 && (
        <ul className="mt-3 divide-y divide-rule border-y border-rule">
          {qts.map(qt => (
            <QtRow key={qt.id} qt={qt} />
          ))}
        </ul>
      )}
      {qts && qts.length === 0 && <p className="mt-3 text-ink-soft">{t.qt.empty}</p>}
      <Link href={`/${lang}/qt/new`} className="mt-4 flex h-12 items-center justify-center rounded-xl bg-indigo text-[15px] font-semibold text-white">
        {t.qt.newQt}
      </Link>
    </section>
  );
}
