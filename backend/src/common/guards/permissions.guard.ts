import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PERMISSIONS_KEY } from '../decorators/auth.decorators';
import { ALL_BUILDINGS, ROLE_PERMISSIONS, type Permission } from '../enums/role.enum';

/**
 * Guard toàn cục phân quyền 2 chiều:
 * - vai trò có quyền thực hiện hành động không (ma trận ROLE_PERMISSIONS),
 * - nếu route có tham số :slug → người dùng có được giao tòa nhà đó không.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[] | undefined>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user;
    if (!user) throw new ForbiddenException();
    const allowed = ROLE_PERMISSIONS[user.role];
    if (!required.every((p) => allowed.includes(p))) throw new ForbiddenException('Không đủ quyền');
    const slug = request.params['slug'];
    if (typeof slug === 'string' && !user.buildingSlugs.includes(ALL_BUILDINGS) && !user.buildingSlugs.includes(slug)) {
      throw new ForbiddenException('Bạn không được giao tòa nhà này');
    }
    return true;
  }
}
