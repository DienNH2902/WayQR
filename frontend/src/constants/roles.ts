import { z } from 'zod';

/** Vai trò — phải khớp với backend (backend/src/common/enums/role.enum.ts). */
export const ROLES = ['SUPER_ADMIN', 'BUILDING_ADMIN', 'BUILDING_EDITOR'] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

export const PERMISSIONS = ['building:view', 'map:edit', 'map:publish', 'qr:manage', 'user:manage'] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Ma trận quyền: vai trò → hành động được phép. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  BUILDING_ADMIN: ['building:view', 'map:edit', 'map:publish', 'qr:manage'],
  BUILDING_EDITOR: ['building:view', 'map:edit'],
};

/** Giá trị đặc biệt trong buildingSlugs: được quản lý mọi tòa nhà. */
export const ALL_BUILDINGS = '*';
