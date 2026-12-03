'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';
import { useHydrated } from '@/lib/use-hydrated';
import { safeNext } from '@/components/auth-form';

/** 로그인하지 않아도 열리는 화면 — 로그인 · 소셜 콜백 · 약관 · 개인정보처리방침 · 고객지원 */
const PUBLIC_PATHS = ['/login', '/auth/callback', '/terms', '/privacy', '/support'];

export function isPublicPath(pathname: string, lang: string): boolean {
  const rest = pathname.slice(`/${lang}`.length);
  return PUBLIC_PATHS.some(path => rest === path || rest.startsWith(`${path}/`));
}

/**
 * 모든 화면은 로그인(승인된 사용자)해야 쓸 수 있다 — 첫 화면도 로그인 화면이다.
 * 로그인 전에는 헤더·탭 없이 공개 화면만 그리고, 나머지 주소는 로그인 화면으로 보낸다(돌아올 주소를 붙여서).
 * 실제 데이터는 서버가 승인된 토큰으로만 내준다 — 이 게이트는 화면을 가리는 역할.
 */
export function AuthGate({ chrome, tabBar, children }: { chrome: React.ReactNode; tabBar: React.ReactNode; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { lang, t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const hydrated = useHydrated();

  const isPublic = isPublicPath(pathname, lang);
  const onLogin = pathname === `/${lang}/login`;
  const ready = hydrated && !loading;

  useEffect(() => {
    if (!ready) return;
    if (!user && !isPublic) {
      const next = pathname === `/${lang}` ? '' : `?next=${encodeURIComponent(pathname)}`;
      router.replace(`/${lang}/login${next}`);
    } else if (user && onLogin) {
      router.replace(safeNext(search.get('next'), lang));
    }
  }, [ready, user, isPublic, onLogin, pathname, lang, router, search]);

  if (!ready || (!user && !isPublic) || (user && onLogin)) {
    return (
      <p className="py-32 text-center text-ink-soft" role="status">
        {t.auth.checking}
      </p>
    );
  }

  if (!user) {
    return (
      <>
        <header className="mx-auto flex h-16 max-w-5xl items-center px-4 sm:px-6">
          <Link href={`/${lang}/login`} className="text-[26px] font-extrabold tracking-[-0.02em] text-indigo">
            HOLY365
          </Link>
        </header>
        <main>{children}</main>
      </>
    );
  }

  return (
    <>
      {chrome}
      <main className="pb-20 sm:pb-0">{children}</main>
      {tabBar}
    </>
  );
}
