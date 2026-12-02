import { useState } from 'react';
import { ScoreDeck } from './ScoreDeck';
import { emptyScore, type Clef, type Score } from './model';
import { KEYS_BY_UNIT } from './keypad';
import { TopBar } from '../ui/TopBar';
import { Pad } from '../ui/hw';

export function Sandbox() {
  const [clef, setClef] = useState<Clef>('treble');
  const [score, setScore] = useState<Score>(emptyScore());
  const [rk, setRk] = useState(0);
  const pick = (c: Clef) => { setClef(c); setScore(emptyScore({ clef: c })); setRk((x) => x + 1); };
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
      </div>
    </div>
  );
}
