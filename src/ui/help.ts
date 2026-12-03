import type { Task } from '../notation/exercises';

export type Help = { title?: string; lines: string[] };

/** Two to four short lines per gadget: what you hear, what you do. Opened from the "?" pad. */
const GAME: Record<string, string[]> = {
  lift: ['Two notes play.', 'Flick the fader up if the second is higher, down if lower.', 'Later levels: let go in the middle for "the same".'],
  'same-diff': ['Two notes play.', 'Slide left (=) if they match, right (≠) if they differ.'],
  'echo-match': ['Every pad hides a sound. Tap to hear it.', 'Find the pairs that sound the same.', 'Fewer taps, better score.'],
  'echo-shapes': ['Every pad hides a little tune.', 'Pair the tunes that move the same way, even if they start higher or lower.'],
  'echo-rhythm': ['Every pad hides a rhythm.', 'Pair the pads that tap out the same rhythm.'],
  'echo-quality': ['Every pad hides a chord.', 'Pair chords with the same mood: bright with bright, shaded with shaded.'],
  'interval-pairs': ['Every pad hides two notes.', 'Pair the pads whose notes are the same distance apart.'],
  contour: ['A few notes play.', 'Draw their shape with your finger: up, down, or level.', 'The dotted line shows the real shape after.'],
  'find-twin': ['Hear the tune on the screen.', 'Tap the pads to hear three more. One has the same shape, starting elsewhere.', 'Pick it and lock in.'],
  'tap-tape': ['Listen to the rhythm.', 'Then tap it back on the big red pad.', 'Turn on the click if you want a steady beat.'],
  'rhythm-gaps': ['Hear the rhythm on the screen.', 'Tap a strip to hear it; pick the one whose spacing matches.'],
  pendulum: ['Feel where the strong beat falls.', 'Tap 2, 3 or 4: how many beats in each group.'],
  ladder: ['Two notes play. The ring marks the first.', 'Tap the rung where the second note lands, then lock in.'],
  'fill-gap': ['A tune plays with one note missing.', 'Tap a pad to hear the tune with that note; pick the one that fits.'],
  'spot-edit': ['A plays the original, B the edited copy.', 'Turn the dial to the note that changed, then lock in.'],
  nudge: ['One note is out of place.', 'Nudge it up or down until it matches the target (ear pad), then lock in.'],
  unstack: ['A chord sounds; the lit bar shows which note to find.', 'Tap pads to hear single notes; pick the one that is that part of the chord.'],
  'complete-chord': ['Part of a chord sounds.', 'Tap pads to hear the chord finished each way; pick the one that sounds whole.'],
  'bright-shade': ['A chord plays.', 'Throw the tile to the sun if it sounds bright (major), the moon if shaded (minor).', 'Beat the clock.'],
  flip: ['Two chords play; one note moves.', 'Tap the bar for the note that moved: top, middle or bottom.'],
  anchor: ['A chord plays. Tap the orbiting pads to hear each note.', 'Pick the note the chord is built on, then drop the anchor.'],
  gravity: ['A tune stops before it is finished.', 'Tap pads to hear endings; pick the note that feels like home.'],
  'scale-lanes': ['A scale or tune plays.', 'Bright lane for major, shaded lane for minor.'],
  switchboard: ['Press play and listen to the music underneath the tune.', 'Flip the lever each time the chord changes, then lock in.'],
  settled: ['A short chord progression plays.', 'Home if the ending feels finished, arrow if it is still moving.'],
  rebuild: ['Hear the original, then rebuild it on the grid.', 'First mark which steps play, then pick their notes.', 'Play yours to compare.'],
  'crate-digger': ['A short piece plays from the crate.', 'Home icon: find the note it settles on. Wave icon: pick the matching bass line.', 'No icon: flip the lever on each chord change.'],
  'tune-up': ['Hear the reference, then the string.', 'Turn the knob until they sound the same and the wobble stops.', 'Both plays them together.'],
  'name-pads': ['First a C plays, then a mystery note.', 'Tap a letter to hear it, then lock in the one that matches.', 'Later levels: no trying first.'],
};

export function gameHelp(id: string): Help {
  if (GAME[id]) return { lines: GAME[id] };
  if (id.startsWith('crate-')) return { lines: GAME['crate-digger'] };
  return { lines: ['Listen first.', 'Use the controls to answer; the red pad locks it in.'] };
}

const EX: Record<string, string[]> = {
  'line-or-space': ['The staff has five lines and four spaces between them.', 'Is the note sitting on a line, or in a space?'],
  'staff-steps': ['Two notes play.', 'Higher on the staff means higher in sound. Up, down, or the same?'],
  'how-long': ['Each note shape lasts a number of beats. Rests are silences that last too.', 'Tap a number to hear a note that long, then lock in.'],
  'beats-in-bar': ['The two numbers at the start are the meter.', 'The top one says how many beats fill each bar.'],
  'rhythm-write': ['Listen to the rhythm.', 'Pick a note length on the black keys, then tap the red note pad to add it.', 'The rest key adds a silence. Check when the bar is full.'],
  'count-meter': ['Listen for the strong beat.', 'Pick how many beats are in each bar.'],
  enharmonic: ['The key is shown at the top.', 'Pick the name this black key takes in that key.'],
  marks: ['Tap A and B to hear two versions.', 'Pick the one that matches the page, then lock in.'],
  'follow-along': ['Watch the staff while it plays.', 'Tap the note that sounded different from what is written.'],
  'follow-excerpt': ['The music stops partway.', 'Tap the last note you heard on the staff.'],
  compose: ['Write 4 to 8 full bars.', 'Tap the staff or the keyboard to add notes; use the keys for lengths.', 'End on the home note, then check.'],
  'home-melody': ['Start on home, wander away, and come back.', 'Fill the bars, end on home, then check.'],
};

const MODE: Record<Task['mode'], string[]> = {
  dots: ['Listen to the notes.', 'Tap a column to place a dot, drag it up or down to match the height.', 'Pink orbs show the real notes after you check.'],
  write: ['Listen with the ear pad.', 'Tap the staff or the keyboard to add notes; drag a note up or down to move it.', 'Check to compare with the recording.'],
  'pick-note': ['Listen while you read.', 'Tap the note on the staff you are asked to find, then check.'],
  name: ['Read what is on the screen.', 'Tap your answer. Early levels let you hear each choice first, then lock in.'],
};

export function exerciseHelp(id: string, task: Pick<Task, 'mode'>): Help {
  return { lines: EX[id] ?? MODE[task.mode] };
}
