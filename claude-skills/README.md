# Claude skills and mods from the Ear Candy work

- `tactile-gadget-ui/`: skill. Lighting, material and interaction style for hardware-like gadgets. Install: `dist/tactile-gadget-ui.skill`.
- `app-dev-harness/`: skill. Builds the in-app Dev tools (notes, review, ratings) into every app in development and runs the notes → fix → review loop. Install: `dist/app-dev-harness.skill`.
- `phone-screenshot-review/`: skill. Shoots every screen at phone sizes, flags errors and sideways scroll, stitches a labelled contact sheet. Install: `dist/phone-screenshot-review.skill`.
- `web-sampled-instrument/`: skill. Web Audio sampler for piano, guitar, bass, electric keys, strings, horns and drums, with tests. Install: `dist/web-sampled-instrument.skill`.
- `session-gauge/`: Claude Code mod. A side pane with conversation length, estimated compute cost, plan limits and a usage link; recommends a fresh session and writes HANDOFF.md (`/handoff`) when the conversation gets long.
- `skill-scout/`: Claude Code mod. A side pane of flagged skill and mod ideas from the conversation.
