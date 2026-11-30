import { describe, expect, it } from 'vitest';
import { decodeBinaryRle, encodeBinaryRle } from '@/services/map/rle';

describe('RLE', () => {
  it('mã hoá rồi giải mã ra đúng dữ liệu gốc', () => {
    let seed = 42;
    const random = (): number => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const values = new Uint8Array(50_000);
    let v = 0;
    for (let i = 0; i < values.length; i += 1) {
      if (random() < 0.01) v = v ? 0 : 1;
      values[i] = v;
    }
    const decoded = decodeBinaryRle(encodeBinaryRle(values), values.length);
    expect(Array.from(decoded)).toEqual(Array.from(values));
  });

  it('xử lý dữ liệu bắt đầu bằng 1 và đoạn chạy rất dài', () => {
    const values = new Uint8Array(300_000).fill(1);
    values[5] = 0;
    expect(Array.from(decodeBinaryRle(encodeBinaryRle(values), values.length))).toEqual(Array.from(values));
  });

  it('báo lỗi khi độ dài không khớp', () => {
    const encoded = encodeBinaryRle(new Uint8Array(10));
    expect(() => decodeBinaryRle(encoded, 11)).toThrow();
  });
});
