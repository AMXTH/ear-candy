import type { ReactNode } from 'react';
import { Icon } from './hw';

export function TopBar({ title, back = '#/', right }: { title?: string; back?: string | null; right?: ReactNode }) {
  return (
    <div className="topbar">
      {back !== null ? <a className="ghost" href={back} aria-label="Back"><Icon name="back" /></a> : <span style={{ width: 44 }} />}
      {title && <span className="title">{title}</span>}
      <span style={{ minWidth: 44, display: 'flex', justifyContent: 'flex-end' }}>{right}</span>
    </div>
  );
}
