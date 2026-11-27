'use client';

import { useState } from 'react';
import { api, writeTokens, type User } from '@/lib/api';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { useRequireAuth } from '@/lib/use-require-auth';
import { fill } from '@/lib/i18n';

const PROVIDER_NAMES: Record<string, string> = { google: 'Google', kakao: 'Kakao', naver: 'NAVER' };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-rule py-8">
      <h2 className="font-serif text-xl font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const inputClass = 'mt-1.5 block h-11 w-full rounded-lg border border-rule bg-sheet px-3.5 text-[16px] focus:border-indigo focus:outline-none focus:ring-2 focus:ring-indigo/30';

export function SettingsView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, setUser } = useRequireAuth();
  const [name, setName] = useState<string | null>(null);
  const [message, setMessage] = useState<{ key: string; text: string; error?: boolean } | null>(null);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [confirmText, setConfirmText] = useState('');

  if (!user) return null;

  const run = async (key: string, action: () => Promise<void>, success: string) => {
    setMessage(null);
    try {
      await action();
      setMessage({ key, text: success });
    } catch (e) {
      setMessage({ key, text: errorText(e), error: true });
    }
  };

  const note = (key: string) =>
    message?.key === key && (
      <p className={`mt-2 text-sm ${message.error ? 'text-seal' : 'text-indigo'}`} role={message.error ? 'alert' : 'status'}>
        {message.text}
      </p>
    );

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-serif text-3xl font-bold">{t.settings.title}</h1>
      <p className="mt-2 text-ink-soft">{user.email ?? ''}</p>

      <Section title={t.settings.profile}>
        <form
          onSubmit={event => {
            event.preventDefault();
            run('profile', async () => setUser(await api<User>('PUT', '/users/me', { name: name ?? user.name })), t.settings.saved);
          }}
        >
          <label className="block">
            <span className="text-sm font-medium text-ink-soft">{t.settings.name}</span>
            <input value={name ?? user.name} maxLength={30} required onChange={e => setName(e.target.value)} className={inputClass} />
          </label>
          <button className="mt-4 rounded-full bg-indigo px-5 py-2 font-medium text-sheet">{t.settings.save}</button>
          {note('profile')}
        </form>
      </Section>

      {user.hasPassword ? (
        <Section title={t.settings.password}>
          <form
            onSubmit={event => {
              event.preventDefault();
              run(
                'password',
                async () => {
                  await api('PUT', '/users/me/password', passwords);
                  setPasswords({ currentPassword: '', newPassword: '' });
                },
                t.settings.passwordChanged,
              );
            }}
            className="space-y-4"
          >
            <label className="block">
              <span className="text-sm font-medium text-ink-soft">{t.settings.currentPassword}</span>
              <input type="password" autoComplete="current-password" required value={passwords.currentPassword} onChange={e => setPasswords({ ...passwords, currentPassword: e.target.value })} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink-soft">{t.settings.newPassword}</span>
              <input type="password" autoComplete="new-password" required value={passwords.newPassword} onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })} className={inputClass} />
              <span className="mt-1 block text-xs text-ink-soft">{t.auth.passwordHint}</span>
            </label>
            <button className="rounded-full bg-indigo px-5 py-2 font-medium text-sheet">{t.settings.changePassword}</button>
            {note('password')}
          </form>
        </Section>
      ) : (
        <Section title={t.settings.account}>
          <p className="text-ink-soft">{fill(t.settings.loggedInWith, { provider: PROVIDER_NAMES[user.provider] ?? user.provider })}</p>
        </Section>
      )}

      <Section title={t.settings.withdraw}>
        <p className="text-ink-soft">{t.settings.withdrawWarning}</p>
        <label className="mt-4 block">
          <span className="text-sm text-ink-soft">{t.settings.withdrawType}</span>
          <input value={confirmText} onChange={e => setConfirmText(e.target.value)} className={inputClass} />
        </label>
        <button
          disabled={confirmText.trim() !== t.settings.withdrawWord}
          onClick={() =>
            run(
              'withdraw',
              async () => {
                await api('DELETE', '/users/me');
                writeTokens(null);
                window.location.replace(`${window.location.origin}/${lang}`);
              },
              '',
            )
          }
          className="mt-4 rounded-full border border-seal px-5 py-2 font-medium text-seal disabled:opacity-40"
        >
          {t.settings.withdrawConfirm}
        </button>
        {note('withdraw')}
      </Section>
    </div>
  );
}
