import Link from 'next/link';
import { SUPPORT } from '@/lib/legal-content';
import { SupportForm } from '@/components/support-form';

export function SupportPage({ lang, base }: { lang: 'ko' | 'en'; base: string }) {
  const t = SUPPORT[lang];
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
      <h1 className="text-[28px] font-bold tracking-tight sm:text-[32px]">{t.title}</h1>
      <p className="mt-3 text-[16px] leading-[1.7] text-ink-soft break-keep">{t.lead}</p>
      <div className="mt-8">
        <SupportForm lang={lang} />
      </div>
      <section className="mt-12 space-y-5">
        {t.faq.map(([q, a]) => (
          <div key={q}>
            <h2 className="text-[16px] font-bold">{q}</h2>
            <p className="mt-1.5 text-[15px] leading-[1.75] text-ink-soft break-keep">{a}</p>
          </div>
        ))}
      </section>
      <p className="mt-12 flex gap-5 text-sm">
        <Link href={`${base}/privacy`} className="text-indigo">
          {t.links.privacy}
        </Link>
        <Link href={`${base}/terms`} className="text-indigo">
          {t.links.terms}
        </Link>
      </p>
    </div>
  );
}
