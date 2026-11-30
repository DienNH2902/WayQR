'use client';

import { Printer } from 'lucide-react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useBuildingDraft } from '@/features/admin/building-draft-provider';
import { useI18n } from '@/i18n/i18n-provider';
import { publicEnv } from '@/lib/env';
import { qrUrl } from '@/services/qr/qr-code';

/** Poster A6 cho từng mã QR — in bằng nút In của trình duyệt. */
export function QrPrintPage() {
  const { m, t } = useI18n();
  const { building } = useBuildingDraft();
  const [svgs, setSvgs] = useState<Record<string, string>>({});
  const anchors = useMemo(() => building.qrAnchors.filter((a) => a.active), [building.qrAnchors]);
  const isLocalhost = /localhost|127\.0\.0\.1/.test(publicEnv.appUrl);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      anchors.map(async (a) => {
        const svg = await QRCode.toString(qrUrl(publicEnv.appUrl, a.code), { type: 'svg', errorCorrectionLevel: 'Q', margin: 1 });
        return [a.code, svg] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setSvgs(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [anchors]);

  return (
    <section className="flex flex-col gap-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href={ROUTES.admin.building(building.slug)} className="text-sm font-semibold text-brand underline-offset-2 hover:underline">
            ← {m.admin.backToBuilding}
          </Link>
          <h1 className="text-2xl font-extrabold">{m.admin.qrPrint.title}</h1>
          <p className="text-sm text-muted">{m.admin.qrPrint.hint}</p>
        </div>
        <Button
          icon={<Printer className="size-4" aria-hidden="true" />}
          onClick={() => {
            window.print();
          }}
        >
          {m.admin.qrPrint.print}
        </Button>
      </div>
      {isLocalhost && <p className="no-print rounded-xl bg-warn-soft p-3 font-semibold text-warn">{m.admin.qrPrint.localhostWarning}</p>}
      <style>{`@media print { @page { size: A6 portrait; margin: 6mm; } .qr-poster { break-after: page; border: none !important; box-shadow: none !important; } }`}</style>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {anchors.map((a) => {
          const floor = building.floors.find((f) => f.id === a.floorId);
          return (
            <article key={a.code} className="qr-poster flex flex-col items-center gap-2 rounded-2xl border border-border bg-white p-4 text-center text-black">
              <p className="text-sm font-semibold">{t(building.name)}</p>
              <p className="text-xs tracking-wide uppercase">{m.admin.qrPrint.youAreHere}</p>
              <p className="text-xl leading-tight font-extrabold">{t(a.label)}</p>
              {floor && <p className="text-sm">{t(floor.name)}</p>}
              <div
                className="w-full max-w-60"
                // SVG do thư viện qrcode tạo từ URL nội bộ — không chứa dữ liệu người dùng.
                dangerouslySetInnerHTML={{ __html: svgs[a.code] ?? '' }}
              />
              <p className="text-lg font-black">📱 {m.admin.qrPrint.scanToFind}</p>
              <p className="text-sm leading-snug font-semibold">{m.admin.qrPrint.scanHow}</p>
              <p className="rounded-full bg-black px-3 py-0.5 text-xs font-bold text-white">{m.admin.qrPrint.noApp}</p>
              <p className="text-xs">{m.admin.qrPrint.orVisit}</p>
              <p className="font-mono text-sm">{publicEnv.appUrl.replace(/^https?:\/\//, '')}</p>
              <p className="font-mono text-2xl font-black tracking-widest">{a.code}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
