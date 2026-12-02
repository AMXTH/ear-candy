# Ear Candy — First Build Design

Status: approved 2026-12-02 (with changes folded in below).
Visual brief: `docs/brief/index.html` (thumbnails of every gadget). Where this doc and the brief disagree, this doc wins — notably, Notation no longer uses a paper look.

## Intent

A listening-first music training app for complete beginners. It should feel like a shelf of beautifully made audio gadgets — fun, artistic eye candy — while quietly teaching the ear to distinguish pitch, shape, rhythm, meter, intervals, chord quality, roots, home notes, keys, and harmony changes. Optional Notation teaches reading and writing with its own mirrored path.

The owner will spend days or weeks exploring this build and leaving dev notes. It must be robust and deep: simple on the surface, a lot of learning behind it.

## Goals
- Lessons for all 13 units, Listening and Notation, piano only.
- Games, not quizzes: each skill has a hands-on gadget (flick, tap, draw, sort, scrub, drop, dial). Multiple choice appears sparingly.
- Professional piano sound with an optional reverb knob.
- Tuning side path (Tune-Up).
- In-app dev notes that file GitHub issues.
- Works on iPhone, Android, tablets, desktop. Installable.

## Non-goals (later builds)
Songwriting mode / four-track recorder, reminders and schedules, Guitar Mode, other instruments, licensed song excerpts, accounts or cloud sync.

## Anti-goals
- Wordy UI. Max ~3 words on any control; games explain themselves with a short demo.
- Visual aids that give away answers during scored playback.
- Flat, generic, templated look. Lighting, shading, shadows, and texture matter.
- A listen-then-pick-A/B/C app.

## Constraints and decisions
- **Platform:** installable web app (PWA). Vite + React + TypeScript. Hash routing (GitHub Pages friendly). Deployed to GitHub Pages from `AMXTH/ear-candy` via GitHub Actions.
- **Audio:** Web Audio via Tone.js (Sampler + Convolver/Reverb). Audio unlocks on first tap.
- **Piano samples:** Salamander Grand Piano (CC-BY 3.0, credited in-app). Self-hosted in the repo, compressed (ogg/mp3 fallback), sampled at least every minor third with several velocity layers. Scored playback is always dry; reverb is a dry→hall knob, off by default. Early lessons favor the middle register so differences read on phone speakers.
- **Storage:** progress, settings, and notes in IndexedDB/localStorage on the device.
- **Dev notes:** a pencil tab on every screen. Each note auto-captures screen, unit, lesson, round, and game parameters, plus a tag (bug / idea / question). "Send" files GitHub issues on `AMXTH/ear-candy` (label `dev-note`) using a fine-grained token the owner pastes once on their device. Unsent notes queue offline. "Copy all" is the fallback.

## Visual language (both modes)
- One soft key light from the upper left. Every body has a lit top edge, a darker underside lip, a tight contact shadow plus a long soft shadow, and fine grain.
- Bodies mix across gadgets: cream, graphite, amber/orange (owner chose "keep the mix"). Recessed black-glass screens with scanlines are the light sources (waveforms, LEDs, playheads). Pads are rubber and depress 2px.
- Palette: cream, graphite, screen black, signal red, amber; violet is reserved as Notation's ink color.
- Words: icons, light, and sound carry feedback. Text only in reviews and the lesson map.

## Listening
Every round flows: hear a demo → try with help → answer by ear → replay and review. Each game is a gadget that levels itself and can serve several units.

| Unit | Gadgets |
|---|---|
| 1 High, low, same | Lift (fader up/down/level), Echo Match (memory pairs by ear). Wide gaps shrink to half steps; register changes. |
| 2 Follow the shape | Contour (draw the shape; scored by similarity), Find the Twin, Echo Match with shapes. |
| 3 Hear the beat | Tap Tape (tap rhythm back; tape shows drift), Rhythm Gaps, Pendulum (lock to 2/3/4 meter; 6/8 bonus). |
| 4 Steps, skips, names | Ladder (hop puck: step/skip/octave), Fill the Gap, Interval Pairs (song-opening hooks, original melodies only). |
| 5 Sharps and flats | Spot the Edit (scrub dial to the changed note), Half-Step Nudge. |
| 6 Notes together | Unstack (pull a slab out of a chord), Complete the Chord. |
| 7 Major and minor | Bright / Shade (sort chord tiles against a clock), Flip (which note changed). Then single-chord ID. |
| 8 Chord root | Anchor (drop the anchor on the root; inversions later). |
| 9 Find home | Gravity (drop the ball where the phrase lands), Scale Lanes, relative major/minor. |
| 10 Chord changes | Switchboard (flip on each harmony change), Settled or Moving. |
| 11 Rebuild a phrase | Rebuild (8-step pad sequencer: rhythm then pitch then compare), Spot the Edit boss round. |
| 12 Listen inside a piece | Crate Digger: original in-app piano pieces in 7 genre crates (ballad, blues, gospel, pop, jazz, classical, lo-fi). Follow bass, catch changes, find key. |
| 13 Final projects | Gauntlet: mixed unfamiliar excerpts, 3 lives, multiplier, weekly fixed-seed run. |
| + Tuning | Tune-Up: reference vs detuned piano note, dial to fix, beating audible. Guided shows note + low/high/in-tune meter; challenges shutter the meter until submit, then reveal cents off and A/B playback. |

Teaching distinctions from the curriculum are kept: chord quality and song key are taught separately; exact pitch/key naming always uses a reference or established context; "sharp/flat" in tuning means a pitch difference, while in notation they are written symbols.

## Notation (changed from the brief)
Notation uses **the same hardware look** as Listening, not paper. It is its own gadget, the **Score Deck**:
- **Screen:** a wide recessed screen that renders the staff with glowing ink (violet accent for the cursor and selection, cream for notes). Unit 1 shows dots only; staff lines fade in by Unit 2; grand staff by Unit 8.
- **Notation keypad:** special rubber keys for entry — durations (whole, half, quarter, eighth, sixteenth, dot), rest, tie, sharp/flat/natural, octave up/down, letter keys A–G (unlocked in Unit 4), cursor left/right, delete, undo. Keys appear only once their unit teaches them, so the pad starts with a few keys and grows. A mini piano strip offers entry by sound.
- **Transport:** play/stop, loop region, tempo knob, metronome toggle, count-in. A playhead highlights each note as it sounds. Users can always hear what they have written, and A/B it against the original in exercises.
- Exercises mirror the curriculum's notation column: hear → place → play → compare, with mismatches ringing. Unit 13 ends with writing, playing, revising, and saving a 4–8 bar piece. Saved pieces stay on the device.
- Learn mode choice: Listening, Writing, or Both (Both puts the matching writing exercise after each listening lesson). Changeable any time.

## Depth and progression
- **Generated rounds:** each game draws rounds from rule-based generators (key, register, gap, tempo, voicing), so answers are always musically correct and rounds don't repeat.
- **Adaptive difficulty:** per-game accuracy tracking holds the learner near 80% correct.
- **Daily Mix:** the deck's big red button builds today's session from new material, spaced review of misses, and one tuning round.
- **Free play:** any unlocked gadget at any level reached.
- **Piano Roll drawer:** hidden by default. Opens in landscape on demand, ivory or all-black keys, lights notes as they sound. In games it opens only at review time.

## Left to the builder
- Notation engraving approach (VexFlow restyled vs custom SVG), provided it supports treble/bass/grand staff, key signatures, ties, accidentals, and themed rendering.
- Exact sample subset and encoding, within the quality bar above.
- Lesson counts per unit (target 4–6), round counts, scoring numbers, and the original genre pieces.
- Test strategy (music-theory and generator logic must be unit tested; a browser smoke test should cover each gadget loading and playing).
