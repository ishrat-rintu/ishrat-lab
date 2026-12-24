# Design system

## Idea

**A product is five layers, and the interface is only the first.** Interface, API, real-time and
events, data, intelligence. The hero is a machined "screen" that opens into those five layers;
the same five bars (the *layer key*) then mark what every project used. Behind the last layer is
the person, so the hero hands off into About.

Three moments carry the spectacle: the drawing turning into metal, the camera orbiting as the
layers separate, and the blank sheet that comes forward to become About. Everything else is quiet.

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

Surfaces (`.surface-sheet`, `.surface-blue`) re-point `--bg`, `--fg`, `--muted`, `--line`,
`--accent` and `--focus`.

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
have a 2px radius. No cards, no drop shadows, no decorative grid outside the hero drawing.
Rules separate real things only. Breakpoints: 48rem, 64rem, 80rem.

## Motion

- One ease: `--ease` (CSS) / `power3.out` (GSAP).
- Page reveals are declared with data attributes and run by `components/motion/MotionRoot.tsx`
  (`data-reveal="lines|rise|mask|rule"`, `data-parallax`, `data-magnetic`). Headings reveal once.
- Pinned storytelling uses CSS `position: sticky` inside a tall wrapper (hero, OCMP). No scroll
  hijacking, no smooth-scroll library.
- `prefers-reduced-motion`: no pins, no scrub, no line reveals; static drawings instead.
- Nothing is hidden by CSS waiting for JavaScript, and the hero headline is painted from the
  first frame.

## 3D

- Three.js through React Three Fiber; no other 3D helpers. Geometry is procedural, the studio
  lighting is a procedural PMREM environment, nothing is fetched at runtime.
- A canvas is loaded only after the page is idle (hero) or near the viewport (lab), renders on
  demand, stops off screen, caps DPR at 1.75 and disposes what it creates.
- Every canvas has a server-rendered SVG with the same silhouette for no-JavaScript, no-WebGL,
  data-saver and reduced-motion visitors.

## Code conventions

- Server components by default; `"use client"` only for real interaction.
- One folder per section under `src/app/components/`, styled with a CSS Module.
- Copy lives in `src/content/copy.ts`, project facts in `src/data.ts`.
- Each section is a `<section id aria-labelledby>`; one `h1` on the page.
- Targets at least 44px, visible focus, meaningful alt text, external links say they open a new tab.
- No new dependencies without a clear reason, and nothing that costs money.
