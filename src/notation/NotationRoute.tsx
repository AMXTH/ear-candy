import { Sandbox } from './Sandbox';
import { NOTATION } from './exercises';
import { NotationLesson } from './NotationLesson';
import { go } from '../routes';
import { useApp } from '../state/store';

export function NotationRoute({ id }: { id: string }) {
  const lv = useApp((s) => Math.min(3, s.skills[`n:${id}`]?.level ?? 1));
  if (id === 'sandbox' || !NOTATION[id]) return <Sandbox />;
  const lesson = { id: `free-${id}`, title: NOTATION[id].name, track: 'write' as const, steps: [{ kind: 'notation' as const, exercise: id, level: lv, count: 5 }] };
  return <NotationLesson lesson={lesson} onDone={() => go({ name: 'free' })} onExit={() => go({ name: 'free' })} />;
}
