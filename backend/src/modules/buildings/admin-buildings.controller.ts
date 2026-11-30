import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { CurrentUser, RequirePermissions } from '../../common/decorators/auth.decorators';
import type { AuthUser } from '../../common/types/auth-user';
import { BuildingsService } from './buildings.service';
import { BuildingDataDto, type BuildingSummary } from './dto/building-data.dto';

/** API quản trị — cần JWT; quyền và phạm vi tòa nhà kiểm tra bởi PermissionsGuard. */
@Controller('admin/buildings')
export class AdminBuildingsController {
  constructor(private readonly buildings: BuildingsService) {}

  @Get()
  @RequirePermissions('building:view')
  list(@CurrentUser() user: AuthUser): Promise<BuildingSummary[]> {
    return this.buildings.listForUser(user);
  }

  @Get(':slug')
  @RequirePermissions('building:view')
  get(@Param('slug') slug: string): Promise<Record<string, unknown>> {
    return this.buildings.getData(slug);
  }

  /** Lưu + xuất bản (BUILDING_EDITOR không có quyền này). */
  @Put(':slug')
  @RequirePermissions('map:publish')
  save(
    @Param('slug') slug: string,
    @Body() dto: BuildingDataDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ slug: string; version: number }> {
    return this.buildings.save(slug, dto, user);
  }
}
