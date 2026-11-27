'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { api, type User } from '@/lib/api';
import type { Locale } from '@/lib/i18n';
import { useHydrated } from '@/lib/use-hydrated';

function saveLocaleCookie(locale: Locale) {
  document.cookie = `holy365_locale=${locale}; path=/; max-age=31536000; samesite=lax`;
}

function useLocaleSwitch() {
  const { user, setUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  return async (next: Locale) => {
    saveLocaleCookie(next);
    router.push(pathname.replace(/^\/(ko|en)/, `/${next}`));
    if (user) setUser(await api<User>('PUT', '/users/me', { locale: next }).catch(() => user));
  };
}

export function Header() {
  const { lang, t } = useI18n();
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const switchTo = useLocaleSwitch();
  const ready = useHydrated() && !loading;

  const link = (href: string, label: string) => {
    const active = pathname.startsWith(`/${lang}${href}`);
    return (
      <Link href={`/${lang}${href}`} aria-current={active ? 'page' : undefined} className={`text-[16px] ${active ? 'font-semibold text-ink' : 'text-ink hover:text-indigo'}`}>
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-20 bg-paper">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-10 whitespace-nowrap px-4 sm:px-6">
        <Link href={`/${lang}`} className="text-[26px] font-extrabold tracking-[-0.02em] text-indigo">
          HOLY365
        </Link>
        <nav className="hidden items-center gap-7 sm:flex">
          {link('/bible', t.nav.bible)}
          {ready && user && link('/friends', t.nav.friends)}
          {ready && user && link('/me', t.nav.progress)}
        </nav>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <button onClick={() => switchTo(lang === 'ko' ? 'en' : 'ko')} className="text-ink-soft hover:text-ink" aria-label="Language">
            {lang === 'ko' ? 'English' : '한국어'}
          </button>
          {ready &&
            (user ? (
              <div className="hidden items-center gap-4 sm:flex">
                <Link href={`/${lang}/settings`} className="text-ink-soft hover:text-ink">
                  {user.name}
                </Link>
                <button onClick={() => signOut().then(() => router.push(`/${lang}`))} className="text-ink-soft hover:text-ink">
                  {t.nav.logout}
                </button>
              </div>
            ) : (
              <Link href={`/${lang}/login`} className="rounded-md border border-indigo px-4 py-1.5 font-medium text-indigo hover:bg-indigo-soft">
                {t.nav.login}
              </Link>
            ))}
        </div>
      </div>
    </header>
  );
}

const TAB_ICONS: Record<string, React.ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  bible: <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zm0 15A1.5 1.5 0 0 0 6.5 21H19M9 7h6" />,
  me: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
  friends: <path d="M16 21v-1.5A3.5 3.5 0 0 0 12.5 16h-5A3.5 3.5 0 0 0 4 19.5V21M10 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm8-6.5a3.5 3.5 0 0 1 0 6.5M22 21v-1.5a3.5 3.5 0 0 0-2.5-3.35" />,
  settings: <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-5v2m0 14v2m9-9h-2M5 12H3m15.4-6.4-1.4 1.4M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6" />,
};

/** 모바일 하단 탭 — 아트인포 앱과 같은 구성 */
export function TabBar() {
  const { lang, t } = useI18n();
  const pathname = usePathname();
  const { user } = useAuth();
  const ready = useHydrated();

  const tabs = [
    { key: 'home', href: `/${lang}`, label: t.nav.home, active: pathname === `/${lang}` },
    { key: 'bible', href: `/${lang}/bible`, label: t.nav.bible, active: pathname.startsWith(`/${lang}/bible`) || pathname.startsWith(`/${lang}/write`) },
    { key: 'friends', href: ready && user ? `/${lang}/friends` : `/${lang}/login?next=/${lang}/friends`, label: t.nav.friends, active: pathname.startsWith(`/${lang}/friends`) || pathname.startsWith(`/${lang}/u/`) || pathname.startsWith(`/${lang}/church`) },
    { key: 'me', href: ready && user ? `/${lang}/me` : `/${lang}/login?next=/${lang}/me`, label: t.nav.progress, active: pathname.startsWith(`/${lang}/me`) || pathname.startsWith(`/${lang}/settings`) },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-paper pb-[env(safe-area-inset-bottom)] sm:hidden">
      <ul className="grid grid-cols-4">
        {tabs.map(tab => (
          <li key={tab.key}>
            <Link href={tab.href} aria-current={tab.active ? 'page' : undefined} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${tab.active ? 'text-indigo' : 'text-ink-soft'}`}>
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {TAB_ICONS[tab.key]}
              </svg>
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
