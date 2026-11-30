import { ConflictException, Injectable, Logger, NotFoundException, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcryptjs';
import type { AppEnv } from '../../config/env';
import { ALL_BUILDINGS } from '../../common/enums/role.enum';
import { CreateUserDto, UpdateUserDto, type PublicUser } from './dto/user.dto';
import type { UserDocument } from './schemas/user.schema';
import { UsersRepository, type UpdateUserData } from './users.repository';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly repo: UsersRepository,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  /** Tạo tài khoản quản trị hệ thống đầu tiên từ biến môi trường khi chưa có ai. */
  async onModuleInit(): Promise<void> {
    const email = this.config.get('SEED_ADMIN_EMAIL', { infer: true });
    const password = this.config.get('SEED_ADMIN_PASSWORD', { infer: true });
    const isProduction = this.config.get('NODE_ENV', { infer: true }) === 'production';
    if ((await this.repo.count()) > 0) {
      // Production: chỉ tạo khi DB trống. Chạy thử: tạo thêm nếu email admin trong .env chưa có.
      if (isProduction || !email || !password || (await this.repo.findByEmail(email))) return;
    }
    if (!email || !password) {
      this.logger.warn('Chưa có người dùng và chưa đặt SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD.');
      return;
    }
    await this.repo.create({
      email,
      name: this.config.get('SEED_ADMIN_NAME', { infer: true }),
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: 'SUPER_ADMIN',
      buildingSlugs: [ALL_BUILDINGS],
    });
    this.logger.log(`Đã tạo tài khoản quản trị hệ thống: ${email}`);
  }

  toPublic(user: UserDocument): PublicUser {
    return {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      buildingSlugs: user.buildingSlugs,
      active: user.active,
    };
  }

  async list(): Promise<PublicUser[]> {
    return (await this.repo.findAll()).map((u) => this.toPublic(u));
  }

  async create(dto: CreateUserDto): Promise<PublicUser> {
    if (await this.repo.findByEmail(dto.email)) throw new ConflictException('Email đã được dùng');
    const user = await this.repo.create({
      email: dto.email,
      name: dto.name,
      passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
      role: dto.role,
      buildingSlugs: dto.buildingSlugs,
    });
    return this.toPublic(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<PublicUser> {
    const data: UpdateUserData = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.role !== undefined) data.role = dto.role;
    if (dto.buildingSlugs !== undefined) data.buildingSlugs = dto.buildingSlugs;
    if (dto.active !== undefined) data.active = dto.active;
    if (dto.password !== undefined) data.passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.repo.update(id, data);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return this.toPublic(user);
  }

  async remove(id: string): Promise<void> {
    if (!(await this.repo.delete(id))) throw new NotFoundException('Không tìm thấy người dùng');
  }

  /** Kiểm tra email + mật khẩu (thời gian xử lý như nhau dù email sai, tránh dò tài khoản). */
  async verifyCredentials(email: string, password: string): Promise<UserDocument | null> {
    const user = await this.repo.findByEmail(email);
    const hash = user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
    const ok = await bcrypt.compare(password, hash);
    return user && ok && user.active ? user : null;
  }
}
