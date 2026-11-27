import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { WriteView } from '@/components/write-view';
import { BOOK_CHAPTERS, bookName } from '@/lib/books';
import { dictionaries, fill, isLocale } from '@/lib/i18n';

type Props = PageProps<'/[lang]/write/[version]/[book]/[chapter]'>;

async function parse(params: Props['params']) {
  const { lang, version, book, chapter } = await params;
  const b = Number(book);
  const c = Number(chapter);
  if (!Number.isInteger(b) || b < 1 || b > 66 || !Number.isInteger(c) || c < 1 || c > BOOK_CHAPTERS[b - 1]) notFound();
  return { lang: isLocale(lang) ? lang : 'ko', version, book: b, chapter: c };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, book, chapter } = await parse(params);
  return { title: fill(dictionaries[lang].bible.chapterOf, { book: bookName(book, lang), chapter }) };
}

async function WriteRoute({ params }: { params: Props['params'] }) {
  const { version, book, chapter } = await parse(params);
  return <WriteView key={`${version}-${book}-${chapter}`} version={version} book={book} chapter={chapter} />;
}

export default function WritePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-72 max-w-2xl animate-pulse rounded-2xl bg-sheet" />}>
      <WriteRoute params={params} />
    </Suspense>
  );
}
