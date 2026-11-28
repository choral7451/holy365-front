import type { Metadata } from 'next';
import Link from 'next/link';
import { Inter } from 'next/font/google';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = { title: { default: 'HOLY365', template: '%s | HOLY365' }, description: 'HOLY365 — copy the King James Bible, verse by verse.' };

/** iOS 앱용 영어 페이지 (개인정보처리방침 · 이용약관 · 고객지원) — 한국어 웹과 따로 둔다 */
export default function AppPagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh">
        <header className="border-b border-rule">
          <div className="mx-auto flex h-14 max-w-2xl items-center gap-6 px-5 text-sm">
            <Link href="/app/support" className="text-[20px] font-extrabold tracking-[-0.02em] text-indigo">
              HOLY365
            </Link>
            <nav className="ml-auto flex gap-4 text-ink-soft">
              <Link href="/app/privacy">Privacy</Link>
              <Link href="/app/terms">Terms</Link>
              <Link href="/app/support">Support</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
