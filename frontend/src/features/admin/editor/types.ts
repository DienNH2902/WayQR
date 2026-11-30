import type { Building, ConnectorKind, Floor, FloorId, Point } from '@/schemas/building.schema';
import type { WalkGrid } from '@/services/map/grid';
import type { PixelMask, RgbaImage } from '@/services/map/image-ops';

export type WalkTool = 'fill' | 'brush' | 'erase' | 'block';

/** Chế độ thao tác trên bản đồ. */
export type EditorMode =
  | { kind: 'pan' }
  | { kind: 'walk'; tool: WalkTool }
  | { kind: 'add-poi' }
  | { kind: 'add-connector'; connectorKind: ConnectorKind }
  | { kind: 'add-qr' }
  | { kind: 'pick-test'; which: 'start' | 'end' };

export type EditorTab = 'walkable' | 'pois' | 'qr' | 'test';

export interface TestPoint {
  floorId: FloorId;
  point: Point;
}

/** Dữ liệu dùng chung cho các bảng điều khiển của trình biên tập tầng. */
export interface FloorEditorContext {
  building: Building;
  floor: Floor;
  img: RgbaImage;
  mask: PixelMask;
  grid: WalkGrid;
  /** Sửa bản nháp rồi tính lại điểm truy cập/hướng QR của tầng hiện tại. */
  commit: (fn: (building: Building) => Building) => void;
}
