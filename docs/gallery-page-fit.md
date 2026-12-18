# One-screen gallery and final FAQ transition

Status: published and verified.
Rollback: `rollback/before-gallery-page-fit-20261218` at `240230e`.

## Result

The complete photograph circle fits below the header and above the captions.
A one-screen panel stays in view briefly during scrolling. It does not snap to a scroll position.
The photographs have stronger size differences. Six muted squares have different sizes and orbit outside the photographs.
The final FAQ question and its closing divider reveal together. Scrolling reverses and replays that transition.

## File changes

| File | Change |
| --- | --- |
| `web/src/public/MoodboardGallery.tsx` | Add the fitted panel and orbit space. Use varied photograph sizes and six square accents. Keep photograph controls and viewer behavior. |
| `web/src/public/moodboard-constellation.css` | Size the circle from available width and height. Reserve header and caption space. Remove the 600px minimum. Keep the panel visible briefly. |
| `web/src/public/faq-refinement.css` | Replace the final static border with a closing rule that uses the final question's reveal progress. |
| `web/tests/browser/gallery-page-fit.spec.mjs` | Check nine screen sizes through 48 orbit positions. Check screen boundaries, text clearance, varied sizes, and the held panel. |
| `web/tests/browser/orbit-gallery.spec.mjs` | Check six squares. Keep rotation, viewer, and reduced-motion coverage. Save routine screenshots outside tracked design files. |
| `web/tests/browser/scroll-orbit-refinement.spec.mjs` | Drive scroll checks from the gallery section while its visible panel stays fixed. |
| `web/tests/browser/constellation-viewer.spec.mjs` | Observe photograph flights before clicking so a fast completed flight does not cause a false failure. |
| `web/tests/browser/faq-motion.spec.mjs` | Check the final question and closing rule during entry, completion, reversal, keyboard use, and reduced motion. |

The reduced-motion layout uses one screen without the held scroll interval or continuous orbit.
No Firebase, backend, data, route, or Design Studio files change.

## Verification

The production build passes. All 24 production browser checks pass.
The tested screen sizes include 1903×910, 1440×900, 1366×768, 1280×600, 1073×782, 768×1024, 390×844, 390×568, and 844×390.
All photographs and squares remain inside the available frame during a full rotation.
Photographs remain upright and clear of the central text and one another.
The viewer preserves photograph proportions, keyboard controls, and reduced-motion cleanup.
Three additional checks pass on the deployed site, including the supplied screen size, a phone, and the final FAQ transition.
The homepage returns HTTP 200. The private brief endpoint rejects an unauthenticated request with HTTP 401.

## Saved stages

- `51de8f4`: Animate the final FAQ divider with its question.
- `325ca5e`: Fit the photograph circle into one screen and add varied square accents.

A subagent fixes and verifies the FAQ transition. The parent implements the gallery, reviews the layouts, and publishes the update.

## Published release

- Website: [Handa](https://handa-albertos.vercel.app/).
- Deployment: [verified build](https://handa-k2cgx8xq7-angelowww11s-projects.vercel.app/).
- Runtime commit: `325ca5e`.
- Deployment ID: `dpl_7nj5gwwdWX6oHqrS7cKsPfFmj8rM`.
- Rollback tag: `rollback/before-gallery-page-fit-20261218`.

Vercel confirms the deployment is Ready. The public Handa address points to this build.

## Refresh and spacing follow-up

Runtime `17357f2` remembers a completed or skipped intro in session storage.
Refreshing the page does not repeat the intro in the same browser tab session.
A fresh session can play the intro again. Blocked storage does not prevent the page from opening.

The desktop gallery now uses 80px top padding, 32px bottom padding, and 10px grid gaps.
This reduces the upper empty space while preserving the header clearance and complete circle.
The production build and all ten intro and screen-fit checks pass.

Changed files: `SiteApp.tsx`, `moodboard-constellation.css`, and `intro-session.spec.mjs`.

## Review images

- [Desktop](../design/gallery-page-fit/desktop.png)
- [The supplied screenshot size](../design/gallery-page-fit/reference-size.png)
- [Short screen](../design/gallery-page-fit/short-screen.png)
- [Phone](../design/gallery-page-fit/phone.png)
- [Landscape phone](../design/gallery-page-fit/landscape.png)
- [Final FAQ divider](../design/gallery-page-fit/faq-last-row.png)
