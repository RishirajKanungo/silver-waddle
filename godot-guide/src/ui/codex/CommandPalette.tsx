// Global quick search: a header button and Ctrl/Cmd+K open a command palette over every page.
// Arrow keys move, Enter goes, Escape closes. Other code can open it with openSearch().
import { useEffect, useMemo, useRef, useState } from 'react';
import { SHEETS, drawFrame } from '../../art';
import { TOPIC_LIST } from '../../content/topics';
import { TopicIcon } from './TopicIcon';
import { KIND_LABEL, PAGES, search, searchIndex, type Hit, type HitKind } from './searchIndex';
import { installHandCursor } from './codexData';
import './codex.css';

const OPEN_EVENT = 'codex:search';
export const openSearch = (q = '') => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { q } }));
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const SHORTCUT = isMac ? '⌘K' : 'Ctrl K';

export function SearchButton() {
  return (
    <button className="cx-search-btn" onClick={() => openSearch()} aria-label="Search the course" title={`Search (${SHORTCUT})`}>
      <Glyph kind="search" />
      <span className="cx-search-l">Search</span>
      <kbd>{SHORTCUT}</kbd>
    </button>
  );
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const back = useRef<Element | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        setOpen((o) => {
          if (!o) back.current = document.activeElement;
          return !o;
        });
      }
    };
    const onOpen = (e: Event) => {
      back.current = document.activeElement;
      setQ((e as CustomEvent<{ q?: string }>).detail?.q ?? '');
      setOpen(true);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);
  // close on navigation
  useEffect(() => {
    const on = () => setOpen(false);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    if (open) {
      installHandCursor();
      searchIndex();
      requestAnimationFrame(() => input.current?.select());
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
        (back.current as HTMLElement | null)?.focus?.();
      };
    }
  }, [open]);

  const hits = useMemo<Hit[]>(() => {
    if (q.trim()) return search(q);
    // empty query: the sections and the Codex topics
    const idx = searchIndex();
    return [...idx.filter((h) => h.kind === 'topic'), ...idx.filter((h) => h.kind === 'page' && PAGES.some(([id]) => h.href === '#' + id))];
  }, [q, open]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;
  const go = (h: Hit | undefined) => {
    if (!h) return;
    setOpen(false);
    if (window.location.hash === h.href) window.scrollTo({ top: 0 });
    else window.location.hash = h.href;
  };
  const onKey = (e: React.KeyboardEvent) => {
    e.stopPropagation(); // keep arrow keys away from games on the page
    const n = hits.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (n ? (a + 1) % n : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (n ? (a - 1 + n) % n : 0));
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      setActive((a) => Math.min(n - 1, a + 8));
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 8));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(hits[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') e.preventDefault(); // focus stays in the box; arrows pick results
  };
  const activeId = hits[active] ? `cx-hit-${active}` : undefined;
  let lastGroup = '';
  return (
    <div className="cx-overlay" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="cx-palette cx-win" role="dialog" aria-modal="true" aria-label="Search the course" onKeyDown={onKey}>
        <div className="cx-pal-in">
          <Glyph kind="search" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search lessons, topics, figures, problems, assets"
            role="combobox"
            aria-expanded="true"
            aria-controls="cx-hits"
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="cx-pal-esc" onClick={() => setOpen(false)} aria-label="Close search">
            Esc
          </button>
        </div>
        <ul className="cx-hits" id="cx-hits" role="listbox" ref={list} aria-label="Results">
          {hits.map((h, i) => {
            const group = q.trim() ? '' : h.kind === 'page' ? 'Pages' : 'Codex topics';
            const head = group && group !== lastGroup ? group : '';
            lastGroup = group || lastGroup;
            return (
              <li key={h.kind + h.href + i} role="presentation">
                {head && <div className="cx-hit-group">{head}</div>}
                <div
                  id={'cx-hit-' + i}
                  data-i={i}
                  role="option"
                  aria-selected={i === active}
                  className={'cx-hit' + (i === active ? ' on' : '')}
                  onMouseMove={() => i !== active && setActive(i)}
                  onClick={() => go(h)}
                >
                  <HitIcon h={h} />
                  <span className="cx-hit-txt">
                    <span className="cx-hit-t">{h.title}</span>
                    <span className="cx-hit-s">{h.sub}</span>
                  </span>
                  <span className={'cx-hit-k k-' + h.kind}>{KIND_LABEL[h.kind]}</span>
                </div>
              </li>
            );
          })}
          {!hits.length && <li className="cx-hit-none">Nothing matches “{q}”.</li>}
        </ul>
        <div className="cx-pal-foot" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>Enter</kbd> go
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
          <span className="grow" />
          <span>{q.trim() ? `${hits.length}${hits.length >= 40 ? '+' : ''} results` : `${TOPIC_LIST.length} topics · type to search everything`}</span>
        </div>
      </div>
    </div>
  );
}

function HitIcon({ h }: { h: Hit }) {
  if (h.kind === 'topic' && h.ref) return <TopicIcon id={h.ref} size={32} className="cx-hit-i" />;
  if (h.kind === 'asset' && h.ref && SHEETS[h.ref]) return <AssetThumb id={h.ref} />;
  return (
    <span className={'cx-hit-i cx-glyph-box k-' + h.kind} aria-hidden="true">
      <Glyph kind={h.kind} />
    </span>
  );
}

/** First frame of a sheet, fitted into 32×32 at an integer scale. */
function AssetThumb({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const d = SHEETS[id];
    if (!c || !d) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 64, 64);
    const s = Math.max(0.25, Math.floor(64 / Math.max(d.frameW, d.frameH)) || 64 / Math.max(d.frameW, d.frameH));
    const w = d.frameW * s, h = d.frameH * s;
    drawFrame(ctx, id, 0, (64 - w) / 2, (64 - h) / 2, { scale: s });
  }, [id]);
  return <canvas ref={ref} width={64} height={64} className="cx-hit-i cx-thumb" aria-hidden="true" />;
}

/** Small line icons, one per result kind. */
export function Glyph({ kind }: { kind: HitKind | 'search' | 'book' | 'close' }) {
  const p: Record<string, React.ReactNode> = {
    search: (
      <>
        <circle cx="8.5" cy="8.5" r="5" />
        <path d="M12.5 12.5 L17 17" />
      </>
    ),
    page: <path d="M3 5h14M3 10h14M3 15h9" />,
    lesson: (
      <>
        <path d="M10 5 C7.5 3.5 5 3.5 3 4.2 V16 C5 15.3 7.5 15.3 10 16.8 C12.5 15.3 15 15.3 17 16 V4.2 C15 3.5 12.5 3.5 10 5 Z" />
        <path d="M10 5 V16.6" />
      </>
    ),
    book: (
      <>
        <path d="M4 3.5h9.5a2 2 0 0 1 2 2V17H6a2 2 0 0 1-2-2Z" />
        <path d="M4 15a2 2 0 0 1 2-2h9.5" />
        <path d="M8 7h4" />
      </>
    ),
    module: (
      <>
        <path d="M10 3 L17 6.5 L10 10 L3 6.5 Z" />
        <path d="M3 10 L10 13.5 L17 10" />
        <path d="M3 13.5 L10 17 L17 13.5" />
      </>
    ),
    figure: (
      <>
        <rect x="3" y="4" width="14" height="12" rx="1.5" />
        <path d="M5.5 13 L8.5 9.5 L11 12 L13 10 L15 13" />
      </>
    ),
    problem: (
      <>
        <path d="M7.5 7.2 a2.6 2.6 0 1 1 3.6 2.4 c-0.8 0.4 -1.1 0.9 -1.1 1.8 v0.6" />
        <circle cx="10" cy="15" r="0.6" />
        <circle cx="10" cy="10" r="7.2" />
      </>
    ),
    asset: (
      <>
        <rect x="3.5" y="3.5" width="13" height="13" rx="1" />
        <path d="M3.5 8h13M8 3.5v13" />
      </>
    ),
    sound: (
      <>
        <path d="M3.5 8 h3 l4 -3.5 v11 l-4 -3.5 h-3 Z" />
        <path d="M13.5 7.2 a4 4 0 0 1 0 5.6 M15.6 5.2 a7 7 0 0 1 0 9.6" />
      </>
    ),
    topic: <path d="M10 2.5 L13 8 L10 17.5 L7 8 Z M7 8 H13" />,
    close: <path d="M5 5 L15 15 M15 5 L5 15" />,
  };
  return (
    <svg className="cx-glyph" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      {p[kind]}
    </svg>
  );
}
