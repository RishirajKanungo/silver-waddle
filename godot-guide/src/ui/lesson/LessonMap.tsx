// The lesson map: one pixel icon per cell, marking what is cleared, the checkpoint in progress, what is
// still locked, and (with the white pointing hand) where the reader is. Click a node to jump there.
// A vertical rail beside the lesson on wide screens, a slim sticky strip on phones (see lesson.css).
import { useEffect, useRef, useState } from 'react';
import type { Cell } from '../../content/types';
import { isGate } from '../Cells';
import { PixelIcon, cellMeta } from './PixelIcon';
import { reducedMotion } from './Stage';

export function jumpToCell(i: number) {
  const el = document.querySelector(`[data-cell="${i}"]`);
  el?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

/** Index of the cell nearest the top of the viewport (below the sticky bars). */
function useCellInView(count: number) {
  const [here, setHere] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const els = document.querySelectorAll<HTMLElement>('.cells > [data-cell]');
      const line = Math.min(window.innerHeight * 0.35, 260);
      let best = 0;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.top <= line) best = Number(el.dataset.cell);
        else break;
      }
      setHere(best);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [count]);
  return here;
}

export function LessonMap({ cells, visible, isDone, skipped }: { cells: Cell[]; visible: number; isDone: (i: number) => boolean; skipped: Set<number> }) {
  const here = useCellInView(visible);
  const listRef = useRef<HTMLOListElement>(null);
  const pending = cells.findIndex((c, i) => i < visible && isGate(c) && !isDone(i) && !skipped.has(i));
  const gates = cells.filter(isGate).length;
  const cleared = cells.filter((c, i) => isGate(c) && isDone(i)).length;
  // keep the reader's node in view inside the strip/rail without scrolling the page
  useEffect(() => {
    const ol = listRef.current;
    const node = ol?.querySelector<HTMLElement>('.lm-node.here');
    if (!ol || !node) return;
    if (ol.scrollWidth > ol.clientWidth + 2) ol.scrollLeft = node.offsetLeft - ol.clientWidth / 2 + node.offsetWidth / 2;
    else if (ol.scrollHeight > ol.clientHeight + 2) ol.scrollTop = node.offsetTop - ol.clientHeight / 2 + node.offsetHeight / 2;
  }, [here]);
  return (
    <nav className="lmap" aria-label="Lesson map">
      <div className="lm-count" title="checkpoints cleared">
        {cleared}/{gates}
      </div>
      <ol ref={listRef}>
        {cells.map((c, i) => {
          const m = cellMeta(c);
          const gate = isGate(c);
          const locked = i >= visible;
          const done = gate ? isDone(i) : !locked && (pending < 0 || i < pending);
          const state = locked ? 'locked' : i === pending ? 'current' : done ? 'done' : 'open';
          const name = `${i + 1}. ${m.label}${gate ? (isDone(i) ? ', cleared' : i === pending ? ', checkpoint' : ', checkpoint') : ''}${locked ? ', locked' : ''}`;
          return (
            <li key={i} className={'lm-item f-' + m.family + (gate ? ' gate' : '')}>
              <button type="button" className={'lm-node ' + state + (i === here ? ' here' : '')} disabled={locked} onClick={() => jumpToCell(i)} title={name} aria-label={name} aria-current={i === here ? 'location' : undefined}>
                <PixelIcon name={locked ? 'lock' : m.icon} scale={locked ? 1 : gate ? 2 : 1} />
                {gate && isDone(i) && <span className="lm-tick" aria-hidden="true" />}
              </button>
              {i === here && <PixelIcon name="hand" scale={1} className="lm-hand" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
