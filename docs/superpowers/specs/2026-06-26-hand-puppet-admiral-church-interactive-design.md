# Hand Puppet — gaze + talk interactive (design)

**Date:** 2026-06-26
**Page:** `src/content/manual/admiral-church.md` (The Admiral Church, `section: story`, `era: church`)
**Interactive key:** `hand-puppet`

---

## Purpose

A playful hand-puppet the visitor brings to life with the mouse, embedded on "The
Admiral Church" page. The page's theme is an abandoned church reopened as a venue
for art and music — "the building already knows what it's for; you just have to
unlock the door." A lone puppet that wakes up, follows you, and performs to the
reopened (empty) room makes that idea physical: a space given a voice again.

## Scope

In scope:

- An SVG hand puppet framed in a small proscenium / church-window-arch stage.
- **Gaze:** head + eyes follow the cursor across the stage (both X and Y).
- **Talk (press to speak):** holding the pointer down flaps the lower jaw in a
  lively "yap"; releasing closes it.
- **Speaking lines:** small comic-style marks radiate around the mouth while
  talking (the visual stand-in for sound — there is NO audio).
- **Aliveness:** the puppet perks up when the cursor is over the stage and
  slumps (eyelids droop, head sags, mouth shut) when it leaves; occasional idle
  blink while alive and quiet.
- Mouse + touch + stylus via Pointer Events.
- Zine caption entry.

Out of scope (YAGNI):

- Any audio.
- Multiple puppets, costumes, or scene props beyond the stage frame.
- Saving/recording a performance.
- Reset/clear controls (it's pure play; nothing to reset).
- Keyboard puppeteering (focus is visible; full keyboard control is not a goal).

## User experience

1. The page shows a puppet resting in a small arched stage (eyes half-lidded,
   head slightly down).
2. Moving the cursor over the stage wakes it: eyes open, posture lifts, and its
   head + eyes track the cursor — left/right and up/down, with brows lifting
   when it looks up.
3. Pressing and holding (mouse button or touch) makes the mouth yap; small
   speaking lines flicker around the mouth while held. Releasing shuts the mouth
   and the lines fade.
4. Moving the cursor off the stage returns it to rest.

## Rendering approach

**SVG + React + Motion.** The puppet is a set of articulated parts (rotating
head group, hinged lower jaw, translating pupils, eyelids, brows, speaking
lines). SVG makes each part a transformable element driven by React state and
smoothed with Motion springs (already a project dependency). Chosen over Canvas
(which would require per-frame redraw for no benefit) and over DOM/CSS shapes
(awkward for the curved puppet forms). This mirrors how `posterPole` uses Motion
and keeps DOM-free logic in a separate, tested module.

## Architecture

New directory `src/interactives/handPuppet/`, following the existing interactive
layout:

| File | Responsibility |
|------|----------------|
| `HandPuppet.tsx` | React SVG island. Owns the stage ref, pointer handlers, alive/talking state, Motion springs, and the idle-blink + jaw-flutter timers. |
| `handPuppet.module.css` | Stage layout + chrome. CSS tokens only. |
| `puppet.ts` | Pure, DOM-free mapping logic. |
| `puppet.test.ts` | Unit tests for `puppet.ts`. |

Wiring:

- `src/interactives/registry.ts` — add a `hand-puppet` entry (key, label,
  description) alongside `poster-pole` and `mural-wall`.
- `src/components/Interactive.astro` — add a `name === 'hand-puppet'` branch
  rendering `<HandPuppet client:visible />`.
- `src/content/manual/admiral-church.md` → rename to `.mdx`; import `Interactive`
  and embed `<Interactive name="hand-puppet" />` with a short lead-in line in the
  page's voice (and a closing beat).
- `scripts/zine/interactives.json` — add a `hand-puppet` caption entry.

## Pure logic (`puppet.ts`)

DOM-free, deterministic, unit-tested. All inputs are plain numbers.

- `clamp(v: number, lo: number, hi: number): number`
- `gazeTarget(fx: number, fy: number): { headDeg: number; pupilX: number; pupilY: number; browLift: number }`
  - `fx`, `fy` are the cursor position relative to stage center, each expected
    in roughly `[-1, 1]` (left→right, top→bottom). Inputs are clamped to
    `[-1, 1]` before mapping so out-of-bounds pointers are safe.
  - Returns: `headDeg = fx * MAX_HEAD_DEG` (head tilt toward cursor);
    `pupilX = fx * MAX_PUPIL`, `pupilY = fy * MAX_PUPIL` (pupil offset in SVG
    units); `browLift = max(0, -fy) * MAX_BROW` (brows raise only when looking
    up, i.e. negative fy).
  - Constants (module-level, tunable): `MAX_HEAD_DEG ≈ 12`, `MAX_PUPIL ≈ 6`,
    `MAX_BROW ≈ 4`.
- `jawOpenness(pressed: boolean, elapsedMs: number): number`
  - Returns `0` when `!pressed`.
  - When `pressed`, returns a deterministic "yap" flutter in `(0, 1]`:
    `0.55 + 0.45 * abs(sin(elapsedMs * YAP_SPEED))` (always open, flapping —
    reads as talking). `YAP_SPEED ≈ 0.018` rad/ms.
  - Deterministic given `elapsedMs`, so it is unit-testable without a clock.

The component feeds real pointer fractions into `gazeTarget`, springs the
results, and drives `jawOpenness` from an animation-frame elapsed time while the
pointer is held.

## Component behavior (`HandPuppet.tsx`)

- **State/refs:** `alive` (pointer over stage), `talking` (pointer down),
  Motion values for `headDeg`, `pupilX/Y`, `browLift`, `jawOpen`, `lidClose`
  (rest droop), each smoothed with a spring; a `requestAnimationFrame` loop runs
  while `talking` to advance `jawOpenness(elapsed)`, and a timer schedules idle
  blinks while `alive && !talking`.
- **Pointer mapping:** on `pointermove` over the stage, compute
  `fx = (x - cx) / (width/2)`, `fy = (y - cy) / (height/2)` from the stage rect,
  pass to `gazeTarget`, set the spring targets.
- **Aliveness:** `pointerenter` → `alive = true` (lids open, posture up);
  `pointerleave` → `alive = false` (lids close partway, head sags via a small
  negative `headDeg`/`y` offset, `talking = false`).
- **Talk:** `pointerdown` → `talking = true` + `setPointerCapture`;
  `pointerup`/`pointercancel` → `talking = false`. While talking, the jaw springs
  toward `jawOpenness(elapsed)` and the speaking lines are shown.
- **Speaking lines:** a small fan of short marks near the mouth corners,
  rendered only while `talking`; their opacity/scale flicker is tied loosely to
  `jawOpen` (more open → more visible) so they pulse with the yap. They fade out
  on release.
- **Touch:** Pointer Events cover touch; `touch-action: none` on the stage so a
  press-drag doesn't scroll. On touch, "alive/on-stage" maps to an active touch
  (enter on `pointerdown`).
- **Reduced motion:** springs resolve instantly (or near-instant), the idle
  blink and jaw flutter are disabled — the jaw simply opens to a fixed amount
  while pressed and closes on release; speaking lines appear statically while
  pressed.

## Visual design

- **Puppet:** a friendly felt hand puppet — rounded head (upper part with eyes,
  brows), a hinged lower jaw, two eyes with movable pupils, eyelids. Built from
  simple SVG paths/ellipses.
- **Stage:** a proscenium framed by a rounded/pointed church-window arch behind
  the puppet, suggesting the reopened church.
- **Color:** the church-era palette via CSS custom properties — purple
  `--accent` (puppet body/stage), gold `--accent-2` (mouth interior / speaking
  lines / trim), `--ink` for outlines, `--ground` for the stage backdrop. No
  hardcoded colors; no new color data module needed (unlike mural-wall, the
  puppet uses the existing era tokens directly).
- **Chrome:** any framing/labels use `--font-mono`, `--ink`, `--ink-2`, and the
  type-scale tokens.

## Theming

- Puppet and stage fills reference CSS custom properties (era palette: purple +
  gold). The page's `era: church` frontmatter already scopes those vars.
- No literal colors or font families in the component or CSS.

## Testing

Pure-logic unit tests only (no DOM, no SVG, no Astro), matching project policy:

- `puppet.test.ts`:
  - `clamp` — below/within/above range.
  - `gazeTarget` — center `(0,0)` → all zeros; right `(1,0)` → positive
    `headDeg` and `pupilX`, zero `browLift`; up `(0,-1)` → negative `pupilY`,
    positive `browLift`; down `(0,1)` → positive `pupilY`, zero `browLift`;
    out-of-range `(2,2)` clamps to the same result as `(1,1)`.
  - `jawOpenness` — `pressed=false` → `0`; `pressed=true` → value within
    `(0, 1]` for several `elapsedMs` samples; differs across time samples
    (proves it flutters).

The SVG rendering, pointer interaction, springs, and speaking-line animation are
verified manually in the browser (dev server + screenshots), not unit-tested.

## Acceptance criteria

- Moving the cursor over the stage makes the puppet's head + eyes follow it in
  both axes; brows lift when looking up.
- Holding the pointer makes the mouth yap; speaking lines appear around the
  mouth and fade when released. No audio anywhere.
- The puppet rests (lids droop, head sags, mouth shut) when the cursor leaves
  the stage and wakes when it returns; it blinks occasionally while idle.
- Works with mouse and touch; pressing/dragging on touch does not scroll the
  page.
- `npm test`, `npm run check`, and `npm run build` all pass.
- The interactive appears on `/admiral-church/` and as `/lab/hand-puppet/`.
- A zine caption entry exists for `hand-puppet`.

## Risks / notes

- **Liveliness tuning:** the feel depends on spring stiffness/damping and
  `YAP_SPEED`; these are tunable constants and will be adjusted in-browser.
- **Speaking-lines taste:** they should read as "talking," not clutter — keep
  them few, small, and gold. Final form tuned during implementation.
- **Touch "alive" mapping:** without hover, touch maps aliveness to an active
  touch (wake on `pointerdown`, rest on `pointerup`/`leave`), which is the
  natural touch analog of "cursor over the stage."
