import { registerGame } from '../registry';
import { unstackGenerate, unstackJudge, completeGenerate, completeJudge } from './logic';
import { UnstackGadget, CompleteGadget } from './Gadget';

registerGame({ id: 'unstack', prompt: [0], choice: true, name: 'Unstack', body: 'graphite', icon: 'grid', maxLevel: 8, gap: 0.45, generate: unstackGenerate, judge: unstackJudge, Gadget: UnstackGadget });
registerGame({ id: 'complete-chord', prompt: [0], choice: true, name: 'Complete the Chord', body: 'graphite', icon: 'plus', maxLevel: 8, gap: 0.45, generate: completeGenerate, judge: completeJudge, Gadget: CompleteGadget });
