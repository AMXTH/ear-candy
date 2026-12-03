import { registerGame } from '../registry';
import { namesGenerate, namesJudge } from './logic';
import { NamesGadget } from './Gadget';

registerGame({ id: 'name-pads', name: 'Name Pads', body: 'cream', icon: 'keys', maxLevel: 8, gap: 0.35, generate: namesGenerate, judge: namesJudge, Gadget: NamesGadget });
