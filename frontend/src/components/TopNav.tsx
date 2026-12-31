import { Link, NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Playground', to: '/playground' },
  { label: 'Databases', to: '/databases' },
  { label: 'Practice', to: '/practice' },
  { label: 'Progress', to: '/progress' },
  { label: 'My queries', to: '/queries' },
];

export function TopNav() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-16 flex-wrap items-stretch border-b border-line bg-surface px-6">
      <div className="mr-8 flex h-[63px] items-center gap-2.5">
        <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
          <path d="M3 4h18v16H3zM3 10h18M10 10v10" />
        </svg>
        <span className="text-[19px] font-semibold">SQLMentor</span>
      </div>
      <nav aria-label="Main" className="order-last flex w-full gap-1 overflow-x-auto lg:order-none lg:w-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex h-[63px] items-center whitespace-nowrap border-b-[3px] px-3 pt-[3px] text-[15px] font-medium',
                isActive ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-content'
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="ml-auto flex h-[63px] items-center gap-8 text-sm">
        <Link to="/profile" className="max-w-48 truncate hover:underline">{user?.name}</Link>
        <button type="button" onClick={logout} className="text-muted underline underline-offset-2 hover:text-content">Log out</button>
      </div>
    </div>
  );
}
