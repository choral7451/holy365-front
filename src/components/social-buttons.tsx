'use client';

import { useState } from 'react';
import { publicApi } from '@/lib/api';
import { useI18n, useErrorText } from '@/lib/i18n-context';

const PROVIDERS = [
  { id: 'kakao', className: 'bg-[#FEE500] text-[#191600]' },
  { id: 'naver', className: 'bg-[#03C75A] text-white' },
  { id: 'google', className: 'bg-sheet text-ink border border-rule' },
] as const;

/** 소셜 로그인 — state 를 만들어 두고 제공자 로그인 화면으로 보낸다. 돌아오면 /auth/callback/{provider} 가 받는다 */
export function SocialButtons({ next }: { next: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const start = async (provider: string) => {
    setBusy(provider);
    setError(null);
    const state = crypto.randomUUID();
    const redirectUri = `${window.location.origin}/${lang}/auth/callback/${provider}`;
    try {
      sessionStorage.setItem('holy365.oauth', JSON.stringify({ state, next }));
      const { url } = await publicApi<{ url: string }>('POST', `/auths/sns/${provider}/authorize-url`, { redirectUri, state });
      window.location.assign(url);
    } catch (e) {
      setError(errorText(e));
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2.5">
      {PROVIDERS.map(provider => (
        <button
          key={provider.id}
          type="button"
          disabled={busy !== null}
          onClick={() => start(provider.id)}
          className={`h-12 w-full rounded-lg text-[15px] font-medium disabled:opacity-60 ${provider.className}`}
        >
          {t.auth[provider.id]}
        </button>
      ))}
      {error && (
        <p className="text-sm text-seal" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
