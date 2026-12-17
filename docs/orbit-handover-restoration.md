# Orbital gallery and public transition restoration

Status: published and verified. Final handoff: December 18, 2026.
Rollback: `rollback/before-orbit-gallery-20261217` at `0f62f9d`.

## User direction

Use the supplied Walton composition: small photographs in a circle, square accents, and a clear central heading.
Add orbit movement and photograph selection transitions. Repair the process stroke order, invitation entrance, and loader-to-homepage color change.
Keep the flat palette and simple planner fades.

## File changes

| File | Result |
| --- | --- |
| `MoodboardGallery.tsx` | Orbit eight upright photographs with varied sizes and four muted square accents. Pause for interaction, keyboard focus, the viewer, hidden tabs, and offscreen scenes. |
| `moodboard-constellation.css` | Keep a true circular path, counter-rotate photographs, reserve the center, and remove continuous movement under reduced motion. |
| `ProcessSteps.tsx` | Draw independent row strokes in sequence. The second stroke remains hidden until the first completes. Reverse them with scrolling. |
| `IntroSequence.tsx` | Match the homepage veil and camera. Reveal the live homepage through the opening doors. |
| `handover-refinement.css` | Use a separate dark loading underlay, a matching flat photo veil, and a transparent handover host. |
| `useVenueMotion.ts` | Expose the homepage title entrance during the opening. Give the invitation three paced rising lines and replay after leaving. |
| `VenueWebsite.tsx` | Import the handover rules. |
| `AGENTS.md` | Record the latest motion and composition requirements. |

The orbit uses CSS transforms. It requires no animation library or graphics dependency beyond the existing stack.
Photo selection preserves the existing enlargement, image exchange, keyboard navigation, and swipe controls.
Decorative squares appear only because the user explicitly requests them. No decorative icons are added.

## Verification

The initial production build passes. Fifteen gallery and spacing checks pass across five screen sizes.
The orbit checks sample 48 positions through a complete revolution. Photographs stay upright and clear of the heading and one another.
Eleven process checks pass, including upper-only drawing, lower-row entry, scroll reversal, and reduced motion.
Four handover and invitation checks pass on desktop and phone.
The actual loader and homepage veils both resolve to rgba(21,27,21,0.4). The measured final photo difference is below 0.42 RGB levels.
The invitation checks verify hidden lines, visible movement, settled text, and replay.
The broader public check reports 33 passes; its one incorrect test expectation is corrected before recheck.
The complete browser run reports 195 passes, six integration skips, and three failures.
The loader background and footer decoding assertions are corrected. Both pass on targeted checks.
The workspace navigation case passes unchanged on recheck.
The first live process run exposes an early read before its scroll update. The test now waits for section placement and polls the actual progress.
All six repeated live process checks pass. All three live viewer and keyboard checks pass.
The live orbit and handover checks pass across desktop and phone sizes.

Frames and test evidence are saved in `design/orbit-gallery/` and the ignored `qa/` directory.
No backend, Firebase, authentication, domain, or route configuration files change.


## Published release

- Website: https://handa-albertos.vercel.app/
- Deployment: https://handa-68gc2x5qg-angelowww11s-projects.vercel.app/
- Published runtime source: `edd7e40`.
- Stage commits: `b8b27b4`, `e027a5f`, and `edd7e40`.
- Rollback: `rollback/before-orbit-gallery-20261217`.
- Vercel confirms the production alias is Ready on December 18.

Two subagents implement and verify the process strokes and homepage/statement handover. The parent builds the orbit, reviews the combined scenes, and publishes the release.
The final handoff updates test timing, documentation, and saved frames. It does not require another runtime deployment.
