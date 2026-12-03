'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, readTokens, writeTokens, type Tokens, type User } from '@/lib/api';

interface AuthState {
  user: User | null;
  /** 저장된 토큰으로 내 정보를 불러오는 중 */
  loading: boolean;
  signIn: (result: { user: User; tokens: Tokens }) => void;
  signOut: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthState>({ user: null, loading: true, signIn: () => {}, signOut: async () => {}, setUser: () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!readTokens()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api<User>('GET', '/users/me'));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
    // 다른 탭에서 로그인·로그아웃하면 따라간다
    const onStorage = (event: StorageEvent) => event.key === 'holy365.tokens' && load();
    // 이 탭에서 토큰이 지워지면(재발급 실패 · 승인 해제) 바로 로그아웃 상태로 — 그러면 로그인 게이트가 로그인 화면으로 보낸다
    const onTokens = () => !readTokens() && setUser(null);
    window.addEventListener('storage', onStorage);
    window.addEventListener('holy365:tokens', onTokens);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('holy365:tokens', onTokens);
    };
  }, [load]);

  const signIn = useCallback((result: { user: User; tokens: Tokens }) => {
    writeTokens(result.tokens);
    setUser(result.user);
    // 로그인 응답에는 교회가 없다 — 내 정보를 다시 읽어 채운다
    api<User>('GET', '/users/me').then(setUser).catch(() => undefined);
  }, []);

  const signOut = useCallback(async () => {
    const tokens = readTokens();
    if (tokens) await api('POST', '/auths/logout', { refreshToken: tokens.refreshToken }).catch(() => undefined);
    writeTokens(null);
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, signIn, signOut, setUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
