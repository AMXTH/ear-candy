import { registerGame } from '../registry';
import { brightGenerate, brightJudge, flipGenerate, flipJudge } from './logic';
import { BrightShadeGadget, FlipGadget } from './Gadget';

registerGame({ id: 'bright-shade', name: 'Bright / Shade', body: 'cream', icon: 'sun', maxLevel: 8, generate: brightGenerate, judge: brightJudge, Gadget: BrightShadeGadget });
registerGame({ id: 'flip', name: 'Flip', body: 'graphite', icon: 'moon', maxLevel: 8, gap: 0.4, generate: flipGenerate, judge: flipJudge, Gadget: FlipGadget });
