import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Inter, Noto_Sans_KR } from 'next/font/google';
import { dictionaries, ENABLED_LOCALES, isLocale } from '@/lib/i18n';
import { I18nProvider } from '@/lib/i18n-context';
import { AuthProvider } from '@/lib/auth-context';
import { Header, TabBar } from '@/components/header';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const kr = Noto_Sans_KR({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-kr', display: 'swap', preload: false });

export function generateStaticParams() {
  return ENABLED_LOCALES.map(lang => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const t = dictionaries[isLocale(lang) ? lang : 'ko'];
  return { title: { default: t.brand, template: `%s | ${t.brand}` }, description: t.home.lead };
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang) || !ENABLED_LOCALES.includes(lang)) notFound();
  const fonts = [inter.variable, kr.variable].join(' ');

  return (
    <html lang={lang} className={fonts}>
      <body className="min-h-dvh">
        <I18nProvider lang={lang}>
          <AuthProvider>
            <Suspense fallback={<div className="h-16" />}>
              <Header />
            </Suspense>
            <main className="pb-20 sm:pb-0">
              <Suspense>{children}</Suspense>
            </main>
            <Suspense>
              <TabBar />
            </Suspense>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
