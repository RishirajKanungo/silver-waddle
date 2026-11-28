// The Codex: a quick-reference card per topic (#codex), one page per topic (#t-<id>), and the
// glossary of definitions from the lessons (#codex-glossary).
import { useEffect, useMemo, useRef, useState } from 'react';
import { TOPIC_GROUPS, TOPIC_LIST, TOPICS, findTopic, topicMeta } from '../content/topics';
import { Md } from '../ui/Markup';
import { VizCell } from '../ui/Cells';
import { TopicIcon } from '../ui/codex/TopicIcon';
import { ApiTable, Formulas, KeyIdeas, LearnIn, Numbers, Pitfalls, Snippets } from '../ui/codex/TopicParts';
import { groupTitle, installHandCursor, neighbours, plain, topicHaystack } from '../ui/codex/codexData';
import { ReferencePage } from './PracticePages';
import { NotFound } from './CoursePages';
import { openSearch } from '../ui/codex/CommandPalette';
import '../ui/codex/codex.css';

export function CodexPage({ tab = 'topics' }: { tab?: 'topics' | 'glossary' }) {
  useEffect(installHandCursor, []);
  return (
    <div className="page codex">
      <div className="cx-hero">
        <div>
          <h1>Codex</h1>
          <p className="lede">
            One card per topic: the key ideas, the Godot API, formulas, numbers to remember, copy-ready snippets and the usual mistakes, each linked to the lessons that teach it.
          </p>
        </div>
      </div>
      <div className="ctl-seg cx-tabs" role="tablist" aria-label="Codex sections">
        <a role="tab" aria-selected={tab === 'topics'} className={'btn' + (tab === 'topics' ? ' on' : '')} href="#codex">
          Topics
        </a>
        <a role="tab" aria-selected={tab === 'glossary'} className={'btn' + (tab === 'glossary' ? ' on' : '')} href="#codex-glossary">
          Glossary
        </a>
      </div>
      {tab === 'topics' ? <TopicIndex /> : <ReferencePage embedded />}
    </div>
  );
}

function TopicIndex() {
  const [q, setQ] = useState('');
  const hay = useMemo(() => new Map(TOPIC_LIST.map((t) => [t.id, topicHaystack(t.id)])), []);
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const match = (id: string) => terms.every((w) => hay.get(id)!.includes(w));
  const written = TOPICS.length;
  const shown = TOPIC_LIST.filter((t) => match(t.id));
  return (
    <>
      <div className="cx-filter-row">
        <input className="search cx-filter" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter topics, e.g. audio, raycast, AnimationPlayer" aria-label="Filter topics" />
        <span className="small muted cx-count">
          {written} of {TOPIC_LIST.length} cards written
        </span>
      </div>
      {!shown.length && <p className="muted">No topic matches “{q}”. Try the search (Ctrl/⌘ K) to look through lessons and figures too.</p>}
      {TOPIC_GROUPS.map((g) => {
        const items = shown.filter((t) => t.group === g.id);
        if (!items.length) return null;
        return (
          <section key={g.id} className="cx-group">
            <h2 className="cx-group-h">
              <span className={'cx-gem g-' + g.id} aria-hidden="true" />
              {g.title}
            </h2>
            <div className="cx-grid">
              {items.map((m) => {
                const t = findTopic(m.id);
                return (
                  <a key={m.id} href={'#t-' + m.id} className={'cx-win cx-tile cx-hand' + (t ? '' : ' unwritten')}>
                    <TopicIcon id={m.id} size={48} className="cx-tile-icon" />
                    <span className="cx-tile-body">
                      <span className="cx-tile-title">{m.title}</span>
                      <span className="cx-tile-blurb">{t ? plain(t.blurb, 120) : 'Being written.'}</span>
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

const SECTIONS: [string, string][] = [
  ['ideas', 'Key ideas'],
  ['api', 'API'],
  ['formulas', 'Formulas'],
  ['numbers', 'Numbers'],
  ['snippets', 'Snippets'],
  ['pitfalls', 'Pitfalls'],
  ['figure', 'Figure'],
  ['learn', 'Learn it in'],
];

export function TopicPage({ id }: { id: string }) {
  useEffect(installHandCursor, []);
  const meta = topicMeta(id);
  const t = findTopic(id);
  const root = useRef<HTMLDivElement>(null);
  if (!meta) return <NotFound />;
  const { prev, next } = neighbours(id);
  const has: Record<string, boolean> = {
    ideas: !!t?.keyIdeas.length,
    api: !!t?.api.length,
    formulas: !!t?.formulas?.length,
    numbers: !!t?.numbers?.length,
    snippets: !!t?.snippets.length,
    pitfalls: !!t?.pitfalls.length,
    figure: !!t?.figure,
    learn: !!t,
  };
  const jump = (s: string) => root.current?.querySelector('#cx-' + s)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div className="page codex cx-topic" ref={root}>
      <div className="crumb">
        <a href="#codex">Codex</a> · {groupTitle(meta.group)}
      </div>
      <header className="cx-win cx-topic-head">
        <TopicIcon id={id} size={48} className="cx-topic-icon" />
        <div className="cx-topic-hd">
          <h1>{meta.title}</h1>
          {t ? <Md text={t.blurb} className="cx-blurb" /> : <p className="cx-blurb">This card is being written.</p>}
        </div>
      </header>
      {t ? (
        <>
          <nav className="cx-jump" aria-label="sections">
            {SECTIONS.filter(([s]) => has[s]).map(([s, label]) => (
              <button key={s} className="cx-chip" onClick={() => jump(s)}>
                {label}
              </button>
            ))}
          </nav>
          <Section id="ideas" title="Key ideas">
            <KeyIdeas t={t} />
          </Section>
          <Section id="api" title="Godot API">
            <ApiTable t={t} />
          </Section>
          {has.formulas && (
            <Section id="formulas" title="Formulas">
              <Formulas t={t} />
            </Section>
          )}
          {has.numbers && (
            <Section id="numbers" title="Numbers to remember">
              <Numbers t={t} />
            </Section>
          )}
          <Section id="snippets" title="Snippets">
            <Snippets t={t} />
          </Section>
          <Section id="pitfalls" title="Pitfalls">
            <Pitfalls t={t} />
          </Section>
          {t.figure && (
            <Section id="figure" title="Try it">
              <VizCell viz={t.figure} />
            </Section>
          )}
          <Section id="learn" title="Learn it in">
            <LearnIn t={t} />
          </Section>
        </>
      ) : (
        <div className="cx-pending">
          <div className="cx-pending-bar" aria-hidden="true">
            <i />
          </div>
          <p>
            The {meta.title.toLowerCase()} card is still being written. Meanwhile, search the course for the lessons and figures that cover it, or browse the other <a href="#codex">Codex topics</a>.
          </p>
          <button className="cx-pending-go" onClick={() => openSearch(meta.title.split(/[\s,&]+/)[0].toLowerCase())}>
            Search the course for “{meta.title.split(/[\s,&]+/)[0].toLowerCase()}”
          </button>
        </div>
      )}
      <nav className="cx-prevnext" aria-label="topic navigation">
        {prev && (
          <a href={'#t-' + prev.id} className="cx-win cx-pn cx-hand prev">
            <span className="cx-pn-k">Previous</span>
            <span className="cx-pn-t">
              <TopicIcon id={prev.id} size={32} />
              {prev.title}
            </span>
          </a>
        )}
        {next && (
          <a href={'#t-' + next.id} className="cx-win cx-pn cx-hand next">
            <span className="cx-pn-k">Next</span>
            <span className="cx-pn-t">
              <TopicIcon id={next.id} size={32} />
              {next.title}
            </span>
          </a>
        )}
      </nav>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className={'cx-sec cx-sec-' + id} id={'cx-' + id}>
      <h2 className="cx-sec-h">{title}</h2>
      {children}
    </section>
  );
}
