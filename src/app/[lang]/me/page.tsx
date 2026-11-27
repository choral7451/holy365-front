import type { Metadata } from 'next';
import { ProgressView } from '@/components/progress-view';
import { dictionaries, isLocale } from '@/lib/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/me'>): Promise<Metadata> {
  const { lang } = await params;
  return { title: dictionaries[isLocale(lang) ? lang : 'ko'].progress.title };
}

export default function MePage() {
  return <ProgressView />;
}
