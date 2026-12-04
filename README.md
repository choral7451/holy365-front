# 홀리365 (holy365-front)

성경 온라인 필사 웹서비스의 프론트엔드 — Next.js 16 (App Router) · TypeScript · Tailwind CSS 4.
백엔드는 `artinfo-server` 의 `src/holy365` 패키지 (`/holy365/*` API, 문서: `src/holy365/HOLY365-ARCHITECTURE.md`).

## 실행

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=artinfo-server 주소
pnpm install
pnpm dev                      # http://localhost:3000 → /ko 또는 /en 로 이동
```

## 구조

- `src/app/[lang]/` — 서비스 언어(ko · en)별 라우트. 언어 없는 주소는 `src/proxy.ts` 가 쿠키·브라우저 언어로 보낸다.
  - `/` 소개 + 바로 쳐 보는 필사 체험 · `/bible` 번역본·권·장 선택 · `/write/{version}/{book}/{chapter}` 필사 · `/me` 진행 현황 · `/settings`
  - `/qt` QT 목록 · `/qt/new` 본문 고르기 → GPT 해설 · 묵상 질문 · `/qt/{id}` 질문마다 내 답 + 생각 정리 저장
  - 피드 · 친구는 당분간 메뉴에서 숨김 (주소로는 열린다)
  - `/login` 아이디 · 비밀번호 로그인 (계정은 DB 로 만든다, 기본 관리자 `holy365`)
  - **로그인한(승인된) 사람만 쓸 수 있다** — `src/components/auth-gate.tsx` 가 첫 화면을 포함한 모든 화면을 막고 로그인 화면으로 보낸다 (로그인하지 않으면 로그인 화면 말고는 아무것도 보이지 않는다 — 서버 API 도 로그인 API 말고는 전부 승인된 토큰을 요구한다).
  - 처음 로그인하면 가입 신청만 되고(승인 대기) 관리자가 `/admin` 에서 승인해야 로그인된다. 첫 관리자는 서버 환경변수 `HOLY365_ADMIN_EMAILS`.
- `src/lib/i18n.ts` — 한국어·영어 문구. 서버 에러 코드(`HOLY365-*`)도 여기서 언어별 문구로 바꾼다.
- `src/lib/typing.ts` — 필사 비교 규칙. **서버 `holy365-typing.ts` 와 같아야 한다.**
- `src/lib/api.ts` — API 호출, access token 만료 시 자동 재발급(동시 요청은 한 번만).
- `src/lib/books.ts` — 66권 이름(한·영)과 장 수.

## 필사 규칙

- 한 절을 본문과 똑같이 입력하면(Enter 또는 끝까지 입력) 기록되고 다음 절로 넘어간다. 붙여넣기는 막는다.
- 장의 모든 절을 쓰면 그 장 "n번 완주" 도장이 찍힌다. 같은 장을 다시 쓰면 회차가 올라간다.
- 성경 전체의 모든 절을 n번 썼으면 "성경 n독".

## 소셜 로그인 설정

각 개발자 콘솔에 Redirect URI 를 등록한다 (언어별 두 개):
`https://{도메인}/ko/auth/callback/{google|kakao|naver}`, `https://{도메인}/en/auth/callback/{google|kakao|naver}`
client id/secret 은 서버 환경변수(`HOLY365_*`)에만 둔다 — 프론트에는 필요 없다.

## 로컬 개발 로그인

소셜 키 없이 확인하려면 서버 `.env` 에 `HOLY365_DEV_LOGIN=true` 를 넣고, 로그인 화면 아래 "Dev login" 을 누른다 (`next dev` 에서만 보인다).
