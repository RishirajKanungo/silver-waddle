// A lesson: prose, figures and checkpoints. Content after a checkpoint opens once you attempt it
// (right or wrong). Attempting before reading the answer is what makes it stick.
// Presentation: a pixel banner and quest log on top, a lesson map rail at the side, each cell marked by
// its kind (reading, playing, doing, checking), and a "Lesson clear" victory panel at the end.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Lesson, Module } from '../content/types';
import { CellView, isGate, type CellCtx } from '../ui/Cells';
import { progress } from '../progress/store';
import { useProgress } from '../ui/hooks';
import { QUESTIONS, nextLesson } from '../content';
import { LessonHero } from '../ui/lesson/LessonHero';
import { LessonMap } from '../ui/lesson/LessonMap';
import { LessonClear } from '../ui/lesson/LessonClear';
import { PixelIcon, cellMeta } from '../ui/lesson/PixelIcon';
import { iconUri } from '../ui/lesson/icons';
import '../ui/lesson/lesson.css';

export function LessonPage({ lesson, module, index }: { lesson: Lesson; module: Module; index: number }) {
  useProgress();
  const [, force] = useState(0);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const ctx: CellCtx = {
    lessonId: lesson.id,
    moduleId: module.id,
    isDone: (i) => progress.isCellDone(lesson.id, i),
    done: (i) => {
      progress.markCell(lesson.id, i);
      force((x) => x + 1);
    },
  };
  const completed = progress.lessonDone(lesson.id);
  const completedAtOpen = useRef(completed).current;
  let visible = lesson.cells.length;
  if (!completed)
    for (let i = 0; i < lesson.cells.length; i++) {
      if (isGate(lesson.cells[i]) && !ctx.isDone(i) && !skipped.has(i)) {
        visible = i + 1;
        break;
      }
    }
  // cells that just unlocked play a short reveal (see .cell.reveal in lesson.css)
  const shown = useRef(visible);
  const revealFrom = useRef(Infinity);
  if (visible > shown.current) {
    revealFrom.current = shown.current;
    shown.current = visible;
  }
  const gates = lesson.cells.map((c, i) => (isGate(c) ? i : -1)).filter((i) => i >= 0);
  const gatesDone = gates.filter((i) => ctx.isDone(i)).length;
  const allDone = gates.every((i) => ctx.isDone(i) || skipped.has(i)) && visible >= lesson.cells.length;
  const once = useRef(false);
  useEffect(() => {
    if (allDone && !completed && !once.current) {
      once.current = true;
      progress.completeLesson(
        lesson,
        module,
        QUESTIONS.filter((q) => q.module === module.id).map((q) => q.id),
      );
    }
  }, [allDone, completed, lesson, module]);
  const next = nextLesson(lesson.id);
  const isLastOfModule = index === module.lessons.length - 1;
  return (
    <article className="lesson">
      <LessonHero lesson={lesson} module={module} index={index} gates={gates.length} gatesDone={gatesDone} completed={completed} />
      <div className="lesson-body">
        <LessonMap cells={lesson.cells} visible={visible} isDone={ctx.isDone} skipped={skipped} />
        <div className="lesson-main">
          <div className="cells">
            {lesson.cells.slice(0, visible).map((c, i) => {
              const m = cellMeta(c);
              const gate = isGate(c);
              const rev = i >= revealFrom.current;
              const style = { '--cell-icon': iconUri(m.icon), ...(rev ? { animationDelay: `${Math.min(i - revealFrom.current, 6) * 70}ms` } : {}) } as CSSProperties;
              return (
                <section key={i} className={'cell k-' + c.kind + ' f-' + m.family + (gate ? ' gate' : '') + (gate && ctx.isDone(i) ? ' done' : '') + (rev ? ' reveal' : '')} data-cell={i} style={style}>
                  {(c.kind === 'viz' || c.kind === 'assets') && (
                    <div className="cell-tab" aria-hidden="true">
                      <PixelIcon name={m.icon} scale={2} />
                      {c.kind === 'viz' ? 'Play' : 'Assets'}
                    </div>
                  )}
                  <CellView cell={c} i={i} ctx={ctx} />
                </section>
              );
            })}
          </div>
          {visible < lesson.cells.length && (
            <div className="locked">
              <PixelIcon name="lock" scale={2} />
              <span>The rest of the lesson opens after this checkpoint.</span>
              <button className="link" onClick={() => setSkipped(new Set([...skipped, visible - 1]))}>
                Skip it
              </button>
            </div>
          )}
          {(allDone || completed) && (
            <LessonClear
              lesson={lesson}
              module={module}
              gates={gates.length}
              gatesDone={gatesDone}
              isLastOfModule={isLastOfModule}
              questions={QUESTIONS.filter((q) => q.module === module.id).length}
              next={next}
              fresh={!completedAtOpen}
            />
          )}
        </div>
      </div>
    </article>
  );
}
