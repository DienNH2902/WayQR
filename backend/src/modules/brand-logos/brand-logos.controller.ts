import { Body, Controller, Delete, Get, Header, HttpCode, Param, Put, Res, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser, Public, RequirePermissions } from '../../common/decorators/auth.decorators';
import type { AuthUser } from '../../common/types/auth-user';
import { BrandLogosService } from './brand-logos.service';
import { UpsertBrandLogoDto, type BrandLogoItem, type BrandLogoList } from './dto/brand-logo.dto';

/** Ảnh logo — công khai để trang khách hiển thị (trang khách ở domain khác nên cho phép tải chéo nguồn). */
@Public()
@Controller('public/brand-logos')
export class PublicBrandLogosController {
  constructor(private readonly logos: BrandLogosService) {}

  @Get(':key')
  @Header('Cache-Control', 'public, max-age=300')
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  @Header('Content-Security-Policy', "default-src 'none'; sandbox")
  async image(@Param('key') key: string, @Res({ passthrough: true }) res: Response): Promise<StreamableFile> {
    const { mime, data } = await this.logos.image(key);
    res.type(mime);
    return new StreamableFile(data);
  }
}

/** Thư viện logo dùng chung cho mọi tòa nhà (không gắn với :slug nào). */
@Controller('admin/brand-logos')
export class AdminBrandLogosController {
  constructor(private readonly logos: BrandLogosService) {}

  @Get()
  @RequirePermissions('building:view')
  list(): Promise<BrandLogoList> {
    return this.logos.list();
  }

  @Put(':key')
  @RequirePermissions('map:edit')
  upsert(@Param('key') key: string, @Body() dto: UpsertBrandLogoDto, @CurrentUser() user: AuthUser): Promise<BrandLogoItem> {
    return this.logos.upsert(key, dto, user.id);
  }

  @Delete(':key')
  @HttpCode(204)
  @RequirePermissions('map:publish')
  remove(@Param('key') key: string): Promise<void> {
    return this.logos.remove(key);
  }
}
