import { publicEnv } from '@/lib/env';
import { ApiBuildingRepository } from '@/repositories/api-building.repository';
import type { BuildingRepository } from '@/repositories/building.repository';
import { StaticBuildingRepository } from '@/repositories/static-building.repository';

/** Repository dùng trong toàn app, chọn theo NEXT_PUBLIC_DATA_SOURCE. */
export const buildingRepository: BuildingRepository =
  publicEnv.dataSource === 'api' ? new ApiBuildingRepository() : new StaticBuildingRepository();

export type { BuildingRepository };
