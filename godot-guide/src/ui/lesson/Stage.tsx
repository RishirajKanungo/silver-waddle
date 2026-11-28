// A small animated pixel canvas for page decoration (lesson banners, the lesson-clear panel, the course
// map). The logical width follows the element's width at an integer scale, so pixels stay square and
// crisp; drawing runs at a low frame rate, only while the canvas is on screen and the tab is visible,
// and not at all (one still frame) when the reader prefers reduced motion.
import { useEffect, useRef } from 'react';

export type Scene = (ctx: CanvasRenderingContext2D, t: number, W: number, H: number) => void;

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Stage({
  scene,
  height = 64,
  fps = 12,
  scale,
  still = 0.6,
  className,
  label,
}: {
  scene: Scene;
  /** logical height in art pixels */
  height?: number;
  fps?: number;
  /** css px per art pixel; by default 3 on wide elements, 2 on narrow ones */
  scale?: (cssW: number) => number;
  /** the time drawn when motion is reduced */
  still?: number;
  className?: string;
  label: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  useEffect(() => {
    const el = wrap.current, c = cv.current;
    if (!el || !c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let W = 0, s = 1, raf = 0, last = 0, t = 0, onScreen = true;
    const reduce = reducedMotion();
    const size = () => {
      const cssW = el.clientWidth || 320;
      s = scale ? scale(cssW) : cssW >= 600 ? 3 : 2;
      const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
      W = Math.ceil(cssW / s);
      c.width = W * s * dpr;
      c.height = height * s * dpr;
      c.style.width = W * s + 'px';
      c.style.height = height * s + 'px';
      ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      paint(reduce || fps <= 0 ? still : t);
    };
    const paint = (time: number) => {
      ctx.clearRect(0, 0, W, height);
      try {
        sceneRef.current(ctx, time, W, height);
      } catch {
        // decoration only: never take the page down
      }
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!onScreen || document.hidden) {
        last = now;
        return;
      }
      if (!last) last = now;
      const dt = now - last;
      if (dt < 1000 / fps - 2) return;
      last = now;
      t += Math.min(dt, 200) / 1000;
      paint(t);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
    ro?.observe(el);
    size();
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => (onScreen = es[0]?.isIntersecting ?? true)) : null;
    io?.observe(el);
    if (!reduce && fps > 0) raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
    };
  }, [height, fps, scale, still]);
  return (
    <div ref={wrap} className={'stage' + (className ? ' ' + className : '')} role="img" aria-label={label}>
      <canvas ref={cv} />
    </div>
  );
}
