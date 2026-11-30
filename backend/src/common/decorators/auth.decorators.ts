import { createParamDecorator, SetMetadata, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Permission } from '../enums/role.enum';
import type { AuthUser } from '../types/auth-user';

export const IS_PUBLIC_KEY = 'isPublic';
/** Route không cần đăng nhập. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);

export const PERMISSIONS_KEY = 'permissions';
/** Route cần các quyền này (và nếu có tham số :slug thì phải được giao tòa nhà đó). */
export const RequirePermissions = (...permissions: Permission[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/** Lấy người dùng hiện tại từ request. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const request = ctx.switchToHttp().getRequest<Request>();
  if (!request.user) throw new UnauthorizedException();
  return request.user;
});
