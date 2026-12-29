import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import type { Role } from '@/types';

// Convenience only. The backend must check access on every request.
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const user = useAppStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin/exercises' : '/'} replace />;
  return <>{children}</>;
}
