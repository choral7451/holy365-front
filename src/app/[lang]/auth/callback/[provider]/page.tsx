import { Suspense } from 'react';
import { OAuthCallback } from '@/components/oauth-callback';

export default function CallbackPage() {
  return (
    <Suspense>
      <OAuthCallback />
    </Suspense>
  );
}
