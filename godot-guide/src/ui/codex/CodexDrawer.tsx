// The in-lesson Codex: a floating button (bottom right, clear of the phone nav bar and safe areas)
// that opens a side drawer with this lesson's topics first, then every topic, as compact cards.
// Mount once per lesson: <CodexDrawer lessonId={id} />. Anything on the page can open it with
// openCodex('audio') (or dispatch the 'codex:open' event with { topic }).
import { useEffect, useMemo, useRef, useState } from 'react';
import { TOPIC_GROUPS, TOPIC_LIST, findTopic, topicsForLesson } from '../../content/topics';
import { Md } from '../Markup';
import { TopicIcon } from './TopicIcon';
import { ApiTable, LearnIn, Snippets } from './TopicParts';
import { Glyph } from './CommandPalette';
import { installHandCursor, topicHaystack } from './codexData';
import './codex.css';

const OPEN_EVENT = 'codex:open';
/** Open the lesson drawer, optionally expanded at one topic. */
export const openCodex = (topic?: string) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { topic } }));

export function CodexDrawer({ lessonId }: { lessonId: string }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const here = useMemo(() => topicsForLesson(lessonId), [lessonId]);
  const hay = useMemo(() => new Map(TOPIC_LIST.map((t) => [t.id, topicHaystack(t.id)])), []);

  useEffect(installHandCursor, []);
  useEffect(() => {
    setOpen(false);
    setExpanded(null);
    setQ('');
  }, [lessonId]);
  useEffect(() => {
    const on = (e: Event) => {
      const topic = (e as CustomEvent<{ topic?: string }>).detail?.topic;
      setOpen(true);
      if (topic) {
        setExpanded(topic);
        setQ('');
        requestAnimationFrame(() => panel.current?.querySelector(`[data-topic="${topic}"]`)?.scrollIntoView({ block: 'start' }));
      }
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        fab.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('.cx-dr-close')?.focus());
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const match = (id: string) => terms.every((w) => hay.get(id)!.includes(w));
  const rest = TOPIC_LIST.filter((t) => !here.includes(t.id) && match(t.id));
  const hereShown = here.filter(match);

  return (
    <>
      <button ref={fab} className={'cx-fab cx-win' + (open ? ' open' : '')} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="cx-drawer" aria-label="Open the Codex for this lesson">
        <Glyph kind="book" />
        <span className="cx-fab-l">Codex</span>
        {here.length > 0 && <span className="cx-fab-n">{here.length}</span>}
      </button>
      <div className={'cx-scrim' + (open ? ' open' : '')} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside id="cx-drawer" ref={panel} className={'cx-drawer' + (open ? ' open' : '')} aria-label="Codex" aria-hidden={!open} inert={!open}>
        <div className="cx-dr-head cx-win">
          <Glyph kind="book" />
          <b>Codex</b>
          <span className="grow" />
          <a className="cx-dr-all" href="#codex">
            Full Codex
          </a>
          <button className="cx-dr-close" onClick={() => setOpen(false)} aria-label="Close the Codex">
            <Glyph kind="close" />
          </button>
        </div>
        <div className="cx-dr-body">
          <input className="search cx-dr-filter" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter topics" aria-label="Filter topics" onKeyDown={(e) => e.stopPropagation()} />
          {hereShown.length > 0 && (
            <section>
              <div className="cx-dr-k">In this lesson</div>
              {hereShown.map((id, i) => (
                <DrawerCard key={id} id={id} lessonId={lessonId} open={expanded === null ? i === 0 && !terms.length : expanded === id} onToggle={() => setExpanded(expanded === id ? '' : id)} />
              ))}
            </section>
          )}
          {!here.length && !terms.length && <p className="small muted cx-dr-none">No Codex card lists this lesson yet. Every topic is below.</p>}
          {TOPIC_GROUPS.map((g) => {
            const items = rest.filter((t) => t.group === g.id);
            if (!items.length) return null;
            return (
              <section key={g.id}>
                <div className="cx-dr-k">{g.title}</div>
                {items.map((t) => (
                  <DrawerCard key={t.id} id={t.id} lessonId={lessonId} open={expanded === t.id} onToggle={() => setExpanded(expanded === t.id ? '' : t.id)} />
                ))}
              </section>
            );
          })}
          {!hereShown.length && !rest.length && <p className="small muted cx-dr-none">No topic matches “{q}”.</p>}
        </div>
      </aside>
    </>
  );
}

function DrawerCard({ id, lessonId, open, onToggle }: { id: string; lessonId: string; open: boolean; onToggle: () => void }) {
  const meta = TOPIC_LIST.find((t) => t.id === id)!;
  const t = findTopic(id);
  return (
    <div className={'cx-dcard' + (open ? ' open' : '') + (t ? '' : ' unwritten')} data-topic={id}>
      <button className="cx-dcard-h cx-hand" onClick={onToggle} aria-expanded={open}>
        <TopicIcon id={id} size={32} />
        <span className="cx-dcard-t">{meta.title}</span>
        {!t && <span className="cx-tag">being written</span>}
        <span className="cx-caret" aria-hidden="true" />
      </button>
      {open && (
        <div className="cx-dcard-b">
          {t ? (
            <>
              <Md text={t.blurb} className="cx-dcard-blurb" />
              <div className="cx-dr-sub">API</div>
              <ApiTable t={t} limit={6} />
              {t.snippets.length > 0 && (
                <>
                  <div className="cx-dr-sub">Snippet</div>
                  <Snippets t={t} limit={1} compact />
                </>
              )}
              <div className="cx-dr-sub">Learn it in</div>
              <LearnIn t={t} current={lessonId} limit={3} />
              <a className="cx-dcard-more" href={'#t-' + id}>
                Open the full card: ideas, formulas, pitfalls
              </a>
            </>
          ) : (
            <p className="small muted">This card is being written.</p>
          )}
        </div>
      )}
    </div>
  );
}
