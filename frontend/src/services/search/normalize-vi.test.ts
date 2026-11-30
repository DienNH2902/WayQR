import { describe, expect, it } from 'vitest';
import { expandAbbreviations, normalizeVi } from '@/services/search/normalize-vi';

describe('normalizeVi', () => {
  it('bỏ dấu, chữ thường, đ → d', () => {
    expect(normalizeVi('Nhà Vệ Sinh')).toBe('nha ve sinh');
    expect(normalizeVi('Đồ ĂN uống')).toBe('do an uong');
  });
  it('bỏ ký tự đặc biệt và gộp khoảng trắng', () => {
    expect(normalizeVi("  Levi's   &  Charles & Keith!! ")).toBe('levi s charles keith');
  });
});

describe('expandAbbreviations', () => {
  it('mở rộng p101 và t2', () => {
    expect(expandAbbreviations('p101')).toBe('phong 101');
    expect(expandAbbreviations('p 12')).toBe('phong 12');
    expect(expandAbbreviations('wc t2')).toBe('wc tang 2');
  });
});
