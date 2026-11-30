import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BuildingEntity, type BuildingDocument } from './schemas/building.schema';

/** Lớp duy nhất được chạm vào Model tòa nhà. */
@Injectable()
export class BuildingsRepository {
  constructor(@InjectModel(BuildingEntity.name) private readonly model: Model<BuildingDocument>) {}

  count(): Promise<number> {
    return this.model.countDocuments().exec();
  }

  findAll(): Promise<BuildingDocument[]> {
    return this.model.find().sort({ slug: 1 }).exec();
  }

  findBySlug(slug: string): Promise<BuildingDocument | null> {
    return this.model.findOne({ slug }).exec();
  }

  findByActiveQr(code: string): Promise<BuildingDocument | null> {
    return this.model.findOne({ 'data.qrAnchors': { $elemMatch: { code, active: true } } }).exec();
  }

  /** Các tòa nhà KHÁC đang dùng một trong các mã QR (để chặn trùng mã). */
  findOthersUsingQr(slug: string, codes: string[]): Promise<BuildingDocument[]> {
    return this.model.find({ slug: { $ne: slug }, 'data.qrAnchors.code': { $in: codes } }).exec();
  }

  upsert(slug: string, version: number, data: Record<string, unknown>, updatedBy: string | null): Promise<BuildingDocument> {
    return this.model
      .findOneAndUpdate(
        { slug },
        { slug, version, data, updatedBy, publishedAt: new Date() },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      )
      .orFail()
      .exec();
  }
}
