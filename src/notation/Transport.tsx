import { useEffect, useRef, useState } from 'react';
import { Pad, Icon, Knob, Switch } from '../ui/hw';
import { getEngine, type PlaybackHandle } from '../audio/engine';
import { barBeats, toEvents, type Score } from './model';
import { useApp } from '../state/store';

type Props = { score: Score; onPlayhead: (i: number | null) => void; target?: Score; onTempo?: (bpm: number) => void };

/** Play / stop, loop, tempo, click, count-in, and A/B against a target. */
export function Transport({ score, onPlayhead, target, onTempo }: Props) {
  const [playing, setPlaying] = useState<'mine' | 'target' | null>(null);
  const [loop, setLoop] = useState(false);
  const [click, setClick] = useState(false);
  const [countIn, setCountIn] = useState(false);
  const [bpm, setBpm] = useState(score.bpm);
  const handle = useRef<PlaybackHandle | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const loopRef = useRef(loop);
  loopRef.current = loop;
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  function stop() {
    handle.current?.stop();
    handle.current = null;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPlaying(null);
    onPlayhead(null);
  }

  async function start(which: 'mine' | 'target', withCount = countIn) {
    stop();
    const s = which === 'target' && target ? target : score;
    const ev = toEvents(s, bpm);
    if (!ev.length) return;
    const engine = getEngine();
    await engine.ready;
    await engine.ensureRunning();
    engine.setReverb(useApp.getState().settings.reverb);
    const beat = 60 / bpm;
    const bar = barBeats(s);
    const lead = withCount ? bar * beat : 0;
    const total = ev.reduce((m, e) => Math.max(m, e.time + e.dur / 0.95), 0);
    const t0 = engine.now() + 0.06;
    const ticks = Math.ceil((lead + total) / beat - 1e-6);
    if (click || withCount) for (let k = 0; k < (click ? ticks : Math.round(bar)); k++) engine.click(t0 + k * beat, k % Math.round(bar) === 0);
    const shifted = ev.map((e) => ({ ...e, time: e.time + lead + 0.02 }));
    setPlaying(which);
    handle.current = engine.play(shifted, { onNote: (i) => onPlayhead(shifted[i].item), exclusive: true });
    void handle.current.done.then(() => {
      if (handle.current === null) return;
      onPlayhead(null);
      if (loopRef.current) timers.current.push(setTimeout(() => void start(which, false), 120));
      else setPlaying(null);
    });
  }

  return (
    <div className="transport">
      <Pad label={playing ? 'Stop' : 'Play'} tone="red" onPress={() => (playing ? stop() : void start('mine'))}><Icon name={playing ? 'stop' : 'play'} /></Pad>
      {target ? (
        <Pad label="Hear target" tone="grey" glow={playing === 'target' ? 'white' : undefined} onPress={() => (playing === 'target' ? stop() : void start('target'))}><Icon name="ear" /></Pad>
      ) : (
        <Pad label="Loop" tone={loop ? 'amber' : 'black'} onPress={() => setLoop((l) => !l)}><Icon name="loop" /></Pad>
      )}
      <div className="tempo">
        <Knob label="Tempo" value={bpm} min={40} max={160} step={2} size={48} onChange={(v) => { const b = Math.round(v); setBpm(b); onTempo?.(b); }} />
        <span className="lcd">{bpm}</span>
      </div>
      <div className="sw"><Switch label="Click" on={click} onToggle={setClick} /><small><Icon name="metro" size={12} /></small></div>
      <div className="sw"><Switch label="Count in" on={countIn} onToggle={setCountIn} /><small>1·2</small></div>
    </div>
  );
}
