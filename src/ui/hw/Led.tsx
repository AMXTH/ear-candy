export function Led({ on, color = 'red', pulse, size = 8 }: { on?: boolean; color?: 'red' | 'amber' | 'green' | 'white'; pulse?: boolean; size?: number }) {
  return <i className={`hw-led c-${color} ${on ? 'on' : ''} ${pulse ? 'pulse' : ''}`} style={{ width: size, height: size }} aria-hidden="true" />;
}

export function Grille({ style }: { style?: React.CSSProperties }) {
  return <div className="hw-grille" style={style} aria-hidden="true" />;
}
