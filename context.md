# Ishrat Lab: project context

Read this first. It is the handover for a new session: what the project is, what the owner wants,
what is built and what is left. Written on 2026-12-25 from the code and the owner's instructions.

## 1. The project

The portfolio of **Ishrat Jahan Rintu, Software Engineer**, in Dhaka: one long page that presents
work, skills and record, and takes contact messages. Public address: https://www.ishrat.me
(`ishrat.me` redirects to it).

**The professional title is "Software Engineer". Never "Founder".**

## 2. Repositories and branches

| Where | What it is |
|---|---|
| https://github.com/ishrat-rintu/ishrat-lab | This repository. Public. |
| Branch `test` | The current working state. Continue here. |
| Branch `main` | The state before this handover (`3b7d2ed`). |
| `ishrat-swe/Ishrat-Portfolio` | The old repository. Never push to it or change it. The live site still runs from it; nothing from this repository is deployed. |

## 3. Set up a fresh clone

```bash
git clone -b test https://github.com/ishrat-rintu/ishrat-lab.git
cd ishrat-lab

# Local Git settings are not cloned. Set them before committing or pushing.
git config user.name "ishrat-rintu"
git config user.email "355642024+ishrat-rintu@users.noreply.github.com"
git config credential.https://github.com.helper ""
git config --add credential.https://github.com.helper "!gh auth git-credential"
gh auth status                  # the active account must be ishrat-rintu

npm ci
npm run lint && npm run typecheck && npm run build
npm run dev                     # http://localhost:3000
```

Contact form: copy `.env.example` to `.env.local` and set `EMAIL_PASSWORD` (a Gmail app
password). Without it the form says email is not configured and offers a mail link. Never commit
`.env.local`.

## 4. Technology

Next.js 16.5.3 (App Router, Turbopack), React 19.1, TypeScript 5, Tailwind CSS 4 for the base
layer and CSS Modules per component, GSAP 3.15 (ScrollTrigger, SplitText), plain Three.js 0.188,
lucide-react, nodemailer 11, Archivo through `next/font`. Built and checked with Node 26.

This Next.js version differs from older ones: read `node_modules/next/dist/docs/` before using its
APIs (see `AGENTS.md`).

## 5. Where things are

| Path | Contents |
|---|---|
| `src/app/page.tsx` | Section order |
| `src/app/layout.tsx` | Header, footer, motion, theme script, structured data |
| `src/app/components/<area>/` | One folder per section, each with a CSS Module |
| `src/data.ts` | Facts: projects, experience, education, skills, awards |
| `src/content/` | `copy.ts` (prose), `work.ts` (groups and featured write-ups), `site.ts`, `layers.ts`, `playground.ts` |
| `src/app/api/contact/route.ts` | The one server route |
| `src/lib/` | Media-query and WebGL helpers, 3D studio lighting |
| `docs/` | Design system, preservation checklist, hero study, old-folder archive |

Components are server components by default; `"use client"` only where there is real interaction.

## 6. What is built (preserve all of it)

Page order: Hero, About, Work, Expertise, Systems, Record, Playground, Contact.

- **Header.** Fixed; an underline follows the current section; the name appears after the hero;
  light/dark switch; mobile menu in a dialog.
- **Hero** (current version, to be replaced: see section 8). Headline "I build interfaces, and what
  they stand on.", name, title, location, GitHub, LinkedIn, résumé download, "View the work" and
  "Get in touch". On scroll, a pinned stage opens a 3D machined assembly into five layers
  (Interface, API, Real-time and events, Data, Intelligence) as a request travels through them;
  the last sheet becomes the background of About. The 3D runs in a Web Worker (OffscreenCanvas)
  with a main-thread fallback. A server-rendered SVG drawing is the first paint and the view
  without JavaScript or WebGL, on data saver, with reduced motion and on short screens.
- **About.** Statement, portrait, facts, three working principles.
- **Work.** Compact explorer (section 9) with layer filters. Links such as `/#ocmp` and
  `/#work-research` open the matching group and project. Six projects have their own layouts with
  build notes (OCMP, Farrior Homes, Prepcart, the restaurant system, Explore Ease, EchoSphere);
  Explore Ease points out the four questions on a screenshot of its real form. "More on GitHub"
  link.
- **Expertise.** Technology board: choosing a technology lights the projects that use it. Soft
  skills are listed, not linked.
- **Systems** ("How the parts connect"). An illustrative architecture, not any one product: ten
  parts and six flows (sign in, role check, subscription payment, chat message, background job,
  AI request), a role choice for the role check, wide and narrow layouts, keyboard support.
- **Record.** Timeline from 2016 with expandable rows, then the NDAC 2025 award, other
  recognition and certificates.
- **Playground** ("Serious about the work. Playful by nature."). One experiment runs at a time:
  - particle field: attract, repel, orbit, burst, pause, reset; pointer, touch and keyboard;
    starts paused for reduced motion
  - pin field: type a word and a bed of 3D pins raises it
  - inspection demo: finds flaws on a drawn part (an illustration, not the thesis system)

  To add one: an entry in `content/playground.ts` and its component in `VIEWS` in
  `components/playground/Experiments.tsx`.
- **Contact.** Email with copy button, form, time in Dhaka, GitHub, LinkedIn. The route accepts
  JSON only, checks and limits each field, escapes HTML and has a hidden spam field. It has no
  rate limit.
- **Footer and 404 page.** A drawing of the assembly. Footer line: "Thoughtfully built with
  Next.js & a little curiosity."
- **Throughout.** Light and dark themes (follows the system and remembers the choice; hero, footer
  and 404 stay dark). Page motion is declared with data attributes and run by
  `components/motion/MotionRoot.tsx`; with reduced motion everything is simply shown. Metadata,
  share image, sitemap, robots, Person structured data, security headers.

Thirteen components from the earlier design sit directly in `src/app/components/` and are used by
no page (listed in `docs/migration-checklist.md`). They stay until the owner approves removing
them. `framer-motion` is installed only for them.

## 7. Design: what the owner wants

**Wants:** premium, contemporary, architectural, editorial, immersive, technically meaningful;
animation with a purpose; excellent on desktop and mobile.

**Rejects:** rock-like structures; retro radio or vintage electronics; random floating objects;
generic glowing spheres; neon or cyberpunk; gaming style; decorative 3D that means nothing;
generic templates; glassmorphism; particle backgrounds. (The particle field in the Playground is
an experiment to keep, not a background.)

**Current visual system** (`docs/design-system.md`): graphite ground, off-white text, one blue
accent, Archivo only, no all-caps labels or eyebrows, no decorative numbering, rules rather than
cards.

**Quality targets:** Lighthouse performance 90+, and accessibility, best practices and SEO 95+,
on desktop and mobile.

## 8. The agreed hero direction: B + C

The owner chose, from four studies (`docs/hero-direction/hero-directions.jpg`), a combination of
**Computational Fluidity (B)** and **Spatial Light Architecture (C)**, as a scroll-driven,
immersive movement through space. This replaces the current assembly. The study board was made
before the choice, so it still shows all four and a different recommendation.

- **B:** unstructured streams settle into five ordered planes. Risks: the common glass look, cost.
- **C:** five screen-shaped frames recede in depth, a slot of light in each and a line along the
  floor; scrolling walks the camera through; each frame lights and names its layer; the last opens
  into About. Matte grey frames, thin white light, the active layer blue, soft fall-off into
  darkness. Risk: too quiet.

**Plan given to the owner** (not yet built, open to their changes):

- The frames come from C. From B come lanes of fine streamlines that arrive tangled and leave each
  frame combed straight, so five ordered planes remain. No glass, bloom or particles.
- Keep the headline, pinned scrolling, worker rendering, drawn fallback and hand-off into About.
- Camera: a three-quarter view at rest with the tangle entering on the left; turn onto the axis;
  stop at each frame; pull out to show the whole system (from above on upright screens); then the
  About sheet rises.
- A rail along the bottom names the layers and marks the current one.
- Any ambient drift settles a few seconds after the last input.

**Progress:** only `src/app/components/hero/geometry.ts` exists. It holds frame and lane sizes,
camera views, the scroll timeline (`walkAt`, `layerAt`), the streamline function (`flow`) and a
projection helper. Nothing imports it yet, and the composition has not been looked at.

**Next steps:** draw those views and tune the composition; rewrite `scene.ts` (the vertex shader
must repeat `flow()`), then `Drawing.tsx`, `HeroStage.tsx` and `hero.module.css`; then replace the
footer and 404 drawings and the share image. Show the owner screenshots early.

## 9. Work section requirements

A compact, expandable explorer with four groups (built):

| Group | Projects |
|---|---|
| Professional | Farrior Homes, OCMP, Zilky Wipes, Prepcart, Renewably Energy |
| Academic and research | The thesis, Brain MRI Segmentation, Plant Disease Segmentation |
| Independent | Restaurant Management System, Explore Ease, EchoSphere, Book Vibe, Ratatery Real Estate, Craftopia, Job Portal, Car Doctor |
| Experiments | Tetris Game, Smart Agro-Care Robot |

- Professional work was built at FB International BD. Do not overemphasize the employer.
- Thesis title, exact: **"Developing and Executing a Programmable Advanced Machine Vision System
  for Industrial Product Quality Assurance"**. Do not invent its method, hardware, models or
  results. When the owner supplies them, fill `thesis` in `data.ts` and the row becomes openable.
- Back every claim with `data.ts`, a public page or the project's repository. Where information is
  missing, leave a placeholder and ask.

## 10. Systems and Playground requirements

Keep the Systems section. Keep the original interactive experience near the bottom of the page
(the particle field) and make the Playground a meaningful place for further experiments.

## 11. Security and GitHub rules

- Push only to `ishrat-rintu/ishrat-lab`. Never push to, change or reconfigure the old repository.
  Never copy its history or credentials.
- Do not clone, run or link any other repository of the old account. The only repository links
  allowed are those already in `data.ts`, which were checked.
- Never print or commit secrets. Review changed config files and any `.vscode` folder before
  committing.
- Findings from the earlier security review are kept outside this public repository. Ask the owner
  for them before security work, and do not add them here.
- Add no dependency without a reason, and nothing that costs money (the target is Vercel's free
  plan).
- Ask before any deployment or DNS change. Do not move the domain without approval.

## 12. Status

**Checked on `main`** (2026-12-25): types, lint and build pass; explorer, playground, theme,
contact form validation, mobile menu and 404 work; Chrome and the Safari engine on desktop and
phone; hero fallbacks; automated accessibility check with no violations; keyboard use; outbound
links; search metadata. Lighthouse desktop 100 in all four. Mobile: accessibility, best practices
and SEO 100; performance 87 to 94, so 90+ is not reliably met. Details in
`docs/migration-checklist.md`.

**Not tested:** Firefox, physical phones, hosting on Vercel, email delivery.

**Known issues**
- The hero is still the old assembly. The share image, footer and 404 drawings and parts of
  `docs/` describe it.
- Mobile performance sometimes falls just short of 90.

**Pending**
1. Build the B + C hero, run all checks again and update `docs/`.
2. Deploy: needs the owner's Vercel account and approval, then the domain move (`README.md`).
3. Questions the owner has not answered yet:
   - Is the project grouping in section 9 right?
   - `data.ts` says "FB International BD"; one instruction said "Facebook International". Which?
   - Sources disagree on the CGPA and on the end date of the job. Which values are right?
   - Thesis method, hardware and results.
   - Remove the unused components, the second copy of the résumé PDF in the root, or the
     inspection demo?
   - Is there permission to show the client screenshots?
   - Is the contact form's delivery address right, and is a public repository fine?
   - The résumé PDF's GitHub links need updating.

## 13. How to work with the owner

- Use the requirements here instead of asking for them again. Decide engineering questions
  yourself.
- Ask before: destructive changes, removing a feature, deployment or DNS changes, and security
  actions that touch existing accounts.
- Finish and verify the work; do not stop at a report or a prototype. Show screenshots.
- Do not run multi-agent workflows unless the owner asks.
