import { registerGame } from '../registry';
import { switchGenerate, switchJudge, settledGenerate, settledJudge } from './logic';
import { SwitchboardGadget, SettledGadget } from './Gadget';

registerGame({ id: 'switchboard', name: 'Switchboard', body: 'graphite', icon: 'wave', maxLevel: 8, autoplay: false, generate: switchGenerate, judge: switchJudge, Gadget: SwitchboardGadget });
registerGame({ id: 'settled', choice: true, name: 'Settled or Moving', body: 'cream', icon: 'home', maxLevel: 8, generate: settledGenerate, judge: settledJudge, Gadget: SettledGadget });
