import { NextResponse, type NextRequest } from 'next/server';

const LOCALES = ['ko', 'zh'];

/** 언어가 없는 주소는 쿠키 → 브라우저 언어 순으로 골라 /ko 또는 /zh 로 보낸다 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (LOCALES.some(locale => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) return;

  const cookie = request.cookies.get('holy365_locale')?.value;
  const accept = request.headers.get('accept-language') ?? '';
  const locale = cookie && LOCALES.includes(cookie) ? cookie : /^zh|,\s*zh/i.test(accept) && !/^ko/i.test(accept) ? 'zh' : 'ko';

  request.nextUrl.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ['/((?!_next|api|favicon.ico|.*\\..*).*)'],
};
