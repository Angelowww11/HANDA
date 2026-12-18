# Handa motion and layout review

[Open the comparison site](https://handa-a92a1ejic-angelowww11s-projects.vercel.app/) or [compare the code with the starting version](https://github.com/Angelowww11/HANDA/compare/8d0b009...design/handa-motion-overhaul).

The branch starts at `8d0b009`. Vercel serves the preview from `4c5b255`. The production site and the Firebase configuration stay unchanged.

## Audit in order of impact

1. The event brief lost visual continuity when customers changed occasions. On a phone, the photo sat below the form.
2. Studio tabs waited for a room exit. A second selection could interrupt the first. Empty locked rooms invited customers to add tables.
3. The phone layout cut off five report names. The room camera compressed the tables and showed two entrance labels.
4. The event list, forms and reports faded together. The page movement gave few clues about what had changed.
5. The planning line crossed the instructions. The footer changed letters, and repeated contact notices took space from the form.
6. Repeated summaries and large empty panels pushed the next action down the screen.

## Phone comparisons

| Screen | Before | After |
| --- | --- | --- |
| Event brief | ![Brief before](before-birthday390.png) | ![Brief after](birthday390.png) |
| Design Board | ![Board before](before-board390.png) | ![Board after](board390.png) |
| Room preview | ![Room before](before-preview390.png) | ![Room after](preview390.png) |
| Owner reports | ![Reports before](before-analytics390.png) | ![Reports after](analytics390.png) |

[Expanded event details](expanded390.png) · [Gallery](gallery390.png) · [Quotation](quotes390.png) · [Contact](contact390.png)

## Laptop comparisons

[Original brief](before-birthday1440.png) · [Updated brief](birthday1440.png) · [Photo exchange at 203 ms](in-motion1440.png) · [Overview](overview1440.png) · [Design Board](board1440.png)

![Square gallery view and thumbnails](gallery1366.png)

## Changes by file

The file names below refer to `web/src` unless a row specifies a different path.

| File | Change |
| --- | --- |
| `public/MoodboardGallery.tsx` | Retain the two moving photos. Reveal the new description in reading order. |
| `public/moodboard-constellation.css` | Size the main square to the available height. Center the square thumbnails when they fit. Keep horizontal scrolling on phones. |
| `sections/ProcessSteps.tsx` | Measure the number positions. Route the mobile line through the margin between numbers. Keep the two desktop rows sequential. |
| `public/VenueEditorial.tsx` | Move the letters without substituting other letters into the name. |
| `public/VenueWebsite.tsx`, `public/public.css`, `public/venue-editorial.css` | Consolidate contact notices, use the phone width and increase the occasion control size. |
| `components/BriefPhotograph.tsx` | Keep the previous photo while the browser decodes the next photo. Slide both photos together for 480 ms. Cancel stale animations. |
| `components/EventForm.tsx`, `components/CreateEventPage.tsx`, `components/Overview.tsx` | Reuse the photo exchange. Put the preview before the fields on phones. Add a control for the package, venue and budget. |
| `components/useWorkspaceMotion.ts` | Remove the second mask and temporary opacity change. Shorten the first heading and photo entrances. |
| `services/motion.ts`, `skill-motion.css` | Move the changed information. Keep navigation and the editing canvas still. Track card positions through list filters. |
| `components/Studio.tsx`, `transitions/RoomArrival.tsx` | Keep the room entrance. Reserve the shorter exit for page changes. Accept the latest tab selection. |
| `components/DesignBoard.tsx` | Pair each style with a photo and finish sample. Name each catalog preview control. |
| `components/FloorPlanner.tsx` | Explain empty locked rooms. Offer the seating comparison when a phone user needs more seats. |
| `components/RoomWalkthrough.tsx`, `components/room-walkthrough.css` | Fit the camera to the room proportions. Scale the table height and use one entrance label. |
| `main.jsx`, `planner-edition.css`, `event-refresh.css` | Apply the responsive layouts to the brief, sign-in, report tabs, style samples and document pages. |
| `web/tests/browser/planner-edition.spec.mjs`, `page-wave.spec.mjs` | Check both photo layers, rapid choices, direction, reduced motion, report controls and stationary page surfaces. |
| `web/tests/browser/viewer-color.spec.mjs`, `spacing-symmetry.spec.mjs` | Check square geometry. Keep test captures separate from the saved design comparisons. |

## Design references

The [BBF](https://bbf.com/) and [Capezzone](https://www.capezzonearchitecture.com/) references informed the decision to keep controls stable while photographs move. The [Walton Foundation](https://opportunity.waltonfamilyfoundation.org/) and [Simplyworks](https://www.simplyworks.agency/) references informed how a small picture connects to a larger view. [Primes](https://www.primes.com.au/) and the [Awwwards collection](https://www.awwwards.com/websites/transitions/) informed the spacing and transition review. Handa uses its own photographs, type and existing motion libraries.

## Verification

- The production build, local TypeScript check, 73 unit tests, four Sites tests and server module check passed.
- The first browser run passed 246 checks. Three checks expected page fades. One check found the mobile line stopped before the screen edges.
- The revised checks require actual movement inside an opaque workspace. The full-width line check retains its original geometry requirements.
- All four checks passed on repeat. A focused production build run passed 77 checks. After the last photo mask correction, 47 local checks passed.
- The Vercel preview passed 13 browser checks. The gallery used a square of 485 pixels at 1366 × 768 and about 304 pixels at 390 × 844.
- The checks used Chromium at simulated phone and laptop dimensions. They included keyboard navigation, fast changes, reduced motion, and the demo booking workflow.
- Six optional tests require real accounts or cloud writes. They stayed off to protect live data. The checks did not use physical phones.
- The Vercel function compiler still reports TS2688 for `node` and `vite/client`, as in the [previous report](../../docs/planner-usability.md). The preview returned HTTP 200. The API returned the expected HTTP 405 for a read-only GET request.

## Compare or return to the previous version

Open the [starting commit](https://github.com/Angelowww11/HANDA/commit/8d0b009) to inspect the original files. Use the production site for the existing release. Keep the comparison branch separate until the design review is complete.
