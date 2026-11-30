import type { Session } from '@/schemas/api.schema';
import type { Result } from '@/types/common';

export type LoginError = 'invalid-credentials' | 'network';

/** Dịch vụ xác thực — có bản giả lập (giai đoạn 1) và bản gọi backend (giai đoạn 2). */
export interface AuthService {
  readonly mode: 'mock' | 'api';
  login(email: string, password: string): Promise<Result<Session, LoginError>>;
  logout(session: Session | null): Promise<void>;
}
