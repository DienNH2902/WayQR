'use client';

import { CheckCircle2, Send, Star } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSubmitFeedbackMutation } from '@/hooks/queries/use-feedback-queries';
import { useI18n } from '@/i18n/i18n-provider';
import { HttpError } from '@/lib/http-client';
import { cn } from '@/lib/cn';
import type { Poi } from '@/schemas/building.schema';
import { FEEDBACK_COMMENT_MAX } from '@/schemas/feedback.schema';

interface FeedbackFormProps {
  buildingSlug: string;
  /** Nơi khách vừa đến (không có = góp ý chung). */
  poi?: Poi | null | undefined;
  qrCode?: string | undefined;
  className?: string | undefined;
}

/** Stars chỉ hiển thị (dùng chung cho admin). */
export function StarRow({ value, size = 'size-5' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn(size, n <= value ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-border')} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Khách chấm 1–5 sao + bình luận (không bắt buộc). Không thu thập thông tin cá nhân. */
export function FeedbackForm({ buildingSlug, poi, qrCode, className }: FeedbackFormProps) {
  const { m, locale, t } = useI18n();
  const submit = useSubmitFeedbackMutation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  if (submit.isSuccess) {
    return (
      <div className={cn('flex items-start gap-3 rounded-2xl bg-ok-soft p-4 text-ok', className)} role="status">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-lg font-extrabold">{m.feedback.thanks}</p>
          <p className="font-medium">{m.feedback.thanksBody}</p>
        </div>
      </div>
    );
  }

  const send = (): void => {
    if (rating < 1) return;
    const trimmed = comment.trim();
    submit.mutate({
      buildingSlug,
      rating,
      locale,
      ...(trimmed ? { comment: trimmed } : {}),
      ...(poi ? { poiId: poi.id, poiName: t(poi.name).slice(0, 120) } : {}),
      ...(qrCode ? { qrCode } : {}),
    });
  };

  const errorText =
    submit.error instanceof HttpError && (submit.error.status === 404 || submit.error.status === 503)
      ? m.feedback.unavailable
      : m.feedback.error;

  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl bg-surface-2 p-4', className)}>
      <p className="text-lg font-extrabold">{m.feedback.question}</p>
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex gap-1.5" role="radiogroup" aria-label={m.feedback.title}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={m.feedback.ratingAria(n)}
              onClick={() => {
                setRating(n);
              }}
              className="flex size-12 items-center justify-center rounded-2xl transition hover:scale-110 hover:bg-surface active:scale-90 sm:size-14"
            >
              <Star
                className={cn('size-10 sm:size-11', n <= rating ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-muted')}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
        <p className={cn('min-h-6 font-bold', rating > 0 ? 'text-fg' : 'text-muted')}>
          {rating > 0 ? m.feedback.ratingLabels[rating - 1] : m.feedback.pickRating}
        </p>
      </div>
      {rating > 0 && (
        <>
          <label className="flex flex-col gap-1.5 font-semibold">
            {m.feedback.commentLabel}
            <textarea
              value={comment}
              maxLength={FEEDBACK_COMMENT_MAX}
              rows={3}
              onChange={(e) => {
                setComment(e.target.value);
              }}
              placeholder={m.feedback.commentPlaceholder}
              className="w-full resize-y rounded-2xl border border-border bg-surface p-3 text-base font-normal placeholder:text-muted focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none"
            />
            <span className="self-end text-xs font-medium text-muted">{m.feedback.charsLeft(FEEDBACK_COMMENT_MAX - comment.length)}</span>
          </label>
          {submit.isError && (
            <p className="rounded-xl bg-danger-soft p-3 font-semibold text-danger" role="alert">
              {errorText}
            </p>
          )}
          <Button size="lg" icon={<Send className="size-5" aria-hidden="true" />} disabled={submit.isPending} onClick={send}>
            {submit.isPending ? m.feedback.sending : m.feedback.submit}
          </Button>
        </>
      )}
    </div>
  );
}
