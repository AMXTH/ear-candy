import { registerGame } from '../registry';
import { tuneGenerate, tuneJudge } from './logic';
import { TuneGadget } from './Gadget';

registerGame({ id: 'tune-up', name: 'Tune-Up', body: 'cream', icon: 'dial', maxLevel: 8, generate: tuneGenerate, judge: tuneJudge, Gadget: TuneGadget });
