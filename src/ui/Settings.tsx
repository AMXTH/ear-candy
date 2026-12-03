import { useState } from 'react';
import { useApp, type LearnMode } from '../state/store';
import { Body, Pad, Icon, Knob, Switch } from './hw';
import { TopBar } from './TopBar';
import { playEvents } from '../games/core/play';
import { buildChord } from '../music/chord';

export function Settings() {
  const st = useApp();
  const [confirm, setConfirm] = useState(false);
  const modes: { m: LearnMode; icon: 'ear' | 'pen' | 'grid'; label: string }[] = [
    { m: 'listen', icon: 'ear', label: 'Listen' },
    { m: 'write', icon: 'pen', label: 'Write' },
    { m: 'both', icon: 'grid', label: 'Both' },
  ];
  const demo = () => {
    const c = buildChord(60, 'maj');
    void playEvents([...c.map((m, i) => ({ midi: m, time: i * 0.18, dur: 1.2, vel: 0.55 })), ...c.map((m) => ({ midi: m + 12, time: 0.8, dur: 1.6, vel: 0.5 }))]);
  };
  return (
    <div className="page">
      <TopBar title="Settings" />
      <div className="settings">
        <Body finish="graphite">
          <div className="seg" role="radiogroup" aria-label="Learn mode">
            {modes.map(({ m, icon, label }) => (
              <Pad key={m} label={label} tone={st.learnMode === m ? 'red' : 'black'} pressed={st.learnMode === m} onPress={() => st.setLearnMode(m)}>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name={icon} /> {label}</span>
              </Pad>
            ))}
          </div>
        </Body>
        <Body finish="cream">
          <div className="srow">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Knob label="Reverb" value={st.settings.reverb} min={0} max={1} onChange={(v) => st.setSetting('reverb', v)} onRelease={demo} finish="cream" arc size={84} />
              <div><div className="lab">Reverb</div><div className="lcd" style={{ color: '#6d675b' }}>{Math.round(st.settings.reverb * 100)}</div></div>
            </div>
            <Pad label="Test sound" tone="red" style={{ width: 64, height: 56 }} onPress={demo}><Icon name="play" /></Pad>
          </div>
        </Body>
        <Body finish="graphite">
          <div className="srow">
            <span className="lab">Black keys finish</span>
            <Switch label="All-black keys" on={st.settings.keyFinish === 'black'} onToggle={(v) => st.setSetting('keyFinish', v ? 'black' : 'ivory')} />
          </div>
          <div className="srow" style={{ marginTop: 14 }}>
            <span className="lab">Milky table</span>
            <Switch label="Milky table" on={st.settings.surface === 'milk'} onToggle={(v) => st.setSetting('surface', v ? 'milk' : 'charcoal')} />
          </div>
          <div className="srow" style={{ marginTop: 14 }}>
            <span className="lab">Unlock everything</span>
            <Switch label="Unlock everything" on={st.settings.unlockAll} onToggle={(v) => st.setSetting('unlockAll', v)} />
          </div>
        </Body>
        <Body finish="graphite">
          <label className="lab" htmlFor="gh-token">Dev notes token</label>
          <input id="gh-token" type="password" autoComplete="off" placeholder="github_pat_…" value={st.settings.ghToken} onChange={(e) => st.setSetting('ghToken', e.target.value.trim())} style={{ marginTop: 10 }} />
          <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>Fine-grained token, AMXTH/ear-candy only, Issues: read and write. Stored on this device.</div>
        </Body>
        <div className="credits">
          Piano: Salamander Grand Piano V3 by Alexander Holm, licensed{' '}
          <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. MP3 packaging by Jan Forst (@audio-samples).
        </div>
        <div className="srow">
          {confirm ? (
            <>
              <span className="lab">Erase all progress?</span>
              <span style={{ display: 'flex', gap: 8 }}>
                <Pad label="Cancel" style={{ width: 64, height: 48 }} onPress={() => setConfirm(false)}><Icon name="x" /></Pad>
                <Pad label="Erase" tone="red" style={{ width: 64, height: 48 }} onPress={() => { st.reset(); setConfirm(false); }}><Icon name="trash" /></Pad>
              </span>
            </>
          ) : (
            <Pad label="Reset progress" tone="black" style={{ height: 48, padding: '0 16px' }} onPress={() => setConfirm(true)}><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="trash" /> Reset</span></Pad>
          )}
        </div>
      </div>
    </div>
  );
}
