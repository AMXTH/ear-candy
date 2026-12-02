import { registerGame } from '../registry';
import { liftGenerate, liftJudge, sameDiffGenerate, sameDiffJudge } from './logic';
import { LiftGadget, SameDiffGadget } from './Gadget';

registerGame({ id: 'lift', name: 'Lift', body: 'graphite', icon: 'up', maxLevel: 8, gap: 0.25, generate: liftGenerate, judge: liftJudge, Gadget: LiftGadget });
registerGame({ id: 'same-diff', name: 'Twins', body: 'graphite', icon: 'level', maxLevel: 8, gap: 0.25, generate: sameDiffGenerate, judge: sameDiffJudge, Gadget: SameDiffGadget });
