'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { publicApi, type Tokens, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';

/** 로그인 뒤 돌아갈 곳 — 같은 사이트 경로만 받는다 */
export function safeNext(value: string | null, lang: string): string {
  return value && value.startsWith(`/${lang}/`) && !value.startsWith('//') ? value : `/${lang}/bible`;
}

const inputClass = 'mt-1.5 block h-12 w-full rounded-xl border border-rule bg-sheet px-4 text-[16px] focus:border-indigo focus:outline-none';

/** 아이디 · 비밀번호 로그인 — 계정은 관리자가 DB 로 만든다 */
export function AuthForm() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { signIn } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'), lang);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      signIn(await publicApi<{ user: User; tokens: Tokens }>('POST', '/auths/login', { loginId, password }));
      router.replace(next);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:py-24">
      <h1 className="text-[28px] font-bold tracking-tight">{t.auth.loginTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.auth.loginLead}</p>
      <form onSubmit={submit} className="mt-10 space-y-4">
        <label className="block text-sm font-medium">
          {t.auth.loginId}
          <input
            value={loginId}
            onChange={e => setLoginId(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={30}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.auth.password}
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            maxLength={100}
            className={inputClass}
          />
        </label>
        {error && (
          <p className="text-sm text-seal" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="!mt-6 h-[52px] w-full rounded-xl bg-indigo text-[16px] font-semibold text-white disabled:opacity-60">
          {busy ? t.auth.loggingIn : t.auth.loginTitle}
        </button>
      </form>
    </div>
  );
}
