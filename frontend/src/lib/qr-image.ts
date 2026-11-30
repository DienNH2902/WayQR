import jsQR from 'jsqr';

/** Cạnh dài tối đa khi giải mã (ảnh chụp điện thoại thường 3000–4000px → thu nhỏ cho nhanh, vẫn đủ nét). */
const DECODE_SIDES = [1600, 1000, 2400] as const;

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
 * Đọc mã QR từ ẢNH CHỤP (input file có `capture`). Không cần quyền camera trực tiếp nên chạy được
 * cả khi trang mở bằng http (trình duyệt chỉ cho camera trực tiếp trên https/localhost).
 * Thử BarcodeDetector gốc trước, sau đó jsQR ở vài kích thước. Trả về chuỗi trong mã, hoặc null.
 */
export async function decodeQrFromFile(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    if (window.BarcodeDetector) {
      try {
        const found = await new window.BarcodeDetector({ formats: ['qr_code'] }).detect(img);
        const text = found[0]?.rawValue;
        if (text) return text;
      } catch {
        // không hỗ trợ ảnh tĩnh → dùng jsQR
      }
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    for (const side of DECODE_SIDES) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'attemptBoth' });
      if (result?.data) return result.data;
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
