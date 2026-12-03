/** Miniature of one gadget from each unit, drawn like a lit screen. */
const INK = '#eee9dd', AMB = '#f2b632', RED = '#e5493a';

export function UnitArt({ n }: { n: number }) {
  const g = (() => {
    switch (n) {
      case 1: return <><rect x="20" y="34" width="22" height="4" rx="2" fill={INK} /><rect x="54" y="18" width="22" height="4" rx="2" fill={AMB} style={{ filter: `drop-shadow(0 0 3px ${AMB})` }} /></>;
      case 2: return <path d="M12 46 C30 44 34 14 50 14 S70 40 86 22" fill="none" stroke={RED} strokeWidth="3" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 3px ${RED})` }} />;
      case 3: return <>{[32, 64].map((x) => <g key={x}><circle cx={x} cy="30" r="13" fill="#1a1c1d" stroke="#2f3335" strokeWidth="2" />{[0, 120, 240].map((a) => <rect key={a} x={x - 1.5} y="19" width="3" height="10" fill={INK} transform={`rotate(${a} ${x} 30)`} />)}</g>)}</>;
      case 4: return <>{[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x="30" y={10 + k * 8} width="36" height="2" fill="rgba(238,233,221,.45)" />)}<circle cx="48" cy="35" r="5" fill={AMB} /></>;
      case 5: return <><circle cx="48" cy="24" r="13" fill="#2a2e31" stroke="#444" /><line x1="48" y1="24" x2="56" y2="16" stroke={INK} strokeWidth="2" /><rect x="10" y="42" width="76" height="10" rx="2" fill={RED} />{[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={16 + k * 12} y="44" width="1.5" height="6" fill="#fff" />)}</>;
      case 6: return <>{[16, 28, 40].map((y, k) => <rect key={y} x={k === 1 ? 34 : 24} y={y} width="40" height="6" rx="2" fill={k === 1 ? AMB : INK} />)}</>;
      case 7: return <><circle cx="32" cy="30" r="10" fill={AMB} style={{ filter: `drop-shadow(0 0 5px ${AMB})` }} /><circle cx="64" cy="30" r="10" fill="#8ea2d0" /><circle cx="69" cy="26" r="9" fill="#0b0c0d" /></>;
      case 8: return <><circle cx="48" cy="30" r="20" fill="none" stroke="#2f3335" strokeWidth="6" />{[[48, 10], [65, 40], [31, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={INK} />)}<circle cx="48" cy="30" r="6" fill={RED} /></>;
      case 9: return <><path d="M12 12 Q48 72 84 12" fill="none" stroke="rgba(238,233,221,.35)" strokeWidth="2" /><circle cx="48" cy="40" r="5" fill={RED} style={{ filter: `drop-shadow(0 0 4px ${RED})` }} /></>;
      case 10: return <><rect x="10" y="12" width="76" height="16" rx="2" fill="#15181a" />{[30, 52, 70].map((x) => <rect key={x} x={x} y="12" width="2" height="16" fill={AMB} />)}<rect x="38" y="34" width="20" height="18" rx="4" fill="#0e1011" /><rect x="41" y="36" width="14" height="7" rx="2" fill={RED} /></>;
      case 11: return <>{Array.from({ length: 24 }, (_, k) => <rect key={k} x={14 + (k % 8) * 9} y={14 + Math.floor(k / 8) * 11} width="7" height="8" rx="1.5" fill={[0, 10, 12, 21, 7].includes(k) ? RED : 'rgba(238,233,221,.25)'} />)}</>;
      case 12: return <><circle cx="44" cy="30" r="20" fill="#121314" stroke="#2a2d2f" />{[16, 12, 8].map((r) => <circle key={r} cx="44" cy="30" r={r} fill="none" stroke="rgba(255,255,255,.07)" />)}<circle cx="44" cy="30" r="6" fill={AMB} /><line x1="76" y1="10" x2="62" y2="34" stroke={INK} strokeWidth="2.5" strokeLinecap="round" /></>;
      default: return <>{[0, 1, 2].map((k) => <circle key={k} cx={30 + k * 12} cy="30" r="4" fill={k < 2 ? RED : '#3a3f42'} />)}<text x="58" y="35" fill={INK} fontSize="14" fontFamily="Archivo, sans-serif">2,480</text></>;
    }
  })();
  return (
    <svg viewBox="0 0 96 60" className="unit-art" aria-hidden="true">
      <defs>
        <linearGradient id={`scr${n}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#24282a" /><stop offset=".7" stopColor="#0b0c0d" /></linearGradient>
      </defs>
      <rect width="96" height="60" rx="8" fill={`url(#scr${n})`} />
      {g}
      <rect width="96" height="60" rx="8" fill="none" stroke="rgba(0,0,0,.8)" />
    </svg>
  );
}
