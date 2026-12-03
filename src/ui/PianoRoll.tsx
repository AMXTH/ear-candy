import { useEffect, useMemo, useRef, useState } from 'react';
import type { NoteEvent } from '../audio/engine';
import { isBlack, noteName, pc } from '../music/pitch';
import { Body, Pad, Icon } from './hw';
import { playEvents } from '../games/core/play';
import { useApp } from '../state/store';

type Props = { events: NoteEvent[]; open: boolean; onClose: () => void; autoplay?: boolean; labels?: boolean };

function useViewport() {
  const [v, setV] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setV({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return v;
}

export function keyRange(events: NoteEvent[]): [number, number] {
  if (events.length === 0) return [48, 71];
  let lo = Math.min(...events.map((e) => e.midi));
  let hi = Math.max(...events.map((e) => e.midi));
  lo -= pc(lo);
  hi += 11 - pc(hi);
  while (hi - lo < 23) { lo -= 12; if (hi - lo < 23) hi += 12; }
  return [Math.max(21, lo), Math.min(108, hi)];
}

/** Landscape keyboard visualizer. Hidden unless asked for. */
export function PianoRoll({ events, open, onClose, autoplay = true, labels = false }: Props) {
  const finish = useApp((s) => s.settings.keyFinish);
  const setSetting = useApp((s) => s.setSetting);
  const [lit, setLit] = useState<Map<number, number>>(new Map());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { w, h } = useViewport();
  const portrait = h > w;
  const [lo, hi] = useMemo(() => keyRange(events), [events]);
  const keys = useMemo(() => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), [lo, hi]);
  const whites = keys.filter((k) => !isBlack(k));

  const play = () => {
    timers.current.forEach(clearTimeout);
    setLit(new Map());
    void playEvents(events, {
      onNote: (i) => {
        const e = events[i];
        setLit((m) => new Map(m).set(e.midi, (m.get(e.midi) ?? 0) + 1));
        timers.current.push(setTimeout(() => setLit((m) => {
          const n = new Map(m);
          const c = (n.get(e.midi) ?? 1) - 1;
          if (c <= 0) n.delete(e.midi); else n.set(e.midi, c);
          return n;
        }), e.dur * 1000));
      },
    });
  };

  useEffect(() => {
    if (open && autoplay) play();
    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;
  // Native layout in both orientations: no rotation, controls always on screen.
  const width = Math.min(w - 32, 1100);
  const height = Math.round(portrait ? Math.min(h * 0.36, 300) : Math.min(h - 120, 280));
  const ww = Math.max(width / whites.length, 22);
  const keysWidth = ww * whites.length;

  return (
    <div className="pr-overlay" role="dialog" aria-label="Piano roll" onClick={onClose}>
      <div className="pr-rot" style={{ width }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}>
          <Pad label="Close" tone="black" onPress={onClose} style={{ width: 52, height: 44 }}><Icon name="x" /></Pad>
          <div style={{ display: 'flex', gap: 10 }}>
            <Pad label="Finish" tone={finish === 'ivory' ? 'cream' : 'black'} onPress={() => setSetting('keyFinish', finish === 'ivory' ? 'black' : 'ivory')} style={{ width: 52, height: 44 }}><Icon name="keys" /></Pad>
            <Pad label="Play" tone="red" onPress={play} style={{ width: 72, height: 44 }}><Icon name="play" /></Pad>
          </div>
        </div>
        <Body finish="graphite" className={`finish-${finish}`} style={{ padding: 12 }}>
          <div className="pr-scroll">
          <div className="pr-keys" style={{ height, width: keysWidth }}>
            {whites.map((k) => (
              <div key={k} className={`pr-w ${lit.has(k) ? 'lit' : ''}`}>
                {(labels || pc(k) === 0) && <span className="pr-label">{noteName(k)}</span>}
              </div>
            ))}
            {keys.filter(isBlack).map((k) => {
              const leftWhites = whites.filter((x) => x < k).length;
              return <div key={k} className={`pr-b ${lit.has(k) ? 'lit' : ''}`} style={{ left: leftWhites * ww - ww * 0.3, width: ww * 0.6 }} />;
            })}
          </div>
          </div>
        </Body>
      </div>
    </div>
  );
}
