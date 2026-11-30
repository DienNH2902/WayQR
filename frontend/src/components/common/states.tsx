'use client';

import { AlertTriangle, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, Spinner } from '@/components/ui/primitives';
import { useI18n } from '@/i18n/i18n-provider';

export function LoadingState({ label }: { label?: string }) {
  const { m } = useI18n();
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted" aria-live="polite">
      <Spinner className="size-10" />
      <p className="text-lg">{label ?? m.common.loading}</p>
    </div>
  );
}

export function ErrorState({ title, body, onRetry, action }: { title?: string; body?: string; onRetry?: () => void; action?: ReactNode }) {
  const { m } = useI18n();
  return (
    <Card className="mx-auto my-8 flex max-w-md flex-col items-center gap-3 text-center" role="alert">
      <AlertTriangle className="size-12 text-danger" aria-hidden="true" />
      <h2 className="text-xl font-bold">{title ?? m.common.errorTitle}</h2>
      <p className="text-muted">{body ?? m.common.unknownError}</p>
      {onRetry && <Button onClick={onRetry}>{m.common.retry}</Button>}
      {action}
    </Card>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center text-muted">
      <SearchX className="size-10" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
