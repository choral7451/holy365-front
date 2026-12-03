'use client';

import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/lib/i18n-context';
import { SocialButtons } from '@/components/social-buttons';

/** 로그인 뒤 돌아갈 곳 — 같은 사이트 경로만 받는다 */
export function safeNext(value: string | null, lang: string): string {
  return value && value.startsWith(`/${lang}/`) && !value.startsWith('//') ? value : `/${lang}/bible`;
}

/** 로그인은 구글로만 — 처음이면 가입 신청이 접수되고, 관리자가 승인해야 들어올 수 있다 */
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
    </div>
  );
}
