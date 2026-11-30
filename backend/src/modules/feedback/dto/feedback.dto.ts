import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { QR_CODE_PATTERN, SLUG_PATTERN } from '../../buildings/dto/building-data.dto';

/** Ký tự điều khiển vô hình (giữ lại tab, xuống dòng). */
function isControlChar(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127;
}

/** Bỏ ký tự điều khiển, cắt khoảng trắng thừa. */
const clean = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string'
    ? Array.from(value)
        .filter((ch) => !isControlChar(ch))
        .join('')
        .trim()
    : value;

/** Khách gửi đánh giá (công khai, không cần đăng nhập). Khớp frontend/src/schemas/feedback.schema.ts. */
export class CreateFeedbackDto {
  @Matches(SLUG_PATTERN)
  buildingSlug!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @Transform(clean)
  @IsString()
  @MaxLength(1000)
  comment?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  poiId?: string;

  @IsOptional()
  @Transform(clean)
  @IsString()
  @MaxLength(120)
  poiName?: string;

  @IsOptional()
  @Matches(QR_CODE_PATTERN)
  qrCode?: string;

  @IsOptional()
  @IsIn(['vi', 'en'])
  locale?: string;
}

export class UpdateFeedbackDto {
  @IsBoolean()
  resolved!: boolean;
}

export interface FeedbackItem {
  id: string;
  buildingSlug: string;
  rating: number;
  comment: string;
  poiId: string | null;
  poiName: string | null;
  qrCode: string | null;
  locale: string;
  resolved: boolean;
  createdAt: string;
}

export interface FeedbackStats {
  count: number;
  average: number;
  /** Số lượt theo 1★..5★. */
  distribution: [number, number, number, number, number];
}

export interface FeedbackList {
  items: FeedbackItem[];
  stats: FeedbackStats;
}
