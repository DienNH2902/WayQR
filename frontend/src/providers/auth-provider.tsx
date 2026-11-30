'use client';

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { Permission } from '@/constants/roles';
import type { Session } from '@/schemas/api.schema';
import { authService } from '@/services/auth';
import type { LoginError } from '@/services/auth/auth.service';
import { can } from '@/services/auth/permission.service';
import { sessionStore } from '@/services/auth/session-store';
import type { Result } from '@/types/common';

interface AuthContextValue {
  session: Session | null;
  mode: 'mock' | 'api';
  login: (email: string, password: string) => Promise<Result<Session, LoginError>>;
  logout: () => Promise<void>;
  can: (permission: Permission, slug?: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot, sessionStore.getServerSnapshot);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    if (result.ok) sessionStore.set(result.value);
    return result;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout(sessionStore.getSnapshot());
    sessionStore.clear();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      mode: authService.mode,
      login,
      logout,
      can: (permission, slug) => can(session?.user, permission, slug),
    }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
