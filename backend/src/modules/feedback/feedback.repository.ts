import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { Feedback, type FeedbackDocument } from './schemas/feedback.schema';

export interface CreateFeedbackData {
  buildingSlug: string;
  rating: number;
  comment: string;
  poiId: string | null;
  poiName: string | null;
  qrCode: string | null;
  locale: string;
}

/** Lớp duy nhất được chạm vào Model đánh giá. */
@Injectable()
export class FeedbackRepository {
  constructor(@InjectModel(Feedback.name) private readonly model: Model<FeedbackDocument>) {}

  create(data: CreateFeedbackData): Promise<FeedbackDocument> {
    return this.model.create(data);
  }

  findByBuilding(slug: string, limit: number): Promise<FeedbackDocument[]> {
    return this.model.find({ buildingSlug: slug }).sort({ createdAt: -1 }).limit(limit).exec();
  }

  /** Số lượt đánh giá theo từng mức sao. */
  async ratingCounts(slug: string): Promise<{ rating: number; count: number }[]> {
    const rows = await this.model
      .aggregate<{ _id: number; count: number }>([
        { $match: { buildingSlug: slug } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ])
      .exec();
    return rows.map((r) => ({ rating: r._id, count: r.count }));
  }

  setResolved(slug: string, id: string, resolved: boolean): Promise<FeedbackDocument | null> {
    if (!isValidObjectId(id)) return Promise.resolve(null);
    return this.model.findOneAndUpdate({ _id: id, buildingSlug: slug }, { resolved }, { new: true }).exec();
  }

  async delete(slug: string, id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    const res = await this.model.deleteOne({ _id: id, buildingSlug: slug }).exec();
    return res.deletedCount === 1;
  }
}
