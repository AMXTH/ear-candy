---
name: tactile-gadget-ui
description: Design interfaces as beautifully made physical gadgets — lit, shaded, textured hardware objects (rubber pads, knurled knobs, slot faders, recessed glass screens, LEDs, speaker grilles) sitting on a textured table under one soft light. Use this whenever the user wants UI, widgets, games, controls, dashboards, players, tools or app screens that feel tactile, skeuomorphic, "like audio gear", "like a device", "eye candy", "hardware-inspired", or references objects such as synths, tape recorders, turntables, radios, Teenage Engineering or Braun; also when they share product-render style references and ask to match their lighting, shading, shadows or texture. Covers the material and lighting system, the gadget-per-job interaction pattern, and copy-ready CSS recipes. Colors and fonts are the project's own; this skill is about light, material, depth and how gadgets behave.
---

# Tactile Gadget UI

Build interfaces that read as **physical objects someone manufactured**, not flat screens. Every control is a thing you could pick up: it has a body, an edge that catches light, a lip that falls into shadow, a surface with grain, and it sits on a table. This is a style of *light, material, depth and behavior*. Palette and typography belong to the project; keep them, and apply this system on top.

The test: squint at a screenshot. If it still reads as a row of objects casting shadows on a surface, it works. If it reads as rectangles with borders, it doesn't.

## 1. One light, everywhere

Pick **one key light, upper-left**, and never break it. Everything below follows from that single decision, which is why the result feels real instead of decorated.

- **Bodies** get a lit top edge (`inset 0 1.5px 0` light), a darker underside lip (`inset 0 -4px 0` shade), and a gradient that runs light at top-left to darker at bottom-right (~158°).
- **Two cast shadows, always**: a tight contact shadow (1–2px, dark) that seats the object on the table, plus a long soft shadow (30–45px blur, negative spread, offset down) that gives height. One shadow alone looks like a sticker.
- **Recessed things** (screens, slots, tracks, wells) invert it: inner shadow at the top, a 1px light line *below* the bottom edge where the bezel catches light.
- **Pressed state** sinks 2px and the shadow collapses to almost nothing. Never animate color alone for a press.

## 2. Materials

Give every surface fine grain (SVG `feTurbulence` noise, multiplied in at low opacity). Grain is what separates "rendered object" from "CSS gradient". Use a small palette of finishes and mix them across a family of gadgets so it feels like a shelf of related products, not clones:

| Material | Recipe |
|---|---|
| Body, light (cream/white plastic) | warm off-white gradient, white top edge, tan underside lip |
| Body, dark (graphite/anodized) | charcoal gradient, faint white top edge, black lip, deeper shadow |
| Body, color (enamel) | saturated gradient with lighter top-left, darker lip in the same hue |
| Screen (glass) | near-black radial gradient, 1px scanlines, inner shadow, glass sheen (light diagonal at top-left), light only comes *from* the screen |
| Rubber pad | soft satin gradient plus a wide faint bloom near the light, 1px lit top edge, 2px darker "travel" lip under it, small drop shadow. Black and white pads use the same rubber |
| Knob | soft rubber: radial gradient lit at 35%/28% with a wide, faint bloom (no hot spot), knurled ring (repeating conic gradient masked to the rim), indicator line |
| Slot / fader track | inset black channel with a 3px slot line and tick marks |
| LED | dim recessed dot when off; when on, a radial core plus a colored glow |
| Grille | dotted radial-gradient pattern |

The table the gadgets sit on is a material too: textured charcoal or milky rubber/plastic with a broad soft highlight from the light and a vignette away from it. Avoid flat page colors.

- **Charcoal table**: deep and smooth (around #202224), slightly cooler than the graphite bodies on it, light grain, one soft pool of light near the top and a darker vignette at the bottom. Keep it a step darker than graphite bodies so they lift off it; a hairline light rim on dark bodies helps.
- **Milky table**: a cool, soft off-white (around #e4e3df) with gentle grain and a soft warm-grey vignette, like matte white plastic. Offer both finishes as a setting.

### Soft rubber, not gloss

Rubber should look satin: a wide, faint highlight spread over the top-left of the part, never a small bright hot spot (that reads as glossy plastic). If a user says controls feel "flat", add a little bloom; if they say "too shiny", widen and dim it. Tune in small steps; once the look is close, changes should be tweaks, not redesigns.

Copy-ready CSS for all of these is in `references/recipes.css`. Start from it and retune colors to the project's palette.

## 3. Light is the feedback channel

Screens are the only emissive surfaces. Use light, not words, to communicate:
- something sounding/active → its LED or bar glows (amber/white)
- correct → soft green glow; wrong → soft red glow with a tiny shake
- selected → a colored ring glow on the pad
- progress/streak → rows of LEDs; score → large thin digits on a screen

Text appears only where it must (a title on a menu, a one-line explanation after an answer). Keep controls to ~0–3 words, ideally an icon. If a gadget needs a paragraph, the gadget is wrong.

## 4. One gadget per job

Design each interaction as its own little device whose physical control *is* the answer:
- a choice between directions → a fader you flick up/down
- matching → memory pads you flip
- a shape → a screen you draw on with a finger
- timing → a big pad you tap, with reels and a tape strip showing your taps
- scrubbing a sequence → a big dial with detents over a strip
- sorting → a tile you throw left or right toward two lamps
- tuning → a large knob with a meter behind a shutter

Prefer manipulation (flick, drag, draw, tap, throw, turn) over multiple choice; keep pick-a-button layouts for the few places they fit, and even then make them pads on a device. Vary bodies (cream, graphite, color) across gadgets so a set feels like a collection. More patterns: `references/gadget-patterns.md`.

## 5. Build rules that keep it working

- **Real touch sizes**: pads ≥ 44px; press on `pointerdown` for instant response, and swallow the ghost `click` that follows if the press changes the screen (otherwise the click lands on whatever appears under the finger).
- **Knobs/faders** need pointer drag *and* keyboard (arrows, one detent per step) with `role="slider"` and aria values.
- **Fit a 360px phone** in portrait and landscape with no sideways scroll; scale gadgets, don't overflow them.
- **Motion with purpose**: reels spin while playing, a pendulum swings to the beat, a needle tracks. Stop motion when the thing stops. Respect `prefers-reduced-motion`.
- **No answer leaks**: if a gadget is a challenge, its lights must not reveal the answer before the user commits.
- Build a **gallery page** of every primitive in every finish and screenshot it at phone size; compare against the references for light direction, both shadows, grain and pad depth before building screens.

## 6. Working from the user's references

When the user shares product renders, extract and state, before building: the light direction; how many shadow layers and their softness; edge treatment (bevel, lip, chamfer); surface texture; which parts glow; and the ratio of body to screen. Match those. Their colors and type are theirs to choose; if none are given, take a restrained palette from the references and keep one accent for "active".

## Checklist before showing work

- [ ] One light direction; every body has lit edge + shaded lip + contact shadow + soft shadow
- [ ] Grain on bodies and the table; table a step darker/lighter than the bodies
- [ ] Rubber reads satin (wide faint bloom), not glossy (hot spot)
- [ ] Screens recessed with inner shadow; only screens and LEDs emit light
- [ ] Pads sink 2px when pressed
- [ ] Words on controls ≤ 3, icons preferred
- [ ] Feedback via light (and sound if the app has sound)
- [ ] Fits 360px both orientations; 44px targets; keyboard reaches every control
- [ ] Screenshot reviewed at phone size against the references
