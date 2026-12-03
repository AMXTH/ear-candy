import { registerGame } from '../registry';
import { ladderGenerate, ladderJudge, fillGenerate, fillJudge } from './logic';
import { LadderGadget, FillGadget } from './Gadget';

registerGame({ id: 'ladder', name: 'Ladder', body: 'amber', icon: 'up', maxLevel: 8, gap: 0.2, generate: ladderGenerate, judge: ladderJudge, Gadget: LadderGadget });
registerGame({ id: 'fill-gap', prompt: [0], choice: true, name: 'Fill the Gap', body: 'cream', icon: 'plus', maxLevel: 8, gap: 0.5, generate: fillGenerate, judge: fillJudge, Gadget: FillGadget });
