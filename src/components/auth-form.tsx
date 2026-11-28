'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/lib/i18n-context';
import { SocialButtons } from '@/components/social-buttons';

/** 로그인 뒤 돌아갈 곳 — 같은 사이트 경로만 받는다 */
export function safeNext(value: string | null, lang: string): string {
  return value && value.startsWith(`/${lang}/`) && !value.startsWith('//') ? value : `/${lang}/bible`;
}

/** 가입·로그인은 소셜로만 — 처음이면 자동으로 가입된다 */
export function AuthForm() {
  const { lang, t } = useI18n();
  const next = safeNext(useSearchParams().get('next'), lang);

  return (
    <div className="mx-auto max-w-sm px-4 py-16 sm:py-24">
      <h1 className="text-[28px] font-bold tracking-tight">{t.auth.loginTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.auth.loginLead}</p>
      <div className="mt-10">
        <SocialButtons next={next} />
      </div>
      <p className="mt-8 text-center text-xs leading-relaxed text-ink-soft break-keep">{t.auth.terms}</p>
      <p className="mt-2 flex justify-center gap-4 text-xs">
        <Link href={`/${lang}/terms`} className="text-indigo">
          {lang === 'en' ? 'Terms' : '이용약관'}
        </Link>
        <Link href={`/${lang}/privacy`} className="text-indigo">
          {lang === 'en' ? 'Privacy' : '개인정보처리방침'}
        </Link>
      </p>
    </div>
  );
}
