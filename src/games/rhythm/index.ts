import { registerGame } from '../registry';
import { tapGenerate, tapJudge, gapsGenerate, gapsJudge, pendulumGenerate, pendulumJudge } from './logic';
import { TapGadget, PendulumGadget, GapsGadget } from './Gadget';

registerGame({ id: 'tap-tape', name: 'Tap Tape', body: 'cream', icon: 'tape', maxLevel: 8, generate: tapGenerate, judge: tapJudge, Gadget: TapGadget });
registerGame({ id: 'rhythm-gaps', prompt: [0], name: 'Rhythm Gaps', body: 'amber', icon: 'wave', maxLevel: 8, choice: true, gap: 0.6, generate: gapsGenerate, judge: gapsJudge, Gadget: GapsGadget });
registerGame({ id: 'pendulum', name: 'Pendulum', body: 'graphite', icon: 'metro', maxLevel: 8, generate: pendulumGenerate, judge: pendulumJudge, Gadget: PendulumGadget });
