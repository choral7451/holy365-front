import { NextResponse, type NextRequest } from 'next/server';

/** 지금은 한국어만 연다 — /en 을 포함해 언어가 /ko 가 아닌 주소는 모두 /ko 로 보낸다 (영어를 다시 열 땐 여기와 i18n ENABLED_LOCALES 만 바꾸면 된다) */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/ko' || pathname.startsWith('/ko/')) return;
  // iOS 앱용 영어 페이지 (개인정보처리방침 · 이용약관 · 고객지원)
  if (pathname === '/app' || pathname.startsWith('/app/')) return;

  const rest = pathname.replace(/^\/en(?=\/|$)/, '');
  request.nextUrl.pathname = `/ko${rest === '/' ? '' : rest}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ['/((?!_next|api|favicon.ico|.*\\..*).*)'],
};
