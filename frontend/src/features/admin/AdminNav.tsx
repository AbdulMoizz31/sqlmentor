import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

export function AdminNav() {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-16 items-center bg-raised px-6 text-sm">
      <Link to="/admin/exercises" className="mr-6 text-[19px] font-semibold">SQLMentor</Link>
      <span>Admin</span>
      <Link to="/admin/profile" className="ml-auto mr-8 max-w-48 truncate hover:underline">{user?.name}</Link>
      <button type="button" onClick={logout} className="underline underline-offset-2 hover:text-accent">Log out</button>
    </div>
  );
}
