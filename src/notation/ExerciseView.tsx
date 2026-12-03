import { useEffect, useMemo, useState } from 'react';
import { ScoreDeck } from './ScoreDeck';
import { MiniKeys } from './Keypad';
import { Pad, Icon, Screen } from '../ui/hw';
import { diff, toEvents, type Score } from './model';
import type { ExerciseDef, Task } from './exercises';
import type { Judgement } from '../games/core/types';
import { playEvents } from '../games/core/play';
import { getEngine } from '../audio/engine';
import { cueEvents } from '../audio/cues';

type Props = { def: ExerciseDef; task: Task; taskKey: string; onJudged: (j: Judgement, resp: Score | number) => void; result?: Judgement };

const hear = (s?: Score) => (s ? void playEvents(toEvents(s)) : undefined);

export function ExerciseView({ def, task, taskKey, onJudged, result }: Props) {
  const [user, setUser] = useState<Score>(task.show);
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => {
    setUser(task.show);
    setSel(null);
    const t = setTimeout(() => hear(task.play), 450);
    return () => clearTimeout(t);
  }, [taskKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const editIndex = useMemo(() => {
    if (task.mode !== 'dots') return null;
    const i = user.items.findIndex((x, k) => k >= (task.editFrom ?? 1) && x.pitches.length === 0);
    return i >= 0 ? i : null;
  }, [user, task]);

  const check = (resp: Score | number) => {
    if (result) return;
    const j = def.check(task, resp);
    getEngine().play(cueEvents(j.correct ? 'good' : 'bad'), { dry: true, exclusive: false });
    onJudged(j, resp);
  };

  const tryFirst = !!task.audition || !!task.optionPlays;
  const marks = result && task.mode === 'write' && task.target && !task.freeform ? diff(task.target, user) : [];
  const showScore = result && task.mode === 'write' && !task.freeform ? task.target! : user;
  const ready = task.mode === 'dots' ? editIndex === null : task.mode === 'pick-note' ? sel !== null : task.mode === 'write' ? user.items.length > 0 : false;

  return (
    <div style={{ display: 'grid', gap: 12, width: '100%' }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {task.play && <Pad label="Hear it" tone="grey" style={{ width: 64, height: 52 }} onPress={() => hear(task.play)}><Icon name="ear" size={24} /></Pad>}
        {task.prompt && task.mode === 'name' && <span className="lcd" style={{ fontSize: 22 }}>{task.prompt}</span>}
        {task.prompt === 'settle' && <Icon name="home" size={24} />}
        {task.prompt === 'open' && <Icon name="next" size={24} />}
        <span style={{ flex: 1 }} />
        {task.mode !== 'name' && (
          <Pad label="Check" tone="red" style={{ width: 96, height: 52 }} disabled={!!result || !ready} onPress={() => check(task.mode === 'pick-note' ? sel! : user)}>
            <Icon name="check" size={24} />
          </Pad>
        )}
      </div>

      {task.mode === 'dots' && (
        <ScoreDeck
          score={user}
          dotSlots={task.slots}
          dotsEditFrom={result ? null : task.editFrom ?? 1}
          onDotPlace={(i, m) => setUser((u) => ({ ...u, items: u.items.map((x, k) => (k === i ? { ...x, pitches: [m] } : x)) }))}
          onDotRelease={(_, m) => getEngine().play([{ midi: m, time: 0, dur: 0.6, vel: 0.6 }], { dry: true, exclusive: true })}
          dotsGhost={result && task.target ? task.target.items.map((x) => x.pitches[0]) : undefined}
          good={result?.correct}
          transport
        />
      )}

      {task.mode === 'write' && (
        <ScoreDeck
          key={taskKey + (result ? '-r' : '')}
          resetKey={taskKey}
          score={showScore}
          editable={!result}
          onChange={setUser}
          keys={task.keys}
          piano={task.piano}
          placeOnStaff={task.placeOnStaff}
          rhythmPitch={task.rhythmPitch}
          target={task.play}
          marks={marks}
          good={result?.correct}
        />
      )}

      {task.mode === 'pick-note' && (
        <ScoreDeck score={task.show} target={task.play} highlight={result ? (task.solution as number) : sel} onNoteTap={(i) => !result && setSel(i)} marks={result && sel !== task.solution && sel !== null ? [{ index: sel, kind: 'pitch' }] : []} />
      )}

      {task.mode === 'name' && (
        <>
          {task.showTarget !== false ? <ScoreDeck score={task.show} transport={!task.optionPlays} /> : <Screen style={{ height: 80, display: 'grid', placeItems: 'center' }}><span className="lcd" style={{ fontSize: 30 }}>?</span></Screen>}
          {task.options?.[0] === 'keys' ? (
            <MiniKeys
              lit={result ? (task.solution as number) : task.audition ? sel : null}
              onKey={(p) => {
                getEngine().play([{ midi: 60 + p, time: 0, dur: 0.6, vel: 0.6 }], { dry: true, exclusive: true });
                if (result) return;
                if (task.audition) setSel(p);
                else check(p);
              }}
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(task.options?.length ?? 1, 7)}, minmax(0,1fr))`, gap: 8 }}>
              {task.options?.map((o, i) => (
                <Pad
                  key={o + i}
                  label={o}
                  tone="cream"
                  style={{ height: 60, minWidth: 0, font: '400 22px var(--ec-display)' }}
                  glow={result ? (i === task.solution ? 'good' : i === sel ? 'bad' : undefined) : tryFirst && sel === i ? 'amber' : undefined}
                  pressed={tryFirst && sel === i && !result}
                  onPress={() => {
                    if (task.optionPlays) hear(task.optionPlays[i]);
                    else if (task.audition && task.optionPitches) getEngine().play([{ midi: task.optionPitches[i], time: 0, dur: 0.7, vel: 0.6 }], { dry: true, exclusive: true });
                    if (result) return;
                    setSel(i);
                    if (!tryFirst) check(i);
                  }}
                >
                  {o}
                </Pad>
              ))}
            </div>
          )}
          {tryFirst && !result && <Pad label="Lock in" tone="red" style={{ height: 52 }} disabled={sel === null} onPress={() => sel !== null && check(sel)}><Icon name="check" /></Pad>}
        </>
      )}
    </div>
  );
}
