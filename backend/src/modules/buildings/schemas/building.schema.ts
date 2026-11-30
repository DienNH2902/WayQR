import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, Schema as MongooseSchema } from 'mongoose';

/**
 * 1 document / tòa nhà. `data` là toàn bộ dữ liệu đã kiểm tra (BuildingDataDto) — đọc/ghi nguyên cụm
 * như trình biên tập dùng, tránh hàng nghìn document nhỏ. Khách chỉ đọc bản đã xuất bản này.
 */
@Schema({ timestamps: true, collection: 'buildings' })
export class BuildingEntity {
  @Prop({ type: String, required: true, unique: true, index: true })
  slug!: string;

  @Prop({ type: Number, required: true, min: 0 })
  version!: number;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  data!: Record<string, unknown>;

  @Prop({ type: Date, default: null })
  publishedAt!: Date | null;

  @Prop({ type: String, default: null })
  updatedBy!: string | null;
}

export type BuildingDocument = HydratedDocument<BuildingEntity>;
export const BuildingEntitySchema = SchemaFactory.createForClass(BuildingEntity);
// Tra cứu nhanh mã QR → tòa nhà.
BuildingEntitySchema.index({ 'data.qrAnchors.code': 1 });
