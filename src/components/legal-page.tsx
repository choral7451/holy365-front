import type { LegalDoc } from '@/lib/legal-content';

/** 약관·방침 본문 — 읽기 좋은 폭(65자 안팎)과 줄 간격, 긴 단어는 줄바꿈 */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
      <h1 className="text-[28px] font-bold tracking-tight sm:text-[32px]">{doc.title}</h1>
      <p className="mt-2 text-sm text-ink-soft">{doc.updated}</p>
      <p className="mt-6 text-[16px] leading-[1.8] break-keep [overflow-wrap:anywhere]">{doc.intro}</p>
      {doc.sections.map(section => (
        <section key={section.title} className="mt-9">
          <h2 className="text-[18px] font-bold">{section.title}</h2>
          <ul className="mt-3 space-y-2.5">
            {section.body.map(line => (
              <li key={line} className="text-[15px] leading-[1.8] text-ink break-keep [overflow-wrap:anywhere]">
                {line}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
