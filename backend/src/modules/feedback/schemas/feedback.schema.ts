import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

/** Đánh giá + bình luận của khách sau khi được chỉ đường. Không lưu thông tin cá nhân. */
@Schema({ timestamps: true, collection: 'feedback' })
export class Feedback {
  @Prop({ type: String, required: true, index: true })
  buildingSlug!: string;

  /** 1–5 sao. */
  @Prop({ type: Number, required: true, min: 1, max: 5 })
  rating!: number;

  @Prop({ type: String, default: '', maxlength: 1000 })
  comment!: string;

  /** Điểm đến khách vừa đi tới (nếu có). */
  @Prop({ type: String, default: null })
  poiId!: string | null;

  @Prop({ type: String, default: null })
  poiName!: string | null;

  /** Mã QR nơi khách bắt đầu (nếu có). */
  @Prop({ type: String, default: null })
  qrCode!: string | null;

  @Prop({ type: String, default: 'vi' })
  locale!: string;

  /** Admin đã xử lý. */
  @Prop({ type: Boolean, default: false })
  resolved!: boolean;

  createdAt!: Date;
}

export type FeedbackDocument = HydratedDocument<Feedback>;
export const FeedbackSchema = SchemaFactory.createForClass(Feedback);
FeedbackSchema.index({ buildingSlug: 1, createdAt: -1 });
