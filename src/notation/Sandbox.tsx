import { useState } from 'react';
import { ScoreDeck } from './ScoreDeck';
import { emptyScore, type Clef, type Score } from './model';
import { KEYS_BY_UNIT } from './keypad';
import { TopBar } from '../ui/TopBar';
import { Pad, Icon } from '../ui/hw';
import { useApp } from '../state/store';

export function Sandbox() {
  const [clef, setClef] = useState<Clef>('treble');
  const [score, setScore] = useState<Score>(emptyScore());
  const [rk, setRk] = useState(0);
  const pieces = useApp((s) => s.pieces);
  const savePiece = useApp((s) => s.savePiece);
  const pick = (c: Clef) => { setClef(c); setScore(emptyScore({ clef: c })); setRk((x) => x + 1); };
  const load = (s: Score) => { setClef(s.clef); setScore(s); setRk((x) => x + 1); };
  return (
    <div className="page">
      <TopBar title="Score Deck" back="#/map" />
      <div style={{ width: '100%', maxWidth: 560, display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
          {(['treble', 'bass', 'grand'] as Clef[]).map((c) => (
            <Pad key={c} label={c} tone={clef === c ? 'red' : 'black'} style={{ height: 44, fontSize: 26 }} onPress={() => pick(c)}>{c === 'treble' ? '𝄞' : c === 'bass' ? '𝄢' : '𝄞𝄢'}</Pad>
          ))}
        </div>
        <ScoreDeck key={rk} score={{ ...score, clef }} onChange={setScore} editable piano placeOnStaff keys={KEYS_BY_UNIT[13]} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Pad label="Save" tone="red" style={{ height: 44, padding: '0 16px' }} disabled={score.items.length === 0} onPress={() => { const at = Date.now(); savePiece({ id: `p${at}`, title: new Date(at).toLocaleString(), at, score: { ...score, clef } }); }}><Icon name="check" /></Pad>
          {pieces.slice(0, 8).map((p) => (
            <Pad key={p.id} label={`Open ${p.title}`} tone="black" style={{ height: 44, padding: '0 12px', fontSize: 12 }} onPress={() => load(p.score as Score)}>{p.title}</Pad>
          ))}
        </div>
      </div>
    </div>
  );
}
