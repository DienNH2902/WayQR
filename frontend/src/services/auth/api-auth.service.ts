import { authApi } from '@/apis/auth.api';
import { HttpError } from '@/lib/http-client';
import type { AuthService } from '@/services/auth/auth.service';
import { err, ok } from '@/types/common';

/** Xác thực thật qua backend NestJS (JWT). */
export class ApiAuthService implements AuthService {
  readonly mode = 'api' as const;

  async login(email: string, password: string) {
    try {
      const res = await authApi.login(email.trim(), password);
      return ok({ user: res.user, accessToken: res.accessToken, expiresAt: Date.now() + res.expiresIn * 1000 });
    } catch (e: unknown) {
      if (e instanceof HttpError && (e.status === 401 || e.status === 400)) return err('invalid-credentials' as const);
      return err('network' as const);
    }
  }

  async logout(session: { accessToken: string | null } | null) {
    try {
      await authApi.logout(session?.accessToken ?? null);
    } catch {
      // Đăng xuất phía client vẫn tiếp tục dù server lỗi.
    }
  }
}
