'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { publicApi, type Tokens, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { SocialButtons } from '@/components/social-buttons';

/** 로그인 뒤 돌아갈 곳 — 같은 사이트 경로만 받는다 */
export function safeNext(value: string | null, lang: string): string {
  return value && value.startsWith(`/${lang}/`) && !value.startsWith('//') ? value : `/${lang}/bible`;
}

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { signIn } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'), lang);
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = mode === 'signup' ? { ...form, locale: lang } : { email: form.email, password: form.password };
      signIn(await publicApi<{ user: User; tokens: Tokens }>('POST', mode === 'signup' ? '/auths/signup' : '/auths/login', body));
      router.replace(next);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const field = (key: keyof typeof form, label: string, type: string, autoComplete: string, hint?: string) => (
    <label className="block">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <input
        type={type}
        required
        autoComplete={autoComplete}
        value={form[key]}
        onChange={event => setForm({ ...form, [key]: event.target.value })}
        className="mt-1.5 block h-12 w-full rounded-lg border border-rule bg-sheet px-3.5 text-[16px] text-ink focus:border-indigo focus:outline-none focus:ring-2 focus:ring-indigo/30"
      />
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="font-serif text-3xl font-bold">{mode === 'login' ? t.auth.loginTitle : t.auth.signupTitle}</h1>

      <div className="mt-8">
        <SocialButtons next={next} />
      </div>

      <div className="my-7 flex items-center gap-3 text-sm text-ink-soft">
        <span className="h-px flex-1 bg-rule" />
        {t.auth.or}
        <span className="h-px flex-1 bg-rule" />
      </div>

      <form onSubmit={submit} className="space-y-4">
        {mode === 'signup' && field('name', t.auth.name, 'text', 'nickname')}
        {field('email', t.auth.email, 'email', 'email')}
        {field('password', t.auth.password, 'password', mode === 'signup' ? 'new-password' : 'current-password', mode === 'signup' ? t.auth.passwordHint : undefined)}
        {error && (
          <p className="text-sm text-seal" role="alert">
            {error}
          </p>
        )}
        <button disabled={busy} className="h-12 w-full rounded-lg bg-indigo font-medium text-sheet hover:opacity-90 disabled:opacity-60">
          {mode === 'login' ? t.auth.loginButton : t.auth.signupButton}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        {mode === 'login' ? t.auth.noAccount : t.auth.hasAccount}{' '}
        <Link href={`/${lang}/${mode === 'login' ? 'signup' : 'login'}?next=${encodeURIComponent(next)}`} className="font-medium text-indigo underline-offset-4 hover:underline">
          {mode === 'login' ? t.auth.goSignup : t.auth.goLogin}
        </Link>
      </p>
    </div>
  );
}
