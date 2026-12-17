# Expressive motion revision

Status: active. The published website remains the previous revision until this work passes visual and functional checks.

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
