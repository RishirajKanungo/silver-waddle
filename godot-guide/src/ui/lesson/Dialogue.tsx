// Callouts as JRPG dialogue windows: a party member's portrait speaks the note. Lyra explains
// (definitions, intuition, Godot specifics), Kai talks design and examples, Bram warns and reminds,
// and notation/theorems are a narrator's scroll. Text stays HTML (serif prose, KaTeX, code).
import { useEffect, useRef } from 'react';
import type { CalloutTone } from '../../content/types';
import { SHEETS, drawFrame, sheetCanvas } from '../../art';
import { Md } from '../Markup';
import { PixelIcon, TONE_ICON } from './PixelIcon';

export type Speaker = 'kai' | 'lyra' | 'bram' | 'narrator';

const SPEAKER: Record<CalloutTone, Speaker> = {
  intuition: 'lyra',
  definition: 'lyra',
  godot: 'lyra',
  design: 'kai',
  example: 'kai',
  warning: 'bram',
  remember: 'bram',
  notation: 'narrator',
  theorem: 'narrator',
};
const NAME: Record<Speaker, string> = { kai: 'Kai', lyra: 'Lyra', bram: 'Bram', narrator: '' };
const SPRITE: Record<Exclude<Speaker, 'narrator'>, string> = { kai: 'hero', lyra: 'mage', bram: 'guard' };
/** Expression column in the 4-frame portrait sheets (see docs/ART_STYLE.md for the order). */
const EXPR: Partial<Record<CalloutTone, number>> = { design: 1, intuition: 1, godot: 1, warning: 2, remember: 1 };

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

/**
 * A party member's bust, 96×96 device-independent canvas pixels. Uses the 48×48 portrait sheet when it
 * is registered; until then, the head and shoulders of their 32×32 sprite at 4×.
 */
export function Portrait({ who, expr = 0, className }: { who: Exclude<Speaker, 'narrator'>; expr?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
    c.width = 96 * dpr;
    c.height = 96 * dpr;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    const pid = 'portrait_' + who;
    const def = SHEETS[pid];
    if (def) {
      const f = Math.min(expr, def.cols * def.rows - 1);
      const s = Math.max(1, Math.floor((96 * dpr) / Math.max(def.frameW, def.frameH)));
      drawFrame(ctx, pid, f, (96 * dpr - def.frameW * s) / 2, 96 * dpr - def.frameH * s, { scale: s });
    } else {
      const sid = SPRITE[who];
      const sd = SHEETS[sid];
      if (!sd) return;
      const idle = sd.anims?.idle_down?.frames[0] ?? 0;
      const sx = (idle % sd.cols) * sd.frameW, sy = Math.floor(idle / sd.cols) * sd.frameH;
      // head and shoulders: 24×24 from the top of the 32×32 frame
      const s = 4 * dpr;
      ctx.drawImage(sheetCanvas(sid), sx + 4, sy + 2, 24, 24, 0, 0, 24 * s, 24 * s);
    }
  }, [who, expr]);
  return <canvas ref={ref} className={'portrait' + (className ? ' ' + className : '')} aria-hidden="true" />;
}

export function Dialogue({ tone, title, md }: { tone: CalloutTone; title?: string; md: string }) {
  const who = SPEAKER[tone];
  const head = (
    <div className="dlg-name">
      {who !== 'narrator' && <b className="dlg-speaker">{NAME[who]}</b>}
      <span className="dlg-tone">
        <PixelIcon name={TONE_ICON[tone]} scale={1} />
        {TONE_LABEL[tone]}
      </span>
      {title ? <span className="dlg-title">{title}</span> : null}
    </div>
  );
  if (who === 'narrator')
    return (
      <aside className={'dlg narrator dt-' + tone} aria-label={TONE_LABEL[tone] + (title ? ': ' + title : '')}>
        <div className="dlg-scroll">
          {head}
          <Md text={md} />
        </div>
      </aside>
    );
  return (
    <aside className={'dlg sp-' + who + ' dt-' + tone} aria-label={NAME[who] + ', ' + TONE_LABEL[tone] + (title ? ': ' + title : '')}>
      <div className="dlg-face">
        <Portrait who={who} expr={EXPR[tone] ?? 0} />
      </div>
      <div className="dlg-body">
        {head}
        <Md text={md} />
      </div>
    </aside>
  );
}
