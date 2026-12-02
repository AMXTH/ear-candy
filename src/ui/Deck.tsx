import { useApp } from '../state/store';
import { nextLesson, findLesson } from '../curriculum/unlock';
import { Body, Screen, Pad, Icon, Led, Grille, Wave } from './hw';
import { go } from '../routes';

export function Deck() {
  const st = useApp();
  if (!st.onboarded) return <ModePick />;
  const next = nextLesson(st);
  const unit = next ? findLesson(next.id)?.unit : undefined;
  const streak = Math.min(5, st.streak.days);
  return (
    <div className="page">
      <div className="topbar">
        <a className="ghost" href="#/map" aria-label="Lessons"><Icon name="map" /></a>
        <a className="ghost" href="#/free" aria-label="Free play"><Icon name="grid" /></a>
        <span style={{ flex: 1 }} />
        <a className="ghost" href="#/settings" aria-label="Settings"><Icon name="gear" /></a>
      </div>
      <div className="stagebox" style={{ flex: 1, alignContent: 'center' }}>
        <Body finish="cream" className="deck">
          <Screen className="deck-screen">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="lcd unit"><Led on color="green" size={7} /> {unit ? String(unit.n).padStart(2, '0') : '—'}</span>
              <span style={{ display: 'flex', gap: 4 }} aria-label={`${st.streak.days} day streak`}>
                {[0, 1, 2, 3, 4].map((i) => <Led key={i} on={i < streak} color="amber" />)}
              </span>
            </div>
            <Wave bars={44} seed={(unit?.n ?? 1) * 7} style={{ height: 86, marginTop: 14 }} />
            <div className="lcd title">{next?.title ?? 'All clear'}</div>
          </Screen>
          <Grille style={{ margin: '14px 2px' }} />
          <div className="deck-pads">
            <Pad label="Daily mix" tone="red" onPress={() => go({ name: 'mix' })}><Icon name="play" size={34} /></Pad>
            {st.learnMode === 'listen' ? (
              <Pad label="Lesson" onPress={() => next && go({ name: 'lesson', lessonId: next.id })}><Icon name="ear" size={24} /></Pad>
            ) : (
              <Pad label="Write" onPress={() => {
                const w = nextWrite(st);
                go(w ? { name: 'lesson', lessonId: w } : { name: 'map' });
              }}><Icon name="pen" size={24} /></Pad>
            )}
            <Pad label="Tune" tone="grey" onPress={() => go({ name: 'tune' })}><Icon name="dial" size={24} /></Pad>
          </div>
          <div className="deck-foot">
            <span className="lcd" style={{ color: '#6d675b', fontSize: 13 }}>EAR CANDY</span>
            <span style={{ display: 'flex', gap: 6 }}><Led on={st.learnMode !== 'write'} color="red" /><Led on={st.learnMode !== 'listen'} color="red" /></span>
          </div>
        </Body>
      </div>
    </div>
  );
}

function nextWrite(st: ReturnType<typeof useApp.getState>): string | null {
  const l = nextLesson({ ...st, learnMode: 'write' });
  return l?.id ?? null;
}

export function ModePick() {
  const setLearnMode = useApp((s) => s.setLearnMode);
  return (
    <div className="page" style={{ justifyContent: 'center' }}>
      <Body finish="graphite" style={{ width: 'min(380px,100%)' }}>
        <Screen style={{ height: 150, display: 'grid', placeItems: 'center' }}>
          <Wave bars={36} seed={3} live style={{ height: 70, width: '80%' }} />
        </Screen>
      </Body>
      <div className="mode-pick">
        <Pad label="Listen" onPress={() => setLearnMode('listen')}><Icon name="ear" size={28} /><small>Listen</small></Pad>
        <Pad label="Write" onPress={() => setLearnMode('write')}><Icon name="pen" size={28} /><small>Write</small></Pad>
        <Pad label="Both" tone="red" onPress={() => setLearnMode('both')}><span style={{ display: 'flex', gap: 2 }}><Icon name="ear" size={22} /><Icon name="pen" size={22} /></span><small>Both</small></Pad>
      </div>
    </div>
  );
}
