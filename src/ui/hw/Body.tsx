import type { CSSProperties, ReactNode } from 'react';

export type Finish = 'cream' | 'graphite' | 'amber';

export function Body({ finish = 'cream', className = '', style, children }: { finish?: Finish; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const f = finish === 'cream' ? '' : `hw-${finish}`;
  return (
    <div className={`hw-body ${f} grain ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Screen({ className = '', style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`hw-screen ${className}`} style={style}>
      {children}
    </div>
  );
}
