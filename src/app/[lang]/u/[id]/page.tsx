import { Suspense } from 'react';
import { ProfileProgress } from '@/components/progress-view';

async function ProfileRoute({ params }: { params: PageProps<'/[lang]/u/[id]'>['params'] }) {
  const { id } = await params;
  return <ProfileProgress key={id} userId={id} />;
}

export default function ProfilePage({ params }: PageProps<'/[lang]/u/[id]'>) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-72 max-w-4xl animate-pulse rounded-2xl bg-sheet" />}>
      <ProfileRoute params={params} />
    </Suspense>
  );
}
