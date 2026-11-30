import { pickText } from '@/i18n';
import type { Messages } from '@/i18n/types';
import type { Building, Locale } from '@/schemas/building.schema';
import type { LandmarkRef, LandmarkSide, NavigationStep } from '@/services/instructions/types';
import { assertNever } from '@/types/common';

function landmarkName(ref: LandmarkRef | null, m: Messages, locale: Locale): string | null {
  if (!ref) return null;
  switch (ref.kind) {
    case 'poi':
    case 'destination':
      return pickText(ref.poi.name, locale);
    case 'connector':
      return m.connectorNames[ref.connectorKind];
    default:
      return assertNever(ref);
  }
}

/** Tên cột mốc kèm bên (vd. "Pizza Hut (bên phải)") để câu chữ luôn khớp vị trí thật. */
function landmarkWithSide(ref: LandmarkRef | null, side: LandmarkSide, m: Messages, locale: Locale): string | null {
  const name = landmarkName(ref, m, locale);
  return name && side ? m.instructions.onSide(name, side) : name;
}

/** Biến bước hướng dẫn có cấu trúc thành câu chữ theo ngôn ngữ. */
export function formatStep(step: NavigationStep, building: Building, m: Messages, locale: Locale): string {
  const i = m.instructions;
  switch (step.type) {
    case 'start':
      return i.start(step.relation, landmarkWithSide(step.towards, step.towardsSide, m, locale));
    case 'exit':
      return i.exit(m.connectorNames[step.connectorKind], step.turn, landmarkWithSide(step.towards, step.towardsSide, m, locale));
    case 'walk':
      return i.walk(step.turn, landmarkWithSide(step.towards, step.towardsSide, m, locale));
    case 'transfer': {
      const floor = building.floors.find((f) => f.id === step.toFloorId);
      return i.transfer(m.connectorNames[step.connectorKind], step.direction, floor ? pickText(floor.name, locale) : '');
    }
    case 'arrive':
      return i.arrive(step.side, step.poi ? pickText(step.poi.name, locale) : null);
    default:
      return assertNever(step);
  }
}
