import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components';
import { homeFor, useAuth } from '@/lib/auth';
import type { Role } from '@/types';

// Convenience only. The backend checks access on every request.
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { status, user, error, retry, logout } = useAuth();

  if (status === 'logged-out') return <Navigate to="/login" replace />;
  if (status === 'error') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p role="alert">{error}</p>
        <div className="flex gap-3">
          <Button variant="primary" onClick={retry}>Try again</Button>
          <Button onClick={() => void logout()}>Log out</Button>
        </div>
      </main>
    );
  }
  if (!user) return <p role="status" className="p-6 text-muted">Loading...</p>;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return <>{children}</>;
}
