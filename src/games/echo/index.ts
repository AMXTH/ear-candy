import { registerGame } from '../registry';
import { echoGenerate, echoJudge, type EchoKind } from './logic';
import { EchoGadget } from './Gadget';

const VARIANTS: { id: string; kind: EchoKind; name: string }[] = [
  { id: 'echo-match', kind: 'pitch', name: 'Echo Match' },
  { id: 'echo-shapes', kind: 'shape', name: 'Echo Shapes' },
  { id: 'echo-rhythm', kind: 'rhythm', name: 'Echo Rhythm' },
  { id: 'echo-quality', kind: 'quality', name: 'Echo Moods' },
  { id: 'interval-pairs', kind: 'interval', name: 'Interval Pairs' },
];

for (const v of VARIANTS) {
  registerGame({ id: v.id, name: v.name, body: 'graphite', icon: 'grid', maxLevel: 8, autoplay: false, replay: false, generate: echoGenerate(v.kind), judge: echoJudge, Gadget: EchoGadget });
}
