import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/utils';

const variants = {
  primary: 'border-accent bg-accent text-page hover:border-content hover:bg-content',
  outline: 'border-control bg-surface text-content hover:bg-raised',
  danger: 'border-danger bg-danger text-page hover:border-content hover:bg-content',
  selected: 'border-content bg-content text-page',
};

type Variant = keyof typeof variants;

const base =
  'inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded border px-[18px] text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export function Button({
  variant = 'outline',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={cn(base, variants[variant], className)} {...props} />;
}

export function LinkButton({ variant = 'outline', className, ...props }: LinkProps & { variant?: Variant }) {
  return <Link className={cn(base, variants[variant], className)} {...props} />;
}

const textStyle = 'font-medium text-accent underline underline-offset-2 hover:text-content';

export function TextLink({ className, ...props }: LinkProps) {
  return <Link className={cn(textStyle, className)} {...props} />;
}

export function TextButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn(textStyle, className)} {...props} />;
}
