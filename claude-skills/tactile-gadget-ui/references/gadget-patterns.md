# Gadget patterns

A catalog of proven devices. Each lists the body, the physical control, what lights up, and the trap to avoid. Mix and adapt; the point is that the control *is* the interaction.

## Input gadgets

**Slot fader (direction / up-down-same)**
Graphite body; screen on the left showing two bars side by side; a tall slot fader on the right with a rubber cap that springs back. Flick up/down to answer, release in the middle for "same". Bar two moves to its true height only after answering. Trap: bars overlapping in the center so the second is invisible — offset them horizontally.

**Horizontal fader (binary choice)**
Two glowing orbs on a screen; a horizontal fader below with symbols at each end (`=` / `≠`). Push toward one end. After answering the orbs merge or separate. Trap: the fader's value direction must match the visual (left = left).

**Memory pads (matching)**
Grid of black rubber pads, each with a dim LED. Tapping one plays its sound and lights it white; matched pairs light their LED in a shared color. Count flips for score. Trap: blocking taps during the reveal delay or users double-tap into a mismatch.

**Draw screen (shape)**
Cream body with a black screen; the finger draws a glowing red line; LEDs across the top light in sequence as notes/items play. After commit, a dotted ghost shows the true shape. Trap: require a minimum horizontal span so a stray tap isn't a submission.

**Tap pad + reels (timing)**
Cream body; a dark window with two reels that spin only while playing; a tape strip showing ticks; one big red pad. Your taps appear as red ticks; after answering, the real hits appear as white ticks above them. Trap: say clearly (by disabling the pad) when taps are not accepted.

**Pendulum + lamps (counting/grouping)**
Graphite body; screen with a swinging arm and red weight; lamp pads underneath with numerals. Swing only while the sound plays. Trap: keep swinging after the answer reads as unfinished.

**Ladder (steps)**
Enamel (yellow) body with two rails and rungs; a dark knob is the puck; dashed ring marks the start. Tap a rung to move the puck, red pad commits. Labels can appear on rungs as a later "level".

**Big dial over a strip (scrub / find)**
Enamel body split in two color fields: a large knob with an arc indicator on top, an orange strip with tick slots below. Turning moves a translucent window across slots and plays the item under it. A/B pads compare versions.

**Orbit (choose one of several)**
Circular recessed well with rings; candidate pads orbit a red anchor; choose and "drop" the anchor onto one.

**Bowl (land / resolve)**
A curve on a screen with slot marks; a red ball waits on the rim and rolls into the chosen slot.

**Lever switchboard (timing over a stream)**
A timeline screen with a running playhead; a big lever pad you flip whenever something changes; markers show your flips vs. the truth afterward.

**Step sequencer (rebuild)**
Grid of small rubber cells (8 steps × N rows), first cell fixed; play "yours" vs "original"; passes (rhythm first, then pitch) indicated by two LEDs.

**Tuner (fine adjustment)**
Large cream knob, a gauge with a needle on a screen, a shutter of slats that covers the meter during challenges and lifts on submit.

**Turntable (genre / content picker)**
Graphite deck with a spinning record (label color per category), tonearm, and two red buttons; candidate pads below.

## Navigation gadgets

**Home deck**
One device: screen with a status LED row, waveform, and the next item's title; grille; three big pads (primary red action, secondary, tertiary). Small icon buttons for map, free play, settings above it.

**Wallet / Rolodex list**
Each section is a credit-card-proportioned body (1.586:1) with a big thin number, title, a miniature lit thumbnail of one of its gadgets, and progress LEDs. Cards overlap like a wallet; on scroll, compute each card's distance from a focus line and apply `perspective rotateX` + slight scale so they tilt like a Rolodex. Respect reduced motion.

**Drawer visualizer**
Optional overlays (e.g., a keyboard that lights notes) slide in on demand, rotate to landscape on phones, and stay out of the way of challenges.

**Developer panel**
A side tab opens a graphite body with icon tabs; lists collapse to one line with a status light.

## Feedback language

- Sounding/active: amber/white glow
- Correct: green glow (and a soft rising chime if the app has sound)
- Wrong: red glow + 3px shake (and a soft low tone)
- Selected: amber ring
- Disabled: slightly desaturated, no glow
- Score: large thin digits on a dark chip; multiplier in amber; lives as red LEDs
