import { Suspense } from 'react';
import { ChurchView } from '@/components/church-view';

async function ChurchRoute({ params }: { params: PageProps<'/[lang]/church/[id]'>['params'] }) {
  const { id } = await params;
  return <ChurchView key={id} churchId={id} />;
}

export default function ChurchPage({ params }: PageProps<'/[lang]/church/[id]'>) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-72 max-w-3xl animate-pulse rounded-2xl bg-sheet" />}>
      <ChurchRoute params={params} />
    </Suspense>
  );
}
