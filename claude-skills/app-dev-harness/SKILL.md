---
name: app-dev-harness
description: Build mobile and web apps the way this user likes to develop them, with a built-in developer harness from the first build. Every app in development gets an in-app Dev tools panel (notes tagged bug/idea/question with automatic screen context, high priority, edit, collapse; one-tap sending to GitHub issues; a Review tab where the owner nails or sends back each finished edit; a Rate tab for scoring each screen or gadget), plus the loop that uses it - read new issues at the start of each session, fix them, list each fix for review, ship. Use this whenever the user starts, continues or iterates on a mobile app, PWA, phone-friendly web app or app prototype, says "let's build an app", "first build", "push my notes", "I sent you notes", "check my GitHub notes", or asks to test an app with friends and family, even if they don't mention notes or tooling. Do not use for one-off scripts, websites without an app-like build-and-test cycle, or apps already released to the public.
---

# App dev harness

The user develops apps by **living in them for days**, leaving notes as they go, and coming back for updates. This skill makes that loop first-class: the app carries its own feedback tools while in development, and every session starts from the user's notes and ends with a list of edits for them to review.

## The loop

1. **Start of a session**: fetch open issues labelled `dev-note` (and `rating`, `revise`) from the app's repo. Read the full bodies: each note carries the route, game/screen, level and seed it was written on. Group them back to the user (bugs / learning-flow / look / tools), say what you understood, and ask only about real ambiguities. Treat `high-priority` first.
2. **Fix** with tests where there is logic (write the failing test first). Reproduce bugs from the captured context.
3. **List each finished edit for review**: add an entry per issue to `reviews.json` (`issue`, short `title`, one-paragraph plain `summary` of what changed and why, `route` that lands on the change). This file ships with the build, so the owner reviews inside the app.
4. **Ship**: run unit + smoke tests, merge, deploy, and tell the user what to try. Never close issues yourself; the owner closes them by tapping the nail in the Review tab (or sends them back with the pencil, which adds a `revise` label and a comment you read next session).
5. **Ratings**: issues labelled `rating` are scores per gadget. Summarize averages and comments when planning changes.

## What to build into every app in development

Add the Dev tools panel in the first build, before features pile up. Reference implementation (React + TypeScript + Zustand) is in `assets/devtools/`; port it to the app's stack and theme. Pieces:

| Piece | File | Notes |
|---|---|---|
| Context probe | `probe.ts` | A tiny store the app's screens update (`{route, screen/game, level, seed, phase…}`). Notes attach it automatically so a note can be reproduced. Update it from an effect, not during render. |
| Notes store | `store.ts` | Persisted locally (`localStorage`, falls back to memory). Note = text, tag, priority, timestamps, context, sent issue. Edits after sending mark it for an update. |
| GitHub client | `github.ts` | Set `REPO`. Create issue (labels `dev-note`, tag, `high-priority`), update an edited note's issue, send queue oldest first and stop at the first failure, "nail" (label `nailed` + close as completed), "revise" (comment + `revise` label), send rating (label `rating`, markdown table). All calls take an injectable `fetch` for tests. |
| Ratings | `ratings.ts` | Metrics: Creativity, Fun, Difficulty (3 = just right), Effectiveness, Clarity (understood without words), Looks. Per-gadget averages. A "who's rating" name for friends and family. |
| Review list | `reviews.ts` + `reviews.json` | Bundled at build time; you append entries each session. |
| Panel | `NotesTab.tsx` + `notes.css` | Side tab with a badge (unsent notes + pending reviews). Tabs as icons: notes (pencil), review (nail), rate (star). Note tags as icons only: bug, lightbulb, question. Collapsible rows with a status light (red unsent, amber edited since sent, green sent); flagged notes pinned to the top. Copy-all fallback for people without a token. |

Adapters to wire when porting: where the GitHub token is stored (the app's Settings screen, a password field, device-only), the app's UI primitives (pads, icons, a body/container), and the list of gadgets/screens offered in the Rate tab.

Token instructions to give the user (they're easy to get lost on): profile picture → **Settings** (account, not repo) → bottom of the sidebar **Developer settings** → **Personal access tokens → Fine-grained tokens → Generate new token**, or open `https://github.com/settings/personal-access-tokens/new`. Only the app's repository; **Issues: Read and write**. The GitHub mobile app lacks these settings; use a browser.

Keep the panel styled like the rest of the app (if the app uses `tactile-gadget-ui`, the panel is a graphite body with pad tabs). It stays in every development build; remove or hide it only when the user says the app is going public.

## Build defaults the user has approved

- **Installable web app (PWA)** that opens on iPhone, Android and tablets; hash routing; GitHub Pages deploy via Actions (repo must be public, Pages source = GitHub Actions; tell the user these two clicks).
- **Progress on the device**; no accounts until asked.
- **Phone first**: fits 360px in both orientations, 44px targets, audio/gesture unlock on first tap on iOS (create/resume audio inside the gesture; set `navigator.audioSession.type = 'playback'`).
- **Pads that act on pointerdown must swallow the follow-up ghost click** when they change the screen, or the click lands on what appears underneath (this caused a "lesson keeps looping" bug).
- **Tests**: unit tests for logic, plus a browser smoke test that opens every screen/game, presses its main control, and checks no page errors and no sideways scroll at 360×640 and 640×360.
- **Explain in plain words**, show screenshots of new screens, and keep a decisions file in the repo for calls made on the user's behalf.

## Session-end message shape

What changed (grouped the way the notes were), anything you could not verify (sound, real devices), what to try first, and the reminder that the Review tab has N items waiting.
