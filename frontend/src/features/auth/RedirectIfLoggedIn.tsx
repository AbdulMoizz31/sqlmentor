import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { homeFor, useAuth } from '@/lib/auth';

export function RedirectIfLoggedIn({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  // A failed profile load is explained on the page that needs it.
  if (user || status === 'error') return <Navigate to={user ? homeFor(user) : '/'} replace />;
  return <>{children}</>;
}
