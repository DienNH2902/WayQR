import { pickText } from '@/i18n';
import type { Messages } from '@/i18n/types';
import type { Building, Locale } from '@/schemas/building.schema';
import type { NavigationStep } from '@/services/instructions/types';

/** Tên chính cần nhìn thấy trong câu hướng dẫn (cột mốc, tầng đích, nơi đến) — được in đậm. */
export function stepFocus(step: NavigationStep, building: Building, m: Messages, locale: Locale): string | null {
  switch (step.type) {
    case 'start':
    case 'walk':
    case 'exit': {
      const ref = step.towards;
      if (!ref) return null;
      return ref.kind === 'connector' ? m.connectorNames[ref.connectorKind] : pickText(ref.poi.name, locale);
    }
    case 'transfer': {
      const floor = building.floors.find((f) => f.id === step.toFloorId);
      return floor ? pickText(floor.name, locale) : null;
    }
    case 'arrive':
      return step.poi ? pickText(step.poi.name, locale) : null;
  }
}

/** In đậm phần tên quan trọng trong câu (lần xuất hiện cuối cùng). */
export function HighlightedText({ text, focus }: { text: string; focus: string | null }) {
  if (!focus) return <>{text}</>;
  const index = text.lastIndexOf(focus);
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-lg bg-accent-soft px-1 text-inherit decoration-clone">{focus}</mark>
      {text.slice(index + focus.length)}
    </>
  );
}
