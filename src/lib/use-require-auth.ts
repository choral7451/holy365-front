'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';

/** 로그인하지 않았으면 로그인 화면으로 (돌아올 주소를 붙여서) */
export function useRequireAuth() {
  const auth = useAuth();
  const { lang } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!auth.loading && !auth.user) router.replace(`/${lang}/login?next=${encodeURIComponent(pathname)}`);
  }, [auth.loading, auth.user, lang, pathname, router]);

  return auth;
}
