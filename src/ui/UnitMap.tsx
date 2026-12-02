import { useApp, PASS } from '../state/store';
import { UNITS } from '../curriculum/units';
import { isUnitOpen, isUnlocked, lessonsFor } from '../curriculum/unlock';
import { Body, Icon, Led } from './hw';
import { TopBar } from './TopBar';
import { go } from '../routes';

const FINISH = ['cream', 'graphite', 'amber'] as const;

export function UnitMap() {
  const st = useApp();
  return (
    <div className="page">
      <TopBar title="Lessons" />
      <div className="units">
        {UNITS.map((u, i) => {
          const open = isUnitOpen(u.n, st);
          const ls = lessonsFor(u, st.learnMode);
          return (
            <button key={u.n} className={`ucard hw-body grain ${FINISH[i % 3] === 'cream' ? '' : 'hw-' + FINISH[i % 3]}`} disabled={!open} onClick={() => go({ name: 'unit', unit: u.n })} aria-label={`Unit ${u.n} ${u.title}`}>
              <span className="n">{String(u.n).padStart(2, '0')}</span>
              <span className="t">{u.title}</span>
              <span className="leds">
                {open ? ls.map((l) => <Led key={l.id} on={(st.lessons[l.id]?.best ?? 0) >= PASS} color={l.track === 'write' ? 'white' : 'amber'} size={7} />) : <Icon name="lock" size={16} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function UnitView({ n }: { n: number }) {
  const st = useApp();
  const u = UNITS[n - 1];
  if (!u) return null;
  const ls = lessonsFor(u, st.learnMode);
  return (
    <div className="page">
      <TopBar title={`${String(n).padStart(2, '0')} · ${u.title}`} back="#/map" />
      <Body finish="graphite" style={{ width: '100%', maxWidth: 560, padding: 12 }}>
        <div className="lessons">
          {ls.length === 0 && <div className="muted" style={{ padding: 12 }}>—</div>}
          {ls.map((l) => {
            const open = isUnlocked(l.id, st);
            const best = st.lessons[l.id]?.best ?? 0;
            const stars = best >= 0.95 ? 3 : best >= 0.85 ? 2 : best >= PASS ? 1 : 0;
            return (
              <button key={l.id} className="lrow" disabled={!open} onClick={() => go({ name: 'lesson', lessonId: l.id })}>
                <span className={`ic ${l.track}`}><Icon name={open ? (l.track === 'write' ? 'pen' : 'ear') : 'lock'} size={22} /></span>
                <span className="t">{l.title}</span>
                <span style={{ display: 'flex', gap: 4 }}>{[1, 2, 3].map((s) => <Led key={s} on={stars >= s} color="amber" />)}</span>
              </button>
            );
          })}
        </div>
      </Body>
    </div>
  );
}
