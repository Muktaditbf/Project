import { useAuth } from '../lib/auth';

export function TeacherDashboard() {
  const { user } = useAuth();

  return (
    <div className="card">
      <h1>Welcome, {user?.fullName}</h1>
      <p className="muted">
        Course creation and material management will appear here.
      </p>
      <ul className="roadmap">
        <li>Create courses and enrol students — Phase 2</li>
        <li>Upload slides, labs and notes, then approve what the AI may use — Phase 2</li>
        <li>Review what students are asking — Phase 5</li>
      </ul>
      <p className="hint">
        Nothing you upload is answerable until you explicitly approve it. Approval is what defines
        the assistant&rsquo;s knowledge boundary.
      </p>
    </div>
  );
}
