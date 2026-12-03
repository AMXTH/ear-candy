import { addLessons, game as g, ex, L, W } from './units';

// Unit 1 · High, low, same
addLessons(1, [
  L('u1-l1', 'Up or down', [g('lift', [1, 3], 8, { guided: 2 })]),
  L('u1-l2', 'Same or not', [g('same-diff', [1, 4], 8, { guided: 2 })]),
  L('u1-l3', 'Closer', [g('lift', [3, 6], 10)]),
  L('u1-l4', 'Echo Match', [g('echo-match', [1, 4], 3)]),
  L('u1-l5', 'The Mix', [g('lift', [4, 8], 5), g('same-diff', [3, 8], 5), g('echo-match', [3, 6], 1)]),
]);

// Unit 2 · Follow the shape
addLessons(2, [
  L('u2-l1', 'Draw it', [g('contour', [1, 3], 8, { guided: 2 })]),
  L('u2-l2', 'Turns', [g('contour', [3, 6], 8)]),
  L('u2-l3', 'Find the Twin', [g('find-twin', [1, 5], 8, { guided: 1 })]),
  L('u2-l4', 'Shape pairs', [g('echo-shapes', [1, 6], 2), g('contour', [5, 8], 4), g('find-twin', [5, 8], 4)]),
]);

// Unit 3 · Hear the beat
addLessons(3, [
  L('u3-l1', 'Tap it back', [g('tap-tape', [1, 2], 6, { guided: 1 })]),
  L('u3-l2', 'Gaps', [g('rhythm-gaps', [1, 4], 8)]),
  L('u3-l3', 'Longer, shorter', [g('tap-tape', [2, 5], 8)]),
  L('u3-l4', 'Feel the one', [g('pendulum', [1, 3], 8, { guided: 1 })]),
  L('u3-l5', 'Two, three, four', [g('pendulum', [3, 6], 8)]),
  L('u3-l6', 'Groove mix', [g('tap-tape', [4, 8], 4), g('pendulum', [5, 8], 4), g('echo-rhythm', [2, 6], 1), g('rhythm-gaps', [5, 8], 3)]),
]);

// Unit 4 · Steps, skips, names
// Sounds meet their names before any game asks for them.
addLessons(4, [
  L('u4-n1', 'Meet the notes', [g('name-pads', [1, 2], 8, { guided: 3 })]),
  L('u4-n2', 'Name that note', [g('name-pads', [2, 5], 10)]),
], 0);
addLessons(4, [
  L('u4-l1', 'Step or skip', [g('ladder', [1, 3], 8, { guided: 2 })]),
  L('u4-l2', 'Fill the Gap', [g('fill-gap', [1, 3], 8, { guided: 1 })]),
  L('u4-l3', 'Wider', [g('ladder', [3, 6], 8)]),
  L('u4-l4', 'Interval Pairs', [g('interval-pairs', [1, 5], 2), g('fill-gap', [3, 6], 4)]),
  L('u4-l5', 'Names on the rungs', [g('ladder', [5, 8], 6), g('fill-gap', [5, 8], 4), g('name-pads', [5, 8], 4)]),
]);

// Unit 5 · Sharps and flats
addLessons(5, [
  L('u5-l1', 'What moved?', [g('spot-edit', [1, 3], 8, { guided: 1 })]),
  L('u5-l2', 'Nudge', [g('nudge', [1, 4], 8, { guided: 1 })]),
  L('u5-l3', 'Spot the Edit', [g('spot-edit', [3, 6], 8)]),
  L('u5-l4', 'Edits and nudges', [g('spot-edit', [5, 8], 5), g('nudge', [5, 8], 5), g('lift', [7, 8], 4)]),
]);

// Unit 6 · Notes together
addLessons(6, [
  L('u6-l1', 'Two at once', [g('unstack', [1, 3], 8, { guided: 1 })]),
  L('u6-l2', 'Three at once', [g('unstack', [4, 6], 8)]),
  L('u6-l3', 'Complete the chord', [g('complete-chord', [1, 4], 8, { guided: 1 })]),
  L('u6-l4', 'Inside the stack', [g('unstack', [6, 8], 5), g('complete-chord', [4, 8], 5)]),
]);

// Unit 7 · Major and minor
addLessons(7, [
  L('u7-l1', 'One note changes', [g('flip', [1, 3], 8, { guided: 1 })]),
  L('u7-l2', 'Bright or shade', [g('bright-shade', [1, 2], 10, { guided: 2 })]),
  L('u7-l3', 'Any root', [g('bright-shade', [3, 4], 12, { lives: 3 })]),
  L('u7-l4', 'Moods match', [g('echo-quality', [1, 4], 2), g('flip', [4, 6], 5)]),
  L('u7-l5', 'Single chords', [g('bright-shade', [5, 8], 15, { lives: 3 })]),
]);

// Unit 8 · Chord root
addLessons(8, [
  L('u8-l1', 'Ground the chord', [g('anchor', [1, 3], 8, { guided: 1 })]),
  L('u8-l2', 'Root on top', [g('anchor', [3, 5], 8)]),
  L('u8-l3', 'Any shape', [g('anchor', [5, 8], 8)]),
  L('u8-l4', 'Root and mood', [g('anchor', [6, 8], 5), g('bright-shade', [7, 8], 6, { lives: 3 })]),
]);

// Unit 9 · Find home
addLessons(9, [
  L('u9-l1', 'Land it', [g('gravity', [1, 3], 8, { guided: 1 })]),
  L('u9-l2', 'Two lanes', [g('scale-lanes', [1, 3], 8, { guided: 1 })]),
  L('u9-l3', 'Minor homes', [g('gravity', [4, 6], 8)]),
  L('u9-l4', 'Lanes in motion', [g('scale-lanes', [4, 8], 8)]),
  L('u9-l5', 'Shared notes', [g('gravity', [7, 8], 8)]),
]);

// Unit 10 · Chord changes
addLessons(10, [
  L('u10-l1', 'Hear the change', [g('switchboard', [1, 3], 6, { guided: 1 })]),
  L('u10-l2', 'Settled or moving', [g('settled', [1, 4], 8, { guided: 1 })]),
  L('u10-l3', 'Faster changes', [g('switchboard', [3, 6], 6)]),
  L('u10-l4', 'Endings', [g('settled', [4, 8], 6), g('switchboard', [6, 8], 4)]),
]);

// Unit 11 · Rebuild a phrase
addLessons(11, [
  L('u11-l1', 'Rhythm first', [g('rebuild', [1, 2], 5, { guided: 1 })]),
  L('u11-l2', 'Then the notes', [g('rebuild', [3, 4], 5)]),
  L('u11-l3', 'Longer lines', [g('rebuild', [5, 8], 5)]),
  L('u11-l4', 'Boss: Spot the Edit', [g('spot-edit', [6, 8], 6, { lives: 3 }), g('rebuild', [6, 8], 2)]),
]);

// Unit 12 · Listen inside a piece
addLessons(12, [
  L('u12-l1', 'Ballad crate', [g('crate-ballad', [1, 3], 4, { guided: 1 })]),
  L('u12-l2', 'Pop crate', [g('crate-pop', [2, 4], 4)]),
  L('u12-l3', 'Blues crate', [g('crate-blues', [3, 5], 4)]),
  L('u12-l4', 'Classical crate', [g('crate-classical', [3, 6], 4)]),
  L('u12-l5', 'Gospel crate', [g('crate-gospel', [4, 7], 4)]),
  L('u12-l6', 'Jazz crate', [g('crate-jazz', [5, 8], 4)]),
  L('u12-l7', 'Lo-fi crate', [g('crate-lofi', [5, 8], 3), g('crate-digger', [6, 8], 3)]),
]);

// Unit 13 · Final projects
addLessons(13, [
  L('u13-l1', 'Unfamiliar pieces', [g('crate-digger', [6, 8], 6)]),
  L('u13-l2', 'Gauntlet', [{ kind: 'gauntlet', rounds: 12, lives: 3 }]),
  L('u13-l3', 'Ears on everything', [g('bright-shade', [7, 8], 4), g('anchor', [7, 8], 3), g('gravity', [7, 8], 3), g('switchboard', [6, 8], 2)]),
  L('u13-l4', 'Weekly run', [{ kind: 'gauntlet', rounds: 15, lives: 3, weekly: true }]),
]);

// ---------- Notation (write track) ----------
const N = (unit: number, rows: [string, string, [string, number, number][]][]) =>
  addLessons(unit, rows.map(([id, title, steps]) => W(id, title, steps.map(([e, lv, c]) => ex(e, lv, c)))));

N(1, [['u1-w1', 'Dots: up or down', [['dots-height', 1, 6]]], ['u1-w2', 'Dot shapes', [['dots-play', 1, 5]]], ['u1-w3', 'Closer dots', [['dots-height', 3, 5], ['dots-play', 3, 3]]]]);
N(2, [['u2-w4', 'Lines and spaces', [['line-or-space', 1, 8]]], ['u2-w5', 'Up or down', [['staff-steps', 1, 6]]], ['u2-w6', 'Smaller steps', [['staff-steps', 3, 5], ['line-or-space', 3, 3]]]]);
N(3, [['u3-w4', 'How long?', [['how-long', 1, 6]]], ['u3-w5', 'Silence', [['how-long', 2, 6]]], ['u3-w6', 'Beats in a bar', [['beats-in-bar', 1, 4], ['count-meter', 1, 4]]], ['u3-w1', 'Notes and rests', [['rhythm-write', 1, 5]]]]);
N(4, [['u4-w1', 'Name it', [['name-notes', 1, 8]]], ['u4-w2', 'Staff to keys', [['staff-to-keys', 1, 8]]], ['u2-w1', 'On the staff', [['place-three', 1, 5]]], ['u2-w2', 'Follow along', [['follow-along', 1, 5]]], ['u4-w3', 'Bass clef', [['name-notes', 3, 6], ['staff-to-keys', 3, 4]]], ['u2-w3', 'Fix one', [['fix-one', 1, 5]]], ['u4-w4', 'Write from the first', [['write-from-first', 1, 4]]]]);
N(5, [['u5-w1', 'Accidentals', [['accidentals', 1, 5]]], ['u3-w2', 'Meters', [['count-meter', 2, 4], ['rhythm-write', 2, 3]]], ['u5-w2', 'Two names, one key', [['enharmonic', 1, 6]]], ['u3-w3', 'Two bars', [['rhythm-write', 3, 4]]], ['u5-w3', 'Altered lines', [['accidentals', 2, 4], ['write-from-first', 2, 2]]]]);
N(6, [['u6-w1', 'Two at once', [['stack-two', 1, 5]]], ['u6-w2', 'Three at once', [['stack-three', 1, 5]]], ['u6-w3', 'Top of the stack', [['inspect-stack', 1, 6]]]]);
N(7, [['u7-w1', 'Build major', [['build-major', 1, 5]]], ['u7-w2', 'Major to minor', [['lower-third', 1, 5]]], ['u7-w3', 'Repair', [['repair-chord', 1, 5]]]]);
N(8, [['u8-w1', 'Inversions', [['inversions', 1, 5]]], ['u8-w2', 'Find the root', [['mark-root-bass', 1, 6]]], ['u8-w3', 'Grand staff', [['grand-staff-split', 1, 3]]]]);
N(9, [['u9-w1', 'Read the key', [['key-signature', 1, 6]]], ['u9-w2', 'Move it', [['transpose', 1, 4]]], ['u9-w3', 'Come home', [['home-melody', 1, 3]]], ['u9-w4', 'More keys', [['key-signature', 3, 6]]]]);
N(10, [['u10-w1', 'Add the bass', [['add-bass', 1, 4]]], ['u10-w2', 'Two endings', [['two-endings', 1, 4]]], ['u10-w3', 'Under the tune', [['add-bass', 2, 3], ['two-endings', 2, 2]]]]);
N(11, [['u11-w1', 'Page vs sound', [['spot-the-edit-page', 1, 5]]], ['u11-w2', 'Transcribe', [['transcribe-passes', 1, 4]]], ['u11-w3', 'Two bars', [['transcribe-passes', 3, 3]]]]);
N(12, [['u12-w1', 'Where did it stop?', [['follow-excerpt', 1, 5]]], ['u12-w2', 'Missing bar', [['fill-measure', 1, 3]]], ['u12-w3', 'Ties', [['marks', 1, 5]]]]);
N(13, [['u13-w1', 'Final transcription', [['transcribe-final', 1, 3]]], ['u13-w2', 'Write a piece', [['compose', 1, 1]]]]);
