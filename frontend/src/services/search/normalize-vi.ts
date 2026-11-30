/**
 * Chuẩn hoá tiếng Việt để tìm kiếm: bỏ dấu, đ → d, chữ thường, bỏ ký tự đặc biệt, gộp khoảng trắng.
 * "Nhà Vệ Sinh" → "nha ve sinh"; "Phở 24!" → "pho 24".
 */
export function normalizeVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Mở rộng viết tắt thường gặp: "p101", "p.101" → "phong 101"; "t2" → "tang 2". */
export function expandAbbreviations(normalized: string): string {
  return normalized
    .replace(/\bp\s?(\d+)\b/g, 'phong $1')
    .replace(/\bt\s?(\d+)\b/g, 'tang $1')
    .replace(/\btm\b/g, 'thang may');
}
