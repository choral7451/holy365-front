'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import type { Locale } from '@/lib/i18n';
import { useHydrated } from '@/lib/use-hydrated';

function saveLocaleCookie(locale: Locale) {
  document.cookie = `holy365_locale=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function Header() {
  const { lang, t } = useI18n();
  const { user, loading, signOut, setUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const ready = hydrated && !loading;

  const switchTo = async (next: Locale) => {
    saveLocaleCookie(next);
    router.push(pathname.replace(/^\/(ko|zh)/, `/${next}`));
    if (user) setUser(await api('PUT', '/users/me', { locale: next }).catch(() => user) as typeof user);
  };

  const link = (href: string, label: string) => {
    const active = pathname.startsWith(`/${lang}${href}`);
    return (
      <Link href={`/${lang}${href}`} aria-current={active ? 'page' : undefined} className={`px-1 py-2 text-[15px] ${active ? 'text-ink font-semibold' : 'text-ink-soft hover:text-ink'}`}>
        {label}
      </Link>
    );
  };

  return (
    <header className="border-b border-rule bg-paper/90 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 whitespace-nowrap px-4 sm:gap-5">
        <Link href={`/${lang}`} className="font-serif text-lg font-bold tracking-tight text-ink sm:text-xl">
          {t.brand}
        </Link>
        <nav className="flex items-center gap-3 sm:gap-4">
          {link('/bible', t.nav.bible)}
          {ready && user && link('/me', t.nav.progress)}
        </nav>
        <div className="ml-auto flex items-center gap-2.5 text-sm sm:gap-3">
          <div className="flex rounded-full border border-rule p-0.5" role="group" aria-label="Language">
            {(['ko', 'zh'] as const).map(code => (
              <button
                key={code}
                onClick={() => code !== lang && switchTo(code)}
                aria-pressed={code === lang}
                className={`rounded-full px-2 py-1 sm:px-2.5 ${code === lang ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`}
              >
                {code === 'ko' ? '한국어' : '中文'}
              </button>
            ))}
          </div>
          {ready &&
            (user ? (
              <div className="hidden items-center gap-3 sm:flex">
                <Link href={`/${lang}/settings`} className="text-ink-soft hover:text-ink">
                  {user.name}
                </Link>
                <button onClick={() => signOut().then(() => router.push(`/${lang}`))} className="text-ink-soft hover:text-ink">
                  {t.nav.logout}
                </button>
              </div>
            ) : (
              <Link href={`/${lang}/login`} className="rounded-full bg-indigo px-3.5 py-1.5 font-medium text-sheet hover:opacity-90">
                {t.nav.login}
              </Link>
            ))}
          {ready && user && (
            <Link href={`/${lang}/settings`} className="text-ink-soft sm:hidden" aria-label={t.nav.settings}>
              {t.nav.settings}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
