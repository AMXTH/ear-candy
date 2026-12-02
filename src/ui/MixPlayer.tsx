import { useMemo } from 'react';
import { useApp } from '../state/store';
import { buildDailyMix } from '../state/dailyMix';
import { createRng } from '../music/rng';
import { nextLesson } from '../curriculum/unlock';
import { RoundRunner } from '../games/core/RoundRunner';
import { GAMES } from '../games/registry';
import type { PlanItem } from '../games/core/runner';
import { go } from '../routes';

export function MixPlayer() {
  const touchStreak = useApp((s) => s.touchStreak);
  const items = useMemo<PlanItem[]>(() => {
    const st = useApp.getState();
    const next = nextLesson({ ...st, learnMode: 'listen' });
    const upcoming = (next?.steps ?? []).flatMap((s) => (s.kind === 'game' ? [{ game: s.game, level: s.level[1], rounds: s.rounds }] : []));
    const mix = buildDailyMix(st, Date.now(), createRng(Date.now() % 100000), upcoming);
    return mix
      .filter((m) => GAMES[m.game])
      .flatMap((m) => Array.from({ length: m.rounds }, (_, i) => ({ game: m.game, range: [m.level, m.level] as [number, number], guided: false, seed: m.seed !== undefined ? m.seed + i * 0 : undefined })));
  }, []);
  if (items.length === 0) {
    return <div className="page"><a className="ghost" href="#/map">←</a></div>;
  }
  return (
    <div className="page">
      <RoundRunner items={items} onExit={() => go({ name: 'deck' })} onDone={() => { touchStreak(new Date().toISOString().slice(0, 10)); go({ name: 'deck' }); }} />
    </div>
  );
}
