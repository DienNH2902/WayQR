'use client';

import jsQR from 'jsqr';
import { Camera, ImagePlus } from 'lucide-react';
import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/primitives';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { decodeQrFromFile } from '@/lib/qr-image';
import { parseScannedQr } from '@/services/qr/qr-code';

/** insecure = trang mở bằng http (không phải https/localhost) → trình duyệt chặn camera trực tiếp. */
type ScanStatus = 'starting' | 'scanning' | 'denied' | 'unavailable' | 'insecure';

const SCAN_INTERVAL_MS = 220;

/**
 * Quét QR bằng camera: dùng BarcodeDetector gốc nếu có, ngược lại giải mã bằng jsQR.
 * Camera trực tiếp không dùng được (http, bị từ chối, máy không hỗ trợ) → "Chụp ảnh mã QR":
 * mở camera gốc của điện thoại để chụp rồi đọc mã từ ảnh (không cần https).
 * Luôn có ô nhập mã thủ công.
 */
export function QrScanner({ onCode }: { onCode: (code: string) => void }) {
  const { m } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const [status, setStatus] = useState<ScanStatus>('starting');
  const [invalid, setInvalid] = useState(false);
  const [manual, setManual] = useState('');
  const [photoState, setPhotoState] = useState<'idle' | 'reading' | 'failed'>('idle');
  const photoInputId = useId();

  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let cancelled = false;
    // Đọc qua hàm để TypeScript không "đóng băng" giá trị sau các lệnh await.
    const isCancelled = (): boolean => cancelled;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const detector = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;

    const handle = (text: string): boolean => {
      const code = parseScannedQr(text);
      if (code) {
        onCodeRef.current(code);
        return true;
      }
      setInvalid(true);
      return false;
    };

    const scan = async (): Promise<void> => {
      const video = videoRef.current;
      if (cancelled || !video || video.readyState < 2) {
        timer = setTimeout(() => void scan(), SCAN_INTERVAL_MS);
        return;
      }
      try {
        let text: string | null = null;
        if (detector) {
          const found = await detector.detect(video);
          text = found[0]?.rawValue ?? null;
        } else if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
          text = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
        }
        if (text && handle(text)) return;
      } catch {
        // khung hình lỗi → thử khung sau
      }
      if (!isCancelled()) timer = setTimeout(() => void scan(), SCAN_INTERVAL_MS);
    };

    const start = async (): Promise<void> => {
      await Promise.resolve();
      // Trình duyệt chỉ cho mở camera trực tiếp trên https hoặc localhost.
      if (!window.isSecureContext) {
        if (!cancelled) setStatus('insecure');
        return;
      }
      if (!('mediaDevices' in navigator)) {
        if (!cancelled) setStatus('unavailable');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch (e: unknown) {
        if (!cancelled) setStatus(e instanceof DOMException && e.name === 'NotAllowedError' ? 'denied' : 'unavailable');
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((t) => {
          t.stop();
        });
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // iOS có thể chặn play() — vẫn quét được khi có khung hình
      }
      if (!isCancelled()) setStatus('scanning');
      void scan();
    };

    void start();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => {
        t.stop();
      });
    };
  }, []);

  const onPhoto = async (file: File): Promise<void> => {
    setPhotoState('reading');
    setInvalid(false);
    const text = await decodeQrFromFile(file);
    if (!text) {
      setPhotoState('failed');
      return;
    }
    setPhotoState('idle');
    const code = parseScannedQr(text);
    if (code) onCode(code);
    else setInvalid(true);
  };

  const liveBlocked = status === 'denied' || status === 'unavailable' || status === 'insecure';

  const photoButton = (
    <>
      <label
        htmlFor={photoInputId}
        className={cn(
          'inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-lg font-bold shadow-card transition active:scale-[0.98]',
          liveBlocked ? 'bg-brand text-brand-fg hover:bg-brand-strong' : 'border border-border bg-surface text-fg hover:border-brand/50 hover:bg-surface-2',
          photoState === 'reading' && 'pointer-events-none opacity-60',
        )}
      >
        <ImagePlus className="size-6" aria-hidden="true" />
        {photoState === 'reading' ? m.scanner.photoReading : m.scanner.takePhoto}
      </label>
      <input
        id={photoInputId}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void onPhoto(file);
        }}
      />
    </>
  );

  const submitManual = (e: SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const code = parseScannedQr(manual);
    if (code) onCode(code);
    else setInvalid(true);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-black">
        <video ref={videoRef} className="size-full object-cover" playsInline muted />
        <div className="pointer-events-none absolute inset-[15%] rounded-2xl border-4 border-white/80" aria-hidden="true" />
        {status !== 'scanning' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
            <Camera className="size-10" aria-hidden="true" />
            <p>
              {status === 'starting'
                ? m.common.loading
                : status === 'denied'
                  ? m.scanner.cameraDenied
                  : status === 'insecure'
                    ? m.scanner.cameraInsecure
                    : m.scanner.cameraUnavailable}
            </p>
          </div>
        )}
      </div>
      {liveBlocked ? null : <p className="text-center text-muted">{m.scanner.hint}</p>}
      {/* Camera trực tiếp bị chặn → chụp ảnh là cách chính (nút xanh, to); còn chạy được → cách dự phòng. */}
      {photoButton}
      {photoState === 'failed' && (
        <p className="rounded-xl bg-warn-soft p-3 text-center font-semibold text-warn" role="alert">
          {m.scanner.photoFailed}
        </p>
      )}
      {invalid && (
        <p className="rounded-xl bg-danger-soft p-3 text-center font-semibold text-danger" role="alert">
          {m.scanner.invalidCode}
        </p>
      )}
      <form onSubmit={submitManual} className="flex flex-col gap-2">
        <label className="font-semibold" htmlFor="manual-code">
          {m.scanner.manualTitle}
        </label>
        <div className="flex gap-2">
          <Input
            id="manual-code"
            value={manual}
            onChange={(e) => {
              setManual(e.target.value.toUpperCase());
              setInvalid(false);
            }}
            placeholder={m.scanner.manualPlaceholder}
            autoCapitalize="characters"
            autoComplete="off"
          />
          <Button type="submit">{m.scanner.manualSubmit}</Button>
        </div>
      </form>
    </div>
  );
}
