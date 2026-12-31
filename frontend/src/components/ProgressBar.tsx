import { cn } from '@/lib/utils';

interface ProgressBarProps {
  label: string;
  value: number;
  max: number;
  text: string;
  warning?: boolean;
}

export function ProgressBar({ label, value, max, text, warning = false }: ProgressBarProps) {
  return (
    <div className="flex items-center text-[15px] leading-[22px]">
      <span className="w-[156px] shrink-0">{label}</span>
      <div aria-hidden className="h-3.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-track">
        <div className={cn('h-full rounded-sm', warning ? 'bg-warning' : 'bg-accent')} style={{ width: `${(value / Math.max(max, 1)) * 100}%` }} />
      </div>
      <span className="ml-4 min-w-[90px] shrink-0 text-sm text-muted">{text}</span>
    </div>
  );
}
