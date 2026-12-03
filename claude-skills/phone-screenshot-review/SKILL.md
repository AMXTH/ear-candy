---
name: phone-screenshot-review
description: Check web or app UI work by looking at it, the way a person on a phone would, before calling it done. Drive the running app with Playwright into meaningful states (after a tap, a drag, an answer), capture each screen at phone sizes in portrait and landscape, flag page errors and sideways scrolling, stitch the shots into one labelled contact sheet, and review it against the references. Use this whenever you build or change anything visual in a web app, PWA, game, dashboard or component - new screens, restyles, layout fixes, theme changes, "does it look right", "check it on mobile", "screenshot it" - and before telling the user visual work is finished, even if they did not ask for screenshots. Not for native iOS/Android builds or pure backend changes.
---

# Phone screenshot review

Code that compiles can still look wrong: a bar hidden behind another, white text on a white table, a card clipped by the one above it, a button that sits off-screen in landscape. You only catch these by looking. This skill makes looking cheap: one plan, one command, one image to read.

## The loop

1. **Make sure the app is running** (a dev server or a built preview). If the page throws "Cannot read properties of null (reading 'useCallback')" or similar right after adding dependencies, the dev server's pre-bundled deps are stale: restart it with a forced re-optimize (`vite --force`).
2. **Write a plan** (JSON) listing the shots: the route, and the steps that put the screen into the state worth seeing. Screens at rest hide most problems; capture the moments that matter: after an answer, mid-drag, with a panel open, with real-looking data, with the alternate theme.
3. **Run** `node <skill>/scripts/shoot.cjs plan.json`. It shoots every plan entry at 390×844 and 844×390 by default, prints ✓/✗ per shot (page errors, failed steps, sideways overflow), and writes `sheet.png`.
4. **Read the sheet** (open the image). Review against the references and the request, not against "does it render". Look for: light direction and shadows consistent; text contrast on every background; nothing clipped, overlapping or off-screen; controls reachable with a thumb; state shown correctly (the right thing lit, the answer revealed only after answering).
5. **Fix and re-run** the same plan. Keep the plan file; it is your regression check for the next change.
6. **Report honestly**: say what you looked at and at which sizes. What a screenshot cannot show (sound, real-device feel, performance) say you did not verify.

## The plan format

See the header of `scripts/shoot.cjs`. In short:

```json
{
  "base": "http://localhost:5173/app/",
  "out": "/path/to/scratch/review",
  "viewports": [[390, 844], [844, 390]],
  "scale": 1,
  "columns": 3,
  "setup": { "localStorage": { "app.v1": { "state": { "theme": "light" }, "version": 1 } } },
  "shots": [
    { "name": "home", "path": "#/" },
    { "name": "game-answered", "path": "#/play/lift", "steps": [
      { "click": "Start", "wait": 1800 },
      { "press": "ArrowUp", "on": "Higher, lower or same", "wait": 700 }
    ] },
    { "name": "drawn", "path": "#/play/contour", "steps": [
      { "click": "Start", "wait": 2000 },
      { "drag": "Drawing pad", "path": [[0.1, 0.8], [0.5, 0.2], [0.9, 0.6]] }
    ] }
  ]
}
```

Steps: `click` (button by accessible name), `pointerdown` (for controls that act on press), `press` + `on` (key on a slider/textbox), `drag` (an element by role/name, path in 0-1 fractions of its box), `fill` (a labelled field), `scroll`, `eval`, each with an optional `wait` in ms. Shots take `fullPage`, `crop: [x, y, w, h]` and `settle` (ms before steps).

Target elements by accessible name, which pushes the app toward labelled controls. If you can't name an element, that is itself an accessibility finding.

## Lessons that save time

- **Seeding state needs a reload.** Writing localStorage and then changing only the `#hash` does not restart the app, so the stored state is never read. The script reloads after `setup`.
- **Pointer-down controls.** Buttons that act on `pointerdown` don't respond to some synthetic clicks; use the `pointerdown` step, or real mouse moves (`drag`).
- **Ghost clicks.** If a tap on a pointer-down control navigates, the browser may deliver the tap's click to whatever appears under the finger. If a shot shows the app "jumping" somewhere unexpected after a step, suspect this, and fix it in the app.
- **Steps fired too quickly** can land inside the app's own guard windows (e.g. a click swallowed within ~400ms of a press). Add a `wait` before concluding a control is broken.
- **The browser.** Use the preinstalled Chromium. If the project pins a different Playwright version and launch fails, set `PW_CHROMIUM` to the system Chromium (the script also tries `/opt/pw-browsers/chromium`).
- **Scale.** Shots you only read yourself: scale 1 (fast, small). Images you'll show the person: scale 2.
- **Background on long pages.** A body background sized to the viewport ends at the fold on full-page shots; put textures on a fixed pseudo-element instead.
- **Fonts and network.** Web fonts may not load in a sandbox; judge layout, not exact glyphs.

## When to show the sheet to the person

Show it when the change is something they will judge by eye (a new look, a new screen, a layout they asked for), with one line on what to look at. For routine checks, read it yourself and just report the outcome.
