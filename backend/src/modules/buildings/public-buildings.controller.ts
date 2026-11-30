import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '../../common/decorators/auth.decorators';
import { BuildingsService } from './buildings.service';
import type { BuildingSummary } from './dto/building-data.dto';

/** API công khai cho khách (không cần đăng nhập) — chỉ đọc bản đã xuất bản. */
@Public()
@Controller('public')
export class PublicBuildingsController {
  constructor(private readonly buildings: BuildingsService) {}

  @Get('buildings')
  list(): Promise<BuildingSummary[]> {
    return this.buildings.listPublic();
  }

  @Get('buildings/:slug')
  get(@Param('slug') slug: string): Promise<Record<string, unknown>> {
    return this.buildings.getData(slug);
  }

  @Get('qr/:code')
  resolveQr(@Param('code') code: string): Promise<{ slug: string }> {
    return this.buildings.resolveQr(code);
  }
}
