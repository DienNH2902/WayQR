/**
 * Nén mảng 0/1 bằng RLE: các đoạn chạy luân phiên bắt đầu bằng giá trị 0,
 * độ dài mã hoá varint (7 bit/byte), rồi base64.
 */

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function encodeBinaryRle(values: Uint8Array): string {
  const out: number[] = [];
  const pushVarint = (n: number): void => {
    let v = n;
    while (v >= 0x80) {
      out.push((v & 0x7f) | 0x80);
      v = Math.floor(v / 128);
    }
    out.push(v);
  };
  let current = 0;
  let run = 0;
  for (const value of values) {
    const v = value > 0 ? 1 : 0;
    if (v === current) {
      run += 1;
    } else {
      pushVarint(run);
      current = v;
      run = 1;
    }
  }
  pushVarint(run);
  return bytesToBase64(Uint8Array.from(out));
}

export function decodeBinaryRle(base64: string, expectedLength: number): Uint8Array {
  const bytes = base64ToBytes(base64);
  const result = new Uint8Array(expectedLength);
  let pos = 0;
  let value = 0;
  let i = 0;
  while (i < bytes.length) {
    let run = 0;
    let shift = 1;
    let byte: number;
    do {
      byte = bytes[i] ?? 0;
      i += 1;
      run += (byte & 0x7f) * shift;
      shift *= 128;
    } while (byte & 0x80 && i < bytes.length);
    if (pos + run > expectedLength) {
      throw new Error('Dữ liệu vùng đi được bị hỏng (dài hơn kích thước lưới)');
    }
    if (value === 1) result.fill(1, pos, pos + run);
    pos += run;
    value = value === 1 ? 0 : 1;
  }
  if (pos !== expectedLength) {
    throw new Error('Dữ liệu vùng đi được bị hỏng (thiếu ô)');
  }
  return result;
}
