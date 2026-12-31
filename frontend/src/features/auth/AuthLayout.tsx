import type { FormEvent, ReactNode } from 'react';
import { CLAUSE_TEXT, type Clause } from '@/lib/sql';
import { cn } from '@/lib/utils';

const CLAUSE_ORDER: { clause: Clause; name: string; does: string }[] = [
  { clause: 'from', name: 'FROM', does: 'find the rows' },
  { clause: 'where', name: 'WHERE', does: 'filter them' },
  { clause: 'group', name: 'GROUP BY', does: 'pile them up' },
  { clause: 'having', name: 'HAVING', does: 'filter the piles' },
  { clause: 'select', name: 'SELECT', does: 'pick the columns' },
  { clause: 'order', name: 'ORDER BY', does: 'sort the result' },
];

interface AuthLayoutProps {
  title: string;
  error: string | null;
  onSubmit: () => void;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ title, error, onSubmit, children, footer }: AuthLayoutProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-center bg-surface px-6 py-10 lg:px-24">
        <p className="text-[22px] font-semibold leading-7">SQLMentor</p>
        <p className="mt-[34px] text-[32px] font-semibold leading-tight sm:text-[40px] sm:leading-[46px]">
          See what your query does,
          <br />
          in the order it does it.
        </p>
        <ol className="mt-[31px] max-w-[460px]">
          {CLAUSE_ORDER.map((c, i) => (
            <li key={c.name} className="flex h-[49px] items-center border-t border-line">
              <span className={cn('flex w-[152px] gap-[19px] font-mono', CLAUSE_TEXT[c.clause])}>
                <span>{i + 1}</span>
                {c.name}
              </span>
              {c.does}
            </li>
          ))}
        </ol>
      </section>
      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[400px]">
          <h1 className="mb-5 text-[28px] font-semibold leading-9">{title}</h1>
          <form noValidate onSubmit={handleSubmit} className="space-y-5">
            {error && <p role="alert" className="rounded bg-danger-soft px-3 py-2.5">{error}</p>}
            {children}
          </form>
          <p className="mt-5">{footer}</p>
        </div>
      </section>
    </main>
  );
}
