# Design system

## Idea

**A product is five layers, and the interface is only the first.** Interface, API, real-time and
events, data, intelligence. They are five screen-shaped frames receding in depth, one per layer.
Five lanes of fine streamlines arrive tangled and each leaves its own frame combed straight. The
same five bars (the *layer key*) then mark what every project used.

The page is one passage through that space. The hero walks through the five frames; past them,
each section is a room further in, reached through its own doorway. Behind the last layer is the
person, so the hero hands off into About.

The hero is where the space is the subject. After it, the space is the setting: it steps back
behind anything there is to read and keeps its depth in the gaps.

## Colour

Tokens live in `src/app/globals.css`. Components use the semantic names, never raw hex.

| Token | Value | Use |
|---|---|---|
| `--graphite` | `#131416` | page ground |
| `--plate` | `#222528` | raised surfaces |
| `--rule` | `#34383d` | 1px rules |
| `--aluminium` | `#a4a9ad` | secondary text on graphite |
| `--off-white` | `#e9eae6` | primary text |
| `--sheet` / `--ink` | `#d5d8d6` / `#16181a` | About only |
| `--blue` | `#2436c7` | layout blue: the drawing state, marks on the sheet, the Contact field |
| `--blue-light` | `#8f9dff` | focus, active state, the request pulse on graphite |

Layout blue is the dye brushed on metal before it is scribed. It is the only accent; project
screenshots supply all other colour.

Surfaces (`.surface-graphite`, `.surface-sheet`, `.surface-blue`) re-point `--bg`, `--fg`,
`--muted`, `--line`, `--accent` and `--focus`.

### Light theme

`data-theme="light"` on `<html>` re-points the semantic tokens: ground `#eceeec`, text
`--ink`, secondary text `#484e54`, rules `#c1c6c4`, accent `--blue`. A script in `layout.tsx`
sets the attribute before the first paint, from the saved choice (`localStorage.theme`) or the
system. The hero, footer and 404 page use `.surface-graphite` and stay dark: the metal was lit
for a dark studio. Over the hero the header stays light on dark.

The space takes its colours from the surface behind it: lit on graphite, ink on paper (About,
and every plain section in the light theme), white on blue (Contact).

Three more tokens differ by theme: `--alert` (a failed inspection), `--live` (a running
experiment) and `--shadow` (under project screenshots).

## Type

One family, **Archivo** (variable weight and width), self-hosted by `next/font`. Contrast comes
from width, so there is no second display font and no monospace.

| Role | Setting |
|---|---|
| Hero headline | `--type-hero`, width 118%, weight 520, line height 0.96 |
| Section heading (`.heading-section`) | `--type-section`, width 112% |
| Room title | `--type-room`, weight 620 (OCMP: width 70%, up to 13rem) |
| Lead (`.lead`) | `--type-lead`, 1.45 |
| Body | 17px / 1.6, at most 66 characters |
| Annotation (`.note`) | 13px, width 82%, sentence case, tabular figures |

No all-caps tracked labels, no eyebrows above headings, no 01/02 numbering unless the content is
a real sequence, no single accented word inside a headline.

## Layout

12 columns (`.grid-12`), content width `--page-max` (84rem), side margin `--page-margin`,
section padding `--section-space`. Surfaces and images have square corners; buttons and inputs
have a 2px radius. No cards, no drop shadows, no decorative grid.
Rules separate real things only. Breakpoints: 48rem, 64rem, 80rem.

## Motion

- One ease: `--ease` (CSS) / `power3.out` (GSAP).
- Page reveals are declared with data attributes and run by `components/motion/MotionRoot.tsx`
  (`data-reveal="lines|rise|mask|rule"`, `data-parallax`, `data-magnetic`). Headings reveal once.
  GSAP is fetched after the first paint, so it never delays it.
- The one pinned sequence is the hero: CSS `position: sticky` inside a tall wrapper. No scroll
  hijacking, no smooth-scroll library. OCMP and Farrior Homes draw a line as they are scrolled
  past (`data-scrub`).
- Opening or closing anything that changes the page height dispatches `layoutchange`, and
  MotionRoot recalculates its scroll positions.
- `prefers-reduced-motion`: no pins, no scrub, no line reveals, no 3D; static drawings instead.
- Nothing is hidden by CSS waiting for JavaScript, and the hero headline is painted from the
  first frame.

## 3D

- Plain Three.js, with no wrapper or helper libraries. Geometry is procedural and every material
  is a small custom shader: no lights, textures, shadow maps or post-processing. Nothing is
  fetched at runtime.
- Frames are matte grey with a slot of light under the head. Distance turns them into the surface
  behind, not into glass, and they dissolve as the camera passes through. Streams are translucent
  ribbons and hairlines; a surface seen edge-on fades so it does not stack into a hard stroke.
- One canvas sits fixed behind the home page's content (`world/World.tsx`). It is loaded after
  the page is idle, built and drawn in a Web Worker (on the main thread where a browser cannot),
  draws only while something is changing, and caps its pixel ratio and pixel count. Keep
  `world/scene.ts` free of DOM access so it works in both places.
- Camera and arrangement are pure functions of the scroll position (`world/journey.ts`):
  the rooms' table there is the place to change how a section looks.
- **Words stay clear.** The page records where its text is, and every material fades behind it
  (`world/mask.ts`). Add `data-quiet` to a graphic that is read like text, such as the timeline.
  Sections that change without changing height are re-read after a click or key press.
- `flow()` in `world/geometry.ts` and in `world/shaders.ts` is the same arithmetic. Change both.
- The drawings (`hero/Drawing.tsx`) are projected from the same numbers, so the server-rendered
  one registers with the first 3D frame. It is what no-JavaScript, no-WebGL, data-saver,
  reduced-motion and short-screen visitors see. The pin field has its own drawn fallback.
- `?force3d` skips the graphics hardware check, for testing on software renderers.

## Work explorer

Four categories open independently; one project is open at a time. Panels are rendered on the
server and hidden until chosen, so their content is in the HTML. A project's address
(`/#ocmp`) opens its category and panel. The six featured projects have their own layouts in
`work/rooms/`; every other project uses `ProjectDetail`.

## Playground

One experiment is mounted at a time: a 2D particle field, the 3D pin field and the inspection
demo. All work with a keyboard, and the particle field starts paused for reduced motion.

## Code conventions

- Server components by default; `"use client"` only for real interaction.
- One folder per section under `src/app/components/`, styled with a CSS Module.
- Copy lives in `src/content/copy.ts`, project facts in `src/data.ts`.
- Each section is a `<section id aria-labelledby>`; one `h1` on the page.
- Targets at least 44px, visible focus, meaningful alt text, external links say they open a new tab.
- No new dependencies without a clear reason, and nothing that costs money.
