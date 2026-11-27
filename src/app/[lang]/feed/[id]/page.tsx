import { Suspense } from 'react';
import { PostDetail } from '@/components/post-detail';

async function PostRoute({ params }: { params: PageProps<'/[lang]/feed/[id]'>['params'] }) {
  const { id } = await params;
  return <PostDetail key={id} postId={id} />;
}

export default function PostPage({ params }: PageProps<'/[lang]/feed/[id]'>) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-96 max-w-xl animate-pulse rounded-2xl bg-sheet" />}>
      <PostRoute params={params} />
    </Suspense>
  );
}
