import { addLessons, game as g, L } from './units';

// Unit 1 · High, low, same
addLessons(1, [
  L('u1-l1', 'Up or down', [g('lift', [1, 3], 8, { guided: 2 })]),
  L('u1-l2', 'Same or not', [g('same-diff', [1, 4], 8, { guided: 2 })]),
  L('u1-l3', 'Closer', [g('lift', [3, 6], 10)]),
  L('u1-l4', 'Echo Match', [g('echo-match', [1, 4], 3)]),
  L('u1-l5', 'The Mix', [g('lift', [4, 8], 5), g('same-diff', [3, 8], 5), g('echo-match', [3, 6], 1)]),
]);
