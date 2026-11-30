import type { Role } from '../enums/role.enum';

/** Thông tin người dùng đã xác thực (gắn vào request sau khi kiểm tra JWT). */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  buildingSlugs: string[];
}

/** Nội dung access token. */
export interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: Role;
  buildingSlugs: string[];
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}
