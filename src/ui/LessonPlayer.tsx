import { useMemo } from 'react';
import { findLesson, lessonToRun, isUnlocked } from '../curriculum/unlock';
import { RoundRunner } from '../games/core/RoundRunner';
import { useApp } from '../state/store';
import { go } from '../routes';
import { NotationLesson } from '../notation/NotationLesson';
import { buildGauntlet, weeklySeed } from '../games/gauntlet';
import { unlockedGames } from '../curriculum/unlock';
import { GAMES } from '../games/registry';
import { createRng, randomSeed } from '../music/rng';

const today = () => new Date().toISOString().slice(0, 10);

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const found = findLesson(lessonId);
  const st = useApp.getState();
  const run = useMemo(() => {
    if (!found) return null;
    const g = found.lesson.steps.find((s) => s.kind === 'gauntlet');
    if (g && g.kind === 'gauntlet') {
      const choice = new Set(Object.values(GAMES).filter((d) => d.choice).map((d) => d.id));
      const ids = unlockedGames(st).filter((id) => GAMES[id] && id !== 'tune-up');
      return { items: buildGauntlet(ids, st.skills, createRng(g.weekly ? weeklySeed(new Date()) : randomSeed()), choice, g.rounds), lives: g.lives };
    }
    return lessonToRun(found.lesson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found?.lesson]);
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
