import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Gowun_Batang, IBM_Plex_Sans_KR, Noto_Sans_SC, Noto_Serif_SC } from 'next/font/google';
import { dictionaries, isLocale, LOCALES } from '@/lib/i18n';
import { I18nProvider } from '@/lib/i18n-context';
import { AuthProvider } from '@/lib/auth-context';
import { Header } from '@/components/header';
import '../globals.css';

const scripture = Gowun_Batang({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-scripture', display: 'swap' });
const ui = IBM_Plex_Sans_KR({ weight: ['400', '500', '600'], subsets: ['latin'], variable: '--font-ui', display: 'swap' });
const scriptureZh = Noto_Serif_SC({ weight: ['400', '600'], subsets: ['latin'], variable: '--font-scripture-zh', display: 'swap', preload: false });
const uiZh = Noto_Sans_SC({ weight: ['400', '500'], subsets: ['latin'], variable: '--font-ui-zh', display: 'swap', preload: false });

export function generateStaticParams() {
  return LOCALES.map(lang => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const t = dictionaries[isLocale(lang) ? lang : 'ko'];
  return { title: { default: t.brand, template: `%s | ${t.brand}` }, description: t.home.lead };
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const fonts = [scripture.variable, ui.variable, scriptureZh.variable, uiZh.variable].join(' ');

  return (
    <html lang={lang === 'zh' ? 'zh-CN' : 'ko'} className={fonts}>
      <body className="min-h-dvh">
        <I18nProvider lang={lang}>
          <AuthProvider>
            <Suspense fallback={<div className="h-14 border-b border-rule" />}>
              <Header />
            </Suspense>
            <main>
              <Suspense>{children}</Suspense>
            </main>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
