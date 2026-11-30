import { ALL_BUILDINGS, ROLE_PERMISSIONS, type Permission } from '@/constants/roles';
import type { SessionUser } from '@/schemas/api.schema';

/** Có quyền `permission` (trên tòa nhà `slug` nếu truyền vào) hay không. */
export function can(user: SessionUser | null | undefined, permission: Permission, slug?: string): boolean {
  if (!user) return false;
  if (!ROLE_PERMISSIONS[user.role].includes(permission)) return false;
  if (slug === undefined) return true;
  return user.buildingSlugs.includes(ALL_BUILDINGS) || user.buildingSlugs.includes(slug);
}

export function canAccessBuilding(user: SessionUser | null | undefined, slug: string): boolean {
  return can(user, 'building:view', slug);
}
