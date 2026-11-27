'use client';

import { useState } from 'react';
import { api, writeTokens, type User } from '@/lib/api';
import { useErrorText, useI18n } from '@/lib/i18n-context';
import { useRequireAuth } from '@/lib/use-require-auth';
import { fill } from '@/lib/i18n';
import { ChurchPicker } from '@/components/church-picker';

const PROVIDER_NAMES: Record<string, string> = { google: 'Google', kakao: 'Kakao', naver: 'NAVER', dev: 'Dev' };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-rule py-8">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const inputClass = 'mt-1.5 block h-12 w-full rounded-xl border border-rule bg-sheet px-4 text-[16px] focus:outline-none';

export function SettingsView() {
  const { lang, t } = useI18n();
  const errorText = useErrorText();
  const { user, setUser } = useRequireAuth();
  const [name, setName] = useState<string | null>(null);
  const [message, setMessage] = useState<{ key: string; text: string; error?: boolean } | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [picking, setPicking] = useState(false);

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
    message?.key === key &&
    message.text && (
      <p className={`mt-2 text-sm ${message.error ? 'text-seal' : 'text-indigo'}`} role={message.error ? 'alert' : 'status'}>
        {message.text}
      </p>
    );

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-[28px] font-bold tracking-tight">{t.settings.title}</h1>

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
          <button className="mt-4 rounded-lg bg-indigo px-5 py-2.5 font-semibold text-white">{t.settings.save}</button>
          {note('profile')}
        </form>
      </Section>

      <Section title={t.settings.church}>
        <p className="text-sm text-ink-soft">{t.settings.churchHint}</p>
        {picking ? (
          <div className="mt-4">
            <ChurchPicker onDone={() => setPicking(false)} />
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="flex-1 text-[16px] font-medium">{user.church ? `${user.church.name} · ${user.church.region}` : <span className="text-ink-soft">{t.settings.churchNone}</span>}</span>
            <button onClick={() => setPicking(true)} className="rounded-lg bg-surface px-4 py-2 text-sm font-semibold">
              {user.church ? t.settings.churchChange : t.social.addChurch}
            </button>
            {user.church && (
              <button onClick={() => run('church', async () => setUser(await api<User>('PUT', '/users/me', { churchId: null })), '')} className="text-sm text-ink-soft">
                {t.settings.churchRemove}
              </button>
            )}
          </div>
        )}
      </Section>

      <Section title={t.settings.privacy}>
        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="block font-medium">{t.settings.profilePublic}</span>
            <span className="mt-1 block text-sm text-ink-soft">{t.settings.profilePublicHint}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={user.profilePublic}
            onChange={event => run('privacy', async () => setUser(await api<User>('PUT', '/users/me', { profilePublic: event.target.checked })), '')}
            className="peer sr-only"
          />
          <span aria-hidden className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-indigo peer-focus-visible:ring-offset-2 ${user.profilePublic ? 'bg-indigo' : 'bg-mist'}`}>
            <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-transform ${user.profilePublic ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </span>
        </label>
        {note('privacy')}
      </Section>

      <Section title={t.settings.account}>
        <p className="text-ink-soft">{fill(t.settings.loggedInWith, { provider: PROVIDER_NAMES[user.provider] ?? user.provider })}</p>
        {user.email && <p className="mt-1 text-ink-soft">{user.email}</p>}
      </Section>

      <Section title={t.settings.withdraw}>
        <p className="text-ink-soft">{t.settings.withdrawWarning}</p>
        <label className="mt-4 block">
          <span className="text-sm text-ink-soft">{t.settings.withdrawType}</span>
          <input value={confirmText} onChange={e => setConfirmText(e.target.value)} className={inputClass} />
        </label>
        <button
          disabled={confirmText.trim().toLowerCase() !== t.settings.withdrawWord}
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
          className="mt-4 rounded-lg border border-seal px-5 py-2.5 font-semibold text-seal disabled:opacity-40"
        >
          {t.settings.withdrawConfirm}
        </button>
        {note('withdraw')}
      </Section>
    </div>
  );
}
