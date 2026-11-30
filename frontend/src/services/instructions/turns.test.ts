import { describe, expect, it } from 'vitest';
import { signedAngleDeg } from '@/services/geometry/vector';
import { classifySignRelation, classifyTurn } from '@/services/instructions/turns';

/**
 * QUAN TRỌNG: trục y của ảnh hướng XUỐNG. Đi về hướng đông (x+) rồi quay xuống nam (y+)
 * trên màn hình là RẼ PHẢI. Test này giữ cho quy ước không bao giờ bị đảo ngược.
 */
describe('quy ước trái/phải trong toạ độ ảnh', () => {
  const east = { x: 1, y: 0 };
  const south = { x: 0, y: 1 };
  const north = { x: 0, y: -1 };
  const west = { x: -1, y: 0 };

  it('đông → nam là rẽ phải', () => {
    expect(classifyTurn(signedAngleDeg(east, south))).toBe('right');
  });
  it('đông → bắc là rẽ trái', () => {
    expect(classifyTurn(signedAngleDeg(east, north))).toBe('left');
  });
  it('đi thẳng và quay lại', () => {
    expect(classifyTurn(signedAngleDeg(east, east))).toBe('straight');
    expect(classifyTurn(signedAngleDeg(east, west))).toBe('u-turn');
  });
  it('chếch nhẹ', () => {
    expect(classifyTurn(40)).toBe('slight-right');
    expect(classifyTurn(-40)).toBe('slight-left');
  });
  it('quan hệ với bảng QR', () => {
    // Người đọc nhìn về phía bắc (bảng ở phía bắc).
    expect(classifySignRelation(signedAngleDeg(north, south))).toBe('back-to-sign');
    expect(classifySignRelation(signedAngleDeg(north, east))).toBe('sign-right');
    expect(classifySignRelation(signedAngleDeg(north, west))).toBe('sign-left');
    expect(classifySignRelation(signedAngleDeg(north, north))).toBe('forward');
  });
});
