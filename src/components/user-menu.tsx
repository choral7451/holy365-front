'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';
import { Avatar } from '@/components/user-row';

/** 헤더 프로필 사진 → 내 필사 · 설정 · 로그아웃 */
export function UserMenu() {
  const { lang, t } = useI18n();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;
  const item = 'block w-full px-4 py-2.5 text-left text-[15px] hover:bg-sheet';

  return (
    <div ref={ref} className="relative hidden sm:block">
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={user.name} className="block rounded-full">
        <Avatar name={user.name} url={user.iconImageUrl} size={34} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-30 w-48 overflow-hidden rounded-xl border border-rule bg-paper py-1 shadow-lg">
          <p className="truncate px-4 pb-2 pt-2.5 text-sm font-semibold">{user.name}</p>
          <div className="h-px bg-rule" />
          <Link role="menuitem" href={`/${lang}/me`} onClick={() => setOpen(false)} className={item}>
            {t.nav.progress}
          </Link>
          <Link role="menuitem" href={`/${lang}/settings`} onClick={() => setOpen(false)} className={item}>
            {t.nav.settings}
          </Link>
          {user.role === 'admin' && (
            <Link role="menuitem" href={`/${lang}/admin`} onClick={() => setOpen(false)} className={item}>
              {t.nav.admin}
            </Link>
          )}
          <div className="h-px bg-rule" />
          <button role="menuitem" onClick={() => signOut().then(() => router.push(`/${lang}/login`))} className={`${item} text-ink-soft`}>
            {t.nav.logout}
          </button>
        </div>
      )}
    </div>
  );
}
