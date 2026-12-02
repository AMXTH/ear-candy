import { Pad, Icon } from '../ui/hw';
import type { KeyId } from './keypad';
import { KeyGlyph, KEY_LABEL } from './glyphs';
import type { Dur } from '../music/rhythm';

const ORDER: KeyId[] = ['w', 'h', 'q', '8', '16', 'dot', 'rest', 'tie', 'chord', 'C', 'D', 'E', 'F', 'G', 'A', 'B', 'sharp', 'flat', 'natural', 'octDown', 'octUp', 'left', 'right', 'del', 'undo'];
const NAV_ICON: Partial<Record<KeyId, 'back' | 'next' | 'x' | 'replay'>> = { left: 'back', right: 'next', del: 'x', undo: 'replay' };

export function Keypad({ keys, onKey, dur, chord, disabled }: { keys: KeyId[]; onKey: (k: KeyId) => void; dur?: Dur; chord?: boolean; disabled?: boolean }) {
  const shown = ORDER.filter((k) => keys.includes(k));
  return (
    <div className="kp">
      {shown.map((k) => {
        const tone = 'ABCDEFG'.includes(k) && k.length === 1 ? 'cream' : NAV_ICON[k] ? 'grey' : 'black';
        const on = k === dur || (k === 'chord' && chord);
        return (
          <Pad key={k} label={KEY_LABEL[k]} tone={tone} className={on ? 'on' : ''} disabled={disabled} onPress={() => onKey(k)}>
            {NAV_ICON[k] ? <Icon name={NAV_ICON[k]!} size={18} /> : <KeyGlyph k={k} />}
          </Pad>
        );
      })}
    </div>
  );
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const BLACK = [1, 3, 6, 8, 10];

export function MiniKeys({ onKey, lit }: { onKey: (pc: number) => void; lit?: number | null }) {
  return (
    <div className="minikeys" aria-label="Keyboard">
      {WHITE.map((p) => <button key={p} className={`w ${lit === p ? 'on' : ''}`} aria-label={`Key ${p}`} onPointerDown={() => onKey(p)} />)}
      {BLACK.map((p) => {
        const left = WHITE.filter((w) => w < p).length;
        return <button key={p} className={`b ${lit === p ? 'on' : ''}`} aria-label={`Key ${p}`} style={{ left: `calc(${(left / 7) * 100}% - 5.5%)`, width: '11%' }} onPointerDown={() => onKey(p)} />;
      })}
    </div>
  );
}
