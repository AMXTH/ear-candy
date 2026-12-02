import type { KeyId } from './keypad';

const S = { fill: 'currentColor', stroke: 'currentColor' };

function NoteGlyph({ kind }: { kind: 'w' | 'h' | 'q' | '8' | '16' }) {
  const open = kind === 'w' || kind === 'h';
  return (
    <svg viewBox="0 0 24 32" width="18" height="26" aria-hidden="true">
      <ellipse cx="9" cy="25" rx="5.5" ry="4" transform="rotate(-20 9 25)" fill={open ? 'none' : S.fill} stroke={S.stroke} strokeWidth="2" />
      {kind !== 'w' && <line x1="14" y1="24" x2="14" y2="4" stroke={S.stroke} strokeWidth="2" />}
      {(kind === '8' || kind === '16') && <path d="M14 4 q6 4 6 10" fill="none" stroke={S.stroke} strokeWidth="2" />}
      {kind === '16' && <path d="M14 9 q6 4 6 10" fill="none" stroke={S.stroke} strokeWidth="2" />}
    </svg>
  );
}

export function KeyGlyph({ k }: { k: KeyId }) {
  if (['w', 'h', 'q', '8', '16'].includes(k)) return <NoteGlyph kind={k as 'q'} />;
  const txt: Partial<Record<KeyId, string>> = { sharp: '♯', flat: '♭', natural: '♮', dot: '•', octUp: '8va', octDown: '8vb', tie: '⌒' };
  if (txt[k]) return <span style={{ font: '600 20px var(--ec-display)' }}>{txt[k]}</span>;
  if (k === 'rest')
    return (
      <svg viewBox="0 0 24 32" width="16" height="24" aria-hidden="true"><path d="M8 4l7 8-5 5 6 8c-4-2-8-1-8 3 0-5 3-7 6-5l-6-8 5-5z" fill="currentColor" /></svg>
    );
  if (k === 'chord')
    return (
      <svg viewBox="0 0 24 32" width="18" height="26" aria-hidden="true">
        {[26, 18, 10].map((y) => <ellipse key={y} cx="10" cy={y} rx="5" ry="3.6" transform={`rotate(-20 10 ${y})`} fill="currentColor" />)}
        <line x1="15" y1="26" x2="15" y2="2" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  if ('ABCDEFG'.includes(k) && k.length === 1) return <span style={{ font: '400 22px var(--ec-display)', fontStretch: '80%' }}>{k}</span>;
  return null;
}

export const KEY_LABEL: Record<KeyId, string> = {
  w: 'Whole note', h: 'Half note', q: 'Quarter note', '8': 'Eighth note', '16': 'Sixteenth note', dot: 'Dot', rest: 'Rest', tie: 'Tie',
  sharp: 'Sharp', flat: 'Flat', natural: 'Natural', octUp: 'Octave up', octDown: 'Octave down', A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F', G: 'G',
  left: 'Cursor left', right: 'Cursor right', del: 'Delete', undo: 'Undo', chord: 'Chord',
};
