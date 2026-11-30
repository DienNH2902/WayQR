import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminBuildingsController } from './admin-buildings.controller';
import { BuildingsRepository } from './buildings.repository';
import { BuildingsService } from './buildings.service';
import { PublicBuildingsController } from './public-buildings.controller';
import { BuildingEntity, BuildingEntitySchema } from './schemas/building.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: BuildingEntity.name, schema: BuildingEntitySchema }])],
  controllers: [PublicBuildingsController, AdminBuildingsController],
  providers: [BuildingsRepository, BuildingsService],
  exports: [BuildingsService],
})
export class BuildingsModule {}
