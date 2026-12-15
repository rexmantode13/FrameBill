import { useAuth } from '../context/AuthContext';

export default function DashboardPlaceholder() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-canvas p-8">
      <div className="max-w-4xl mx-auto bg-surface border border-line rounded-lg p-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink">FrameBill Dashboard</h1>
          <p className="text-sm text-muted">Signed in as {user?.name} ({user?.email})</p>
        </div>
        <button
          onClick={logout}
          className="px-4 py-2 text-sm border border-line rounded hover:bg-canvas transition"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
