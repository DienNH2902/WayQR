/**
 * Quét public/brands/ và sinh src/constants/brand-logo-index.ts (danh sách file logo đang có).
 * Chạy: npm run brands:index   (sau khi thêm/xoá logo)
 */
import fs from 'node:fs';
import path from 'node:path';
import { BRANDS } from '@/constants/brands';

const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'public', 'brands');
fs.mkdirSync(dir, { recursive: true });
const files = fs
  .readdirSync(dir)
  .filter((f) => /\.(svg|png|webp)$/i.test(f))
  .sort();

const out = `// FILE TỰ SINH bởi \`npm run brands:index\` — liệt kê các file logo đang có trong public/brands/.
// Không sửa tay: thêm/xoá file trong public/brands/ rồi chạy lại lệnh.
export const BRAND_LOGO_FILES: readonly string[] = ${JSON.stringify(files, null, 2)};
`;
fs.writeFileSync(path.join(root, 'src', 'constants', 'brand-logo-index.ts'), out);

const have = new Set(files.map((f) => f.replace(/\.[a-z]+$/i, '')));
const missing = BRANDS.filter((b) => !have.has(b.key)).map((b) => b.file);
console.log(`Có ${files.length} file logo.`);
if (missing.length > 0) {
  console.log(`Còn thiếu ${missing.length} thương hiệu (sẽ dùng logo cắt từ bản vẽ):`);
  console.log(`  ${missing.join(', ')}`);
}
