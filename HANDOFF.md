# Handoff: Ear Candy and its Claude skills

Read this first when continuing in a fresh session. Last updated 2026-12-03 (round 4).

## Opening message for a new session

> Continue the Ear Candy project. Read HANDOFF.md at the repo root first, then check GitHub issues labelled `dev-note`, `revise` and `rating` on AMXTH/ear-candy. Load the plugin-authoring skill and install the two mods from `claude-skills/skill-scout` and `claude-skills/session-gauge` into this session's mods folder.

## The project

- **Ear Candy** is a listening-first ear-training PWA for complete beginners. It uses tactile "gadget" games rather than quizzes, with as few words as possible.
- **Repo and site:**
  - Repo: AMXTH/ear-candy (public, default branch `main`).
  - Live: https://amxth.github.io/ear-candy/, deployed by GitHub Actions on every push to `main`. `dev-notes/**` is ignored.
- **Stack:**
  - Vite 6, React 18, TypeScript, Zustand (persisted), hash routing, vite-plugin-pwa.
  - Tests use Vitest + jsdom, with a Playwright smoke test (`e2e/`).
  - In the cloud container, run Playwright with `PW_CHROMIUM=/opt/pw-browsers/chromium`.
- **Contents:**
  - 13 Listening units: 34 games on one `GameDef` pattern (generate / judge / Gadget), run by `RoundRunner`.
  - Optional Notation path: 30 exercises with VexFlow, the same hardware look, a keypad and a transport.
  - A Tuning game and an on-demand Piano Roll.
- **Sound:** Salamander Grand piano samples from npm (`@audio-samples/piano-mp3-velocity4/8/12/16` + `-release`), played by `src/audio/engine.ts`. Reverb knob, iOS unlock in `src/audio/unlock.ts`.
- **Dev tools** (side tab in the app):
  - Notes go to GitHub issues, with screenshots and markup.
  - Review cards (`src/devnotes/reviews.json`, keyed `issue:round`): the owner nails or revises each one.
  - Ratings per gadget.
- **History:** branches `first-build`, `round-2` and `round-3` are merged history. Rounds 2 to 4 of dev notes are implemented and deployed. Round 4 (#1, #15, #21–#25): audio-clock note lights, table/knob tweak from the owner's reference photos, drag-to-move notes, staff clears per challenge, notation intro games (`line-or-space`, `staff-steps`, `how-long`, `beats-in-bar`) with placement moved to unit 4.
- **Notation lesson ids** are kept with their content when moved (e.g. `u2-w1` now lives in unit 4), so progress follows the lesson.

## How the owner works (preferences and corrections)

- **Lives in the app for days and leaves dev notes as GitHub issues.** Each session starts by reading them; each fix gets an entry in `reviews.json`. Never close issues yourself: the owner nails them in the Review tab.
- **Look matters most:** lighting, shading, shadows and textures. Hardware gadgets with glossy black pads on graphite bodies, on a charcoal and milk textured table.
- **Games, not question lists.** Use as few words in the UI as possible.
- **Round structure:**
  - A choice game plays only the question at the start of a round; each choice sounds when tapped.
  - Answering stops the prompt sound.
- **Piano Roll** stays out of the games; it opens on demand.
- **Saved for later builds:** songwriting mode reminders and a guitar mode.
- **Explanations:** plain language, with screenshots of new screens. Show skill drafts before installing them.
- **Commits** end with the Co-Authored-By and Claude-Session lines. No model names in commits.

## Claude skills and mods (`claude-skills/`)

Skills (packaged in `claude-skills/dist/*.skill`; upload in claude.ai → Settings → Capabilities → Skills):

- `tactile-gadget-ui`: the gadget look and interaction style.
- `app-dev-harness`: in-app Dev tools plus the notes → fix → review loop.
- `phone-screenshot-review`: Playwright shots at phone sizes, stitched into a contact sheet (`scripts/shoot.cjs`).
- `web-sampled-instrument`: the Web Audio sampler. As of this session it covers piano, guitar, bass, electric keys, strings, horns and drums as profiles, with 32 tests in `assets/tests`. `references/instruments.md` lists free sources and settings. Packaged 2026-12-03.

Eval results (`skill-evals/`, skill vs no skill):

| Skill | With skill | Without |
|---|---|---|
| app-dev-harness | 100% | 41% |
| phone-screenshot-review | 100% | 72% |
| tactile-gadget-ui | 94% | 80% |

Iteration 2 waits on the owner's feedback.

Mods (source only; the container's mods folder disappears with the session):

- **`skill-scout`:** a side pane of flagged skill and mod ideas, with Build / Discuss / Done / Later / Delete. Its `flag_candidate` tool lets Claude flag ideas. Ideas already built are marked Done.
- **`session-gauge`:**
  - A side pane showing conversation fill, the estimated compute cost of the session and of the last turn, plan limits, and a link to claude.ai usage.
  - A heads-up at 45% context or after 1 compaction. At 70% or after 2 it shows a band above the prompt with "Write handoff", and Claude recommends a fresh session.
  - `/handoff` writes this file.

To install a mod in a new cloud session, load the plugin-authoring skill and copy the folder to `/root/.claude/dev-mods/<session id>/<mod>/`, then turn mods on when asked. Run `claude plugin test <folder>` to check it.

## Open items, in priority order

1. **New dev notes:** check GitHub for any the owner sent since round 3.
2. **Screenshot uploads work** (token fixed in round 4). Pictures land in `dev-notes/` and show in the issue; read them with `gh api repos/AMXTH/ear-candy/contents/dev-notes/<file> --jq .content | base64 -d`.
3. **Ear Candy is still piano-only.** Adopt the multi-instrument engine from the skill when guitar mode or other instruments come up.
4. **Skill improvements flagged in Skill Scout:**
   - "Press vs release in scroll areas" (tactile-gadget-ui).
   - "Harness: notes on gadget, one list" (app-dev-harness).
5. **Skill evals iteration 2:** after the owner's feedback on the viewers.
6. **Not yet flagged:** a "Procedural ear-training round generators" skill idea.

## Known gotchas

- **Blank page after adding dependencies:** run `vite --force` (stale pre-bundled deps).
- **Pointer-down pads:** they must swallow the ghost click (`src/ui/hw/Pad.tsx`), or the screen underneath gets the tap.
- **Seeding localStorage in Playwright:** reload after writing it. Changing the hash alone doesn't re-read storage.
- **Sound:** tests use a fake AudioContext; nobody has listened in CI. The owner checks on a real phone.
- **Note lights:** `onNote`/`onNoteEnd` follow `ctx.currentTime` minus `outputLatency + baseLatency` (`followClock` in `src/audio/engine.ts`), falling back to the wall clock when the audio clock isn't moving.
- **GitHub API in the cloud:** `gh` needs the repo added to the session first; GraphQL is blocked, so use `gh api repos/...` (REST).
