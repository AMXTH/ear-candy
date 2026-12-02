# First build: decisions and deferred items

Calls made during the build where the plan left room. Each line: what was decided, why, and what it costs if wrong.

## Rulings
- Built on branch first-build, fast-forwarded to main for deploy.
- Tune-Up string re-strikes every 3.2s (crossfade) instead of looping a decaying sample. Cost: a gentle pulse every 3s.
- Output has a soft compressor and phone-speaker EQ (high-pass 60Hz, +2dB at 2.5kHz).
- Settings has "Unlock everything" (off by default) so you can explore all units.
- Added game Twins (same/different) separate from Lift, per the curriculum's separate-then-mix rule. Lift adds "same" from level 4.
- Echo Match has five variants (pitch, shapes, rhythm, moods, intervals) sharing one board.
- Choice games share one listen / select / lock-in layout.
- Tap Tape: the tap pad is disabled while the pattern plays. Cost: no tap-along mode yet.
- Unit 4 stays in C major through level 6; other keys from level 7, spelled per key.
- Interval Pairs uses original figures, no song-opening hooks (no licensed material). Cost: loses a common memory aid.
- Nudge always highlights the wrong note; finding it is Spot the Edit's job.
- Spot the Edit's dial sounds each note as you scrub.
- Unstack answers by picking the sound of the asked voice; the slab stack shows which voice.
- Bright / Shade stays major vs minor at every level; higher levels add inversions. Diminished/augmented live in Echo Moods.
- Bright / Shade: one chord per round with a draining clock; lives and multiplier give the streak feel.
- Gravity adds a soft home chord under the phrase at levels 1-5 to establish the key.
- Switchboard times your flips from the first note of each playback; you start playback.
- Rebuild levels 1-2 are rhythm only; level 3+ is rhythm pass then pitch pass, first note given.
- Crate Digger: one crate per genre plus a mixed crate; each round asks for the key, the bass, or the chord changes. Pieces are composed in the app.
- Crate key rounds ask you to find home, then name the key in the reveal (you are not asked to name it).
- Tune-Up page: Practice (meter visible, unscored) and Challenge (meter shuttered, scored).
- Gauntlet is built from your unlocked games: 12 rounds, 3 lives, at most 3 choice games and 1 memory board. Weekly run uses the same seed for everyone that week.
- Notation uses the graphite hardware body; VexFlow engraving restyled cream ink, amber playhead, violet cursor.
- Score Deck loop repeats the whole score. Cost: no single-bar loop yet.
- Added the Score Deck sandbox (#/notation/sandbox) with save/open of pieces.
- 30 notation exercises in four interaction types: dots, writing, tap a note, choose a symbol.
- Added two exercises beyond the plan: Which meter? (Unit 3) and Page vs sound (Unit 11).
- Open-ended writing (build a chord, inversions, come home, endings, compose) is checked by rules, not one right answer. Correct pieces save on the device.
- Units open when the previous unit has 3 finished lessons, sized to your learn mode.
- Audio starts inside your first tap; Safari is asked for a playback audio session so the ringer switch doesn't mute it.
- Browser smoke tests run locally against the preinstalled Chromium; CI runs unit tests only. Cost: UI regressions are only caught locally.

## Deferred
- JS bundle is 1.3MB (VexFlow). Lazy-load notation to speed the first visit.
- Notes probe updates on every render in notation lessons; move to an effect.
- Daily Mix review steps repeat the same round twice.
- If every sample fails to load (offline first visit), playback is silent with no message.
- Score Deck can't loop a single bar.
