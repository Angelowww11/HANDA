# Expressive motion revision

Status: published and verified on December 17, 2026.

Rollback: `rollback/before-expressive-motion-20261217`, saved before source changes.

## Requested outcome

- Restore visible, cohesive transitions across the public website and planner.
- Repair the loader edge gap and uneven photographic transitions.
- Improve the process line, scroll behavior, moodboard, and Celebration / Setting / Story scene.
- Preserve the photograph transfer from signup into the planner.
- Remove the illustrated hall from the event form. Keep the event photograph, customer inspiration, and event details.
- Use distinct wave and related transition variants without moving fixed controls or the canvas.
- Preserve functionality, Firebase, drafts, routing, keyboard access, and reduced motion.

## Initial evidence

The four supplied screenshots show the process, experience, moodboard, and illustrated event preview.

The current page orchestrator uses short fades and small directional offsets. These effects explain the reduced visual impact reported by the user.

`EventForm.tsx` still renders `HallPreview`. Its illustrated tables and arches match screenshot four.

The existing native photograph transfer and fallback landing promise must remain intact. A body-level transition layer can supply a wave without changing fixed-position geometry.

## Skills and references

Read the requested find-skills guidance. Search results include the already installed animation vocabulary, GSAP, and performance guidance. No new runtime is required.

Reopened Capezzone, Simply Works, and the Awwwards transition collection. Text extraction alone does not verify animation timing. Browser motion observation remains required before final design decisions.

Two subagents audit public motion and route orchestration. A third removes the rejected illustrated preview as a separate presentation change.

## Remaining verification

Inspect actual transition frames at desktop and phone widths. Verify reversal, rapid navigation, focus, fixed sheets, image continuity, reduced motion, and console output. Save each completed stage in GitHub. Publish only after the full revision passes.

## Completed presentation changes

| File | Change |
| --- | --- |
| `web/src/components/EventForm.tsx` | Remove the illustrated hall. Preserve photographs, customer inspiration, palettes, and the measured plan. |
| `web/src/transitions/pageWave.ts` | Add layered sage and ivory waves. Use vertical or lateral travel and reverse travel for Back. |
| `web/src/services/motion.ts` | Connect waves to page changes, brief steps, and Studio panels. Preserve photograph transfers and interruption handling. |
| `web/src/public/IntroSequence.tsx` | Match the loader photograph to the hero camera during the door opening. |
| `web/src/public/continuity.css` | Paint the reserved scrollbar edge dark during loading. |
| `web/src/public/useExperienceMotion.ts` | Connect the word entrance, photograph scale, and label reveal to reversible scrolling. |
| `web/src/public/useVenueMotion.ts` | Raise the moodboard photographs together. Keep captions and pointer targets stationary. |
| `web/src/public/expressive-public.css` | Fit four equal photographs on desktop. Preserve the phone gallery strip. |
| `web/src/skill-motion.css` | Import the photographic layout rules. |
| `web/src/sections/useGalleryStrip.ts` | Disable dragging when all photographs fit. Restore dragging when the strip overflows. |
| `web/src/sections/ProcessSteps.tsx` | Give each stage equal scroll time. Coordinate the line, numbers, and copy without delayed reversal. |

The waves contain no decorative icons. Existing functional navigation controls remain available.
No Firebase, authentication, route definitions, domain models, or backend files change.

## Visual evidence

Frames are saved in `design/expressive-motion/`. They include the opening doors, public scenes, desktop planner, phone sheet, and wave transitions.
The phone sheet remains attached to the viewport with a measured zero-pixel gap.
Captured desktop and phone views have no horizontal overflow or browser errors.
Reduced motion displays all six process stages without a pinned scene.

Capezzone was also opened in an actual browser. Its photograph-led loader and editorial title informed the visual hierarchy.
The other reference pages were reopened for research. Their extracted text does not establish their animation timing.
This revision uses original curves and the existing HANDA palette rather than copied reference assets.

## Test revisions

The removed hall illustration had dedicated tests. Those tests now check the photograph, palette selection, keyboard access, and saved plan colors.
The desktop gallery test now checks four equal visible columns. Tablet and phone tests retain strip navigation and lightbox checks.
The loader test samples an animation time directly. A wall-clock delay produced an unreliable intermediate-frame assertion under concurrent tests.
The heading test now allows the 355 ms wave uncover period. The heading finishes within that period.
New wave checks cover stationary workspace geometry, cleanup, reduced-motion interruption, and desktop and phone brief panels.

## Release checks

The production build passes. The broad browser run reports 162 passes, six skips, and six failures. All six failures are resolved by the final targeted checks: 12 passes, 21 passes, and four wave checks. The skipped checks require external integration fixtures.

The build remains unchanged during the final checks. Palette persistence, room arrival, shared photographs, rapid navigation, and reduced motion pass. Visual captures report no console errors or horizontal overflow.


## Persistent Menu correction

The user reports that Menu disappears during downward scrolling. The header previously translated entirely above the viewport.

In web/src/public/setting-table.css, keep the header in place. Retract only the branding and link group. Keep the Menu control interactive.

Six navigation checks pass, including downward scrolling and menu clicks at 1440px and 390px. The production build passes. The 70 unit checks, four Sites checks, and native server module checks also pass.


## Photograph landing correction

The live older-browser check found a 2.14px landing difference. The destination photograph still moves during its own entrance.
`web/src/transitions/carryFrame.ts` now reads the destination frame during the short transfer. Both photographs meet at the same position.
The existing shared photograph effect remains intact. All six transfer checks pass, including interruption and history navigation.

## Published release

- Website: https://handa-albertos.vercel.app/
- Deployment: https://handa-kz5ug4hny-angelowww11s-projects.vercel.app/
- Published source: `01244f6`.
- Rollback: `rollback/before-expressive-motion-20261217`.
- Twelve final live checks pass. These cover the Menu control, photograph transfers, fallback landing, interruption, and history navigation.
- The live API rejects an unauthenticated `brief.list` request with HTTP 401.
- GitHub's complete check passes for the published source `01244f6` (run 50037050751). The earlier animation revision also passes (run 50035775656).
- The later corrections pass local production checks and live checks. The source build passes.

Vercel emits existing type-definition diagnostics during its separate function transpilation. The deployment reaches production, and the protected API responds correctly.
No backend configuration changes form part of this revision.

## Objective audit

| Requirement | Evidence |
| --- | --- |
| Restore the door opening and remove the loading edge gap | `IntroSequence.tsx`, `continuity.css`, door-opening frame, loader checks |
| Improve photographic movement and composition | Equal-column moodboard frame, reversible public scene checks, stable hover targets |
| Animate Celebration / Setting / Story | Scroll-driven entrance, letter rolls, photograph blending; public-scene and experience checks |
| Repair the process scroll sequence | Six equally timed stages, measured path, reverse-scroll and reduced-motion checks |
| Add planner transition variants | Page and local panel waves; desktop, phone, cleanup, and interruption checks |
| Preserve the liked photograph transfer | Six final live transfer checks; three repeated production fallback landing checks |
| Remove illustrated objects and decorative icons | EventForm render diff; no illustrated hall in the preview; plain wave SVG surfaces |
| Keep Menu visible during downward scrolling | Final live checks at 1440px and 390px; saved scrolled screenshots |
| Preserve functionality and Firebase | Source diff excludes backend, Firebase, domain, and route configuration; 70 unit checks pass |
| Save completed stages and publish | Separate pushed commits, rollback tag, verified production alias |

The visual frames are in `design/expressive-motion/`. The table above identifies the changed files and verification for the next chat.
