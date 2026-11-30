import type { ArrowKind, SignRelation, TurnKind } from '@/services/instructions/types';

/** Phân loại góc rẽ (độ, dương = phải vì trục y của ảnh hướng xuống). */
export function classifyTurn(angleDeg: number): TurnKind {
  const a = Math.abs(angleDeg);
  if (a < 20) return 'straight';
  if (a > 135) return 'u-turn';
  if (a < 60) return angleDeg > 0 ? 'slight-right' : 'slight-left';
  return angleDeg > 0 ? 'right' : 'left';
}

/** Hướng đi đầu tiên so với hướng người đang nhìn vào bảng QR. */
export function classifySignRelation(angleDeg: number): SignRelation {
  const a = Math.abs(angleDeg);
  // Phải quay người hơn 120° → nói "quay lưng lại" tự nhiên hơn "rẽ trái/phải".
  if (a > 120) return 'back-to-sign';
  if (a < 45) return 'forward';
  return angleDeg > 0 ? 'sign-right' : 'sign-left';
}

export function arrowForTurn(turn: TurnKind): ArrowKind {
  switch (turn) {
    case 'straight':
      return 'up';
    case 'slight-left':
      return 'slight-left';
    case 'slight-right':
      return 'slight-right';
    case 'left':
      return 'left';
    case 'right':
      return 'right';
    case 'u-turn':
      return 'u-turn';
  }
}

export function arrowForSign(relation: SignRelation): ArrowKind {
  switch (relation) {
    case 'back-to-sign':
    case 'forward':
      return 'up';
    case 'sign-left':
      return 'left';
    case 'sign-right':
      return 'right';
  }
}
