# Instruments beyond piano

Each instrument is one `InstrumentProfile` (`assets/engine/profiles.ts`). The engine code doesn't change. Pick the behaviour, point it at a folder of samples, and set the few numbers below.

## Profiles by family

| Family | Behaviour | Starting settings | Why |
|---|---|---|---|
| Piano | `decay` | `PIANO` export: 4 velocity layers, release 0.12, key-release noise at 6% | Already tuned |
| Acoustic / nylon / electric guitar | `decay` | release 0.08, range [40, 88], maxSeconds 6 | Plucked strings stop quickly when muted; the top fret is around E6 |
| Electric bass | `decay` | release 0.06, range [28, 67], gain 1.2 | Folding keeps a melody written for piano in the bass's own register. Add `transpose: -12` for parts written an octave up, as bass parts usually are |
| Electric keys (Rhodes, Wurli) | `decay` | release 0.2, maxSeconds 8 | Tines ring long; trimming saves memory |
| Strings (violin, cello, ensemble) | `sustain` | release 0.3, loop [0.3, 0.85] | Bowed notes hold. The loop covers the steady middle, never the attack |
| Horns / winds (trumpet, horn, trombone, sax) | `sustain` | release 0.15, loop [0.35, 0.8] | Breath ends quickly; vibrato makes loop seams less audible |
| Organ | `sustain` | release 0.05, loop [0.2, 0.9] | Steady tone: loops cleanly, and stops almost instantly |
| Drums / percussion | `oneshot` (`drumKit`) | GM keys, `chokes: [[42, 44, 46]]`, 2+ files per key for round robin | Hits ring out whatever the note length. A closed hi-hat cuts off an open one. Alternating recordings stop the "machine gun" sound of one sample repeated |

Mixing several: set each profile's `gain` so a C4 on each sits at about the same loudness as the piano. Check by ear on a phone speaker; this is the step tests can't do.

## Free sources (npm-hosted where possible)

Licences checked December 2026. Re-check before shipping, and credit recordings in the app's About screen.

- **Piano.** `@audio-samples/piano-mp3-velocity{1..16}` and `-release`: Salamander Grand V3, CC BY 3.0, so credit Alexander Holm.
- **Orchestral, guitar and bass.** `tonejs-instrument-<name>-mp3`, from nbrosowsky's tonejs-instruments. The npm packages are MIT; the source recordings are public domain or CC0. There is one velocity layer, with files named like `As3.mp3` at the package root, which `profileFromFiles` reads directly.
  - Names: `guitar-acoustic`, `guitar-electric`, `guitar-nylon`, `bass-electric`, `contrabass`, `cello`, `violin`, `harp`, `trumpet`, `french-horn`, `trombone`, `tuba`, `saxophone`, `clarinet`, `flute`, `bassoon`, `organ`, `harmonium`, `xylophone`.
  - Sizes run about 2–5 MB each.
  - List the files at build time: `readdirSync` or `import.meta.glob`, or a JSON manifest the copy script writes.
- **Drum machines.** `@fluid-music/tr-808` (ISC) and `@fluid-music/tr-909` hold WAV folders. The 808 kit is about 13 MB of WAV, so convert the hits you use to mp3 or ogg at build time:
  ```bash
  ffmpeg -i in.wav -b:a 160k out.mp3
  ```
  That brings a kit to under 1 MB. Map files to GM keys in `drumKit`.
- **Electric keys and acoustic drum kits.** No ready per-note npm package. Render notes from a SoundFont at build time:
  - MuseScore General is MIT and ships as SF3 in `@jean-is/sounds`.
  - Run `fluidsynth -F out.wav font.sf2 note.mid` for every minor third and each velocity layer you want, then encode to mp3.
  - Keep the render script in the repo so the samples can be rebuilt.
- Avoid scraping sample sites, "free for personal use" packs, and anything without a stated licence.

## Phone memory budget

Decoded audio is uncompressed: about 10 MB per minute of stereo 44.1 kHz. A 5 MB mp3 set can decode to 50 MB or more.

- **Load the default instrument at start, others on first use.** `engine.load(id)` early, for example when a screen that needs the instrument opens, hides the wait.
- **Trim long tails with `maxSeconds`.** Piano bass notes run 20 s or more and nobody hears the last 15.
- **`engine.unload(id)` when leaving a mode** that used an instrument (the default stays resident).
- **Keep decoded audio under about 150 MB** on phones; iOS Safari kills tabs well before desktop limits.
- **Service worker.** Cache each instrument folder with CacheFirst. Precache only the default instrument.

## Tests to add per instrument

- File names parse to the expected roots: count and lowest/highest.
- The range folds the extreme notes your app can produce.
- Sustain instruments loop on a long note and don't on a short one.
- Drum keys used by the app all have a sample.
- Chokes cut off what they should.
