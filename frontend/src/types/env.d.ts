/**
 * Khai báo rõ các biến môi trường để truy cập bằng `process.env.X` (Next chỉ thay thế được dạng này
 * cho biến NEXT_PUBLIC_ ở phía trình duyệt). Giá trị luôn được kiểm tra lại bằng Zod trong src/lib/env.ts.
 */
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      readonly NEXT_PUBLIC_APP_URL?: string;
      readonly NEXT_PUBLIC_DATA_SOURCE?: string;
      readonly NEXT_PUBLIC_API_URL?: string;
      readonly NEXT_PUBLIC_ENABLE_ADMIN?: string;
      readonly GEMINI_API_KEY?: string;
      readonly GEMINI_MODEL?: string;
    }
  }
}

export {};
