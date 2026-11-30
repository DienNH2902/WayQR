import { toQrCode, type QrCode } from '@/schemas/building.schema';

/** Bảng chữ không gây nhầm khi đọc/gõ tay (bỏ 0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Sinh mã QR ngắn ngẫu nhiên, không trùng với các mã đã có. */
export function generateQrCode(existing: ReadonlySet<string>, length = 6): QrCode {
  const bytes = new Uint8Array(length);
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    crypto.getRandomValues(bytes);
    const code = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length] ?? 'A').join('');
    if (!existing.has(code)) return toQrCode(code);
  }
  throw new Error('Không sinh được mã QR mới');
}

/** Link in trong mã QR. */
export function qrUrl(appUrl: string, code: string): string {
  return `${appUrl.replace(/\/+$/, '')}/q/${encodeURIComponent(code)}`;
}

/** Đọc mã QR WayQR từ chuỗi quét được (link đầy đủ hoặc chỉ mã). null nếu không phải mã WayQR. */
export function parseScannedQr(text: string): string | null {
  const trimmed = text.trim();
  const fromUrl = /\/q\/([A-Za-z0-9]{4,12})(?:[/?#]|$)/.exec(trimmed);
  if (fromUrl?.[1]) return fromUrl[1].toUpperCase();
  if (/^[A-Za-z0-9]{4,12}$/.test(trimmed)) return trimmed.toUpperCase();
  return null;
}
