import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ApiError } from '@/api/client';
import { getProfile } from '@/api/me';
import type { User } from '@/types';
import { supabase } from './supabase';

interface Auth {
  status: 'loading' | 'logged-out' | 'logged-in' | 'error';
  user: User | null;
  error: string | null;
  retry: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined means that Supabase is still reading the saved login.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      // The next person to log in must not see this person's data.
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  const profile = useQuery({ queryKey: ['me', userId], queryFn: getProfile, enabled: userId !== undefined });
  const accountGone = profile.error instanceof ApiError && profile.error.status === 401;

  const logout = async () => {
    // "local" also works when the server has already ended this login.
    await supabase.auth.signOut({ scope: 'local' });
  };

  useEffect(() => {
    if (accountGone) void supabase.auth.signOut({ scope: 'local' });
  }, [accountGone]);

  let status: Auth['status'] = 'loading';
  if (session === null) status = 'logged-out';
  else if (session && profile.data) status = 'logged-in';
  else if (session && profile.error && !accountGone) status = 'error';

  return (
    <AuthContext.Provider
      value={{
        status,
        user: (session && profile.data) ?? null,
        error: profile.error?.message ?? null,
        retry: () => void profile.refetch(),
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs AuthProvider');
  return auth;
}

export const homeFor = (user: User) => (user.role === 'admin' ? '/admin/exercises' : '/');
