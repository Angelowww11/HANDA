# HANDA planner and gallery update

[Open HANDA](https://handa-albertos.vercel.app/) · [Compare the source](https://github.com/Angelowww11/HANDA/compare/928fe17...ada0704) · [View the screenshots](../design/planner-usability)

## Try the planner

1. Open **Design studio** for the sample event Maya & Luis.
2. Select **Floor plan**.
3. Select **Full view** to see the entire room.
4. Select **Find seats** when the plan has fewer seats than guests.
5. Compare the seating plans and the sample estimates.
6. Select **Round tables**.
7. Select **Add 20 seats**.
8. Select **Undo** to remove the entire change.

The sample plan starts with 80 seats for 100 guests. The round table option adds two tables with ten seats each. The sample estimate changes from ₱41,900 to ₱45,500.

The planner tries additional chairs at existing tables, new round tables, and new banquet tables. It checks the sample stock, the room boundaries, other furniture and reserved areas. It keeps the existing furniture in place. It does not search every possible combination. The venue team must confirm the room, stock and price.

Select an item to move it by one grid interval. On a phone, open **Properties** for the movement controls. Press **Escape** to close the panel before you exit full view.

## Compare the screens

| Screen | Previous | Updated |
| --- | --- | --- |
| Studio at 390 px | [Before](../design/planner-usability/studio-before-390.png) | [After](../design/planner-usability/studio-after-390.png) · [Full view](../design/planner-usability/full-view-390.png) |
| Studio at 1366 px | [Before](../design/planner-usability/studio-before-1366.png) | [After](../design/planner-usability/studio-after-1366.png) · [Full view](../design/planner-usability/full-view-1366.png) |
| Brief at 390 px | [Before](../design/planner-usability/brief-before-390.png) | [After](../design/planner-usability/brief-after-390.png) |
| Find seats | New | [Phone](../design/planner-usability/seating-390.png) · [Desktop](../design/planner-usability/seating-1366.png) |
| Workspace | | [Overview](../design/planner-usability/overview-1366.png) · [Design board](../design/planner-usability/board-1366.png) |
| Gallery viewer | | [Phone](../design/planner-usability/viewer-390.png) · [Desktop](../design/planner-usability/viewer-1440.png) |

## Changes by file

The [workflow guide](requirements-and-kpis.md) describes the room and stock checks. The [motion research](motion-research.md) and [viewer notes](viewer-color-transition.md) describe the earlier transitions.

| Files under web/src | Change |
| --- | --- |
| public/MoodboardGallery.tsx, public/moodboard-constellation.css | Add pause and resume. Keep the active square in view. Reserve space for names and actions on short screens. |
| domain/seatingChoices.ts | Calculate exact seat options from the current draft. Keep locked tables and existing positions. |
| components/SeatingPreview.tsx, components/planner-editing.css | Show a plan, estimate and budget difference before the customer applies an option. |
| components/Overview.tsx, components/EventJourney.tsx | Show the next task, saved seats and event date together. Keep the calendar on the selected event. |
| App.tsx, customer-workspace.css | Improve event search, status filters and long names. |
| components/CreateEventPage.tsx, components/EventForm.tsx, components/brief-planner.css | Fit the occasion choices on phones. Return to review after a correction. Keep the draft when the customer opens the editor. |
| components/Studio.tsx | Support keyboard navigation. Open the selected section of the current brief. |
| components/FloorPlanner.tsx | Add full view, grid movement, seating comparison and one-step undo. |
| components/RoomCanvas.tsx | Fit the room to the available space. Keep placement coordinates independent of the entrance animation. |
| components/DesignBoard.tsx | Show the event photo, saved palette and furniture previews. Move focus to the catalog results. |
| components/studio-fit.css, main.jsx | Apply the compact layout on desktop and mobile. Keep the room and controls clear of each other. |

The tests in web/tests cover seating, the event brief, the workspace, room entry, full view, the design board and the gallery. The gallery checks measure both photographs during movement. They check the scale, opacity, filter and background.

## Verification

The production build and the TypeScript check passed. All 73 unit tests, four Sites tests and the server module check passed.

The first local browser run passed 126 checks. Six optional tests require real authentication or cloud writes. We left those tests off. A second browser run passed 24 checks, including two repeat gallery tests.

The screen review covered nine workspace views at 320, 390, 850 and 1366 pixels. Full view also passed at 1920 pixels. These checks used Chromium with simulated screen sizes.

The [Vercel deployment](https://handa-32vk4aqyd-angelowww11s-projects.vercel.app/) uses commit `ada0704`. All 31 deployment checks passed. Four repeat checks on the public address passed. The deployed API returned HTTP 401 for a signed-out request.

The separate Vercel function compiler still reports TS2688 for `node` and `vite/client`. Earlier deployment logs contain the same diagnostics. The application build passed.

## Recovery

The GitHub tag [rollback/before-planner-usability-928fe17](https://github.com/Angelowww11/HANDA/tree/rollback/before-planner-usability-928fe17) preserves the previous version. The [previous deployment](https://handa-12aomvecn-angelowww11s-projects.vercel.app/) contains the earlier application.

To restore the previous site, assign the production domain to the previous deployment. To restore the source, revert the update commits in reverse order on a new branch. Keep the published Git history. The update changes no Firebase settings or database rules.
