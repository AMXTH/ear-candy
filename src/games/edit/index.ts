import { registerGame } from '../registry';
import { editGenerate, editJudge, nudgeGenerate, nudgeJudge } from './logic';
import { SpotEditGadget, NudgeGadget } from './Gadget';

registerGame({ id: 'spot-edit', name: 'Spot the Edit', body: 'amber', icon: 'dial', maxLevel: 8, gap: 0.7, generate: editGenerate, judge: editJudge, Gadget: SpotEditGadget });
registerGame({ id: 'nudge', name: 'Nudge', body: 'cream', icon: 'up', maxLevel: 8, gap: 0.7, generate: nudgeGenerate, judge: nudgeJudge, Gadget: NudgeGadget });
