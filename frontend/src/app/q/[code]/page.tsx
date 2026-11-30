import { Suspense } from 'react';
import { VisitorApp } from '@/features/visitor/visitor-app';

/** Trang mở ra khi khách quét mã QR: /q/{mã}. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <Suspense>
      <VisitorApp code={decodeURIComponent(code).toUpperCase()} />
    </Suspense>
  );
}
