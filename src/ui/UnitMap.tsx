import { useEffect, useRef } from 'react';
import { useApp, PASS } from '../state/store';
import { UnitArt } from './UnitArt';
import { UNITS } from '../curriculum/units';
import { isUnitOpen, isUnlocked, lessonsFor } from '../curriculum/unlock';
import { Body, Icon, Led } from './hw';
import { TopBar } from './TopBar';
import { go } from '../routes';

const FINISH = ['cream', 'graphite', 'amber'] as const;

/** Wallet stack: overlapping cards that tilt like a Rolodex as they scroll past. */
export function UnitMap() {
  const st = useApp();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const focus = window.innerHeight * 0.55;
      el.querySelectorAll<HTMLElement>('.wcard').forEach((c) => {
        const r = c.getBoundingClientRect();
        const d = Math.max(-3, Math.min(3, (r.top + r.height * 0.3 - focus) / r.height));
        const tilt = d < 0 ? Math.max(-38, d * 22) : Math.min(12, d * 6);
        c.style.transform = `perspective(1100px) rotateX(${tilt}deg) translateZ(${-Math.abs(d) * 18}px) scale(${1 - Math.min(0.08, Math.abs(d) * 0.025)})`;
        c.style.filter = `brightness(${1 - Math.min(0.25, Math.max(0, -d) * 0.1)})`;
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="page">
      <TopBar title="Lessons" />
      <div className="wallet" ref={list}>
        {UNITS.map((u, i) => {
          const open = isUnitOpen(u.n, st);
          const ls = lessonsFor(u, st.learnMode);
          const fin = FINISH[i % 3];
          const doneN = ls.filter((l) => (st.lessons[l.id]?.best ?? 0) >= PASS).length;
          return (
            <button
              key={u.n}
              className={`wcard hw-body grain ${fin === 'cream' ? '' : 'hw-' + fin}`}
              style={{ zIndex: i + 1 }}
              disabled={!open}
              onClick={() => go({ name: 'unit', unit: u.n })}
              aria-label={`Unit ${u.n} ${u.title}`}
            >
              <span className="wtop">
                <span className="n">{String(u.n).padStart(2, '0')}</span>
                <UnitArt n={u.n} />
              </span>
              <span className="t">{u.title}</span>
              <span className="wfoot">
                <span className="leds">
                  {open ? ls.map((l) => <Led key={l.id} on={(st.lessons[l.id]?.best ?? 0) >= PASS} color={l.track === 'write' ? 'white' : 'amber'} size={7} />) : <Icon name="lock" size={16} />}
                </span>
                {open && <span className="count">{doneN}/{ls.length}</span>}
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
