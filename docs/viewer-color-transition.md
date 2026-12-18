# Viewer photographs, thumbnails, and refresh behavior

The selected photograph moves from its square thumbnail into the main image frame.
The previous photograph returns to its thumbnail. Counter-scaling preserves photograph proportions during both movements.
The image frame uses the same light paper background throughout the transition.

All gallery, viewer, and thumbnail photographs use their natural colors without a saturation filter.
Named thumbnails remain fully opaque. Their width is 96–128px, with square photographs and 11px labels.
The row reserves sufficient height for the square images and names. It scrolls horizontally when space is limited.
The initial gallery-to-viewer enlargement remains available. Keyboard, rapid selection, and reduced motion remain usable.

The intro now plays once per browser tab session. Refreshing a completed or skipped intro does not replay it.
Desktop gallery spacing uses 80px above, 32px below, and 10px gaps.

## Files

| File | Change |
| --- | --- |
| `web/src/SiteApp.tsx` | Remember intro completion in session storage. Keep a safe fallback when storage is blocked. |
| `web/src/public/MoodboardGallery.tsx` | Move both photographs between the image frame and their thumbnail boxes. Preserve their proportions. |
| `web/src/public/moodboard-constellation.css` | Use the paper backing and natural image colors. Enlarge named thumbnails. Remove thumbnail fading. Rebalance the gallery spacing. |
| `web/tests/browser/intro-session.spec.mjs` | Check initial playback, refresh suppression, and a new browser session. |
| `web/tests/browser/viewer-color.spec.mjs` | Check natural colors, the paper backing, rapid replacements, and thumbnail sizes on desktop and phone. |
| `web/tests/browser/constellation-viewer.spec.mjs` | Preserve the initial enlargement check while using in-place replacement afterward. |

## Verification and history

The production build passes. All five viewer, color, thumbnail, and refresh checks pass.
The spacing update also passes the nine screen-fit checks.
No Firebase, domain, data, routing, or Design Studio configuration files change.

- `17357f2`: Save intro completion and reduce the upper gallery space.
- `339f10d`: Crossfade photographs without tint shifts and enlarge the named thumbnails.
- `47a45cf`: Restore the requested box movement and square thumbnails while retaining the color and paper-background fixes.

Earlier versions remain in GitHub history.

## Published release

Website: [Handa](https://handa-albertos.vercel.app/).
Runtime commit: `47a45cf`.
Deployment: [verified square-thumbnail build](https://handa-12aomvecn-angelowww11s-projects.vercel.app/).

Three viewer and refresh checks pass on the deployed build.
Three updated compatibility checks also pass with the new refresh behavior.
The public address points to the verified deployment.
Four checks pass against the restored box transition and square-thumbnail deployment.
Reviewed thumbnail images are saved in `design/gallery-page-fit/viewer-squares-desktop.png` and `viewer-squares-phone.png`.
