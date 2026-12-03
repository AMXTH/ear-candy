import { registerGame } from '../registry';
import { crateGenerate, crateJudge } from './logic';
import { CrateGadget } from './Gadget';
import { STYLES, STYLE_IDS } from '../../pieces/styles';

registerGame({ id: 'crate-digger', prompt: [0], choice: true, name: 'Crate Digger', body: 'graphite', icon: 'tape', maxLevel: 8, gap: 0.6, generate: crateGenerate('any'), judge: crateJudge, Gadget: CrateGadget });
for (const s of STYLE_IDS) {
  registerGame({ id: `crate-${s}`, prompt: [0], choice: true, name: `${STYLES[s].name} crate`, body: 'graphite', icon: 'tape', maxLevel: 8, gap: 0.6, generate: crateGenerate(s), judge: crateJudge, Gadget: CrateGadget });
}
