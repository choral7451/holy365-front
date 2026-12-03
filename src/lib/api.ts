export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface User {
  id: string;
  name: string;
  email: string | null;
  provider: string;
  iconImageUrl: string | null;
  locale: 'ko' | 'en';
  church: { id: string; name: string; region: string; memberCount: number } | null;
  profilePublic: boolean;
  /** pending(승인 대기) · user · admin — 승인된 사람만 로그인된다 */
  role: 'pending' | 'user' | 'admin';
  createdAt: string;
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

const TOKEN_KEY = 'holy365.tokens';

export function readTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

export function writeTokens(tokens: Tokens | null): void {
  try {
    if (tokens) localStorage.setItem(TOKEN_KEY, JSON.stringify({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // 저장소를 쓸 수 없는 환경(사생활 보호 모드 등) — 이번 탭에서만 로그인 유지
  }
  window.dispatchEvent(new Event('holy365:tokens'));
}

async function raw<T>(method: string, path: string, body?: unknown, accessToken?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/holy365${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network', 'network error', 0);
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(json?.code ?? 'unknown', json?.message ?? response.statusText, response.status);

  return json?.item as T;
}

let refreshing: Promise<Tokens | null> | null = null;

/** 여러 요청이 동시에 만료돼도 재발급은 한 번만 */
function refreshTokens(): Promise<Tokens | null> {
  refreshing ??= (async () => {
    const tokens = readTokens();
    if (!tokens) return null;
    try {
      const next = await raw<Tokens>('POST', '/auths/refresh', { refreshToken: tokens.refreshToken });
      writeTokens(next);
      return next;
    } catch (error) {
      // 401: 세션 만료 · 403(AUTH-013): 승인이 해제됨 — 둘 다 로그아웃
      if (error instanceof ApiError && (error.status === 401 || error.code === 'HOLY365-AUTH-013')) writeTokens(null);
      return null;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();

  return refreshing;
}

/** 로그인 토큰을 붙여 부르고, access token 이 만료됐으면 한 번 재발급해 다시 부른다 */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const tokens = readTokens();
  try {
    return await raw<T>(method, path, body, tokens?.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'HOLY365-AUTH-001' || !tokens) throw error;
    const next = await refreshTokens();
    if (!next) throw error;
    return raw<T>(method, path, body, next.accessToken);
  }
}

/**
 * 예전엔 토큰 없이 부르던 공개 API — 이제 서버가 로그인 API 말고는 모두 승인된 토큰을 요구하므로 api 와 같다.
 * (로그인 API 에 토큰이 붙어도 서버는 무시한다)
 */
export const publicApi = api;

/** 파일 올리기 (multipart) — 토큰을 붙이고, 만료됐으면 한 번 재발급해 다시 보낸다 */
export async function uploadForm<T>(path: string, form: FormData): Promise<T> {
  const send = async (token?: string) => {
    let response: Response;
    try {
      response = await fetch(`${API_URL}/holy365${path}`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
    } catch {
      throw new ApiError('network', 'network error', 0);
    }
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(json?.code ?? 'unknown', json?.message ?? response.statusText, response.status);
    return json?.item as T;
  };

  const tokens = readTokens();
  try {
    return await send(tokens?.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'HOLY365-AUTH-001' || !tokens) throw error;
    const next = await refreshTokens();
    if (!next) throw error;
    return send(next.accessToken);
  }
}

