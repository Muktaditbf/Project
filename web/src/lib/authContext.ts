import { createContext, useContext } from 'react';
import type { User } from './api';

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'teacher';
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
}

/**
 * The context object lives here, apart from the provider, and this module imports nothing
 * at runtime. Editing `api.ts` therefore cannot invalidate it — if `createContext` were called
 * in the same module as the provider, every edit to a dependency would mint a fresh context
 * during hot reload and mounted consumers would throw "must be used inside an AuthProvider".
 */
export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}
