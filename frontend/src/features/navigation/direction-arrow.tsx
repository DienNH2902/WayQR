import { ArrowDownToLine, ArrowUpFromLine, Check, Undo2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ArrowKind } from '@/services/instructions/types';

const ROTATION: Partial<Record<ArrowKind, number>> = {
  up: 0,
  'slight-right': 45,
  right: 90,
  'slight-left': -45,
  left: -90,
};

/** Mũi tên chỉ hướng cỡ lớn trong ô màu — nhìn là hiểu, không cần đọc chữ. */
export function DirectionArrow({ kind, className }: { kind: ArrowKind; className?: string }) {
  const rotation = ROTATION[kind];
  const tile = cn(
    'flex shrink-0 items-center justify-center rounded-[1.75rem] text-white shadow-card',
    kind === 'arrive' ? 'bg-ok' : kind === 'floor-up' || kind === 'floor-down' ? 'bg-accent' : 'bg-brand',
    className,
  );
  if (rotation !== undefined) {
    return (
      <span className={tile} aria-hidden="true">
        <svg viewBox="0 0 100 100" className="size-[72%]">
          <g transform={`rotate(${rotation} 50 50)`}>
            <path d="M50 8 L84 46 H62 V92 H38 V46 H16 Z" fill="currentColor" strokeLinejoin="round" />
          </g>
        </svg>
      </span>
    );
  }
  const Icon = kind === 'u-turn' ? Undo2 : kind === 'floor-up' ? ArrowUpFromLine : kind === 'floor-down' ? ArrowDownToLine : Check;
  return (
    <span className={tile} aria-hidden="true">
      <Icon className="size-[62%]" strokeWidth={2.75} />
    </span>
  );
}
