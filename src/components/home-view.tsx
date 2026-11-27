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
  zh: { text: 'In the beginning God created the heaven and the earth.', ref: 'Genesis 1:1 (KJV)' },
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
    <div className="mx-auto max-w-5xl px-4">
      <section className="grid gap-10 pb-16 pt-12 sm:pt-20 lg:grid-cols-[1fr_1.1fr] lg:items-start">
        <div className="max-w-md">
          <h1 className="font-serif text-[2.1rem] font-bold leading-[1.3] tracking-tight break-keep sm:text-[2.6rem]">{t.home.title}</h1>
          <p className="mt-5 text-[17px] leading-[1.75] text-ink-soft break-keep">{t.home.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user && resume ? (
              <Link href={resume.href} className="rounded-full bg-indigo px-5 py-3 font-medium text-sheet hover:opacity-90">
                {resume.label}
              </Link>
            ) : (
              <Link href={`/${lang}/bible`} className="rounded-full bg-indigo px-5 py-3 font-medium text-sheet hover:opacity-90">
                {t.home.start}
              </Link>
            )}
            {!user && (
              <Link href={`/${lang}/signup`} className="rounded-full border border-ink/20 px-5 py-3 font-medium text-ink hover:bg-sheet">
                {t.home.signup}
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-rule bg-sheet p-6 shadow-[0_1px_0_var(--rule)] sm:p-8">
          <p className="text-sm text-ink-soft">{finished ? t.home.demoDone : t.home.demoHint}</p>
          <div className="mt-4">
            <TypingBox key={lang} text={demo.text} onComplete={() => setFinished(true)} autoFocus={false} />
          </div>
          <p className="text-right font-serif text-sm text-ink-soft">{demo.ref}</p>
        </div>
      </section>

      <section className="grid gap-8 border-t border-rule py-12 sm:grid-cols-3">
        {[
          [t.home.point1Title, t.home.point1],
          [t.home.point2Title, t.home.point2],
          [t.home.point3Title, t.home.point3],
        ].map(([title, body]) => (
          <div key={title}>
            <h2 className="font-serif text-lg font-bold">{title}</h2>
            <p className="mt-2 leading-[1.75] text-ink-soft break-keep">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
