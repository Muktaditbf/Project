import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, tokenStore, type AuthResponse, type User } from './api';
import { AuthContext, type RegisterInput } from './authContext';

export { useAuth } from './authContext';
export type { AuthState, RegisterInput } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on boot: a stored token is only trustworthy if /me accepts it.
  useEffect(() => {
    if (!tokenStore.get()) {
      setLoading(false);
      return;
    }
    api<{ user: User }>('/auth/me')
      .then(({ user: me }) => setUser(me))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const adopt = useCallback((result: AuthResponse) => {
    tokenStore.set(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const login = useCallback(
    async (email: string, password: string) =>
      adopt(
        await api<AuthResponse>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }),
      ),
    [adopt],
  );

  const register = useCallback(
    async (input: RegisterInput) =>
      adopt(
        await api<AuthResponse>('/auth/register', {
          method: 'POST',
          body: JSON.stringify(input),
        }),
      ),
    [adopt],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
