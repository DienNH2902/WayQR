import fs from 'node:fs/promises';
import path from 'node:path';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { AppEnv } from '../../config/env';
import { ALL_BUILDINGS } from '../../common/enums/role.enum';
import type { AuthUser } from '../../common/types/auth-user';
import { BuildingsRepository } from './buildings.repository';
import { BuildingDataDto, type BuildingSummary, type LocalizedText } from './dto/building-data.dto';
import type { BuildingDocument } from './schemas/building.schema';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readLocalized(value: unknown): LocalizedText | undefined {
  if (!isRecord(value) || typeof value['vi'] !== 'string') return undefined;
  const en = value['en'];
  return typeof en === 'string' ? { vi: value['vi'], en } : { vi: value['vi'] };
}

function toSummary(doc: BuildingDocument): BuildingSummary {
  const name = readLocalized(doc.data['name']) ?? { vi: doc.slug };
  const address = readLocalized(doc.data['address']);
  return address ? { slug: doc.slug, name, address } : { slug: doc.slug, name };
}

/** Chuyển DTO đã kiểm tra thành object thuần để lưu (bỏ prototype class). */
function toPlain(dto: BuildingDataDto): Record<string, unknown> {
  const plain: unknown = JSON.parse(JSON.stringify(dto));
  if (!isRecord(plain)) throw new BadRequestException('Dữ liệu không hợp lệ');
  return plain;
}

@Injectable()
export class BuildingsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BuildingsService.name);

  constructor(
    private readonly repo: BuildingsRepository,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  /** Database trống → nhập dữ liệu tòa nhà có sẵn của frontend (để chạy thử ngay). */
  async onApplicationBootstrap(): Promise<void> {
    if ((await this.repo.count()) > 0) return;
    const dir = this.config.get('SEED_IMPORT_DIR', { infer: true });
    if (!dir) return;
    const root = path.resolve(process.cwd(), dir);
    let entries: string[];
    try {
      entries = await fs.readdir(root);
    } catch {
      this.logger.warn(`Không đọc được thư mục nhập dữ liệu: ${root}`);
      return;
    }
    for (const entry of entries) {
      const file = path.join(root, entry, 'building.json');
      try {
        const raw: unknown = JSON.parse(await fs.readFile(file, 'utf8'));
        const dto = await this.validateData(raw);
        await this.repo.upsert(dto.slug, dto.version, toPlain(dto), null);
        this.logger.log(`Đã nhập tòa nhà "${dto.slug}" (v${dto.version})`);
      } catch (e: unknown) {
        if (e instanceof Error && 'code' in e && e.code === 'ENOENT') continue;
        this.logger.warn(`Bỏ qua ${file}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  async validateData(raw: unknown): Promise<BuildingDataDto> {
    const dto = plainToInstance(BuildingDataDto, raw);
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new BadRequestException(`Dữ liệu tòa nhà sai cấu trúc: ${errors.map((e) => e.property).join(', ')}`);
    }
    return dto;
  }

  async listPublic(): Promise<BuildingSummary[]> {
    return (await this.repo.findAll()).map(toSummary);
  }

  async listForUser(user: AuthUser): Promise<BuildingSummary[]> {
    const all = await this.repo.findAll();
    const allowAll = user.buildingSlugs.includes(ALL_BUILDINGS);
    return all.filter((b) => allowAll || user.buildingSlugs.includes(b.slug)).map(toSummary);
  }

  async getData(slug: string): Promise<Record<string, unknown>> {
    const doc = await this.repo.findBySlug(slug);
    if (!doc) throw new NotFoundException('Không tìm thấy tòa nhà');
    return doc.data;
  }

  async resolveQr(code: string): Promise<{ slug: string }> {
    const doc = await this.repo.findByActiveQr(code.toUpperCase());
    if (!doc) throw new NotFoundException('Mã QR không tồn tại hoặc đã tắt');
    return { slug: doc.slug };
  }

  /** Lưu + xuất bản. Phiên bản do server quyết định (tăng dần), mã QR không được trùng tòa nhà khác. */
  async save(slug: string, dto: BuildingDataDto, user: AuthUser): Promise<{ slug: string; version: number }> {
    if (dto.slug !== slug) throw new BadRequestException('slug trong dữ liệu không khớp đường dẫn');
    const codes = dto.qrAnchors.map((a) => a.code);
    if (new Set(codes).size !== codes.length) throw new BadRequestException('Có mã QR bị trùng');
    const floorIds = dto.floors.map((f) => f.id);
    if (new Set(floorIds).size !== floorIds.length) throw new BadRequestException('Có id tầng bị trùng');
    if (codes.length > 0 && (await this.repo.findOthersUsingQr(slug, codes)).length > 0) {
      throw new ConflictException('Mã QR đã được dùng ở tòa nhà khác');
    }
    const current = await this.repo.findBySlug(slug);
    const version = (current?.version ?? 0) + 1;
    const data = { ...toPlain(dto), version };
    const saved = await this.repo.upsert(slug, version, data, user.email);
    return { slug: saved.slug, version: saved.version };
  }
}
