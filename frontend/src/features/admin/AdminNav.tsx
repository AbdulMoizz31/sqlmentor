import { useAppStore } from '@/store/useAppStore';

export function AdminNav() {
  const logout = useAppStore((s) => s.logout);
  return (
    <div className="flex h-16 items-center bg-raised px-6 text-sm">
      <span className="mr-6 text-[19px] font-semibold">SQLMentor</span>
      <span>Admin</span>
      <button type="button" onClick={logout} className="ml-auto underline underline-offset-2 hover:text-accent">Log out</button>
    </div>
  );
}
