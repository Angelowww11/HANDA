# Public motion restoration

The user approves the audit and plan on 17 December 2026. The visual reference is commit 55a6d44. Implementation starts from e8d3dc1, including the latest functional fixes.

Keep the existing Cormorant Garamond and DM Sans typography. Use sage #DCE2D9, ivory #F4F1E8, ink #232520, olive #9AA57E, and restrained candle #C9A46A. The signature pairs the drawn celebration line with full rectangular venue photographs. Photographs and real event content carry the design.

## Protected work

Preserve the Design Studio arrival, room preview, lighting, walkthrough, and furniture animation. Preserve photograph carry and canvas-safe navigation. Keep routing, authentication, Firebase, API handlers, validation, draft storage, and domain rules unchanged. In shared files, change only intro visibility and visual timelines.

## Stages

1. Restore the intro, loading sequence, headline and photograph motion, menus, editorial rules, and footer lettering.
2. Rebuild the six-stage process path. Hide it before drawing. Reveal each stage when the line reaches it. Reverse directly with scrolling.
3. Remove the public illustrated hall, dining motifs, artificial spotlight, grain, and floating cursor. Keep the Studio and gallery controls.
4. Complete desktop, mobile, reduced-motion, console, build, and functional regression checks. Record the final file summary.

## Audit disposition

| Item | Action |
| --- | --- |
| Intro and loader | Restore drawn prelude and completed progress rail; use a matched photographic crossfade after the latest refinement |
| Intro replay | Restore fresh-homepage and workspace-return replay; keep direct section visits immediate |
| Hero | Restore the full photographic composition and readable current controls |
| Venue headline and marquee | Restore moving filled and outlined rows |
| Venue photographs and copy | Use opposing horizontal photograph movement; reveal complete text without curved masks |
| Heritage | Keep the plain direct-scroll line; restore postcard movement and section-color continuity |
| Occasions | Use reversible full-height photograph crossfades around existing planning controls |
| Process | Replace fixed bends and index timing with measured path progress and item thresholds |
| YOUR / WAY | Restore masked letters and selection turns while keeping its existing selection state |
| Experience photographs | Use interruptible crossfades and restrained camera movement; retain decoding |
| Moodboard | Use straight photograph frames and local camera movement; retain dragging, keyboard controls, and lightbox actions |
| Invitation, FAQ, contact | Reconnect the editorial controller without moving live form fields |
| Footer | Restore fixed-width letter decoding and line reveal |
| Header and menu | Restore local hover and masked menu movement; preserve navigation handlers |
| Illustrated hall | Remove the public decorative scene and its pin distance |
| Dining motifs | Remove the loader and contact/error-page illustrations |
| Additional decoration | Remove spotlight, grain, and floating cursor; retain native drag affordance |
| Route transitions | Keep current photograph carry and canvas-safe navigation; retire obsolete whole-page covers |

Stage verification and commit identifiers follow each completed stage.

## Stage 1 — restored public motion

Restored the invitation panels, drawn prelude and progress rail, photographic hero, moving venue typography, reversible photographs, occasion uncovering, YOUR / WAY lettering, editorial controller, menu motion, and footer decoding. Kept the live business clock and all Studio controllers unchanged. Added only the public drape helper beside the existing Studio geometry.

Validation: TypeScript passes. Five new public checks pass at 390px and 1440px, including reduced motion. Five Studio arrival checks pass. Four carried-photograph and navigation checks pass after selecting the visible occasion through its gallery control. Inspected the intro and both venue captures. Updated the handoff test to select the restored gallery before using its planning button.


## Stage 2 — measured process line

The six stages use a measured continuous path with a clear corridor between desktop rows. The phone layout uses a quiet vertical line. The line starts hidden, follows scrolling directly, and reverses immediately. Each number and description reveals at its measured path position. Removed the six decorative icons and the long process pin. Kept all six Start here links and their existing step-intent actions.

Validation: TypeScript passes. Desktop and phone checks pass for hidden initial state, direct progress, reversal, ordered thresholds, all six final reveals, and reduced motion. Inspected both layouts. Stage 1 commit: 9bb55ad.

Latest user refinement: replace curved curtain reveals throughout the public website with rectangular photograph movement and crossfades. Keep the loading line and the protected Studio appearance.


## Stage 3 — photographic transitions and decoration removal

Removed the illustrated public hall, plate and cutlery, loader chairs, artificial spotlight, grain, and floating cursor. Removed their unused components and styles. Preserved the gallery controls, planning links, and missing-page return action.

The latest user refinement replaces the restored curved reveals. Photographs now enter in rectangular frames with small horizontal movement and restrained camera movement. Occasion photographs crossfade over a complete backing photograph. Paragraphs reveal by opacity and a short local movement. The intro keeps its drawn line and loading rail, then crossfades into the matching hero. The menu uses opacity and short label movement. Removed the unused public drape helper; the Studio geometry remains identical to the functional base.

Validation: production build and 60 unit tests pass. Inspected the phone photograph and copy at rest. The copy remains complete, with no curved clipping. The six-stage path passes direct-progress, reversal, threshold, and reduced-motion checks. The full production-browser audit runs in stage 4. Stage 2 commit: 4cf79cf.

Reference review: opened Capezzone, Simply Works, and Prime again. Inspected the rendered Capezzone venue introduction. Use its photographic framing and editorial spacing as inspiration. Do not claim unseen reference motion. Keep Alberto’s own content, typography, photographs, and logo.


## Final file summary

| File | Final change |
| --- | --- |
| `web/src/SiteApp.tsx` | Restores fresh-homepage intro replay and workspace-return replay. Keeps direct section visits immediate. Leaves authentication and route handlers intact. |
| `web/src/public/IntroSequence.tsx` | Restores the drawn prelude and completed loading rail. Adds bounded asset waiting and prompt skipping. Uses a matched photograph crossfade. |
| `web/src/public/useVenueMotion.ts` | Reconnects public scene controllers. Restores kinetic type, reversible rectangular photograph entrances, readable copy, plain scroll drawing, and shared paper colors. |
| `web/src/public/useEditorialMotion.ts` | Restores invitation lettering, FAQ rules, contact rules, and footer reveals. Keeps live inputs still and available. |
| `web/src/public/VenueEditorial.tsx` | Restores fixed-slot footer decoding. Preserves the live business clock implementation. |
| `web/src/public/useExperienceMotion.ts` | Restores letter turns and local scroll movement. Replaces the photograph aperture with opacity and camera movement. |
| `web/src/public/ExperienceImages.tsx` | Keeps a complete photographic backing. Preserves interrupted blends and decoding. Uses balanced crossfade easing. |
| `web/src/public/useOccasionMotion.ts` | Crossfades full-height photographs. Keeps captions stationary and preserves the existing gallery controls. |
| `web/src/public/VenueWebsite.tsx` | Removes decorative components and the artificial spotlight. Keeps forms, links, gallery actions, and navigation handlers. |
| `web/src/public/MissingPage.tsx` | Removes the dining illustration. Keeps the existing missing-page content and return link. |
| `web/src/sections/ProcessSteps.tsx` | Measures the six-stage path and each reveal position. Removes icons and the long pin. Preserves step-intent actions. |
| `web/src/sections/process-steps.css` | Adds a clear path corridor, consistent action baselines, mobile spacing, and reduced-motion visibility. |
| `web/src/public/setting-table.css` | Removes conflicting motion overrides, grain, dining styles, and cursor styles. Preserves the palette and readable controls. |
| `web/src/public/continuity.css` | Removes invitation leaves. Replaces the menu wipe with opacity and short label movement. |
| `web/src/public/atmosphere.css` | Removes the remaining mobile-menu clip transition. |
| `web/src/sections/HallDressing.tsx` | Removes the decorative public illustrated hall. |
| `web/src/sections/hall-dressing.css` | Removes the public illustrated hall styles and pin layout. |
| `web/src/sections/ClosingTable.tsx` | Removes the plate and cutlery illustration. |
| `web/src/sections/ImageCursor.tsx` | Removes the floating cursor. |
| `web/AGENTS.md` | Records the approved visual scope and the latest curtain-removal preference. |

`web/src/services/revealGeometry.ts` matches the functional base exactly. Its temporary public drape helper is removed. The Studio helper remains unchanged.

The browser checks cover the restored public scenes, process progress and reversal, loader frames, gallery controls, menu access, carried photographs, and reduced motion. Existing functional checks remain active. Updated obsolete icon, arch, pin, and session-only expectations to match the approved design.

## Integration and verification

Merged functional commit `028541d` without conflicts. The merge commit is `56d2048`. This preserves the other chat’s draft recovery and account fixes.

The merged production build passes. All 64 unit tests pass. The native server ES module check passes. No package dependencies change.

The final audit keeps the heritage path shape constant while its stroke draws. Balanced photograph easing limits abrupt changes during rapid selection. The local verification build uses the existing public Firebase variables from the original checkout. No Firebase configuration file changes.

## Stage 4 — acceptance checks

Kept the heritage path shape fixed while its stroke follows scrolling. Replaced thousands of SVG point samples with exact distances along the process path. This reduces repeated startup and layout work. Kept each planning action on a common baseline. Added a bounded short exit for Skip introduction. Sequenced occasion captions so their text never overlaps during photograph crossfades.

The merged release includes functional commits `028541d`, `6e41f70`, and `5dcc13f`. No visual change edits their functionality. The source comparison confirms that the components, domain services, Firebase setup, API handlers, dependencies, and Studio controllers match the functional branch.

Validation:

- The latest production build passes.
- All 66 unit tests pass.
- The native server ES module check passes.
- All four Sites packaging checks pass.
- The broad browser run passes 147 checks and skips four explicit cloud checks. It identifies six presentation failures.
- The final focused run passes all 25 checks. It covers all six failures after correction, including desktop and phone skipping, gallery selection, text movement, captions, and reduced motion.
- The earlier focused run also passes the carried-photograph, startup logo, rapid-blend, and editor-to-brief checks.
- The final console sweep checks Venue, Occasions, Experience, Gallery, Contact, Sign in, and reduced-motion Home. It finds no console errors, page errors, or horizontal overflow.
- Durable phone and desktop captures are saved in `design/public-motion-restoration/`.

Real cloud writes remain outside this visual audit. The functionality chat records its own real Firebase verification in `docs/functionality-dec17-progress.md`.

The account UI checks require the existing public Firebase build variables. The isolated verification build uses those variables. No credentials enter Git. The existing GitHub workflow does not provide these build variables; its account checks need the functionality chat’s CI configuration.

## Publication

Published the production build from `4917fd0` to https://handa-albertos.vercel.app/.
The deployment is https://handa-f09qr53dj-angelowww11s-projects.vercel.app/.
The Vercel project remains `handa`, with Root Directory `web` and the existing production environment.

All seven live browser checks pass. The live console sweep finds no page errors, console errors, or horizontal overflow. The existing `/api/handa` endpoint returns HTTP 401 without authentication. No Firebase or Vercel environment setting changes.

The completed stages are saved on GitHub main:

| Commit | Completed stage |
| --- | --- |
| `9bb55ad` | Restore the intro and public photographic motion |
| `4cf79cf` | Rebuild the direct-scroll planning line |
| `c9fead9` | Replace curtains and remove unrelated decoration |
| `4917fd0` | Optimize geometry and complete the visual acceptance checks |

Continue functionality work from the latest GitHub main. Preserve uncommitted changes before merging that branch. Keep the current public motion and Design Studio presentation. Use the functional worktree and its recorded checks for future domain changes.
