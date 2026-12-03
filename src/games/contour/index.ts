import { registerGame } from '../registry';
import { contourGenerate, contourJudge, twinGenerate, twinJudge } from './logic';
import { ContourGadget, TwinGadget } from './Gadget';

registerGame({ id: 'contour', name: 'Contour', body: 'cream', icon: 'wave', maxLevel: 8, gap: 0.12, generate: contourGenerate, judge: contourJudge, Gadget: ContourGadget });
registerGame({ id: 'find-twin', prompt: [0], choice: true, name: 'Find the Twin', body: 'cream', icon: 'copy', maxLevel: 8, gap: 0.5, generate: twinGenerate, judge: twinJudge, Gadget: TwinGadget });
