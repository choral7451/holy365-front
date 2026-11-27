import type { Metadata } from 'next';
import { BibleView } from '@/components/bible-view';
import { dictionaries, isLocale } from '@/lib/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/bible'>): Promise<Metadata> {
  const { lang } = await params;
  return { title: dictionaries[isLocale(lang) ? lang : 'ko'].bible.title };
}

export default function BiblePage() {
  return <BibleView />;
}
