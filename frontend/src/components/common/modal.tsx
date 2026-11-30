'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '@/i18n/i18n-provider';

/** Hộp thoại dùng <dialog> gốc (khoá focus, phím Esc). Trên điện thoại hiện như tấm trượt từ dưới lên. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { m } = useI18n();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="mx-auto mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-fg backdrop:bg-black/55 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2">
        <h2 className="text-lg font-extrabold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex size-11 items-center justify-center rounded-full bg-surface-2 hover:bg-border"
          aria-label={m.common.close}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-[80dvh] overflow-auto px-5 pt-2 pb-6">{open && children}</div>
    </dialog>
  );
}
