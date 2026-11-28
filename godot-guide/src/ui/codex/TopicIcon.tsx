// One component for every topic icon. It draws the 16×16 tile from the `icons_topics` sheet when that
// sheet is registered and has the tile; until then it draws a fallback: the topic's initials on a
// square in its group colour. Callers never need to know which one they got.
import { useEffect, useRef } from 'react';
import { SHEETS, sheetCanvas } from '../../art';
import { TOPIC_LIST, type TopicGroup } from '../../content/topics';
import './codex.css';

export const ICON_SHEET = 'icons_topics';

/** Group colours for the fallback squares and group accents (navy-friendly, readable in both themes). */
export const GROUP_HUE: Record<TopicGroup, string> = {
  engine: '#36519a',
  math: '#0e5c78',
  gameplay: '#3f7a2c',
  combat: '#9a2a32',
  systems: '#94600e',
  presentation: '#6a3fb5',
  ship: '#555878',
};

/** The tile index of `icon` in the topic icon sheet, or undefined while it is not drawn. */
export function iconTile(icon: string): number | undefined {
  const def = SHEETS[ICON_SHEET];
  const t = def?.tiles?.[icon];
  return typeof t === 'number' ? t : undefined;
}

export function initials(title: string) {
  const words = title
    .replace(/&/g, ' ')
    .split(/[\s,]+/)
    .filter((w) => w && !/^(and|of|the|to|in)$/i.test(w));
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * A topic's icon at `size` css px (use a multiple of 16 for crisp pixels: 16, 32, 48).
 * Pass a topic id; unknown ids get a neutral square.
 */
export function TopicIcon({ id, size = 32, className }: { id: string; size?: number; className?: string }) {
  const meta = TOPIC_LIST.find((t) => t.id === id);
  const tile = meta ? iconTile(meta.icon) : undefined;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || tile === undefined) return;
    const def = SHEETS[ICON_SHEET];
    const fw = def.frameW, fh = def.frameH;
    const scale = Math.max(1, Math.round(size / fw));
    const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
    c.width = fw * scale * dpr;
    c.height = fh * scale * dpr;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const sx = (tile % def.cols) * fw, sy = Math.floor(tile / def.cols) * fh;
    ctx.drawImage(sheetCanvas(ICON_SHEET), sx, sy, fw, fh, 0, 0, c.width, c.height);
  }, [tile, size]);
  const style = { width: size, height: size } as const;
  if (tile !== undefined)
    return <canvas ref={ref} className={'cx-icon cx-icon-px ' + (className ?? '')} style={style} role="img" aria-label={meta?.title} />;
  const label = meta ? initials(meta.title) : '?';
  return (
    <span
      className={'cx-icon cx-icon-fb ' + (className ?? '')}
      style={{ ...style, '--cx-hue': meta ? GROUP_HUE[meta.group] : '#555878', fontSize: Math.round(size * 0.4) } as React.CSSProperties}
      role="img"
      aria-label={meta?.title ?? id}
    >
      {label}
    </span>
  );
}
