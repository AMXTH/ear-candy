import { useMemo } from 'react';
import { findLesson, lessonToRun, isUnlocked } from '../curriculum/unlock';
import { RoundRunner } from '../games/core/RoundRunner';
import { useApp } from '../state/store';
import { go } from '../routes';
import { NotationLesson } from '../notation/NotationLesson';

const today = () => new Date().toISOString().slice(0, 10);

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const found = findLesson(lessonId);
  const st = useApp.getState();
  const run = useMemo(() => (found ? lessonToRun(found.lesson) : null), [found?.lesson]);
  const completeLesson = useApp((s) => s.completeLesson);
  const touchStreak = useApp((s) => s.touchStreak);
  if (!found || !run || !isUnlocked(lessonId, st)) {
    return <div className="page"><a className="ghost" href="#/map">←</a></div>;
  }
  const back = () => go({ name: 'unit', unit: found.unit.n });
  const finish = (acc: number) => {
    completeLesson(lessonId, acc);
    touchStreak(today());
    back();
  };
  if (found.lesson.track === 'write') {
    return <NotationLesson lesson={found.lesson} onDone={finish} onExit={back} />;
  }
  const firstTime = !run.items.some((i) => st.skills[i.game]);
  return (
    <div className="page">
      <RoundRunner items={run.items} lives={run.lives} demo={firstTime} lessonId={lessonId} onExit={back} onDone={(r) => finish(r.accuracy)} />
    </div>
  );
}
