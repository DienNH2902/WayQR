/** Kết quả nghiệp vụ: thay cho việc throw lung tung. */
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Dùng ở nhánh default của switch để TypeScript bắt thiếu trường hợp. */
export function assertNever(value: never): never {
  throw new Error(`Giá trị không mong đợi: ${JSON.stringify(value)}`);
}

/** Chuẩn hoá lỗi bất kỳ (catch (e: unknown)) thành Error có message. */
export function toError(value: unknown): Error {
  if (value instanceof Error) return value;
  if (typeof value === 'string') return new Error(value);
  return new Error('Lỗi không xác định');
}
