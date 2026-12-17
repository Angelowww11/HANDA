# Public gallery and motion refinement

Status: implementation complete; production verification in progress.

Rollback: `rollback/before-public-gallery-refinement-20261217` at `263684f`.

## Direction

The planner uses short sequential fades. The public venue website carries the richer motion.
The existing palette, typefaces, logo, and shared signup photograph transfer remain the design foundation.
No decorative icons or illustrated venue objects are added.

## Reference research

The Walton opportunity website was opened in a browser. Scroll captures show photographs gathering around central text and moving between compositions.
Its spatial photographic storytelling informs the new moodboard. HANDA uses its own event photographs, typography, layout, and movement.
The reference is https://opportunity.waltonfamilyfoundation.org/.
Capezzone was also reopened for photographic hierarchy: https://www.capezzonearchitecture.com/.
Browser observations support these descriptions. Extracted page text does not establish exact animation timing.

Applied skills include frontend-design, 60fps-animation, and the existing GSAP animation guidance.
Three subagents implement and verify the loader/Menu, process/experience, and planner/statement stages.

## File changes

| File | Result |
| --- | --- |
| `web/src/public/IntroSequence.tsx` | Slowly part the doors during loading. Hold a narrow gap until readiness, then fully open. |
| `web/src/public/useVenueScrollState.ts` | Use the actual light or photographic section beneath the fixed Menu position. |
| `web/src/public/menu-loader-refinement.css` | Coordinate Menu ink and fill on desktop and phone. |
| `web/src/sections/ProcessSteps.tsx` | Replace the box-shaped return with two shallow open curves. Keep scroll reversal and stage timing. |
| `web/src/sections/process-steps.css` | Refine stroke contrast, spacing, and the process composition. |
| `web/src/public/ExperienceScene.tsx` | Add a short contextual caption for each choice. |
| `web/src/public/useExperienceMotion.ts` | Coordinate letter entrances, selected-word rolls, photograph changes, and outer-word movement. |
| `web/src/public/experience-refinement.css` | Refine selected choices, caption spacing, and responsive type. |
| `web/src/services/motion.ts` | Remove planner wave orchestration. Use short sequential fades and preserve photograph transfers. |
| `web/src/public/useVenueMotion.ts` | Add reversible statement line rises and independent photograph movement. Remove the old gallery animation owner. |
| `web/src/public/useEditorialMotion.ts` | Remove the duplicate statement animation. |
| `web/src/public/MoodboardGallery.tsx` | Present eight photographic perspectives around a central invitation. Animate selected photographs into the viewer and between selections. |
| `web/src/public/moodboard-constellation.css` | Arrange the photographic collection and its responsive viewer. |
| `web/src/public/VenueWebsite.tsx` | Replace the four-column strip and old dialog with the new gallery component. |
| `web/AGENTS.md` | Record the latest user direction for the next chat. |

The eight perspectives use five existing event scenes and three detail crops. No stock assets or new runtime dependencies are added.
The viewer preserves photograph proportions with a counter-scaled image inside its moving crop.
It supports keyboard navigation, thumbnail choices, swipes, Escape, focus return, and reduced motion.

## Verification so far

The production build passes. Ten loader, actual Menu color, and public interaction checks pass.
Seven process and experience checks pass. Five simplified planner transition checks pass.
The broader planner check reports 23 passes; its intermediate room-frame timing check passes on recheck.
Two new viewer checks pass on desktop and phone. They verify proportional scaling, rapid changes, cleanup, focus return, and reduced motion.
The initial viewer test exposed lost keyboard focus during photo changes. Keeping the controls mounted fixes that problem.
Twenty-eight other production checks pass. The two initial viewer failures pass after the focus correction.

## Scroll alignment correction

Browser instrumentation identifies native scroll anchoring as the remaining jump. It moves the page by 201px after the correct section landing.
`web/src/public/scroll-anchor.css` disables native anchoring only inside the public website. `useVenueMotion.ts` imports that rule.
Four repeated checks keep the gallery and occasions aligned through 60 animation frames after landing.

The full browser run reports 177 passes, six integration skips, and one initial scroll-alignment failure. The two affected occasion checks pass on recheck.
The scoped correction addresses the measured cause. All 70 unit checks, four Sites checks, and native server module checks pass.
The final production build and live release checks follow this correction.
