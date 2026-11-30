import type { HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-5', className)} {...rest} />;
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-base text-fg placeholder:text-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15',
        className,
      )}
      {...rest}
    />
  );
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'min-h-10 rounded-xl border border-border bg-surface px-2.5 text-sm font-medium text-fg focus:border-brand focus:outline-none',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

type Tone = 'neutral' | 'brand' | 'ok' | 'warn' | 'danger' | 'accent';
const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted',
  brand: 'bg-brand-soft text-brand',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent-soft text-accent',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap', TONES[tone], className)}>
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-hidden="true"
      className={cn('inline-block size-6 animate-spin rounded-full border-4 border-brand-soft border-t-brand', className)}
    />
  );
}

/** Tiêu đề nhóm nhỏ (chữ hoa, màu nhạt). */
export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn('mb-2.5 text-xs font-extrabold tracking-wider text-muted uppercase', className)}>{children}</h3>;
}
