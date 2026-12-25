# Migration and preservation checklist

What the portfolio had before the move to this repository, what happens to each part, and how
the move was checked. Nothing is removed without the owner's approval.

Status: **Kept** (unchanged), **Improved**, **Restored** (was missing from the redesign),
**Replaced** (same job, new form), **Waiting** (needs a decision), **To do**.

## Inventory before changes

### The redesign, as migrated

| Area | Existing implementation | Preserve | Required changes | Status |
|---|---|---|---|---|
| Header | Fixed bar, sliding underline on the active section, mobile menu | Yes | Playground link, theme switch | Improved |
| Hero | Five-layer 3D assembly that opens on scroll, with a drawn fallback | Yes, until a new direction is chosen | Direction B + C chosen and built; résumé and profile links | Replaced |
| About | Statement, portrait, facts, three working principles | Yes | Less weight on one employer; mention the thesis | Improved |
| Work | Index of six, six project "rooms", filterable list of the rest | Yes, as detail content | Compact explorer in four categories | Replaced: the rooms open inside the explorer |
| Expertise | Technology board linked to the projects that use each item | Yes | Add soft skills | Improved |
| Systems | Request flows drawn as diagrams | Yes | Colours that follow the theme | Kept |
| Record | Timeline 2016 onwards, recognition and certificates | Yes | Education locations | Improved |
| Pin field | 3D pins that raise a typed word, with a drawn fallback | Yes | Becomes one experiment in the playground | Improved |
| Contact | Form, copy address, Dhaka time, GitHub and LinkedIn | Yes | Accept only JSON on the server | Improved |
| Footer | Assembly drawing, résumé, links, back to top | Yes | Restore the old footer line | Restored |
| Motion | Line reveals, parallax, magnetic buttons, reduced-motion support | Yes | Recalculate when a panel opens | Improved |
| Search and sharing | Metadata, share image, icons, sitemap, robots, structured data | Yes | None | Kept |
| Not found | Old design | Replace | Match the new design | Replaced |

### Features of the earlier site

| Feature | In the redesign as migrated | What happened | Status |
|---|---|---|---|
| Light and dark theme switch, follows the system, remembers the choice | Missing | Rebuilt for the new design, same storage key; hero and footer stay dark | Restored |
| Particle playground: attract, repel, orbit, burst, pause, reset, pointer, touch and keyboard | Missing | Ported as one experiment in the playground | Restored |
| "Playground" in the navigation | Missing | Back in the header and mobile menu | Restored |
| Résumé button and GitHub/LinkedIn icons in the hero | Missing from the hero | Back under the name, as text links | Restored |
| Portrait | In About | None | Kept |
| Project filters (selected, web, AI and ML, experiments) | Layer filters | Four categories, with the layer filters across them | Replaced |
| "Explore more work" | A long list | Each category opens and closes | Replaced |
| "Behind the build" highlights | Build notes on six projects | Build notes on those six, highlights on the others that have them | Improved |
| "More on GitHub" link | Missing | Under the explorer | Restored |
| Soft skills | Missing | In the expertise board | Restored |
| Languages with levels | In About | None | Kept |
| Education with locations | No locations | The city is shown with each school | Restored |
| Achievements, leadership | In Record | None | Kept |
| Footer line "Thoughtfully built with Next.js & a little curiosity." | Missing | Back in the footer | Restored |
| Contact heading "Something in mind? Let's build it." | "Tell me what you're building." | Keeps the new line unless asked | Replaced |

Added along the way: an inspection experiment (threshold a drawn part and flag flaws) and the
thesis entry under Academic and research.

### Original component files

These are still in `src/app/components/` and are not used by any page: `Navigation`, `Hero`,
`Projects`, `Skills`, `Experience`, `Education`, `Achievements`, `Leadership`,
`InteractivePlayground`, `Contact`, `ThemeToggle`, `Footer`, `SectionHeading`.
They stay until the owner approves removing them. `framer-motion` is installed only for them.

The redesign's `MoreWork.tsx` list is gone: its rows and layer filter now live in
`work/Explorer.tsx`.

## Content changes compared with the live site

Made during the redesign, so that every claim matches a public page or repository.

- Name shown as "Ishrat Jahan Rintu"; the legal form is kept in the data.
- GitHub account is `ishrat-swe` (the earlier username no longer resolves).
- Restaurant system: "real-time order tracking" replaced by what the app does (order status).
- Explore Ease: itinerary builder, booking, feedback and TensorFlow claims removed; the
  duplicate "Destination Dairy" entry merged into it.
- Tetris: "progressive levels" removed; it is drawn with PyOpenGL, not Pygame.
- Source links removed for Tetris, brain MRI and plant disease (repositories under review).
- "Ratatery Real State" corrected to "Ratatery Real Estate"; a placeholder Book Vibe source
  link removed.
- Farrior Homes links to an archived copy; Prepcart is not linked (the domain was parked).
- Client projects are marked "Built at FB International BD".

## Migration verification

| Check | Result |
|---|---|
| Files | 111 copied with matching SHA-256; only the four agent-notes files left behind |
| History | New; the old repository is untouched |
| Components, assets, content | Byte-identical to the source in the first commit |
| Dependencies | Three unused packages removed; `npm ci` clean, 0 known vulnerabilities |
| Types, lint, build | Pass (one lint error fixed after the first commit) |
| Sections | All eight render |
| 3D | Both canvases load; no console errors |
| Images and in-page links | None broken |
| Horizontal overflow at 1440 px | None |

## Testing after the changes

Run on 2026-12-25 against a local production build.

| Check | Result |
|---|---|
| Types, lint, build | Pass |
| Chrome, desktop and phone emulation | Sections, explorer categories and project panels, filters, expertise board, system flows, record rows, the three experiments, contact form, theme switch, mobile menu and 404 page work; no console errors |
| Safari engine (Playwright WebKit 26.5, desktop and iPhone 14 profile) | Hero drawn in a worker, explorer, expertise, diagram, experiments, form validation, theme and mobile menu work; no console errors |
| Firefox | Not tested: the test build would not start on this machine |
| Widths 320, 768 and 1024 px | No horizontal scroll. Fixed: the menu button was cut off at 320 px |
| Fallbacks | Reduced motion, WebGL off and data saver show the drawn hero; no OffscreenCanvas or a blocked worker draws it on the main thread |
| Accessibility (axe, both themes, 390 and 1440 px) | No violations, including with panels open |
| Labels inside drawings, both themes | Fixed: a selected diagram box had dark text on blue in the light theme (2.06:1). All 154 labels are now at least 4.5:1 |
| Keyboard | Visible focus in a logical order; flow tabs take arrow keys; diagram boxes take Enter and Space; Escape closes the menu |
| Outbound links | 17 of 17 answer 200 (LinkedIn may answer with a sign-in page) |
| Search and sharing | Title, description, canonical, share image, structured data, sitemap, robots, one `h1` |
| `next dev` | One hero canvas and worker under Strict Mode; no console errors |
| Lighthouse 12.8, desktop | Performance, accessibility, best practices and SEO: 100 |
| Lighthouse 12.8, mobile | Accessibility, best practices and SEO: 100. Performance 87, 88 and 94 over three runs, so the target of 90 is not met reliably; what remains is React start-up and motion set-up on a throttled processor |

Not tested: physical phones, the site as hosted on Vercel, and email delivery (needs the mail
settings).

## The B + C hero and page-wide space

Run on 2026-12-25 against a local production build, on an Apple M5 Mac.

| Check | Result |
|---|---|
| Types, lint, build | Pass |
| Chrome, desktop, tablet and phone emulation; Safari engine (Playwright WebKit 26.5, desktop and iPhone 14 profile) | Hero and every section drawn in a worker; no console errors |
| Sections and experiments | Explorer filters and project panels, expertise board, system flows, the three experiments, contact form validation, theme switch, mobile menu and 404 work |
| Widths 320 to 1440 px | No horizontal scroll |
| Fallbacks | Reduced motion, WebGL off, data saver, short screens and no JavaScript show the drawing; without OffscreenCanvas it draws on the main thread |
| Text over the space | Sampled behind every text run at 1440 and 390 px in both themes, 2,210 runs: none below its contrast target because of the 3D |
| Accessibility (axe, both themes, 390 and 1440 px, with and without reduced motion) | No violations, except a false report on the header in the light theme with reduced motion: it lies on the dark hero and reads clearly |
| Scrolling, drawing on the main thread | 60 frames a second; no draw calls once the page is at rest |
| `next dev` | One canvas under Strict Mode; no console errors |
| Lighthouse 12.8, desktop | Accessibility, best practices and SEO 100. Performance 100 in seven of eight runs, 81 in the first run after the browser started |
| Lighthouse 12.8, mobile | Accessibility, best practices and SEO 100. Performance 93 in three runs |

Not tested: physical phones, Firefox, low-end graphics hardware and the site as hosted on Vercel.
