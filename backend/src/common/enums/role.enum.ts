/** Vai trò — phải khớp frontend/src/constants/roles.ts. */
export const ROLES = ['SUPER_ADMIN', 'BUILDING_ADMIN', 'BUILDING_EDITOR'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = ['building:view', 'map:edit', 'map:publish', 'qr:manage', 'user:manage'] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  BUILDING_ADMIN: ['building:view', 'map:edit', 'map:publish', 'qr:manage'],
  BUILDING_EDITOR: ['building:view', 'map:edit'],
};

/** Giá trị đặc biệt trong buildingSlugs: quản lý mọi tòa nhà. */
export const ALL_BUILDINGS = '*';
