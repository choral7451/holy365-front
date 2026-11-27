'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { TypingBox } from '@/components/typing-box';
import { bookName, fill } from '@/lib/i18n-helpers';

const DEMO = {
  ko: { text: '태초에 하나님이 천지를 창조하시니라', ref: '창세기 1:1 (개역개정)' },
  en: { text: 'In the beginning God created the heaven and the earth.', ref: 'Genesis 1:1 (KJV)' },
};

interface Summary {
  versions: { code: string; last: { book: number; chapter: number } | null }[];
}

export function HomeView() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const [finished, setFinished] = useState(false);
  const [resume, setResume] = useState<{ href: string; label: string } | null>(null);
  const demo = DEMO[lang];

  useEffect(() => {
    if (!user) return;
    api<Summary>('GET', '/progress/summary')
      .then(summary => {
        const version = summary.versions.find(item => item.last);
        if (version?.last) {
          setResume({
            href: `/${lang}/write/${version.code}/${version.last.book}/${version.last.chapter}`,
            label: fill(t.bible.resume, { book: bookName(version.last.book, lang), chapter: version.last.chapter }),
          });
        }
      })
      .catch(() => undefined);
  }, [user, lang, t]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <section className="pb-14 pt-10 sm:pt-16">
        <h1 className="max-w-xl text-[30px] font-bold leading-[1.35] tracking-[-0.03em] break-keep sm:text-[40px]">{t.home.title}</h1>
        <p className="mt-4 max-w-lg text-[16px] leading-[1.7] text-ink-soft break-keep sm:text-[17px]">{t.home.lead}</p>
        <div className="mt-8 flex flex-wrap gap-2.5">
          <Link href={user && resume ? resume.href : `/${lang}/bible`} className="rounded-lg bg-indigo px-5 py-3 text-[15px] font-semibold text-white hover:brightness-95">
            {user && resume ? resume.label : t.home.start}
          </Link>
          {!user && (
            <Link href={`/${lang}/login`} className="rounded-lg bg-surface px-5 py-3 text-[15px] font-semibold text-ink hover:brightness-95">
              {t.home.signup}
            </Link>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-rule p-6 sm:p-9">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-bold">{t.home.demoTitle}</h2>
          <span className="text-sm text-ink-soft">{demo.ref}</span>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{finished ? t.home.demoDone : t.home.demoHint}</p>
        <div className="mt-6">
          <TypingBox key={lang} text={demo.text} onComplete={() => setFinished(true)} autoFocus={false} />
        </div>
      </section>

      <section className="grid gap-x-10 gap-y-8 py-14 sm:grid-cols-3">
        {[
          [t.home.point1Title, t.home.point1],
          [t.home.point2Title, t.home.point2],
          [t.home.point3Title, t.home.point3],
        ].map(([title, body]) => (
          <div key={title}>
            <h2 className="text-[17px] font-bold">{title}</h2>
            <p className="mt-2 text-[15px] leading-[1.7] text-ink-soft break-keep">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
