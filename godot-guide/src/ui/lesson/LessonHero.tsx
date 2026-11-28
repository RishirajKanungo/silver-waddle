// The top of a lesson: an animated pixel vignette for the module, the title in a JRPG window,
// the objectives as a quest log and the lesson's Codex topics as chips.
import { useMemo } from 'react';
import type { Lesson, Module } from '../../content/types';
import { PARTS } from '../../content/types';
import { moduleNumber } from '../../content';
import { topicsForLesson, topicMeta } from '../../content/topics';
import { Md } from '../Markup';
import { TopicIcon } from '../codex/TopicIcon';
import { Stage } from './Stage';
import { SCENE_LABEL, sceneFor } from './scenes';
import { PixelIcon } from './PixelIcon';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export function LessonHero({ lesson, module, index, gates, gatesDone, completed }: { lesson: Lesson; module: Module; index: number; gates: number; gatesDone: number; completed: boolean }) {
  const n = moduleNumber(module.id);
  const pi = PARTS.findIndex((p) => p.id === module.part);
  const scene = useMemo(() => sceneFor(module.id, module.part), [module.id, module.part]);
  const topics = topicsForLesson(lesson.id);
  return (
    <header className="lesson-head lh">
      <div className="lh-banner">
        <Stage scene={scene} label={SCENE_LABEL[module.id] ?? 'The party on the road'} className="lh-stage" />
        <span className="lh-region">
          Part {ROMAN[pi] ?? ''} · {PARTS[pi]?.title}
        </span>
      </div>
      <div className="jwin lh-title">
        <a className="crumb" href={'#m-' + module.id}>
          Module {n} · {module.title}
        </a>
        <h1>
          <span className="lesson-num">
            {n}.{index + 1}
          </span>{' '}
          {lesson.title}
        </h1>
        <div className="lesson-meta">
          <span className="lh-stat">
            <PixelIcon name="clock" scale={1} /> ~{lesson.minutes} min
          </span>
          <span className="lh-stat">
            <PixelIcon name="gem" scale={2} /> {gatesDone}/{gates} checkpoints
          </span>
          {completed && (
            <span className="lh-stat lh-clear">
              <PixelIcon name="star" scale={1} /> Cleared
            </span>
          )}
        </div>
      </div>
      <div className="lh-quest">
        <div className="lh-quest-k">
          <PixelIcon name="flag" scale={2} /> After this lesson you can
        </div>
        <ul className="lh-obj">
          {lesson.objectives.map((o, i) => (
            <li key={i}>
              <PixelIcon name="gem" scale={2} className="lh-bullet" />
              <Md text={o} inlineOnly />
            </li>
          ))}
        </ul>
      </div>
      {topics.length > 0 && (
        <nav className="topic-chips" aria-label="Codex topics in this lesson">
          <span className="topic-chips-k">Codex</span>
          {topics.map((id) => (
            <a key={id} className="topic-chip" href={'#t-' + id}>
              <TopicIcon id={id} size={16} />
              {topicMeta(id)?.title ?? id}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
