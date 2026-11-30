import type { SaveBuildingResponse } from '@/schemas/api.schema';
import type { Building, BuildingSummary } from '@/schemas/building.schema';

/**
 * Nguồn dữ liệu tòa nhà. Hooks/components chỉ biết interface này:
 * - StaticBuildingRepository: đọc file JSON trong public/data (giai đoạn 1)
 * - ApiBuildingRepository: gọi backend NestJS (giai đoạn 2)
 * Đổi nguồn bằng biến NEXT_PUBLIC_DATA_SOURCE, không sửa UI.
 */
export interface BuildingRepository {
  listBuildings(): Promise<BuildingSummary[]>;
  /** null nếu không tồn tại. */
  getBuilding(slug: string): Promise<Building | null>;
  /** Mã QR → slug tòa nhà. null nếu mã không tồn tại. */
  resolveQr(code: string): Promise<string | null>;
  /** Lưu + xuất bản bản mới. */
  saveBuilding(building: Building, token: string | null): Promise<SaveBuildingResponse>;
}
