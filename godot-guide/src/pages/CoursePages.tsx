import { MODULES, LESSONS, DRILLS, QUESTIONS, moduleNumber, findModule } from '../content';
import { PARTS, AREAS } from '../content/types';
import { progress } from '../progress/store';
import { useProgress } from '../ui/hooks';
import { Md } from '../ui/Markup';
import { allItems } from './items';
import { ProblemCard } from '../ui/Problem';
import type { Module } from '../content/types';
import { Stage } from '../ui/lesson/Stage';
import { journeyAt, REGION, sceneFor, SCENE_LABEL } from '../ui/lesson/scenes';
import { PixelIcon } from '../ui/lesson/PixelIcon';
import { Logo } from '../ui/lesson/Logo';
import '../ui/lesson/lesson.css';
import '../ui/lesson/course.css';

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

function Meter({ value, label }: { value: number; label?: string }) {
  return (
    <span className="meter" role="meter" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </span>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const smallScale = () => 2;
const thumbScale = () => 1;
const homeJourney = journeyAt(0.76);

type ModState = 'done' | 'active' | 'new';
function modState(m: Module, nextModuleId?: string): ModState {
  const done = m.lessons.filter((l) => progress.lessonDone(l.id)).length;
  if (done === m.lessons.length && done > 0) return 'done';
  if (done > 0 || m.id === nextModuleId) return 'active';
  return 'new';
}

export function Home() {
  useProgress();
  const due = progress.due();
  const dueProblems = due.filter((c) => c.id.startsWith('p:')).length;
  const nextL = LESSONS.find((l) => !progress.lessonDone(l.lesson.id));
  const streak = progress.streak();
  const items = allItems();
  const herePart = nextL?.module.part;
  return (
    <div className="page home">
      <section className="home-hero">
        <div className="hh-banner">
          <Stage scene={homeJourney} height={72} label="Kai, Lyra and Bram travel along a meadow path" className="hh-stage" />
          <h1 className="hh-title">
            <Logo scale={2} />
            <span className="hh-sub">Godot Action RPG</span>
          </h1>
        </div>
        <p className="lede">
          {MODULES.length} modules, from opening Godot for the first time to a 2D action RPG with party combat, gear and a Steam release. Lessons pair playable figures with work in your own
          project, and everything you finish is scheduled for spaced review.
        </p>
      </section>
      <section className="today">
        <div className="today-cards">
          <a className={'today-card' + (due.length ? ' hot' : '')} href="#review">
            <span className="tc-n">
              <PixelIcon name="brain" scale={2} /> {due.length}
            </span>
            <span className="tc-l">due for review{dueProblems ? ` · ${dueProblems} problems to re-solve` : ''}</span>
          </a>
          {nextL && (
            <a className="today-card tc-next" href={'#l-' + nextL.lesson.id}>
              <span className="tc-k">
                <PixelIcon name="hand" scale={1} /> Continue
              </span>
              <span className="tc-t">
                {moduleNumber(nextL.module.id)}.{nextL.index + 1} {nextL.lesson.title}
              </span>
            </a>
          )}
          <div className="today-card plain">
            <span className="tc-n">
              <PixelIcon name="sparkle" scale={2} /> {streak}
            </span>
            <span className="tc-l">day{streak === 1 ? '' : 's'} in a row</span>
          </div>
        </div>
      </section>

      <section className="readiness-mini" aria-label="skill readiness">
        {AREAS.map((a) => {
          const r = progress.areaReadiness(a.id, items);
          return (
            <a key={a.id} href="#progress" className="rm">
              <span className="rm-l">{a.title}</span>
              <Meter value={r.score} label={a.title} />
              <span className="rm-v">{Math.round(r.score * 100)}%</span>
            </a>
          );
        })}
      </section>

      <nav className="worldmap" aria-label="The six regions of the course">
        <ol>
          {PARTS.map((part, pi) => {
            const mods = MODULES.filter((m) => m.part === part.id);
            const ls = mods.flatMap((m) => m.lessons);
            const done = ls.filter((l) => progress.lessonDone(l.id)).length;
            return (
              <li key={part.id} className={'wm-item' + (part.id === herePart ? ' here' : '') + (done === ls.length && ls.length ? ' clear' : '')}>
                <a className="wm-node" href={'#region-' + part.id} onClick={(e) => { e.preventDefault(); document.getElementById('region-' + part.id)?.scrollIntoView({ behavior: 'smooth' }); }}>
                  <Stage scene={REGION[part.id]} height={64} fps={0} still={2} scale={thumbScale} className="wm-thumb" label={part.title} />
                  <span className="wm-k">{ROMAN[pi]}</span>
                  <span className="wm-t">{part.title}</span>
                  <Meter value={done / Math.max(1, ls.length)} label={`${part.title} progress`} />
                </a>
                {part.id === herePart && <PixelIcon name="hand" scale={2} className="wm-hand" title="You are here" />}
              </li>
            );
          })}
        </ol>
      </nav>

      {PARTS.map((part, pi) => {
        const mods = MODULES.filter((m) => m.part === part.id);
        if (!mods.length) return null;
        return (
          <section key={part.id} className="part region" id={'region-' + part.id}>
            <header className="region-head">
              <Stage scene={REGION[part.id]} height={64} fps={6} scale={smallScale} className="region-stage" label={part.title + ' region'} />
              <div className="jwin region-plate">
                <span className="part-num">Part {ROMAN[pi]}</span>
                <h2>{part.title}</h2>
              </div>
            </header>
            <p className="region-blurb">{part.blurb}</p>
            <ol className="trail">
              {mods.map((m) => {
                const done = m.lessons.filter((l) => progress.lessonDone(l.id)).length;
                const solved = m.problems.filter((p) => progress.s.problems[p.id]?.status === 'solved').length;
                const ret = progress.moduleRetention(m.id);
                const st = modState(m, nextL?.module.id);
                return (
                  <li key={m.id} className={'trail-item ' + st + (nextL?.module.id === m.id ? ' next' : '')}>
                    <a className="trail-row" href={'#m-' + m.id}>
                      <span className="trail-node" aria-hidden="true">
                        {st === 'done' ? <PixelIcon name="star" scale={2} /> : moduleNumber(m.id)}
                      </span>
                      <span className="mod-t">
                        <b>
                          <span className="trail-n">{moduleNumber(m.id)}</span> {m.title}
                        </b>
                        <span className="mod-s">{m.summary}</span>
                      </span>
                      <span className="mod-stats">
                        <span title="lessons completed">
                          {done}/{m.lessons.length} lessons
                        </span>
                        <span title="problems solved">
                          {solved}/{m.problems.length} problems
                        </span>
                        <span title="predicted recall of this module's review items">recall {pct(ret)}</span>
                      </span>
                      <Meter value={done / Math.max(1, m.lessons.length)} label={`${m.title} progress`} />
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

export function ModulePage({ id }: { id: string }) {
  useProgress();
  const m = findModule(id);
  if (!m) return <NotFound />;
  const n = moduleNumber(m.id);
  const drills = DRILLS.filter((d) => d.module === m.id);
  const qs = QUESTIONS.filter((q) => q.module === m.id);
  const mins = m.problems.reduce((a, p) => a + p.minutes, 0);
  const pi = PARTS.findIndex((p) => p.id === m.part);
  const lessonsDone = m.lessons.filter((l) => progress.lessonDone(l.id)).length;
  const nextIdx = m.lessons.findIndex((l) => !progress.lessonDone(l.id));
  return (
    <div className="page narrow module">
      <header className="lh mod-hero">
        <div className="lh-banner">
          <Stage scene={sceneFor(m.id, m.part)} label={SCENE_LABEL[m.id] ?? 'The party on the road'} className="lh-stage" />
          <span className="lh-region">
            Part {ROMAN[pi]} · {PARTS[pi]?.title}
          </span>
        </div>
        <div className="jwin lh-title">
          <a className="crumb" href="#home">
            Course map
          </a>
          <h1>
            <span className="lesson-num">{n}</span> {m.title}
          </h1>
          <div className="lesson-meta">
            <span className="lh-stat">
              <PixelIcon name="flag" scale={1} /> {lessonsDone}/{m.lessons.length} lessons
            </span>
            <span className="lh-stat">
              <PixelIcon name="quill" scale={1} /> {m.problems.length} problems
            </span>
          </div>
        </div>
      </header>
      <p className="lede">{m.summary}</p>
      <div className="relevance">
        <div className="cell-k">Where this is used</div>
        <Md text={m.relevance} />
      </div>
      {m.prereqs && m.prereqs.length > 0 && (
        <p className="muted small">
          Builds on:{' '}
          {m.prereqs.map((p, i) => (
            <span key={p}>
              {i > 0 && ', '}
              <a href={'#m-' + p}>{findModule(p)?.title ?? p}</a>
            </span>
          ))}
        </p>
      )}
      <h2>Lessons</h2>
      <ol className="lesson-list quest-list">
        {m.lessons.map((l, i) => {
          const done = progress.lessonDone(l.id);
          return (
            <li key={l.id} className={done ? 'done' : i === nextIdx ? 'next' : ''}>
              <a href={'#l-' + l.id} className="ll-row">
                <span className="ll-icon" aria-hidden="true">
                  <PixelIcon name={done ? 'check' : i === nextIdx ? 'hand' : 'flag'} scale={2} />
                </span>
                <span className="ll-t">
                  <b>
                    <span className="ll-n">
                      {n}.{i + 1}
                    </span>{' '}
                    {l.title}
                  </b>
                  <span className="muted small">
                    ~{l.minutes} min · <Md text={l.objectives[0]} inlineOnly />
                  </span>
                </span>
                {done ? <span className="status-pill s-solved">cleared</span> : <span className="status-pill">{i === nextIdx ? 'next' : 'open'}</span>}
              </a>
            </li>
          );
        })}
      </ol>
      <h2>Practice</h2>
      <div className="practice-grid">
        <a className="practice-card" href={'#ps-' + m.id}>
          <b>
            <PixelIcon name="quill" scale={2} /> Problem set {n}
          </b>
          <span>
            {m.problems.length} pen-and-paper problems · ~{mins} min
          </span>
          <span className="muted small">{m.problems.filter((p) => progress.s.problems[p.id]?.status === 'solved').length} solved</span>
        </a>
        {drills.map((d) => (
          <a key={d.id} className="practice-card" href={'#drill-' + d.id}>
            <b>
              <PixelIcon name="abacus" scale={2} /> Drill: {d.title}
            </b>
            <span>{d.skill}</span>
            <span className="muted small">{progress.drillAccuracy(d.id) === null ? 'not started' : `recent accuracy ${pct(progress.drillAccuracy(d.id))}`}</span>
          </a>
        ))}
        {qs.length > 0 && (
          <a className="practice-card" href={'#questions-' + m.id}>
            <b>
              <PixelIcon name="speech" scale={2} /> Design and concept questions
            </b>
            <span>{qs.length} questions with model answers</span>
          </a>
        )}
      </div>
    </div>
  );
}

export function ProblemSetPage({ id }: { id: string }) {
  useProgress();
  const m = findModule(id);
  if (!m) return <NotFound />;
  const n = moduleNumber(m.id);
  return (
    <div className="page narrow pset">
      <a className="crumb" href={'#m-' + m.id}>
        Module {n} · {m.title}
      </a>
      <h1>Problem set {n}</h1>
      <div className="pset-how">
        <p>
          Work each problem on paper first, with no notes. Where there is an answer box, enter your final result to check it. Then open the worked solution one step at a time and compare it with
          your own work. Grade yourself honestly: problems you miss come back sooner for another attempt.
        </p>
      </div>
      {m.problems.map((p, i) => (
        <ProblemCard key={p.id} problem={p} number={`${n}.${i + 1}`} prior={progress.s.problems[p.id]?.status} onGraded={(s, a) => progress.gradeProblem(p.id, m.id, s, a)} />
      ))}
    </div>
  );
}

export function ProblemsIndex() {
  useProgress();
  return (
    <div className="page narrow">
      <h1>Problem sets</h1>
      <p className="lede">University-style exercises for each module: computations, proofs and derivations to do on paper.</p>
      <ol className="mod-list">
        {MODULES.map((m) => {
          const solved = m.problems.filter((p) => progress.s.problems[p.id]?.status === 'solved').length;
          const tried = m.problems.filter((p) => progress.s.problems[p.id]).length;
          return (
            <li key={m.id}>
              <a className="mod-row" href={'#ps-' + m.id}>
                <span className="mod-n">{moduleNumber(m.id)}</span>
                <span className="mod-t">
                  <b>{m.title}</b>
                  <span className="mod-s">
                    {m.problems.length} problems · ~{m.problems.reduce((a, p) => a + p.minutes, 0)} min
                  </span>
                </span>
                <span className="mod-stats">
                  <span>{solved} solved</span>
                  <span>{tried - solved} to revisit</span>
                </span>
                <Meter value={solved / Math.max(1, m.problems.length)} />
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="page narrow">
      <h1>Not found</h1>
      <a href="#home">Back to the course</a>
    </div>
  );
}
