# Scroll orbit, flowing steps, and AI preview placeholder

Date: December 18, 2026.
Status: published and verified.
Rollback: `rollback/before-scroll-orbit-refinement-20261218` at `913d8ae`.

## Direction

Enlarge the photographs inside a circle that fits the screen. Turn it with scrolling and reverse it when scrolling upward.
Use matching waves behind the planning steps. Extend both rows beyond the viewport edges.
Start YOUR WAY as joined words. Separate them with scrolling, then raise the choices and reveal the button.
Give the FAQ a visible entrance and smooth disclosure movement.
Replace the inspiration links input with an honest AI preview placeholder.

The [Walton reference](https://opportunity.waltonfamilyfoundation.org/) informs the circular photograph composition and scroll movement.
The reference is inspected in a browser. Its photographs enter around the central copy during scrolling.
Handa retains its event photographs, typography, muted squares, and existing viewer controls.
The [Capezzone reference](https://www.capezzonearchitecture.com/) informs the YOUR/WAY sequence.
Its joined title separates horizontally while the choices rise. The button appears afterward.
Five scroll positions and the hover state are inspected in a browser.

## File changes

| File | Change |
| --- | --- |
| `web/src/public/MoodboardGallery.tsx` | Add a reversible 156-degree scroll turn. Strengthen the photograph entrance. Preserve selection, keyboard, swipe, and enlargement behavior. |
| `web/src/public/moodboard-constellation.css` | Fit the circle to the screen. Enlarge photographs to 21–26% of its width. Keep them upright and clear of the heading. |
| `web/src/public/useExperienceMotion.ts` | Separate the joined title with scrolling. Raise whole rows and reveal the button last. Reverse the sequence with scrolling. |
| `web/src/public/experience-refinement.css` | Give the desktop scene a sticky photographic stage and 180 viewport heights of scroll travel. Keep the phone scene unpinned. |
| `web/src/public/ExperienceImages.tsx` | Give photograph exchanges a 900ms blend and a 1500ms camera movement. Preserve interruption handling. |
| `web/src/sections/ProcessSteps.tsx` | Draw matching wave rows through six measured chapter centers. Enter from the screen edge before revealing01. Preserve sequential drawing and reversal. |
| `web/src/sections/process-steps.css` | Extend the stroke beyond both screen edges. Place it behind the numbers and copy. Remove opaque number backgrounds. |
| `web/src/public/useFaqMotion.ts` | Coordinate heading, question, and rule entrances. Replay them after leaving. Preserve native disclosure state and keyboard actions. |
| `web/src/public/faq-refinement.css` | Add text windows and 250ms disclosure movement. Remove the opening margin jump. |
| `web/src/public/VenueWebsite.tsx` | Connect the FAQ hook and text windows. Preserve all questions and answers. |
| `web/src/public/useEditorialMotion.ts` | Remove the previous FAQ animation owner to prevent competing transforms. |
| `web/src/components/EventForm.tsx` | Replace the visible inspiration links input. Preserve saved links and all other brief controls. |
| `web/src/components/AIEventPreviewPlaceholder.tsx` | Show the future preview concept with current wishes, picture count, and layout status. Keep generation disabled. |
| `web/src/components/ai-event-preview-placeholder.css` | Give the placeholder a flat, responsive planner layout. |
| `web/tests/browser/scroll-orbit-refinement.spec.mjs` | Check scroll rotation, reversal, larger photographs, screen fit, and reduced motion. |
| `web/tests/browser/faq-motion.spec.mjs` | Check desktop and phone entrances, replay, keyboard actions, and reduced motion. |
| `web/tests/browser/ai-preview-placeholder.spec.mjs` | Check disabled generation, no requests, saved link retention, and picture uploads. |
| `web/tests/browser/process-restoration.spec.mjs` | Check all six anchors, full-width matching waves, the edge lead-in, sequential drawing, and reverse scrolling. |
| `web/tests/browser/experience.helpers.mjs` | Reach the completed scroll pose before checking the scene controls. |
| `web/tests/browser/experience-split-scroll.spec.mjs` | Check joined words, measured separation, rising choices, reversal, phone arrival, keyboard focus, and reduced motion. |
| `web/tests/browser/anniversary-motion.spec.mjs` | Check the controls after the requested scroll sequence and after screen rotation. |
| `web/tests/browser/experience-cinematic.spec.mjs` | Check photograph changes after the scroll sequence. |
| `web/tests/browser/public-scene-motion.spec.mjs` | Check rapid choice changes after the scroll sequence. |
| `web/tests/browser/motion-continuity.spec.mjs` | Check the completed scene and settled gallery placement before hover checks. |
| `web/tests/browser/constellation-viewer.spec.mjs` | Wait for the actual deep-link placement before selecting a moving photograph. |
| `web/tests/browser/setting-public.spec.mjs` | Check the paused hover pose after the scroll position settles. |

## Scope

The AI preview is a placeholder. It does not generate an image or call a service.
No Firebase, authentication, route, domain, or backend configuration files change.
The Design Studio appearance and shared photograph transition remain intact.
Reduced motion removes the orbit and large entrances while keeping all content and controls available.

## Saved stages

- `81acd07`: Replace the inspiration links input with the AI preview placeholder.
- `f78207a`: Draw the flowing process curve behind the six steps.
- `6b5af54`: Add scroll rotation and the YOUR/WAY and FAQ entrances.
- `dd387a3`: Enlarge the photographs inside a fitted circle and keep photograph selection stable.
- `5038c4c`: Extend matching process waves beyond both screen edges.
- `9847c86`: Match the Capezzone scroll sequence and preserve the gallery copy.

Three subagents implement and verify the process curve, FAQ motion, and AI placeholder.
The parent implements the orbit, reviews the combined changes, and publishes the release.
The final motion agent completes the Capezzone-style sequence after direct reference research.

## Verification

The production build passes. All 70 unit tests pass.
Fourteen gallery, viewer, experience, loader, and invitation checks pass.
The scroll rotation checks pass. All seven process checks pass.
All three FAQ checks pass. The placeholder and existing picture checks pass.
A broader earlier run finds 199 passes, six integration skips, and seven failures.
The later gallery, draft-placement, and hover corrections pass their focused checks.
The fitted gallery passes 12 checks across desktop, tablet, and phone.
A 1200ms trace of the settled orbit records zero Layout events and zero Paint events.
The final combined run passes 48 checks. The phone-rotation check passes after waiting for the resize refresh.
Nine checks pass against the final deployment. They cover the split sequence, phone arrival, keyboard focus, reduced motion, orbit, and process waves.
The homepage returns HTTP 200. The private brief endpoint rejects an unauthenticated request with HTTP 401.

## Published release

- Website: [Handa](https://handa-albertos.vercel.app/).
- Deployment: [verified build](https://handa-d2mvpmvuf-angelowww11s-projects.vercel.app/).
- Runtime commit: `9847c86`.
- Deployment ID: `dpl_3uEueHPGL9dWRPxqEtfwAv8SRyRy`.
- Rollback tag: `rollback/before-scroll-orbit-refinement-20261218`.

Vercel confirms the deployment is Ready. The public Handa address points to this build.
The final handoff adds test timing, these notes, and review images. It does not change the deployed runtime.

## Review images

- [Fitted desktop orbit](../design/scroll-orbit-refinement/gallery-desktop.png).
- [Fitted phone orbit](../design/scroll-orbit-refinement/gallery-phone.png).
- [Matching full-width waves](../design/scroll-orbit-refinement/process-desktop.png).
- [Joined title](../design/scroll-orbit-refinement/experience-joined.png).
- [Separating title and rising choices](../design/scroll-orbit-refinement/experience-middle.png).
- [Completed scene](../design/scroll-orbit-refinement/experience-final.png).
- [AI preview placeholder](../design/scroll-orbit-refinement/ai-placeholder-phone.png).
