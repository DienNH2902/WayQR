'use client';

import Link from 'next/link';
import { ErrorState } from '@/components/common/states';
import { ROUTES } from '@/constants/routes';
import { useI18n } from '@/i18n/i18n-provider';

export default function NotFound() {
  const { m } = useI18n();
  return (
    <ErrorState
      title={m.common.notFoundTitle}
      body={m.common.notFoundBody}
      action={
        <Link href={ROUTES.home} className="font-semibold text-brand underline hover:text-brand-strong">
          {m.common.goHome}
        </Link>
      }
    />
  );
}
