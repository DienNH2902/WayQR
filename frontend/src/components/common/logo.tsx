import { cn } from '@/lib/cn';

/** Logo WayQR: mũi tên chỉ hướng trong khung QR. */
export function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-extrabold tracking-tight text-fg', className)}>
      <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="wayqr-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2f86ff" />
            <stop offset="1" stopColor="#0749a6" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#wayqr-logo)" />
        <path d="M20 8 L30 19 H24 V31 H16 V19 H10 Z" fill="#fff" />
        <path d="M6 6 h7 M6 6 v7 M34 6 h-7 M34 6 v7" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {withText && (
        <span className="text-xl">
          Way<span className="text-brand">QR</span>
        </span>
      )}
    </span>
  );
}
