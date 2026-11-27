'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { publicApi, type Tokens, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { safeNext } from '@/components/auth-form';

export function OAuthCallback() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { signIn } = useAuth();
  const router = useRouter();
  const { provider } = useParams<{ provider: string }>();
  const search = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    void (async () => {
    const code = search.get('code');
    const state = search.get('state');
    let saved: { state?: string; next?: string } = {};
    try {
      saved = JSON.parse(sessionStorage.getItem('holy365.oauth') ?? '{}');
      sessionStorage.removeItem('holy365.oauth');
    } catch {
      // 저장소를 못 읽으면 state 확인 실패로 처리
    }

    if (!code || !state || state !== saved.state) {
      setError(t.auth.stateMismatch);
      return;
    }

    publicApi<{ user: User; tokens: Tokens }>('POST', '/auths/sns', {
      provider,
      code,
      state,
      redirectUri: `${window.location.origin}/${lang}/auth/callback/${provider}`,
      locale: lang,
    })
      .then(result => {
        signIn(result);
        router.replace(safeNext(saved.next ?? null, lang));
      })
      .catch(e => setError(errorText(e)));
    })();
  }, [search, provider, lang, t, signIn, router, errorText]);

  return (
    <div className="mx-auto max-w-sm px-4 py-24 text-center">
      {error ? (
        <>
          <p className="text-seal" role="alert">
            {error}
          </p>
          <Link href={`/${lang}/login`} className="mt-6 inline-block font-medium text-indigo underline-offset-4 hover:underline">
            {t.auth.backToLogin}
          </Link>
        </>
      ) : (
        <p className="text-ink-soft" role="status">
          {t.auth.callback}
        </p>
      )}
    </div>
  );
}
