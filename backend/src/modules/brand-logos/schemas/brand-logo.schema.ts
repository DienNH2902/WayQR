import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

/**
 * Thư viện logo DÙNG CHUNG cho mọi tòa nhà/TTTM: admin tải lên một lần,
 * tòa nhà khác có cửa hàng cùng thương hiệu chọn dùng lại (không phải tải lại).
 */
@Schema({ timestamps: true, collection: 'brand_logos' })
export class BrandLogo {
  /** Mã thương hiệu (chữ thường, số, gạch ngang) — vd. "highlands-coffee". */
  @Prop({ type: String, required: true, unique: true })
  key!: string;

  /** Tên hiển thị — vd. "Highlands Coffee". */
  @Prop({ type: String, required: true, maxlength: 80 })
  name!: string;

  /** image/png | image/webp | image/jpeg (ảnh đã được trình duyệt vẽ lại, không nhận SVG). */
  @Prop({ type: String, required: true })
  mime!: string;

  @Prop({ type: Buffer, required: true })
  data!: Buffer;

  /** Người tải lên gần nhất. */
  @Prop({ type: String, default: null })
  updatedBy!: string | null;

  updatedAt!: Date;
}

export type BrandLogoDocument = HydratedDocument<BrandLogo>;
export const BrandLogoSchema = SchemaFactory.createForClass(BrandLogo);
