import { registerGame } from '../registry';
import { anchorGenerate, anchorJudge } from './logic';
import { AnchorGadget } from './Gadget';

registerGame({ id: 'anchor', prompt: [0], name: 'Anchor', body: 'graphite', icon: 'down', maxLevel: 8, gap: 0.45, generate: anchorGenerate, judge: anchorJudge, Gadget: AnchorGadget });
