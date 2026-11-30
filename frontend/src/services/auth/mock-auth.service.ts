import { ALL_BUILDINGS, type Role } from '@/constants/roles';
import type { Session } from '@/schemas/api.schema';
import type { AuthService } from '@/services/auth/auth.service';
import { err, ok } from '@/types/common';

/**
 * TÀI KHOẢN GIẢ LẬP — CHỈ dùng khi chưa có backend (NEXT_PUBLIC_DATA_SOURCE=static).
 * Không có bảo mật thật: mọi thứ chạy trên trình duyệt. Giai đoạn 2 dùng ApiAuthService.
 */
interface MockUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  buildingSlugs: string[];
  password: string;
}

export const MOCK_USERS: readonly MockUser[] = [
  {
    id: 'u-super',
    email: 'admin@gmail.com',
    name: 'Quản trị hệ thống',
    role: 'SUPER_ADMIN',
    buildingSlugs: [ALL_BUILDINGS],
    password: '123',
  },
  {
    id: 'u-aeon-admin',
    email: 'admin.aeon@wayqr.local',
    name: 'Quản lý AEON Mall',
    role: 'BUILDING_ADMIN',
    buildingSlugs: ['aeon-mall'],
    password: 'WayQR@2026',
  },
  {
    id: 'u-aeon-editor',
    email: 'editor.aeon@wayqr.local',
    name: 'Biên tập AEON Mall',
    role: 'BUILDING_EDITOR',
    buildingSlugs: ['aeon-mall'],
    password: 'WayQR@2026',
  },
];

const SESSION_HOURS = 8;

export class MockAuthService implements AuthService {
  readonly mode = 'mock' as const;

  login(email: string, password: string) {
    const user = MOCK_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (user?.password !== password) return Promise.resolve(err('invalid-credentials' as const));
    const session: Session = {
      user: { id: user.id, email: user.email, name: user.name, role: user.role, buildingSlugs: user.buildingSlugs },
      accessToken: null,
      expiresAt: Date.now() + SESSION_HOURS * 3600 * 1000,
    };
    return Promise.resolve(ok(session));
  }

  logout() {
    return Promise.resolve();
  }
}
