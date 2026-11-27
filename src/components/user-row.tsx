'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n-context';
import { fill } from '@/lib/i18n';
import type { UserCard } from '@/lib/types';

export function Avatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full bg-surface object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-indigo-soft font-bold text-indigo" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>
      {name.slice(0, 1)}
    </span>
  );
}

/** 사람 한 줄 — 이름 · 교회 · 이번 주 필사, 오른쪽에 버튼 등 */
export function UserRow({ user, detail, action }: { user: UserCard; detail?: React.ReactNode; action?: React.ReactNode }) {
  const { lang, t } = useI18n();
  return (
    <li className="flex items-center gap-3 py-3">
      <Link href={`/${lang}/u/${user.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={user.name} url={user.iconImageUrl} />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">{user.name}</span>
          <span className="block truncate text-[13px] text-ink-soft">
            {detail ?? [user.church?.name, fill(t.social.weekVerses, { n: user.weekVerses })].filter(Boolean).join(' · ')}
          </span>
        </span>
      </Link>
      {action}
    </li>
  );
}
