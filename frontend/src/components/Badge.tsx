import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const variants = {
  neutral: 'bg-track text-muted',
  success: 'bg-accent-soft text-accent',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

export type BadgeVariant = keyof typeof variants;

export function Badge({ variant = 'neutral', children }: { variant?: BadgeVariant; children: ReactNode }) {
  return (
    <span className={cn('inline-block whitespace-nowrap rounded-[3px] px-2 text-[13px] leading-[22px]', variants[variant])}>
      {children}
    </span>
  );
}
