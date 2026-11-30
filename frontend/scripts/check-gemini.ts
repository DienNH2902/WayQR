/**
 * Kiểm tra Gemini API key: liệt kê model Flash khả dụng và gọi thử GEMINI_MODEL.
 * Chạy: npm run check:gemini   (đọc biến từ .env.local)
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const envFile = path.resolve(import.meta.dirname, '..', '.env.local');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const key = process.env.GEMINI_API_KEY?.trim() ?? '';
const model = process.env.GEMINI_MODEL?.trim() ?? '';

const modelsSchema = z.object({
  models: z
    .array(z.object({ name: z.string(), supportedGenerationMethods: z.array(z.string()).optional() }))
    .default([]),
});

async function main(): Promise<void> {
  if (key === '') {
    console.log('✖ Chưa có GEMINI_API_KEY trong frontend/.env.local');
    console.log('  Lấy key tại https://aistudio.google.com → Get API key (xem docs/CHUAN-BI-DICH-VU.md)');
    process.exitCode = 1;
    return;
  }
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
    headers: { 'x-goog-api-key': key },
  });
  if (!res.ok) {
    console.log(`✖ Key không dùng được (HTTP ${res.status}): ${(await res.text()).slice(0, 300)}`);
    process.exitCode = 1;
    return;
  }
  const { models } = modelsSchema.parse(await res.json());
  const flash = models
    .filter((m) => m.name.includes('flash') && (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''));
  console.log('✔ Key hợp lệ. Các model Flash khả dụng:');
  for (const name of flash) console.log(`   - ${name}${/preview|exp|image|tts|live/.test(name) ? '   (không khuyến nghị)' : ''}`);

  if (model === '') {
    console.log('\n⚠ Chưa đặt GEMINI_MODEL. Chọn một model ổn định ở trên (không có chữ preview/exp/image) rồi ghi vào .env.local');
    process.exitCode = 1;
    return;
  }
  const test = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Trả lời đúng một từ: OK' }] }] }),
  });
  if (!test.ok) {
    console.log(`✖ Gọi thử ${model} thất bại (HTTP ${test.status}): ${(await test.text()).slice(0, 300)}`);
    process.exitCode = 1;
    return;
  }
  console.log(`\n✔ Gọi thử ${model} thành công. AI đọc tên trong trình biên tập đã sẵn sàng.`);
}

void main();
