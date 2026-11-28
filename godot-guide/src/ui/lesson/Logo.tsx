// The Shardbound logo: the `logo_shardbound` sheet when it is registered, otherwise a typeset fallback
// (pixel face, gold lettering, a crystal shard) so the course home never shows a placeholder box.
import { useEffect, useRef } from 'react';
import { SHEETS, drawFrame } from '../../art';
import { PixelIcon } from './PixelIcon';

export function Logo({ scale = 2, className }: { scale?: number; className?: string }) {
  const def = SHEETS['logo_shardbound'];
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!def || !c || !ctx) return;
    const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
    c.width = def.frameW * scale * dpr;
    c.height = def.frameH * scale * dpr;
    ctx.imageSmoothingEnabled = false;
    drawFrame(ctx, 'logo_shardbound', 0, 0, 0, { scale: scale * dpr });
  }, [def, scale]);
  if (def)
    return (
      <canvas
        ref={ref}
        className={'logo logo-px' + (className ? ' ' + className : '')}
        style={{ width: def.frameW * scale, height: def.frameH * scale }}
        role="img"
        aria-label="Shardbound"
      />
    );
  return (
    <span className={'logo logo-fb' + (className ? ' ' + className : '')} role="img" aria-label="Shardbound">
      <PixelIcon name="crystal" scale={scale + 1} />
      <span className="logo-word">Shardbound</span>
    </span>
  );
}
