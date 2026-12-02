import { registerGame } from '../registry';
import { rebuildGenerate, rebuildJudge } from './logic';
import { RebuildGadget } from './Gadget';

registerGame({ id: 'rebuild', name: 'Rebuild', body: 'cream', icon: 'grid', maxLevel: 8, generate: rebuildGenerate, judge: rebuildJudge, Gadget: RebuildGadget });
