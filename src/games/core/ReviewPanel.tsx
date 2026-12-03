import { useState } from 'react';
import type { RunState } from './runner';
import { accuracy } from './runner';
import { Body, Pad, Icon, Led } from '../../ui/hw';
import { PianoRoll } from '../../ui/PianoRoll';
import { joinSegments } from '../../audio/cues';
import { playEvents } from './play';
import { promptSegments } from './prompt';
import { GAMES } from '../registry';
import type { NoteEvent } from '../../audio/engine';

export function ReviewPanel({ run, onDone, onAgain }: { run: RunState; onDone: () => void; onAgain: () => void }) {
  const [roll, setRoll] = useState<NoteEvent[] | null>(null);
  const acc = accuracy(run);
  const misses = run.history.filter((h) => !h.judgement.correct && h.round);
  const stars = acc >= 0.95 ? 3 : acc >= 0.85 ? 2 : acc >= 0.7 ? 1 : 0;
  return (
    <div className="review">
      <Body finish="graphite" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
          <div>
            <div className="big lcd">{Math.round(acc * 100)}%</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>{[1, 2, 3].map((i) => <Led key={i} on={stars >= i} color="amber" size={12} />)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="lcd" style={{ fontSize: 28 }}>{run.score.toLocaleString()}</div>
            <div className="muted" style={{ fontSize: 13 }}>best streak {run.best}</div>
          </div>
        </div>
      </Body>
      {misses.length > 0 && (
        <div className="review-list" aria-label="Missed rounds">
          {misses.slice(0, 8).map((h, i) => {
            const def = GAMES[h.item.game];
            const r = h.round!;
            return (
              <div className="review-row" key={i}>
                <span className="lcd muted" style={{ textAlign: 'center' }}>{i + 1}</span>
                <span style={{ fontSize: 14 }}>{h.judgement.detail ?? ''}</span>
                <Pad label="Hear again" tone="grey" onPress={() => void playEvents(joinSegments(def ? promptSegments(def, r).map((k) => r.segments[k] ?? []) : r.segments, def?.gap ?? 0.35))}><Icon name="replay" /></Pad>
                <Pad label="Show keys" tone="black" onPress={() => setRoll(r.reveal)}><Icon name="keys" /></Pad>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
        <Pad label="Again" style={{ height: 60 }} onPress={onAgain}><Icon name="replay" /></Pad>
        <Pad label="Done" tone="red" style={{ height: 60 }} onPress={onDone}><Icon name="check" size={26} /></Pad>
      </div>
      <PianoRoll events={roll ?? []} open={!!roll} onClose={() => setRoll(null)} />
    </div>
  );
}
