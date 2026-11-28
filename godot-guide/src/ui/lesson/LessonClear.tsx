// "Lesson clear": the victory screen at the end of a lesson. The party celebrates under level-up light,
// and the spoils are what the learner actually gained: review cards, cleared checkpoints, module progress.
import { useEffect, useRef } from 'react';
import type { Lesson, Module } from '../../content/types';
import { moduleNumber } from '../../content';
import { playSound, SOUNDS } from '../../art';
import { progress } from '../../progress/store';
import { Stage } from './Stage';
import { victory } from './scenes';
import { PixelIcon } from './PixelIcon';
import type { IconName } from './icons';

interface Next {
  lesson: Lesson;
  module: Module;
  index: number;
}

export function LessonClear({ lesson, module, gates, gatesDone, isLastOfModule, questions, next, fresh }: { lesson: Lesson; module: Module; gates: number; gatesDone: number; isLastOfModule: boolean; questions: number; next?: Next; fresh: boolean }) {
  const played = useRef(false);
  useEffect(() => {
    if (!fresh || played.current) return;
    played.current = true;
    // only after the learner has interacted with the page (browsers block audio before that anyway)
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua?.hasBeenActive && SOUNDS['sfx_levelup']) playSound('sfx_levelup', 0.35);
  }, [fresh]);
  const modDone = module.lessons.filter((l) => progress.lessonDone(l.id)).length;
  const rows: [IconName, string, string][] = [
    ['brain', 'Review cards learned', '+' + lesson.cards.length],
    ['check', 'Checkpoints cleared', `${gatesDone}/${gates}`],
    ['flag', `Module ${moduleNumber(module.id)} progress`, `${modDone}/${module.lessons.length} lessons`],
  ];
  if (isLastOfModule && questions) rows.push(['star', 'Design questions added', '+' + questions]);
  return (
    <footer className={'lesson-end victory' + (fresh ? ' fresh' : '')}>
      <div className="vc-banner">
        <Stage scene={victory} label="The party celebrates the cleared lesson" className="vc-stage" still={1.2} />
        <div className="vc-title" role="heading" aria-level={2}>
          <PixelIcon name="sparkle" scale={2} />
          Lesson clear
          <PixelIcon name="sparkle" scale={2} />
        </div>
      </div>
      <div className="jwin vc-win">
        <dl className="vc-rows">
          {rows.map(([icon, k, v], i) => (
            <div key={k} className="vc-row" style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
              <dt>
                <PixelIcon name={icon} scale={2} />
                {k}
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="vc-note">
          <b>Lesson complete.</b> The review cards come back on a schedule that adapts to how well you recall them{isLastOfModule ? ', and this module’s design questions are now in your queue' : ''}.
        </p>
        <div className="row gap vc-actions">
          {isLastOfModule && (
            <a className="btn" href={'#ps-' + module.id}>
              Problem set {moduleNumber(module.id)} ({module.problems.length} problems)
            </a>
          )}
          {next && (
            <a className="btn primary vc-next" href={'#l-' + next.lesson.id}>
              Next: {moduleNumber(next.module.id)}.{next.index + 1} {next.lesson.title}
              <PixelIcon name="hand" scale={1} />
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
