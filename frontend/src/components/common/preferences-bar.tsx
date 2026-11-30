'use client';

import { Check, Languages } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTextSize } from '@/hooks/use-preferences';
import { LOCALE_LABELS } from '@/i18n';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { SUPPORTED_LOCALES } from '@/schemas/building.schema';

/** Chọn ngôn ngữ + cỡ chữ — gọn trên điện thoại, có ở mọi trang. */
export function PreferencesBar({ className }: { className?: string }) {
  const { m, locale, setLocale } = useI18n();
  const [textSize, setTextSize] = useTextSize();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent): void => {
      if (ref.current && e.target instanceof Node && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
    };
  }, [open]);

  const chip = 'flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm font-bold shadow-card transition hover:border-brand/60 hover:bg-surface-2';

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div ref={ref} className="relative">
        <button
          type="button"
          className={chip}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={m.common.language}
          onClick={() => {
            setOpen(!open);
          }}
        >
          <Languages className="size-4 text-brand" aria-hidden="true" />
          {locale.toUpperCase()}
        </button>
        {open && (
          <ul role="listbox" className="absolute right-0 z-40 mt-2 min-w-40 overflow-hidden rounded-2xl border border-border bg-surface p-1 shadow-card">
            {SUPPORTED_LOCALES.map((l) => (
              <li key={l}>
                <button
                  type="button"
                  role="option"
                  aria-selected={l === locale}
                  onClick={() => {
                    setLocale(l);
                    setOpen(false);
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left font-semibold hover:bg-surface-2"
                >
                  {LOCALE_LABELS[l]}
                  {l === locale && <Check className="size-4 text-brand" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setTextSize(textSize === 'large' ? 'normal' : 'large');
        }}
        aria-pressed={textSize === 'large'}
        aria-label={textSize === 'large' ? m.common.textNormal : m.common.textLarge}
        title={textSize === 'large' ? m.common.textNormal : m.common.textLarge}
        className={cn(chip, textSize === 'large' && 'border-brand bg-brand text-brand-fg hover:bg-brand-strong')}
      >
        <span aria-hidden="true">
          A<span className="text-xs">A</span>
        </span>
      </button>
    </div>
  );
}
