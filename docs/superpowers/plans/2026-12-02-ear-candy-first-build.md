# Ear Candy First Build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an installable web app with 13 units of piano ear-training games, a mirrored Notation path on a hardware "Score Deck", a Tune-Up side path, and in-app dev notes that file GitHub issues.

**Architecture:** A pure TypeScript music core (`src/music`) feeds rule-based round generators. A raw Web Audio sampler (`src/audio`) plays Salamander piano layers. Every game is a `GameDef` (generator + judge + gadget component) run by one shared round runner. Curriculum data wires games and notation exercises into units and lessons. State lives in a persisted Zustand store.

**Tech Stack:** Vite 6, React 18, TypeScript 5 (strict), Zustand 5, VexFlow 4.2.x (notation engraving), Vitest + Testing Library, Playwright (smoke), vite-plugin-pwa, GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-02-ear-candy-design.md` (visual reference: `docs/brief/index.html`)

## Global Constraints

- Max ~3 words on any control. Feedback is light and sound. Text appears only in reviews and on the lesson map.
- Scored playback is always dry (no reverb), and no gadget or Piano Roll shows answer cues before submit.
- One key light from the upper left. Bodies have a lit top edge, an underside lip, a contact shadow plus a long soft shadow, and grain. Pads depress 2px. Body finishes: cream, graphite, amber. Violet `#7a5cf0` is Notation's ink only.
- Palette tokens: cream `#ece6d9`, graphite `#25292c`, screen `#0b0c0d`, red `#e5493a`, amber `#f2b632`, ground `#16302e`.
- Piano: Salamander Grand Piano V3 (CC-BY 3.0, Alexander Holm), credited in Settings → About.
- Hash routing only. `base: '/ear-candy/'`.
- Works at 360px wide in portrait. Piano Roll is landscape. Touch targets ≥ 44px.
- Progress stays on the device. No accounts.
- Dev-note issues go to `AMXTH/ear-candy` with the label `dev-note`.
- Scope excludes songwriting, reminders, guitar, other instruments, and licensed excerpts.

## Review Focus

1. **iOS/Android audio suspended** (first load, screen lock, tab switch, silent-mode resume). Expected: the next pad press resumes sound, with no dead taps. → Task 2 test `ensureRunning resumes a suspended context`. Every gadget routes play through `engine.ensureRunning()`.
2. **Samples still loading or slow network.** Expected: Play waits with a pulsing LED and then plays, never silence or an error. A layer that fails to load falls back to the nearest loaded layer. → Task 2 tests `play waits for ready` and `falls back to nearest loaded layer`.
3. **Replay spam / overlapping playback.** Expected: a new prompt playback cancels the previous one, with no pile-ups. → Task 2 test `play() stops the previous handle when exclusive`.
4. **Small or rotated screens.** Expected: every gadget fits 360×640 and 640×360 with no sideways scroll. → Task 23 Playwright `gadgets fit small screens`.
5. **Storage unavailable or corrupt** (private mode, an old schema). Expected: the app boots with defaults and nothing crashes. → Task 4 test `rehydrates defaults from corrupt storage`.

---

## File Structure

```
src/
  main.tsx, App.tsx, routes.ts            shell + hash router
  music/        pitch.ts interval.ts chord.ts scale.ts rhythm.ts contour.ts rng.ts progression.ts
  audio/        engine.ts sampler.ts reverb.ts layers.ts
  ui/hw/        hw.css Body.tsx Screen.tsx Pad.tsx Knob.tsx Fader.tsx Led.tsx Grille.tsx Wave.tsx Switch.tsx knobMath.ts
  ui/           Deck.tsx UnitMap.tsx LessonPlayer.tsx Settings.tsx PianoRoll.tsx FreePlay.tsx Gallery.tsx
  state/        store.ts adaptive.ts review.ts dailyMix.ts
  games/core/   types.ts runner.ts RoundRunner.tsx ReviewPanel.tsx
  games/<id>/   generate.ts judge.ts Gadget.tsx (one folder per game)
  games/registry.ts
  curriculum/   units.ts unlock.ts
  notation/     model.ts render.tsx DotsView.tsx ScoreDeck.tsx Keypad.tsx Transport.tsx exercises/*.ts registry.ts
  pieces/       styles.ts compose.ts         (genre piece generator)
  devnotes/     store.ts github.ts NotesTab.tsx
scripts/copy-samples.mjs
tests/ mirrors src/ ; e2e/smoke.spec.ts
```

---

### Task 1: Scaffold, deploy pipeline, PWA

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/routes.ts`, `scripts/copy-samples.mjs`, `.github/workflows/deploy.yml`, `public/icons/*`, `.gitignore`
- Test: `tests/routes.test.ts`

**Interfaces:**
- Produces: `parseRoute(hash: string): Route`, where `Route = {name:'deck'}|{name:'unit',unit:number}|{name:'lesson',lessonId:string}|{name:'play',game:string}|{name:'notation',exercise:string}|{name:'tune'}|{name:'settings'}|{name:'gallery'}`; `useRoute(): Route`; `go(route: Route): void`.
- Produces: samples at `public/samples/piano/<Note>v<L>.mp3`, where `#` is written as `s` (for example `Ds4v8.mp3`) and L ∈ {4, 8, 12, 16}. The release samples go to `public/samples/piano/rel/`.

- [ ] **Step 1:** Scaffold Vite React-TS. Add deps: `zustand`, `vexflow@4.2.5`. Add devDeps: `vitest`, `@testing-library/react`, `jsdom`, `@playwright/test`, `vite-plugin-pwa`, `@audio-samples/piano-mp3-velocity4`, `-velocity8`, `-velocity12`, `-velocity16`, `@audio-samples/piano-mp3-release`. Add `"prebuild"` and `"predev"` scripts that run `node scripts/copy-samples.mjs`. Gitignore `public/samples/`.
- [ ] **Step 2:** Write the failing test `parseRoute`: `'' → {name:'deck'}`, `'#/unit/3' → {name:'unit',unit:3}`, `'#/play/lift' → {name:'play',game:'lift'}`, `'#/nope' → {name:'deck'}`.
- [ ] **Step 3:** Run `npx vitest run tests/routes.test.ts`. Expected: FAIL.
- [ ] **Step 4:** Implement `routes.ts` and `copy-samples.mjs`, which copies each layer's `audio/*.mp3` with `#`→`s` and is idempotent.
- [ ] **Step 5:** Configure the PWA (name "Ear Candy", theme `#16302e`, display standalone, both orientations, cache samples with CacheFirst). The deploy workflow runs `npm ci && npm test && npm run build` and uploads `dist` to Pages.
- [ ] **Step 6:** Run `npx vitest run`, then `npm run build`. Expected: PASS, and `dist/samples/piano/C4v8.mp3` exists.
- [ ] **Step 7:** Commit `feat: scaffold app, sample pipeline, pages deploy`.

### Task 2: Music core

**Files:** Create `src/music/{pitch,interval,chord,scale,rhythm,contour,rng,progression}.ts`. Test `tests/music/*.test.ts`.

**Interfaces (Produces):**
- `pitch.ts`: `type Midi = number`, `noteName(m: Midi, prefer?: 'sharp'|'flat'): string` (60→`'C4'`), `parseNote(s: string): Midi`, `pc(m: Midi): number`, `freq(m: Midi, a4 = 440): number`, `letterOf(m, prefer): 'A'|'B'|'C'|'D'|'E'|'F'|'G'`
- `interval.ts`: `semis(a, b): number`, `intervalClass(a, b): 'same'|'step'|'skip'|'leap'|'octave'`, with same=0, step=1–2, skip=3–4, leap=5–11, octave=12 (absolute).
- `chord.ts`: `type Quality = 'maj'|'min'|'dim'|'aug'`, `buildChord(root: Midi, q: Quality, inversion: 0|1|2 = 0): Midi[]` (ascending), `rootOf(notes: Midi[]): Midi|null` (recognizes maj/min/dim triads in any inversion and returns the root nearest the bass)
- `scale.ts`: `type Mode = 'major'|'minor'`, `SCALE: Record<Mode, number[]>` (major `[0,2,4,5,7,9,11]`, natural minor `[0,2,3,5,7,8,10]`), `scaleNotes(tonic: Midi, mode: Mode, count: number): Midi[]`, `diatonicTriad(tonic, mode, degree: 1..7): {root: Midi, quality: Quality, notes: Midi[]}`
- `rhythm.ts`: `type Dur = 'w'|'h'|'q'|'8'|'16'`, `beats(d: Dur, dots = 0): number` (q=1), `type Hit = {start: number, len: number}` in beats, `toSeconds(beats, bpm)`
- `contour.ts`: `contourOf(ms: Midi[]): ('up'|'down'|'same')[]`, `shapeScore(drawn: {x: number, y: number}[], target: Midi[]): number` in 0..1. Resample the drawn path at the target's onset x-positions, then z-normalize both and score by 1 − normalized mean absolute difference, clamped.
- `rng.ts`: `createRng(seed: number): Rng` with `next(): number`, `int(lo, hi): number` (inclusive), `pick<T>(a: T[]): T`, `shuffle<T>(a: T[]): T[]`, `chance(p): boolean`. Use mulberry32.
- `progression.ts`: `type Prog = {tonic: Midi, mode: Mode, degrees: number[]}`, `voiceProgression(p: Prog, register: Midi): Midi[][]` (smooth voice leading, home chord root in the bass at the end)

- [ ] **Step 1: Write failing tests.** Key assertions:
  - `noteName(61, 'flat') === 'Db4'`, and `parseNote('F#3') === 54`
  - `intervalClass(60, 72) === 'octave'`
  - `buildChord(60, 'min', 1)` deep-equals `[63, 67, 72]`
  - `rootOf([64, 67, 72]) === 60`, and `rootOf([60, 61, 62]) === null`
  - `diatonicTriad(57, 'minor', 1).quality === 'min'`, and `diatonicTriad(60, 'major', 5).notes` deep-equals `[67, 71, 74]`
  - `beats('8', 1) === 0.75`
  - `createRng(1)` produces identical sequences on two instances
  - `shapeScore` of a perfect up-up-down path is > 0.9, and an inverted path scores < 0.3
  - `voiceProgression` final chord's lowest note has `pc === pc(tonic)`
- [ ] **Step 2:** Run `npx vitest run tests/music`. Expected: FAIL.
- [ ] **Step 3:** Implement the files above.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat: music theory core`.

### Task 3: Audio engine

**Files:** Create `src/audio/{engine,sampler,reverb,layers}.ts`. Test `tests/audio/*.test.ts` (with a fake `AudioContext` in `tests/audio/fakeCtx.ts`).

**Interfaces:**
- Consumes: `Midi`, `freq` from Task 2.
- Produces:
  - `layers.ts`: `SAMPLE_ROOTS: Midi[]` (A0…C8 every 3 semitones, matching the package notes), `nearestSample(m: Midi): Midi`, `layerFor(vel: number): 4|8|12|16` (thresholds <0.3→4, <0.55→8, <0.8→12, else 16), `fallbackLayer(want, loaded: Set<number>): number|null`
  - `engine.ts`: `type NoteEvent = {midi: Midi, time: number, dur: number, vel: number}` (time and dur in seconds from start), and `getEngine(): AudioEngine` with:
    - `ready: Promise<void>`: layer 8 is loaded. Layers 4, 12 and 16 and the release samples continue in the background.
    - `ensureRunning(): Promise<void>`
    - `play(events: NoteEvent[], opts?: {dry?: boolean, exclusive?: boolean, detuneCents?: number, onNote?: (i: number) => void}): PlaybackHandle`. `exclusive` defaults to true.
    - `sustain(midi: Midi, opts: {detuneCents: number, vel?: number}): {setDetune(c: number): void, stop(): void}`: loops the sustain portion and is used by Tune-Up. `setDetune` ramps `playbackRate` over 30ms.
    - `click(time: number, accent: boolean): void`: metronome tick, synthesized.
    - `setReverb(mix: number): void` (0..1), `stopAll(): void`
  - `PlaybackHandle = {done: Promise<void>, stop(): void}`
- Sampler: an `AudioBufferSourceNode` per note, `playbackRate = 2 ** ((midi - sampleRoot + cents/100) / 12)`, a gain envelope with a 120ms release, and the release sample triggered at note-off when loaded. Reverb is a `ConvolverNode` with a generated 2.8s stereo exponential-decay noise impulse on a send bus. `dry: true` bypasses the send. Output goes through a gentle high-pass at 60Hz and a +2dB high shelf at 2.5kHz for phone speakers.

- [ ] **Step 1: Write failing tests.**
  - `layerFor(0.9) === 16`, and `nearestSample(61) === 60`
  - `fallbackLayer(16, new Set([8])) === 8`
  - `ensureRunning resumes a suspended context` (fake ctx `state: 'suspended'` → `resume` called)
  - `play waits for ready` (no source started before the fake load resolves)
  - `play() stops the previous handle when exclusive`
  - `dry playback has no send connection`
- [ ] **Step 2:** Run `npx vitest run tests/audio`. Expected: FAIL.
- [ ] **Step 3:** Implement the files.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat: piano sampler engine with reverb send`.

### Task 4: State, adaptivity, review

**Files:** Create `src/state/{store,adaptive,review,dailyMix}.ts`. Test `tests/state/*.test.ts`.

**Interfaces (Produces):**
- `adaptive.ts`: `type Skill = {level: number, recent: boolean[]}` and `step(s: Skill, correct: boolean, maxLevel: number): Skill`. Keep a window of the last 10 answers. If ≥9 of the last 10 are correct, go up a level and clear the window. If there are at least 6 answers and ≤60% are correct, go down a level (min 1) and clear. This holds the learner near 80%.
- `review.ts`: `type ReviewItem = {key: string, game: string, level: number, seed: number, box: 0..4, due: number}`, `schedule(item, correct, now: number): ReviewItem`. Box intervals are `[0, 1, 3, 7, 14]` days. A wrong answer resets to box 0, due now.
- `dailyMix.ts`: `buildDailyMix(st: AppState, now: number, rng: Rng): MixStep[]`, where `MixStep = {game: string, level: number, rounds: number, seed?: number}`. Up to 3 due reviews, then 2 steps from the next unfinished lesson, then 1 `tune-up` step. Total rounds are ~20.
- `store.ts`: `useApp` (Zustand persist, key `ec.v1`, version 1). The state is `{learnMode: 'listen'|'write'|'both', skills: Record<string, Skill>, lessons: Record<string, {best: number, done: boolean}>, reviews: ReviewItem[], settings: {reverb: number, keyFinish: 'ivory'|'black'}, pieces: SavedPiece[], streak: {days: number, last: string}}`, with actions `recordAnswer(game, level, seed, correct)`, `completeLesson(id, score)`, `setSetting`, `savePiece`. Storage is wrapped in try/catch; on failure it uses memory.

- [ ] **Step 1: Write failing tests.**
  - 9 straight corrects raise the level by 1
  - 4 wrong of 6 lowers it, and never below 1
  - `schedule` moves box 2 → 3 with `due` = now + 7d
  - the daily mix ends with `tune-up`
  - `rehydrates defaults from corrupt storage` (set `localStorage['ec.v1'] = '{bad'` → the store boots with defaults)
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat: persisted state, adaptive levels, spaced review`.

### Task 5: Hardware UI kit + Gallery

**Files:** Create `src/ui/hw/*`, `src/ui/Gallery.tsx`. Test `tests/ui/knobMath.test.ts`, `tests/ui/hw.test.tsx`.

**Interfaces (Produces):**
- `<Body finish="cream"|"graphite"|"amber" className?>` with the lit edge, lip, two shadows and SVG-noise grain, all from `hw.css` (port the brief's `.dev`, `.scr`, `.pad`, `.knob`, `.led`, `.grille` and `.grain` rules)
- `<Screen>` with recessed glass and scanlines
- `<Pad tone="cream"|"grey"|"red"|"black" glow?: 'amber'|'red'|'white'|'good'|'bad' onPress>`: a pointer-down press with 2px travel, ≥44px, `aria-label` required
- `<Knob value min max onChange size detents?>`: vertical or circular drag plus keyboard arrows
- `<Fader value(-1..1) onChange vertical>`
- `<Led on color>`, `<Grille>`, `<Wave bars seed active?>`, `<Switch on onToggle>`
- `knobMath.ts`: `angleFor(v, min, max): number` (−135..135), `valueFromDrag(start, dyPx, range, sensitivityPx = 200): number` (clamped)
- `Gallery` at `#/gallery` shows every primitive in every finish. It's the visual check page for the owner.

- [ ] **Step 1:** Write failing tests: `angleFor(0, 0, 10) === -135`, and `valueFromDrag(5, -200, [0, 10]) === 10`; `Pad` fires `onPress` on pointerdown and has `aria-label`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Visual check. Run `npm run dev`, then a Playwright screenshot of `#/gallery` at 390×844. Compare against the brief's thumbnails for light direction, both shadows, grain and pad depth, and fix any mismatch.
- [ ] **Step 6:** Commit `feat: hardware UI kit`.

### Task 6: Game framework + round runner + review panel + Piano Roll

**Files:** Create `src/games/core/{types.ts,runner.ts,RoundRunner.tsx,ReviewPanel.tsx}`, `src/games/registry.ts`, `src/ui/PianoRoll.tsx`. Test `tests/games/runner.test.ts`.

**Interfaces (Produces):**
```ts
type Phase = 'demo'|'guided'|'scored'|'review'
interface Round<A> { id: string; seed: number; level: number; segments: NoteEvent[][]; answer: A; reveal: NoteEvent[]; meta?: Record<string, unknown> }
interface GadgetProps<A, R> { round: Round<A>; phase: Phase; play: (segment?: number) => void; submit: (r: R) => void; result?: Judgement; disabled: boolean }
interface Judgement { correct: boolean; score: number; detail?: string }   // detail ≤ 8 words, review only
interface GameDef<A = unknown, R = unknown> { id: string; body: 'cream'|'graphite'|'amber'; icon: string; maxLevel: number; generate(level: number, rng: Rng): Round<A>; judge(round: Round<A>, r: R): Judgement; Gadget: React.FC<GadgetProps<A, R>> }
```
- `registry.ts`: `GAMES: Record<string, GameDef>`, `registerGame(def)`
- `runner.ts`: `type RunState = {phase, index, total, lives: number|null, streak, multiplier, score, history: {round, judgement}[]}` and `runnerReducer(s, a)` with actions `start{total, lives?, guidedRounds}`, `judged{j}`, `next`, `finish`. Rules:
  - Guided rounds come first and aren't scored.
  - Each correct answer in a row increases the streak, and every 3 in a row raise the multiplier by 1, up to 4.
  - A wrong answer resets the multiplier and costs a life if lives are on.
  - At 0 lives, the phase becomes `review`.
- `RoundRunner` props: `{steps: MixStep[] | {game, level, rounds, guided?}[], onDone(score: number)}`. It renders the gadget inside its `Body`, a top strip (score, ×multiplier, LED lives, replay), and after each scored answer a ~1.2s light/sound feedback. The demo plays one auto-answered round with a ghost-finger animation. It calls `useApp.recordAnswer` and `step()`.
- `ReviewPanel`: misses replay as "yours vs answer" with pads, and the optional `PianoRoll` reveal of `round.reveal`.
- `PianoRoll`: `{events: NoteEvent[], finish: 'ivory'|'black', open, onClose}`. It's a landscape drawer over 2–4 octaves that fit the events, lighting keys in sync with `engine.play(..., {onNote})`. It's available from FreePlay and review only.

- [ ] **Step 1:** Write failing tests:
  - 3 corrects → multiplier 2
  - a wrong answer with `lives: 3` → `lives === 2`, multiplier 1
  - guided rounds don't change the score
  - 3 wrongs with 3 lives → phase `review`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: game framework, runner, review, piano roll`.

### Task 7: Shell: Deck, Unit map, Lesson player, Settings, Free play, Curriculum data

**Files:** Create `src/ui/{Deck,UnitMap,LessonPlayer,Settings,FreePlay}.tsx`, `src/curriculum/{units,unlock}.ts`. Test `tests/curriculum/*.test.ts`.

**Interfaces (Produces):**
- `units.ts`: `type Step = {kind: 'game', game: string, level: [number, number], rounds: number, guided?: number} | {kind: 'notation', exercise: string, level: number, count: number}`, `type Lesson = {id: string, title: string, track: 'listen'|'write', steps: Step[]}`, `type Unit = {n: number, title: string, lessons: Lesson[]}`, `UNITS: Unit[]`. Game tasks append their own lessons. Every unit has 4–6 listen lessons, and the notation tasks add 3–5 write lessons per unit.
- `unlock.ts`: `isUnlocked(lessonId, st: AppState): boolean`. The first lesson of a track is open. Every later lesson needs the previous one in the same track `done` with best ≥ 0.7. A unit opens when the prior unit has 3 or more lessons done. `learnMode` filters tracks: `both` interleaves listen then write.
- Deck: the brief's home device. The big red pad starts the Daily Mix, the pen pad opens Notation (hidden if `learnMode === 'listen'`), the dial pad opens Tune-Up, LED dots show the streak, and the screen shows the current unit's title and a waveform. Small icon access to the unit map, free play, settings and the notes tab.
- Settings: learn mode, a reverb knob, key finish, credits (Salamander CC-BY), and the dev-notes token.

- [ ] **Step 1:** Write failing tests:
  - lesson 1 of each track unlocked on a fresh state
  - lesson 2 locked until lesson 1 has `best ≥ 0.7`
  - every `Step.game` in `UNITS` exists in `GAMES` (registry completeness test, run after all game tasks; mark it `.todo` until Task 20)
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Start with Unit 1–13 titles and empty lesson arrays.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: deck, unit map, lessons, settings`.

---

### Game tasks (8–20): common pattern

Each game task:
- creates `src/games/<id>/{generate.ts, judge.ts, Gadget.tsx}` and `tests/games/<id>.test.ts`
- calls `registerGame` in `src/games/index.ts`
- appends its lessons to `UNITS`

Each one follows these steps:

1. Write failing generator and judge tests with the assertions listed.
2. Run `npx vitest run tests/games/<id>.test.ts` and confirm it fails.
3. Implement the generator and judge.
4. Run again and confirm it passes.
5. Build the gadget to match the brief thumbnail. No answer cues are allowed in `scored` phase before `result`.
6. Take a Playwright screenshot at 390×844 of `#/play/<id>` and compare it with the brief thumbnail.
7. Append the lessons and commit `feat(game): <id>`.

Every generator must be deterministic for `(level, seed)` and produce rounds within the piano range of 33–96.

### Task 8: Unit 1: `lift`, `echo-match`
- **`lift`:** `Round<'up'|'down'|'same'>`, levels 1–8, gap semitones by level `[12, 9, 7, 5, 4, 3, 2, 1]`, 25% `same`. From level 5, the two notes can sit in different registers within the gap rule.
  - Gadget: a graphite body. The first note appears as a bar, and the second plays while the fader is flicked up, down or held at center.
  - Tests: level 1 non-same gaps are always 12; seeded determinism; `judge` correct for a matching direction.
- **`echo-match`:** an `R` of pair picks. The board has 6, 8 or 12 pads by level. Pair kinds are added by `meta.kind`: `'pitch'` (U1), `'shape'` (U2), `'quality'` (U7), `'rhythm'` (U3). The game ends when all pairs are found. Score is `pairs / (flips/2)`.
  - Tests: every pad has exactly one twin, and twins within the same kind are distinct from the other pairs at the level's minimum gap.
- **Lessons:** U1 has 5 listen lessons: Lift wide, Same/different (Lift with 50% same), Lift close, Echo Match, and The Mix (Lift plus Echo).

### Task 9: Unit 2: `contour`, `find-twin`
- **`contour`:** 3 notes at levels 1–3, 4 notes at 4–6 and 5 notes at 7–8. Turns and repeats come in at level 3. The answer is a `Midi[]`. `R` is the drawn point list and the judge uses `shapeScore ≥ 0.75`.
  - Gadget: a cream body with a black screen. You draw with your finger, then the ghost path is shown at review.
- **`find-twin`:** the same contour started on a different note, with 3 candidates, played by pads.
  - Tests: candidates have distinct contours, and the answer's contour equals the prompt's while its start differs.
- **Lessons:** U2 has 4.

### Task 10: Unit 3: `tap-tape`, `rhythm-gaps`, `pendulum`
- **`tap-tape`:** a single pitch, 3–8 hits, bpm 70–100. `R` is tap times in ms.
  - Judge: align taps to hits with greedy nearest matching. Each hit is good within ±90ms and okay within ±150ms. A wrong count is never correct. Score is the weighted mean.
  - Tests: a perfect tap list scores 1, an extra tap is not correct, and tolerance edges hold at 90 and 150ms.
- **`rhythm-gaps`:** choose from 3 timing strips. This is the sparse multiple-choice game.
- **`pendulum`:** the meter is 2, 3 or 4, plus 6/8 at level 6+, with the accent on the downbeat. The velocity contrast shrinks by level: 0.9/0.5 → 0.7/0.55. `R` is the selected lamp.
  - Gadget: a swinging arm and 3–4 lamps.
- **Lessons:** U3 has 6.

### Task 11: Unit 4: `ladder`, `fill-gap`, `interval-pairs`
- **`ladder`:** the answer is `intervalClass` and signed steps on a diatonic ladder of 8 rungs. Rung labels show letter names from level 5.
- **`fill-gap`:** a 4–6 note diatonic pattern with one missing. 3–4 playable pad choices.
- **`interval-pairs`:** Echo Match variant matching intervals. It uses `'interval'` as an `echo-match` meta kind, so it's registered as a config of `echo-match` rather than a new gadget.
- Tests: ladder answers stay within the 8 rungs; fill-gap choices include the answer exactly once.
- **Lessons:** U4 has 5.

### Task 12: Unit 5: `spot-edit`, `nudge`
- **`spot-edit`:** a 4–8 note phrase. One note moves ±1 semitone at levels 1–4, and from level 5 either pitch or duration changes. The answer is the index.
  - Gadget: an amber body. The dial scrubs the playhead over the note slots, and the red pad submits.
- **`nudge`:** a phrase with one wrong note. Nudge it up or down until it matches, judged on the final pitch.
- Tests: exactly one index differs between the original and the edited phrase.
- **Lessons:** U5 has 4.

### Task 13: Unit 6: `unstack`, `complete-chord`
- **`unstack`:** a 2-note chord at levels 1–3, then 3 notes. Asks for top, bottom or middle via an icon.
- **`complete-chord`:** 2 of 3 triad tones sound, then choose the pad that completes it.
- **Lessons:** U6 has 4.

### Task 14: Unit 7: `bright-shade`, `flip`
- **`bright-shade`:** chords stream against a 6–3s clock, from root position in the middle register to any root, register and inversion. `R` is `'maj'|'min'`. It uses `lives: 3`.
- **`flip`:** C major then C minor, at a random root later. "Which voice moved?" pads (top, mid, bottom) with the answer as the third.
- Tests: maj/min only before level 7, and the answer matches `buildChord` quality.
- **Lessons:** U7 has 5, ending with single-chord identification.

### Task 15: Unit 8: `anchor`
- A triad plays. Orbiting pads replay each tone, and the anchor is dropped on the root. Levels 1–3 use root position, then 1st inversion, then 2nd.
- Tests: `round.answer === rootOf(notes)`.
- **Lessons:** U8 has 4.

### Task 16: Unit 9: `gravity`, `scale-lanes`
- **`gravity`:** a phrase in a key ends on a non-tonic note, then choose the landing note from 3–5 slots. Major keys first, minor from level 4, with relative pairs at level 7.
- **`scale-lanes`:** major vs minor from one start, choosing the lane.
- Tests: the answer's `pc === pc(tonic)`.
- **Lessons:** U9 has 5.

### Task 17: Unit 10: `switchboard`, `settled`
- **`switchboard`:** `voiceProgression` under a generated diatonic melody, 4–8 bars. `R` is the flip times. The judge counts a flip within ±250ms of a change as a hit, and the score is F1.
- **`settled`:** an ending on I vs V or IV.
- **Lessons:** U10 has 4.

### Task 18: Unit 11: `rebuild`
- An 8-step pad sequencer, with 5 pitch rows at levels 1–4 and 8 rows later. Pass 1 is rhythm (one row), pass 2 is pitch. A/B play your version against the original. `spot-edit` is reused as a boss round.
- Judge: the step grid is equal, and partial credit is the per-step match ratio.
- **Lessons:** U11 has 4.

### Task 19: Unit 12: genre pieces + `crate-digger`
- **Files:** also create `src/pieces/{styles,compose}.ts`.
- `styles.ts`: `STYLES: Record<'ballad'|'blues'|'gospel'|'pop'|'jazz'|'classical'|'lofi', StyleDef>`. Each style has `bpm`, swing (0 or 0.66), progression pool, comping pattern (block, broken or stride), voicing (triads, or 7ths for jazz/lofi/gospel) and melody rhythm cells.
- `compose.ts`: `composePiece(style, key, mode, bars: 8|16, rng): Piece`, where `Piece = {events: NoteEvent[], bass: Midi[] (per beat), changes: number[] (sec), key: {tonic, mode}}`.
- **`crate-digger`** modes by `meta.task`:
  - `'bass'`: pick the bass line shape out of 3
  - `'changes'`: Switchboard on the piece
  - `'key'`: tonearm onto the home note from a reference pitch
- Tests: `composePiece` is deterministic; the last chord root has `pc === tonic`; blues swing offsets apply.
- **Lessons:** U12 has 6, one crate each, with the 7th crate unlocking at the end.

### Task 20: Unit 13 `gauntlet` + Tune-Up
- **`gauntlet`:** a `MixStep[]` of 12 random unlocked games at the current skill level with `lives: 3`. The weekly run uses seed `isoWeek * 7919`.
- **Tune-Up** (route `#/tune`, also as `tune-up` in the GAMES registry):
  - A reference `engine.play` and a detuned `engine.sustain`. Start offsets by level are ±`[100, 60, 40, 25, 15, 8]` cents.
  - The Knob covers ±120 cents. Guided mode shows the note name and a low/high/in-tune meter. In-tune means |c| ≤ 3.
  - In challenge mode the meter is shuttered until submit, then reveals the cents off and an A/B.
  - Score is `max(0, 1 - |c|/30)` and the answer counts as correct when |c| ≤ 5.
- Tests: the score is 1 at 0c and 0 at 30c, and the weekly seed is stable within a week.
- **Lessons:** U13 has 4. Un-`todo` the registry completeness test from Task 7.

---

### Task 21: Notation core: model, rendering, Score Deck, Keypad, Transport

**Files:** Create `src/notation/{model.ts, render.tsx, DotsView.tsx, ScoreDeck.tsx, Keypad.tsx, Transport.tsx}`. Test `tests/notation/model.test.ts`, `tests/notation/keypad.test.ts`.

**Interfaces (Produces):**
```ts
type NItem = { pitches: Midi[]; spell?: ('sharp'|'flat'|'natural')[]; dur: Dur; dots: 0|1; tie?: boolean; staff: 'treble'|'bass' }   // pitches [] = rest
type Score = { clef: 'dots'|'treble'|'bass'|'grand'; keyFifths: number; meter: [number, number]; items: NItem[]; bpm: number }
```
- `toEvents(s: Score): NoteEvent[]`: ties merge, and the key signature is applied.
- `measures(s): NItem[][]`
- `diff(a: Score, b: Score): {index: number, kind: 'pitch'|'dur'|'missing'|'extra'}[]`
- `fillsMeter(s): boolean`
- `type KeyId = 'w'|'h'|'q'|'8'|'16'|'dot'|'rest'|'tie'|'sharp'|'flat'|'natural'|'octUp'|'octDown'|'A'..'G'|'left'|'right'|'del'|'undo'|'chord'`
- `applyKey(state: EditorState, k: KeyId): EditorState`, where `EditorState = {score, cursor, octave, pendingDur, history: Score[]}`
- `KEYS_BY_UNIT: Record<number, KeyId[]>`. Durations appear in U3, letters in U4, accidentals in U5, `chord` in U6.
- `<ScoreDeck score editable target? keys onChange>`: a graphite body with a wide `Screen`. The staff is rendered with VexFlow into SVG and restyled with cream noteheads and lines and a violet cursor and selection. `clef: 'dots'` uses `DotsView`, with glowing dots and no staff (U1). There's a mini piano strip for entry by sound, and the `Keypad` uses rubber `Pad`s with symbol glyphs only.
- `<Transport score onPlayhead>` controls play/stop, loop (a selection range), a tempo Knob (40–160), a metronome `Switch` using `engine.click` and a 1-bar count-in. The playhead highlights the sounding item. There's also an A/B button when a `target` exists.

- [ ] **Step 1:** Write failing tests:
  - `toEvents` of two tied quarters at 60bpm gives one event with `dur ≈ 2`
  - `diff` flags index 2 when one pitch differs
  - `applyKey` sequence `['q', 'C', 'E', 'undo']` gives 1 item
  - `'sharp'` on C4 gives 61
  - `fillsMeter` is false for 3 quarters in 4/4
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Take a screenshot of `#/notation/sandbox` at 390×844 and 844×390, and check its hardware styling against the Listening gadgets.
- [ ] **Step 6:** Commit `feat(notation): model, score deck, keypad, transport`.

### Task 22: Notation exercises for Units 1–13

**Files:** Create `src/notation/exercises/*.ts`, `src/notation/registry.ts`. Test `tests/notation/exercises.test.ts`.

**Interfaces:**
- `ExerciseDef = {id, unit, generate(level, rng): {prompt: Score|null, target: Score, given: Score, keys: KeyId[]}, check(user: Score, target: Score): Judgement}`
- `NOTATION: Record<string, ExerciseDef>`

The `check` default is `diff(...).length === 0`, with score `1 - errors/len`.

| Unit | Exercises (ids) |
|---|---|
| 1 | `dots-height` (place 2nd dot higher, lower or level), `dots-play` |
| 2 | `place-three`, `follow-along` (highlight as it plays; tap when the lit note sounds), `fix-one` |
| 3 | `rhythm-write` (q and 8 pairs → h, w, rests; barlines; 2/4, 3/4, 4/4) |
| 4 | `name-notes`, `staff-to-keys`, `write-from-first` (treble and bass) |
| 5 | `accidentals`, `enharmonic` (C♯ vs D♭ spelled in context) |
| 6 | `stack-two`, `stack-three`, `inspect-stack` |
| 7 | `build-major`, `lower-third`, `repair-chord` |
| 8 | `inversions`, `mark-root-bass`, `grand-staff-split` |
| 9 | `home-melody`, `key-signature`, `transpose` |
| 10 | `add-bass`, `two-endings` (one settles, one is open) |
| 11 | `transcribe-passes` (rhythm, then pitch, then compare) |
| 12 | `follow-excerpt`, `fill-measure`, `marks` (ties, dynamics and articulation heard A/B) |
| 13 | `transcribe-final`, `compose` (4–8 bars, melody plus simple accompaniment, check = `fillsMeter` and ends on tonic, save to `useApp.pieces`) |

- [ ] **Step 1:** Write failing tests: every exercise generates a deterministic `target` that `fillsMeter`; each target passes its own `check` with score 1; `compose` rejects a piece not ending on the tonic; `enharmonic` accepts only the contextually correct spelling.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement and append 3–5 `write` lessons per unit to `UNITS`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(notation): unit 1-13 exercises`.

### Task 23: Dev notes, smoke tests, deploy

**Files:** Create `src/devnotes/{store,github,NotesTab}.ts(x)`, `e2e/smoke.spec.ts`, `playwright.config.ts`. Test `tests/devnotes/github.test.ts`.

**Interfaces:**
- `store.ts`: `Note = {id, text, tag: 'bug'|'idea'|'question', at: number, context: {route, unit?, lesson?, game?, level?, seed?, phase?, ua, viewport}, sent?: {issue: number}}` and `useNotes` (persisted, key `ec.notes.v1`)
- `github.ts`: `sendNote(note, token, fetchImpl = fetch): Promise<{issue: number}>`. It POSTs to `https://api.github.com/repos/AMXTH/ear-candy/issues` with title = the first 60 chars, labels `['dev-note', tag]`, and a body with the text plus a fenced JSON context. `sendQueued(token)` sends unsent notes in order and stops at the first failure.
- `NotesTab`: a pencil tab on the right edge of every screen. It slides out a note card with tag pads, Save, Send and Copy all. The current game context comes from the runner via a small `useContextProbe()` store.

- [ ] **Step 1:** Write failing tests: `sendNote` posts the correct URL, labels and auth header; a 401 rejects and leaves the note unsent; `sendQueued` stops at the first failure.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Write `e2e/smoke.spec.ts`:
  - for each id in `GAMES` and `NOTATION`, open its route, press the first replay or play control, and assert no page errors
  - `gadgets fit small screens`: at 360×640 and 640×360, `scrollWidth <= innerWidth`
- [ ] **Step 6:** Run `npx playwright test --trace off`. Expected: all pass.
- [ ] **Step 7:** Commit, push to `main`, and confirm the Pages workflow deploys. Ask the owner to switch Pages' source to GitHub Actions if it isn't already.
