import type { Cell, CalloutTone } from '../../content/types';
import { iconPixels, iconSvg, type IconName } from './icons';

/** A pixel icon as inline SVG, `scale` css px per art pixel (integers stay crisp). */
export function PixelIcon({ name, scale = 2, className, title }: { name: IconName; scale?: number; className?: string; title?: string }) {
  const { w, h } = iconPixels(name);
  return (
    <span
      className={'px-icon' + (className ? ' ' + className : '')}
      style={{ width: w * scale, height: h * scale }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      dangerouslySetInnerHTML={{ __html: iconSvg(name) }}
    />
  );
}

/** The rhythm of a lesson: reading, playing, doing, checking. */
export type Family = 'read' | 'play' | 'do' | 'check';

export const TONE_ICON: Record<CalloutTone, IconName> = {
  definition: 'crystal',
  intuition: 'bulb',
  example: 'sword',
  design: 'pencil',
  godot: 'gear',
  warning: 'shield',
  remember: 'ribbon',
  notation: 'parchment',
  theorem: 'parchment',
};

const KIND: Record<Cell['kind'], { icon: IconName; label: string; family: Family }> = {
  text: { icon: 'book', label: 'Read', family: 'read' },
  callout: { icon: 'crystal', label: 'Note', family: 'read' },
  viz: { icon: 'gamepad', label: 'Play', family: 'play' },
  assets: { icon: 'chest', label: 'Assets', family: 'play' },
  code: { icon: 'scroll', label: 'Code', family: 'do' },
  steps: { icon: 'wrench', label: 'In Godot', family: 'do' },
  build: { icon: 'hammer', label: 'Build', family: 'do' },
  check: { icon: 'question', label: 'Check', family: 'check' },
  numeric: { icon: 'abacus', label: 'Compute', family: 'check' },
  derive: { icon: 'sigma', label: 'Derive', family: 'check' },
  paper: { icon: 'quill', label: 'On paper', family: 'check' },
  recall: { icon: 'brain', label: 'Recall', family: 'check' },
  explain: { icon: 'speech', label: 'Explain', family: 'check' },
};

const TONE_LABEL: Record<CalloutTone, string> = {
  definition: 'Definition',
  theorem: 'Theorem',
  intuition: 'Intuition',
  example: 'Example',
  warning: 'Common mistake',
  design: 'Design note',
  godot: 'In Godot',
  remember: 'Remember',
  notation: 'Notation',
};

/** Icon, short label and rhythm family for a cell. */
export function cellMeta(c: Cell): { icon: IconName; label: string; family: Family } {
  if (c.kind === 'callout') return { icon: TONE_ICON[c.tone], label: TONE_LABEL[c.tone], family: 'read' };
  return KIND[c.kind];
}
