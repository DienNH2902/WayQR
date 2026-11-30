import type { ReactNode } from 'react';

/** Thanh nút cố định ở đáy màn hình (dễ bấm bằng ngón cái trên điện thoại). */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pt-3 shadow-[0_-8px_24px_-16px_rgb(0_0_0/0.35)] backdrop-blur pb-safe">
      <div className="mx-auto w-full max-w-xl px-4">{children}</div>
    </div>
  );
}
