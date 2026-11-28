'use client';

import { useState } from 'react';
import { API_URL } from '@/lib/api';
import { SUPPORT } from '@/lib/legal-content';

/** 문의하기 폼 — 로그인 없이 보낼 수 있다 (POST /holy365/inquiries) */
export function SupportForm({ lang }: { lang: 'ko' | 'en' }) {
  const t = SUPPORT[lang];
  const [category, setCategory] = useState<keyof typeof t.categories>('question');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const send = async () => {
    setState('sending');
    try {
      const response = await fetch(`${API_URL}/holy365/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message, email: email || undefined, client: `web ${lang}` }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setState('sent');
      setMessage('');
    } catch {
      setState('error');
    }
  };

  if (state === 'sent') return <p className="rounded-xl bg-indigo-soft px-5 py-4 text-[15px] text-indigo">{t.form.sent}</p>;

  return (
    <form
      className="space-y-4"
      onSubmit={event => {
        event.preventDefault();
        if (message.trim()) send();
      }}
    >
      <label className="block">
        <span className="text-sm font-semibold">{t.form.category}</span>
        <select value={category} onChange={e => setCategory(e.target.value as keyof typeof t.categories)} className="mt-1.5 h-11 w-full rounded-lg border border-rule bg-sheet px-3 text-[15px]">
          {Object.entries(t.categories).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-semibold">{t.form.message}</span>
        <textarea value={message} onChange={e => setMessage(e.target.value)} rows={6} maxLength={3000} required className="mt-1.5 w-full rounded-lg border border-rule bg-sheet px-3 py-2.5 text-[15px] leading-[1.7]" />
      </label>
      <label className="block">
        <span className="text-sm font-semibold">{t.form.email}</span>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={200} className="mt-1.5 h-11 w-full rounded-lg border border-rule bg-sheet px-3 text-[15px]" />
      </label>
      {state === 'error' && (
        <p className="text-sm text-seal" role="alert">
          {t.form.error}
        </p>
      )}
      <button disabled={!message.trim() || state === 'sending'} className="w-full rounded-lg bg-indigo py-3 text-[15px] font-semibold text-white disabled:opacity-40">
        {state === 'sending' ? t.form.sending : t.form.send}
      </button>
    </form>
  );
}
