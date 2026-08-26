import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../lib/auth';

interface Props {
  children: ReactNode;
  /** When set, the signed-in user must hold this role. */
  role?: 'student' | 'teacher';
}

export function ProtectedRoute({ children, role }: Props) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  // A student landing on a teacher route is sent to their own dashboard, not to a dead end.
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'teacher' ? '/teacher' : '/student'} replace />;
  }
  return <>{children}</>;
}
