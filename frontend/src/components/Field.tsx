import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const control = 'w-full rounded border border-control bg-surface px-3 text-[15px] text-content placeholder:text-muted';
const labelClass = 'mb-1.5 block text-sm font-medium leading-5';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, ...props }: InputProps) {
  const id = useId();
  return (
    <div className="min-w-0 flex-1">
      {label && <label htmlFor={id} className={labelClass}>{label}</label>}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(control, 'h-11', error && 'border-danger', className)}
        {...props}
      />
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export function Textarea({ label, error, className, ...props }: TextareaProps) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>{label}</label>
      <textarea
        id={id}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(control, 'block resize-none py-[11px] font-mono text-[13px] leading-[22px]', error && 'border-danger', className)}
        {...props}
      />
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  /** Puts the label beside the box instead of above it. */
  inline?: boolean;
  children: ReactNode;
}

export function Select({ label, inline = false, className, children, ...props }: SelectProps) {
  const id = useId();
  return (
    <div className={cn('min-w-0', inline && 'flex items-center gap-2.5')}>
      <label htmlFor={id} className={inline ? 'whitespace-nowrap text-[15px] font-medium' : labelClass}>{label}</label>
      <div className={cn('relative', className)}>
        <select id={id} className={cn(control, 'h-11 appearance-none pr-10')} {...props}>{children}</select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-muted" />
      </div>
    </div>
  );
}
