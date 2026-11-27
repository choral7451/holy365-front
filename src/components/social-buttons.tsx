'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { publicApi, type Tokens, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n, useErrorText } from '@/lib/i18n-context';

const PROVIDERS = [
  { id: 'kakao', className: 'bg-[#FEE500] text-[#191919]', mark: <path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9l-1 3.6c-.1.3.3.6.6.4l4.2-2.8h1C17 18 21 14.9 21 11s-4-7-9-7z" fill="currentColor" /> },
  { id: 'naver', className: 'bg-[#03C75A] text-white', mark: <path d="M14.6 12.4 9.2 4.5H4.5v15h4.9v-7.9l5.4 7.9h4.7v-15h-4.9z" fill="currentColor" /> },
  {
    id: 'google',
    className: 'bg-paper text-ink border border-rule',
    mark: (
      <>
        <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285F4" />
        <path d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853" />
        <path d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" fill="#FBBC05" />
        <path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" fill="#EA4335" />
      </>
    ),
  },
] as const;

/** 소셜 로그인 — state 를 만들어 두고 제공자 로그인 화면으로 보낸다. 돌아오면 /auth/callback/{provider} 가 받는다 */
export function SocialButtons({ next }: { next: string }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { signIn } = useAuth();
  const router = useRouter();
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

  /** 로컬 개발 전용 — 서버 .env 에 HOLY365_DEV_LOGIN=true 일 때만 동작한다 */
  const devLogin = async () => {
    try {
      signIn(await publicApi<{ user: User; tokens: Tokens }>('POST', '/auths/dev', { locale: lang }));
      router.replace(next);
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <div className="space-y-3">
      {PROVIDERS.map(provider => (
        <button
          key={provider.id}
          type="button"
          disabled={busy !== null}
          onClick={() => start(provider.id)}
          className={`relative flex h-[52px] w-full items-center justify-center rounded-xl text-[15px] font-semibold disabled:opacity-60 ${provider.className}`}
        >
          <svg viewBox="0 0 24 24" className="absolute left-5 size-5" aria-hidden>
            {provider.mark}
          </svg>
          {t.auth[provider.id]}
        </button>
      ))}
      {error && (
        <p className="pt-1 text-sm text-seal" role="alert">
          {error}
        </p>
      )}
      {process.env.NODE_ENV === 'development' && (
        <button type="button" onClick={devLogin} className="w-full pt-3 text-center text-xs text-ink-soft underline underline-offset-4">
          Dev login (local only)
        </button>
      )}
    </div>
  );
}
