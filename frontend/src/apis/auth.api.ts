import { z } from 'zod';
import { ENDPOINTS } from '@/constants/endpoints';
import { requestJson } from '@/lib/http-client';
import { loginResponseSchema } from '@/schemas/api.schema';

/** Gọi API xác thực của backend NestJS. */
export const authApi = {
  login: (email: string, password: string) =>
    requestJson(ENDPOINTS.api.login, loginResponseSchema, {
      method: 'POST',
      body: { email, password },
      credentials: 'include',
    }),
  logout: (token: string | null) =>
    requestJson(ENDPOINTS.api.logout, z.object({ ok: z.boolean() }), {
      method: 'POST',
      token,
      credentials: 'include',
    }),
};
