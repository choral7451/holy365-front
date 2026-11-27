'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';

/** 팔로우 / 팔로잉 — 누르면 바로 바뀌고 실패하면 되돌린다. 로그인 안 했으면 로그인 화면으로 */
export function FollowButton({ userId, initial, size = 'md', onChange }: { userId: string; initial: boolean; size?: 'sm' | 'md'; onChange?: (following: boolean) => void }) {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const [following, setFollowing] = useState(initial);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!user) return router.push(`/${lang}/login?next=${encodeURIComponent(window.location.pathname)}`);
    const next = !following;
    setFollowing(next);
    setBusy(true);
    try {
      await api(next ? 'POST' : 'DELETE', `/users/${userId}/follow`);
      onChange?.(next);
    } catch {
      setFollowing(!next);
    } finally {
      setBusy(false);
    }
  };

  const base = size === 'sm' ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2 text-sm';
  return (
    <button
      type="button"
      disabled={busy}
      onClick={toggle}
      aria-pressed={following}
      className={`shrink-0 rounded-lg font-semibold ${base} ${following ? 'bg-surface text-ink' : 'bg-indigo text-white hover:brightness-95'}`}
    >
      {following ? t.social.following : t.social.follow}
    </button>
  );
}
