import { cn } from '@/lib/utils';
import { Button } from './Button';

export function Loading({ className }: { className?: string }) {
  return <p role="status" className={cn('text-muted', className)}>Loading...</p>;
}

interface ErrorMessageProps {
  error: Error;
  onRetry?: () => unknown;
  className?: string;
}

export function ErrorMessage({ error, onRetry, className }: ErrorMessageProps) {
  return (
    <div role="alert" className={cn('flex flex-wrap items-center justify-between gap-3 rounded bg-danger-soft px-3 py-2.5', className)}>
      <p className="min-w-0 break-words">{error.message}</p>
      {onRetry && <Button onClick={() => void onRetry()}>Try again</Button>}
    </div>
  );
}
