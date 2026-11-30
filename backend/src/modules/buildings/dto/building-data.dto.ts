import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

/**
 * Hợp đồng dữ liệu tòa nhà — KHỚP 1-1 với frontend/src/schemas/building.schema.ts.
 * Sửa một bên thì phải sửa bên kia.
 */

export const LOGO_DATA_URL_MAX = 300_000;
export const LOGO_DATA_URL_PATTERN = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
/** logoUrl của điểm đến: data URL, logo có sẵn (/brands/<file>) hoặc logo thư viện dùng chung (library:<key>.<đuôi>). */
export const POI_LOGO_URL_PATTERN =
  /^(data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+|\/brands\/[a-z0-9-]+\.(svg|png|webp)|library:[a-z0-9]+(-[a-z0-9]+)*\.(png|webp|jpeg))$/;

export const POI_CATEGORIES = [
  'fashion',
  'food',
  'goods',
  'entertainment',
  'service',
  'supermarket',
  'cinema',
  'event',
  'toilet',
  'baby-care',
  'info',
  'atm',
  'health',
  'entrance',
  'other',
] as const;
export const REVIEW_STATUSES = ['approved', 'ai-high', 'ai-low', 'unnamed'] as const;
export const CONNECTOR_KINDS = ['elevator', 'escalator', 'travelator', 'stairs'] as const;
export const DIRECTIONS = ['up', 'down'] as const;
export const MASK_EDIT_TYPES = ['fill', 'block', 'brush', 'erase'] as const;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const QR_CODE_PATTERN = /^[A-Z0-9]{4,12}$/;

export class LocalizedTextDto {
  @IsString()
  vi!: string;

  @IsOptional()
  @IsString()
  en?: string;
}

export class PointDto {
  @IsNumber()
  x!: number;

  @IsNumber()
  y!: number;
}

export class PoiDto {
  @IsString()
  @MinLength(1)
  id!: string;

  @ValidateNested()
  @Type(() => LocalizedTextDto)
  name!: LocalizedTextDto;

  @IsArray()
  @IsString({ each: true })
  aliases!: string[];

  @IsIn(POI_CATEGORIES)
  category!: (typeof POI_CATEGORIES)[number];

  @ValidateNested()
  @Type(() => PointDto)
  point!: PointDto;

  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @IsNumber({}, { each: true })
  bbox!: number[];

  /** Vùng logo trên bản vẽ (tuỳ chọn). */
  @IsOptional()
  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @IsNumber({}, { each: true })
  logoBox?: number[];

  /** Logo admin chọn: data URL ảnh raster, logo có sẵn hoặc logo trong thư viện dùng chung. */
  @IsOptional()
  @IsString()
  @MaxLength(LOGO_DATA_URL_MAX)
  @Matches(POI_LOGO_URL_PATTERN)
  logoUrl?: string;

  @ValidateIf((o: PoiDto) => o.access !== null)
  @IsDefined()
  @ValidateNested()
  @Type(() => PointDto)
  access!: PointDto | null;

  @IsBoolean()
  landmark!: boolean;

  @IsIn(REVIEW_STATUSES)
  review!: (typeof REVIEW_STATUSES)[number];
}

export class ConnectorTargetDto {
  @IsString()
  @MinLength(1)
  floorId!: string;

  @IsString()
  @MinLength(1)
  connectorId!: string;
}

export class ConnectorDto {
  @IsString()
  @MinLength(1)
  id!: string;

  @IsIn(CONNECTOR_KINDS)
  kind!: (typeof CONNECTOR_KINDS)[number];

  @ValidateNested()
  @Type(() => PointDto)
  point!: PointDto;

  @ValidateIf((o: ConnectorDto) => o.access !== null)
  @IsDefined()
  @ValidateNested()
  @Type(() => PointDto)
  access!: PointDto | null;

  @ValidateIf((o: ConnectorDto) => o.groupId !== null)
  @IsString()
  groupId!: string | null;

  @ValidateIf((o: ConnectorDto) => o.direction !== null)
  @IsIn(DIRECTIONS)
  direction!: (typeof DIRECTIONS)[number] | null;

  @ValidateIf((o: ConnectorDto) => o.target !== null)
  @IsDefined()
  @ValidateNested()
  @Type(() => ConnectorTargetDto)
  target!: ConnectorTargetDto | null;
}

export class MaskEditDto {
  @IsIn(MASK_EDIT_TYPES)
  t!: (typeof MASK_EDIT_TYPES)[number];

  @IsOptional()
  @IsNumber()
  x?: number;

  @IsOptional()
  @IsNumber()
  y?: number;

  @IsOptional()
  @IsPositive()
  r?: number;

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  pts?: number[];
}

export class WalkableGridDto {
  @IsInt()
  @IsPositive()
  cellSize!: number;

  @IsInt()
  @IsPositive()
  cols!: number;

  @IsInt()
  @IsPositive()
  rows!: number;

  @IsString()
  rle!: string;
}

export class FloorImageDto {
  @IsString()
  @MinLength(1)
  src!: string;

  /** Bản nét cao để hiển thị (cùng khung hình với src). */
  @IsOptional()
  @IsString()
  @MinLength(1)
  displaySrc?: string;

  @IsInt()
  @IsPositive()
  width!: number;

  @IsInt()
  @IsPositive()
  height!: number;
}

export class FloorDto {
  @IsString()
  @MinLength(1)
  id!: string;

  @IsInt()
  level!: number;

  @ValidateNested()
  @Type(() => LocalizedTextDto)
  name!: LocalizedTextDto;

  @IsString()
  @MinLength(1)
  shortName!: string;

  @ValidateNested()
  @Type(() => FloorImageDto)
  image!: FloorImageDto;

  @IsPositive()
  metersPerPixel!: number;

  @ValidateNested()
  @Type(() => WalkableGridDto)
  walkable!: WalkableGridDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MaskEditDto)
  edits!: MaskEditDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PoiDto)
  pois!: PoiDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConnectorDto)
  connectors!: ConnectorDto[];
}

export class QrAnchorDto {
  @Matches(QR_CODE_PATTERN)
  code!: string;

  @IsString()
  @MinLength(1)
  floorId!: string;

  @ValidateNested()
  @Type(() => LocalizedTextDto)
  label!: LocalizedTextDto;

  @ValidateNested()
  @Type(() => PointDto)
  point!: PointDto;

  @ValidateIf((o: QrAnchorDto) => o.access !== null)
  @IsDefined()
  @ValidateNested()
  @Type(() => PointDto)
  access!: PointDto | null;

  @IsNumber()
  facingDeg!: number;

  @IsBoolean()
  active!: boolean;
}

export class BuildingDataDto {
  @Equals(1)
  schemaVersion!: 1;

  @Matches(SLUG_PATTERN)
  slug!: string;

  @ValidateNested()
  @Type(() => LocalizedTextDto)
  name!: LocalizedTextDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocalizedTextDto)
  address?: LocalizedTextDto;

  @IsInt()
  @Min(0)
  version!: number;

  @IsString()
  updatedAt!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => FloorDto)
  floors!: FloorDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QrAnchorDto)
  qrAnchors!: QrAnchorDto[];
}

export interface LocalizedText {
  vi: string;
  en?: string;
}

/** Bản tóm tắt cho danh sách công khai — khớp buildingSummarySchema của frontend. */
export interface BuildingSummary {
  slug: string;
  name: LocalizedText;
  address?: LocalizedText;
}
