import { useAuth } from '../lib/auth';

export function StudentDashboard() {
  const { user } = useAuth();

  return (
    <div className="card">
      <h1>Welcome, {user?.fullName}</h1>
      <p className="muted">
        Your courses and the study assistant will appear here once course materials are available.
      </p>
      <ul className="roadmap">
        <li>Browse approved lecture slides, labs, assignments and notes — Phase 2</li>
        <li>Ask questions answered only from your teacher&rsquo;s approved materials — Phase 3</li>
        <li>See every related resource surfaced alongside each answer — Phase 4</li>
      </ul>
    </div>
  );
}
