import { createHash, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AppEnv } from '../../config/env';
import type { AccessTokenPayload, AuthUser } from '../../common/types/auth-user';
import type { UserDocument } from '../users/schemas/user.schema';
import { UsersRepository } from '../users/users.repository';
import { UsersService } from '../users/users.service';
import type { LoginResponse } from './dto/login.dto';

export interface IssuedTokens {
  response: LoginResponse;
  refreshToken: string;
  refreshExpiresAt: Date;
}

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

/**
 * Xác thực: access token JWT ngắn hạn (gửi qua header) + refresh token ngẫu nhiên dài hạn
 * (cookie httpOnly, chỉ lưu hash trong DB, xoay vòng mỗi lần làm mới).
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly usersRepo: UsersRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  private async issue(user: UserDocument): Promise<IssuedTokens> {
    const payload: AccessTokenPayload = {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      buildingSlugs: user.buildingSlugs,
    };
    const expiresIn = this.config.get('JWT_ACCESS_TTL_SECONDS', { infer: true });
    const accessToken = await this.jwt.signAsync(payload, { expiresIn });
    const refreshToken = randomBytes(48).toString('base64url');
    const days = this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
    const refreshExpiresAt = new Date(Date.now() + days * 24 * 3600 * 1000);
    await this.usersRepo.setRefreshToken(user._id.toString(), sha256(refreshToken), refreshExpiresAt);
    const { id, email, name, role, buildingSlugs } = this.users.toPublic(user);
    return { response: { accessToken, expiresIn, user: { id, email, name, role, buildingSlugs } }, refreshToken, refreshExpiresAt };
  }

  async login(email: string, password: string): Promise<IssuedTokens> {
    const user = await this.users.verifyCredentials(email, password);
    if (!user) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    return this.issue(user);
  }

  async refresh(refreshToken: string | undefined): Promise<IssuedTokens> {
    if (!refreshToken) throw new UnauthorizedException('Thiếu refresh token');
    const user = await this.usersRepo.findByRefreshHash(sha256(refreshToken));
    if (!user?.active || !user.refreshTokenExpiresAt || user.refreshTokenExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }
    return this.issue(user);
  }

  async logout(user: AuthUser | undefined): Promise<void> {
    if (user) await this.usersRepo.setRefreshToken(user.id, null, null);
  }
}
