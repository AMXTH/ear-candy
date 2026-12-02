import { useState } from 'react';
import { Body, Screen, Pad, Knob, Fader, Led, Grille, Wave, Switch, Icon, type Finish } from './hw';

export function Gallery() {
  const [k, setK] = useState(4);
  const [f, setF] = useState(0);
  const [sw, setSw] = useState(false);
  const finishes: Finish[] = ['cream', 'graphite', 'amber'];
  return (
    <div className="page" style={{ gap: 28 }}>
      <div className="topbar"><a className="ghost" href="#/" aria-label="Back"><Icon name="back" /></a><span className="title">Gallery</span><span style={{ width: 44 }} /></div>
      {finishes.map((fin) => (
        <Body key={fin} finish={fin} style={{ width: 'min(340px, 100%)' }}>
          <Screen style={{ height: 120, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="lcd">{fin}</span>
              <span style={{ display: 'flex', gap: 4 }}><Led on color="amber" /><Led on color="red" /><Led on color="green" /><Led /></span>
            </div>
            <Wave bars={36} seed={fin.length} style={{ height: 64, marginTop: 8 }} live={fin === 'graphite'} />
          </Screen>
          <Grille style={{ margin: '12px 2px' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
            <Pad label="Play" tone="red" style={{ height: 64 }}><Icon name="play" size={26} /></Pad>
            <Pad label="Pen" style={{ height: 64 }}><Icon name="pen" /></Pad>
            <Pad label="Dial" tone="grey" glow="amber" style={{ height: 64 }}><Icon name="dial" /></Pad>
            <Pad label="Black" tone="black" glow="good" style={{ height: 64 }}><Icon name="check" /></Pad>
          </div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', justifyContent: 'space-around', marginTop: 16 }}>
            <Knob label="Knob" value={k} min={0} max={10} onChange={setK} arc finish={fin === 'cream' ? 'cream' : 'dark'} />
            <Fader label="Fader" value={f} onChange={setF} length={140} thickness={48} springBack />
            <Switch label="Switch" on={sw} onToggle={setSw} />
          </div>
        </Body>
      ))}
    </div>
  );
}
