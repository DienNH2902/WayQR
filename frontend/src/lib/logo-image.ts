import { LOGO_DATA_URL_MAX, LOGO_DATA_URL_PATTERN } from '@/schemas/building.schema';
import { err, ok, type Result } from '@/types/common';

/** Loại ảnh admin được tải lên làm logo. */
export const LOGO_ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif';
const MAX_INPUT_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 320;

export type LogoImageError = 'invalid-type' | 'too-large' | 'unreadable';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error('unreadable'));
    };
    img.src = url;
  });
}

/**
 * Chuyển file ảnh admin chọn thành logo nhỏ gọn (≤ 320px, WebP/PNG, dạng data URL).
 * Ảnh được VẼ LẠI qua canvas → mọi mã ẩn trong file (vd. script trong SVG) đều bị loại bỏ.
 */
export async function fileToLogoDataUrl(file: File): Promise<Result<string, LogoImageError>> {
  if (!LOGO_ACCEPT.split(',').includes(file.type)) return err('invalid-type');
  if (file.size > MAX_INPUT_BYTES) return err('too-large');
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const w0 = img.naturalWidth || MAX_SIDE;
    const h0 = img.naturalHeight || MAX_SIDE;
    for (const side of [MAX_SIDE, 240, 160]) {
      const k = Math.min(1, side / Math.max(w0, h0));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w0 * k));
      canvas.height = Math.max(1, Math.round(h0 * k));
      const ctx = canvas.getContext('2d');
      if (!ctx) return err('unreadable');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let url = canvas.toDataURL('image/webp', 0.9);
      // Trình duyệt không hỗ trợ WebP → toDataURL trả PNG.
      if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png');
      if (url.length <= LOGO_DATA_URL_MAX && LOGO_DATA_URL_PATTERN.test(url)) return ok(url);
    }
    return err('too-large');
  } catch {
    return err('unreadable');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
