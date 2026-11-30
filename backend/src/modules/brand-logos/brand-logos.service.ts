import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BrandLogosRepository } from './brand-logos.repository';
import {
  BRAND_LOGO_EXTS,
  BRAND_LOGO_KEY_MAX,
  BRAND_LOGO_KEY_PATTERN,
  type BrandLogoItem,
  type BrandLogoList,
  type BrandLogoMime,
  type UpsertBrandLogoDto,
} from './dto/brand-logo.dto';
import type { BrandLogoDocument } from './schemas/brand-logo.schema';

const isMime = (value: string): value is BrandLogoMime => Object.hasOwn(BRAND_LOGO_EXTS, value);

function toItem(doc: BrandLogoDocument): BrandLogoItem {
  const mime = isMime(doc.mime) ? doc.mime : 'image/png';
  return { key: doc.key, name: doc.name, ext: BRAND_LOGO_EXTS[mime], updatedAt: doc.updatedAt.toISOString() };
}

function checkKey(key: string): void {
  if (key.length > BRAND_LOGO_KEY_MAX || !BRAND_LOGO_KEY_PATTERN.test(key)) {
    throw new BadRequestException('Mã logo chỉ gồm chữ thường, số, dấu gạch ngang');
  }
}

/** Tách data URL (đã kiểm tra định dạng ở DTO) thành loại ảnh + dữ liệu nhị phân. */
function decodeDataUrl(dataUrl: string): { mime: BrandLogoMime; data: Buffer } {
  const match = /^data:(image\/(?:png|webp|jpeg));base64,(.+)$/.exec(dataUrl);
  const mime = match?.[1];
  const base64 = match?.[2];
  if (!mime || !base64 || !isMime(mime)) throw new BadRequestException('Ảnh không hợp lệ');
  return { mime, data: Buffer.from(base64, 'base64') };
}

@Injectable()
export class BrandLogosService {
  constructor(private readonly repo: BrandLogosRepository) {}

  async list(): Promise<BrandLogoList> {
    return { items: (await this.repo.list()).map(toItem) };
  }

  async image(key: string): Promise<{ mime: string; data: Buffer }> {
    checkKey(key);
    const doc = await this.repo.findByKey(key);
    if (!doc) throw new NotFoundException('Không có logo này');
    return { mime: doc.mime, data: doc.data };
  }

  async upsert(key: string, dto: UpsertBrandLogoDto, userId: string): Promise<BrandLogoItem> {
    checkKey(key);
    const { mime, data } = decodeDataUrl(dto.dataUrl);
    const doc = await this.repo.upsert({ key, name: dto.name.trim(), mime, data, updatedBy: userId });
    return toItem(doc);
  }

  async remove(key: string): Promise<void> {
    checkKey(key);
    if (!(await this.repo.delete(key))) throw new NotFoundException('Không có logo này');
  }
}
