import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { unlockedGames } from '../curriculum/unlock';
import { GAMES } from '../games/registry';
import { RoundRunner } from '../games/core/RoundRunner';
import { Pad, Icon, Knob, type IconName } from './hw';
import { TopBar } from './TopBar';
import { go } from '../routes';

export const GAME_NAMES: Record<string, string> = {};

export function FreePlay() {
  const st = useApp();
  const ids = unlockedGames(st).filter((id) => GAMES[id]);
  return (
    <div className="page">
      <TopBar title="Free play" />
      <div className="games">
        {ids.map((id) => (
          <div className="gtile" key={id}>
            <Pad label={GAME_NAMES[id] ?? id} tone={GAMES[id].body === 'graphite' ? 'black' : GAMES[id].body === 'amber' ? 'amber' : 'cream'} onPress={() => go({ name: 'play', game: id })}>
              <Icon name={(GAMES[id].icon as IconName) ?? 'ear'} size={28} />
            </Pad>
            <span>{GAME_NAMES[id] ?? id}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FreeGame({ id }: { id: string }) {
  const def = GAMES[id];
  const skill = useApp((s) => s.skills[id]?.level ?? 1);
  const [level, setLevel] = useState(skill);
  const [started, setStarted] = useState(false);
  const items = useMemo(() => Array.from({ length: 10 }, () => ({ game: id, range: [level, level] as [number, number], guided: false })), [id, level, started]);
  if (!def) return <div className="page"><a className="ghost" href="#/free">←</a></div>;
  if (!started) {
    return (
      <div className="page">
        <TopBar title={GAME_NAMES[id] ?? id} back="#/free" />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, marginTop: 40 }}>
          <Knob label="Level" value={level} min={1} max={def.maxLevel} detents={def.maxLevel} onChange={(v) => setLevel(Math.round(v))} size={120} arc />
          <span className="lcd" style={{ fontSize: 40 }}>{level}</span>
          <Pad label="Start" tone="red" style={{ width: 160, height: 64 }} onPress={() => setStarted(true)}><Icon name="play" size={28} /></Pad>
        </div>
      </div>
    );
  }
  return (
    <div className="page">
      <RoundRunner items={items} onExit={() => go({ name: 'free' })} onDone={() => setStarted(false)} />
    </div>
  );
}
