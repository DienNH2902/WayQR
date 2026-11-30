import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminBrandLogosController, PublicBrandLogosController } from './brand-logos.controller';
import { BrandLogosRepository } from './brand-logos.repository';
import { BrandLogosService } from './brand-logos.service';
import { BrandLogo, BrandLogoSchema } from './schemas/brand-logo.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: BrandLogo.name, schema: BrandLogoSchema }])],
  controllers: [PublicBrandLogosController, AdminBrandLogosController],
  providers: [BrandLogosRepository, BrandLogosService],
})
export class BrandLogosModule {}
