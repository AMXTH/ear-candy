import { useState } from 'react';
import { RoundRunner } from '../games/core/RoundRunner';
import { Body, Screen, Pad, Icon } from './hw';
import { TopBar } from './TopBar';
import { useApp } from '../state/store';

export function TunePage() {
  const [mode, setMode] = useState<'practice' | 'challenge' | null>(null);
  const lv = useApp((s) => s.skills['tune-up']?.level ?? 1);
  if (mode) {
    const items = Array.from({ length: 6 }, () => ({ game: 'tune-up', range: [1, 8] as [number, number], guided: mode === 'practice' }));
    return (
      <div className="page">
        <RoundRunner key={mode} items={items} onExit={() => setMode(null)} onDone={() => setMode(null)} />
      </div>
    );
  }
  return (
    <div className="page">
      <TopBar title="Tune-Up" />
      <div style={{ width: 'min(380px,100%)', display: 'grid', gap: 14, marginTop: 20 }}>
        <Body finish="cream">
          <Screen style={{ height: 120, display: 'grid', placeItems: 'center' }}>
            <span className="lcd" style={{ fontSize: 44, fontWeight: 300 }}>{lv}</span>
          </Screen>
        </Body>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Pad label="Practice" tone="grey" style={{ height: 96, flexDirection: 'column', display: 'flex', gap: 6 }} onPress={() => setMode('practice')}><Icon name="dial" size={28} /><small>Practice</small></Pad>
          <Pad label="Challenge" tone="red" style={{ height: 96, flexDirection: 'column', display: 'flex', gap: 6 }} onPress={() => setMode('challenge')}><Icon name="lock" size={28} /><small>Challenge</small></Pad>
        </div>
      </div>
    </div>
  );
}
