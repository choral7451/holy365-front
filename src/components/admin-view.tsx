'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { fill } from '@/lib/i18n';
import { Avatar } from '@/components/user-row';

type Role = User['role'];

const BADGE: Record<Role, string> = {
  pending: 'bg-seal/10 text-seal',
  user: 'bg-indigo-soft text-indigo',
  admin: 'bg-ink text-paper',
};

/** 관리자 — 가입 신청한 사람을 승인하거나 승인을 해제한다 (서버가 매번 관리자인지 확인한다) */
export function AdminView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ users: User[] }>('GET', '/admin/users')
      .then(result => setUsers(result.users))
      .catch(e => setError(errorText(e)));
  }, [errorText]);

  useEffect(() => {
    if (me?.role === 'admin') void Promise.resolve().then(load);
  }, [me?.role, load]);

  const change = async (id: string, role: Role) => {
    setBusy(id);
    setError(null);
    try {
      const updated = await api<User>('PUT', `/admin/users/${id}/role`, { role });
      setUsers(list => list?.map(user => (user.id === id ? updated : user)) ?? null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  if (me && me.role !== 'admin') {
    return <p className="mx-auto max-w-5xl px-4 py-24 text-center text-ink-soft sm:px-6">{t.errors['HOLY365-AUTH-014']}</p>;
  }

  const date = (value: string) => new Date(value).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US');
  const pendingCount = users?.filter(user => user.role === 'pending').length ?? 0;
  const button = 'h-9 rounded-lg px-3 text-sm font-semibold disabled:opacity-50';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-[28px] font-bold tracking-tight">
        {t.admin.title}
        {pendingCount > 0 && <span className="ml-2 align-middle text-base font-semibold text-seal">{pendingCount}</span>}
      </h1>
      <p className="mt-2 text-ink-soft">{t.admin.lead}</p>

      {error && (
        <p className="mt-6 text-sm text-seal" role="alert">
          {error}
        </p>
      )}

      {users === null ? (
        !error && <p className="mt-10 text-ink-soft">…</p>
      ) : users.length === 0 ? (
        <p className="mt-10 text-ink-soft">{t.admin.empty}</p>
      ) : (
        <ul className="mt-8 divide-y divide-rule border-y border-rule">
          {users.map(user => {
            const self = user.id === me?.id;
            return (
              <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                <Avatar name={user.name} url={user.iconImageUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{user.name}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE[user.role]}`}>{t.admin[user.role]}</span>
                    {self && <span className="shrink-0 text-xs text-ink-soft">({t.admin.me})</span>}
                  </p>
                  <p className="truncate text-sm text-ink-soft">
                    {user.email ?? user.provider} · {fill(t.admin.joined, { date: date(user.createdAt) })}
                  </p>
                </div>
                {!self && (
                  <div className="flex gap-2">
                    {user.role === 'pending' ? (
                      <button disabled={busy === user.id} onClick={() => change(user.id, 'user')} className={`${button} bg-indigo text-white`}>
                        {t.admin.approve}
                      </button>
                    ) : (
                      <button disabled={busy === user.id} onClick={() => change(user.id, 'pending')} className={`${button} bg-surface`}>
                        {t.admin.revoke}
                      </button>
                    )}
                    {user.role === 'user' && (
                      <button disabled={busy === user.id} onClick={() => change(user.id, 'admin')} className={`${button} border border-rule`}>
                        {t.admin.makeAdmin}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
