import { registerGame } from '../registry';
import { gravityGenerate, gravityJudge, lanesGenerate, lanesJudge } from './logic';
import { GravityGadget, LanesGadget } from './Gadget';

registerGame({ id: 'gravity', prompt: [0], choice: true, name: 'Gravity', body: 'cream', icon: 'down', maxLevel: 8, gap: 0.5, generate: gravityGenerate, judge: gravityJudge, Gadget: GravityGadget });
registerGame({ id: 'scale-lanes', name: 'Scale Lanes', body: 'graphite', icon: 'wave', maxLevel: 8, generate: lanesGenerate, judge: lanesJudge, Gadget: LanesGadget });
