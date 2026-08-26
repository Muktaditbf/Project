import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          Course-Grounded Study Assistant
        </Link>
        {user && (
          <nav className="topbar-actions">
            <span className="muted">
              {user.fullName} · {user.role}
            </span>
            <button type="button" className="link-button" onClick={logout}>
              Sign out
            </button>
          </nav>
        )}
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
