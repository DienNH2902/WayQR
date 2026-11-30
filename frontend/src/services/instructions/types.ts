import type { ConnectorKind, FloorId, Point, Poi, VerticalDirection } from '@/schemas/building.schema';

export type TurnKind = 'straight' | 'slight-left' | 'slight-right' | 'left' | 'right' | 'u-turn';

/** Thứ người dùng nhìn thấy để đi tới. */
export type LandmarkRef =
  | { kind: 'poi'; poi: Poi }
  | { kind: 'connector'; connectorKind: ConnectorKind }
  | { kind: 'destination'; poi: Poi };

/** Quan hệ hướng đi đầu tiên với bảng QR (người đọc đang nhìn vào bảng). */
export type SignRelation = 'back-to-sign' | 'forward' | 'sign-left' | 'sign-right';

export type ArrowKind =
  | 'up'
  | 'left'
  | 'right'
  | 'slight-left'
  | 'slight-right'
  | 'u-turn'
  | 'floor-up'
  | 'floor-down'
  | 'arrive';

interface StepBase {
  floorId: FloorId;
  /** Chặng (leg) của lộ trình chứa bước này. */
  legIndex: number;
  /** Đoạn đường của bước này (để vẽ trên bản đồ nhỏ). */
  path: Point[];
  arrow: ArrowKind;
}

/** Cột mốc nằm lệch bên nào so với hướng đi (null = ngay phía trước). */
export type LandmarkSide = 'left' | 'right' | null;

export type NavigationStep =
  | (StepBase & { type: 'start'; relation: SignRelation | null; towards: LandmarkRef | null; towardsSide: LandmarkSide })
  | (StepBase & {
      type: 'exit';
      connectorKind: ConnectorKind;
      turn: TurnKind | null;
      towards: LandmarkRef | null;
      towardsSide: LandmarkSide;
    })
  | (StepBase & { type: 'walk'; turn: TurnKind; towards: LandmarkRef | null; towardsSide: LandmarkSide })
  | (StepBase & {
      type: 'transfer';
      connectorKind: ConnectorKind;
      direction: VerticalDirection;
      toFloorId: FloorId;
    })
  | (StepBase & { type: 'arrive'; side: 'left' | 'right' | 'ahead'; poi: Poi | null });
