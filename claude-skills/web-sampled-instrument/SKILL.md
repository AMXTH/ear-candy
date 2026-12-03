---
name: web-sampled-instrument
description: Ship a professional-sounding sampled instrument (piano first, any multi-sample instrument later) in a web app or PWA with the Web Audio API - free multi-velocity samples from npm, a sampler with velocity layers and graceful fallbacks, quiet key-release noise that stops with playback, exclusive playback so prompts never pile up, a reverb send kept dry when accuracy matters, and the iPhone/Android fixes that make sound actually start (gesture unlock, playback audio session). Use this whenever an app needs to play real instrument notes, chords or melodies in the browser - music teaching apps, ear training, games with musical feedback, metronomes with sampled clicks, piano keyboards, practice tools - even if the user only says "add piano sounds", "it should sound like a real piano", "no sound on my iPhone", "notes overlap" or "there's a weird thump". Not for streaming recorded tracks, speech, or synthesizer design.
---

# Web sampled instrument

Real instrument sound in the browser comes down to a few decisions, each learned from a bug a person heard. Start from the bundled engine (`assets/engine/`) rather than writing one from scratch; it already carries every fix below, with tests.

## 1. Samples: free, licensed, from npm

Use the **Salamander Grand Piano V3** (Alexander Holm, CC-BY 3.0), packaged as MP3 per velocity layer on npm: `@audio-samples/piano-mp3-velocity1` … `-velocity16`, plus `@audio-samples/piano-mp3-release`. npm is reachable where many sample hosts are blocked, versions are pinned, and the build stays reproducible.

- Each layer is ~5.4 MB: 30 notes, A0 to C8, every minor third (A, C, D♯, F♯), files like `D#4v8.mp3`.
- Ship 4 layers (4, 8, 12, 16) for dynamics: about 22 MB. Load layer 8 first (the app is playable as soon as it lands) and the rest in the background.
- Copy them into the public folder at build time with `assets/copy-samples.mjs` (renames `#` to `s` so URLs need no escaping); gitignore the copied folder and add the packages as devDependencies.
- Cache them in the service worker with CacheFirst so the second visit is instant and offline.
- Credit the recording in the app (Settings → About): "Salamander Grand Piano V3 by Alexander Holm, CC BY 3.0".

## 2. The sampler

Raw Web Audio is enough; a library is optional. One `AudioBufferSourceNode` per note, `playbackRate = 2^((midi − sampleRoot + cents/100) / 12)`, nearest sample root, a gain envelope with a ~120 ms release.

- **Velocity → layer**: <0.3 → 4, <0.55 → 8, <0.8 → 12, else 16. If a layer failed to load, fall back to the nearest loaded layer, then to the nearest root that has any layer. Never play silence because one file 404'd.
- **`ready`** resolves when the first layer is decoded; **`play` waits for it**, so an early tap plays late rather than not at all.
- **Live detune** (tuning games) works because `playbackRate` is an AudioParam: ramp it over ~30 ms. For a held note, re-strike every ~3 s with a crossfade rather than looping a decaying sample (loops click and sound synthetic).

## 3. Playback that behaves

- **Exclusive by default.** Starting a new prompt stops the previous one (ramp to zero in ~50 ms). A replay button tapped five times must not stack five melodies. Non-exclusive only for feedback chimes over a prompt.
- **Stop must cancel everything that playback scheduled**, including key-release samples scheduled for future note-offs. Otherwise, after a stop, ghost "thumps" from the old melody keep firing under the new one.
- **Release samples quiet**: about 6% of the note's level. Louder, they read as a sustain pedal or damper noise, very noticeable on headphones.
- **Answering stops the sound.** In quiz-style apps, when the learner answers, stop the prompt immediately, then play feedback.
- **Choices sound only on tap.** At the start of a round play just the question; each answer choice plays when tapped. Auto-playing every choice is noise.
- **`onNote(i)` callbacks** (timers aligned to the scheduled start) let the UI light keys or LEDs as notes sound.

## 4. Mobile: making sound start at all

- **Create and resume the AudioContext inside the first user gesture**: a capture-phase listener on `pointerdown`, `touchend` and `keydown` that calls `engine.ensureRunning()`. A context first created inside a timer (an autoplay after navigation) starts suspended on iOS, so the first round is silent. `assets/engine/unlock.ts`.
- **Set `navigator.audioSession.type = 'playback'`** where supported (Safari 17+), or the iPhone ringer switch silently mutes Web Audio.
- **Resume on `visibilitychange`** back to visible: phones suspend audio in the background.
- **Every play path calls `ensureRunning()`**, so there are no dead taps after a lock screen.

## 5. Tone and space

- Output chain: master gain → high-pass 60 Hz → high shelf +2 dB at 2.5 kHz → gentle compressor → destination. Clear on phone speakers, no clipping on chords.
- Reverb is a **send** (generated stereo exponential-decay impulse, ~2.8 s) with a dry/wet knob, **off by default**, and **forced dry whenever accuracy matters** (scored rounds, tuning).
- Feedback cues as soft piano notes (a quiet rising pair for correct, one low note for wrong) keep the app in one sonic world.

## 6. Testing without speakers

You can't hear from a test runner, so test the engine against a fake AudioContext (`assets/tests/fakeCtx.ts`) that records starts, stops and connections: ready gating, exclusive stop, release samples stopped, dry path skips the reverb, fallbacks, detune math, resume of a suspended context. Then say plainly to the person that sound itself was not listened to, and ask them to check on a real phone with and without headphones.

## Adapting the bundled engine

`assets/engine/engine.ts` exports `createEngine(deps)` (testable) and `getEngine()` (the app singleton). Set `baseUrl` to where the samples are served, keep `layers.ts`'s note list in sync with the sample package, and wire `installAudioUnlock(window, () => getEngine().ensureRunning())` at startup. For another instrument, swap the sample roots and layer names; the rest holds.
