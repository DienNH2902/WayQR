import { ENDPOINTS } from '@/constants/endpoints';
import { HttpError, requestJson } from '@/lib/http-client';
import type { BuildingRepository } from '@/repositories/building.repository';
import { saveBuildingResponseSchema } from '@/schemas/api.schema';
import { buildingIndexSchema, buildingSchema, type Building, type BuildingIndex } from '@/schemas/building.schema';

/** Giai đoạn 1: dữ liệu là file JSON tĩnh trong public/data (đặt thẳng vào folder). */
export class StaticBuildingRepository implements BuildingRepository {
  private async index(): Promise<BuildingIndex> {
    return requestJson(ENDPOINTS.static.buildingIndex, buildingIndexSchema);
  }

  async listBuildings() {
    return (await this.index()).buildings;
  }

  async getBuilding(slug: string): Promise<Building | null> {
    try {
      return await requestJson(ENDPOINTS.static.building(slug), buildingSchema);
    } catch (e: unknown) {
      if (e instanceof HttpError && e.status === 404) return null;
      throw e;
    }
  }

  async resolveQr(code: string): Promise<string | null> {
    return (await this.index()).qr[code.toUpperCase()] ?? null;
  }

  /** Chỉ chạy khi `npm run dev`: Route Handler ghi file vào public/data. */
  async saveBuilding(building: Building) {
    return requestJson(ENDPOINTS.internal.saveBuilding, saveBuildingResponseSchema, {
      method: 'POST',
      body: building,
    });
  }
}
