import { Injectable, NotFoundException } from '@nestjs/common';
import { BuildingsService } from '../buildings/buildings.service';
import { CreateFeedbackDto, type FeedbackItem, type FeedbackList, type FeedbackStats } from './dto/feedback.dto';
import { FeedbackRepository } from './feedback.repository';
import type { FeedbackDocument } from './schemas/feedback.schema';

const LIST_LIMIT = 500;

function toItem(doc: FeedbackDocument): FeedbackItem {
  return {
    id: doc._id.toString(),
    buildingSlug: doc.buildingSlug,
    rating: doc.rating,
    comment: doc.comment,
    poiId: doc.poiId,
    poiName: doc.poiName,
    qrCode: doc.qrCode,
    locale: doc.locale,
    resolved: doc.resolved,
    createdAt: doc.createdAt.toISOString(),
  };
}

@Injectable()
export class FeedbackService {
  constructor(
    private readonly repo: FeedbackRepository,
    private readonly buildings: BuildingsService,
  ) {}

  async create(dto: CreateFeedbackDto): Promise<{ ok: true }> {
    // Chỉ nhận đánh giá cho tòa nhà có thật (ném 404 nếu không có).
    await this.buildings.getData(dto.buildingSlug);
    await this.repo.create({
      buildingSlug: dto.buildingSlug,
      rating: dto.rating,
      comment: dto.comment ?? '',
      poiId: dto.poiId ?? null,
      poiName: dto.poiName ?? null,
      qrCode: dto.qrCode ?? null,
      locale: dto.locale ?? 'vi',
    });
    return { ok: true };
  }

  async list(slug: string): Promise<FeedbackList> {
    const [docs, counts] = await Promise.all([this.repo.findByBuilding(slug, LIST_LIMIT), this.repo.ratingCounts(slug)]);
    const distribution: FeedbackStats['distribution'] = [0, 0, 0, 0, 0];
    let total = 0;
    let sum = 0;
    for (const { rating, count } of counts) {
      if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
        distribution[rating - 1] = count;
        total += count;
        sum += rating * count;
      }
    }
    return {
      items: docs.map(toItem),
      stats: { count: total, average: total > 0 ? Math.round((sum / total) * 10) / 10 : 0, distribution },
    };
  }

  async setResolved(slug: string, id: string, resolved: boolean): Promise<FeedbackItem> {
    const doc = await this.repo.setResolved(slug, id, resolved);
    if (!doc) throw new NotFoundException('Không tìm thấy góp ý');
    return toItem(doc);
  }

  async remove(slug: string, id: string): Promise<void> {
    if (!(await this.repo.delete(slug, id))) throw new NotFoundException('Không tìm thấy góp ý');
  }
}
