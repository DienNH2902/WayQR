import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BrandLogo, type BrandLogoDocument } from './schemas/brand-logo.schema';

export interface UpsertBrandLogoData {
  key: string;
  name: string;
  mime: string;
  data: Buffer;
  updatedBy: string | null;
}

/** Lớp duy nhất được chạm vào Model thư viện logo. */
@Injectable()
export class BrandLogosRepository {
  constructor(@InjectModel(BrandLogo.name) private readonly model: Model<BrandLogoDocument>) {}

  /** Danh sách KHÔNG kèm dữ liệu ảnh (nhẹ). */
  list(): Promise<BrandLogoDocument[]> {
    return this.model.find({}, { data: 0 }).sort({ name: 1 }).exec();
  }

  findByKey(key: string): Promise<BrandLogoDocument | null> {
    return this.model.findOne({ key }).exec();
  }

  upsert(data: UpsertBrandLogoData): Promise<BrandLogoDocument> {
    return this.model
      .findOneAndUpdate({ key: data.key }, data, { upsert: true, new: true, projection: { data: 0 } })
      .orFail()
      .exec();
  }

  async delete(key: string): Promise<boolean> {
    const res = await this.model.deleteOne({ key }).exec();
    return res.deletedCount === 1;
  }
}
