# Scroll and circular exposure revision

The nine supplied images define the scope. The public website uses continuous horizontal travel and drawn rules. The planning workspace uses circular exposures from the pressed control.

The existing palette remains paper #e6e5de, ink #242823, sage #d8ddcf, ivory #efe1c6, and olive #6b7561. Cormorant Garamond carries display text. DM Sans carries controls and data. The signature is an invitation seal that expands into the next planning view.

| Element and source | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Intro images, useVenueMotion.ts | Lead | Section enters | Scroll distance | Top travels right; bottom travels left | Each frame carries its image |
| Intro copy, useVenueMotion.ts | Support | Same scroll region | Scroll distance | Horizontal mask in the matching direction | Together with its photograph |
| Headline rows, useVenueMotion.ts | Lead | Scroll enters heading | Scroll distance | Opposing horizontal travel only | Filled and outlined type travel together |
| Heritage thread, useVenueMotion.ts | Lead | Heritage enters | Full section scroll | Draw, path shape, and highlight follow scrolling | One path owns every stroke |
| Process rules, useEditorialMotion.ts | Support | Process enters | Scroll distance | Left-to-right draw | Numbers rise from a lower rule after the upper rule starts |
| Process numbers, useEditorialMotion.ts | Lead | Rule begins | Scroll distance | Vertical rise only | No rotation or horizontal travel |
| Invitation statement, useEditorialMotion.ts | Lead | Statement enters | Scroll distance | Straight horizontal exposures | No diagonal motion |
| Moodboard images, useVenueMotion.ts | Lead | Card enters | Scroll distance | Full-height horizontal aperture and camera travel | One reveal per frame |
| Contact and footer, editorial motion | Lead | Bottom sections enter | 1800–2400ms | Readable masked type and slower letter decoding | The rules share the same scroll progress |
| Workspace route, motion.ts | Lead | Press | 760–860ms | Circle or ellipse reveals the next scene | Old scene stays behind the new scene |
| Workspace panel, motion.ts | Lead | Press | 480–560ms | Smaller circular exposure | All panel content arrives together |
| Invitation rings, shockwave.ts | Support | Same press | Same duration | Fine olive or brass rings trace the exposure edge | Together with the scene mask |

The canvas, live inputs, captions, and navigation do not translate. Their positions must remain stable during operation. Reduced motion removes spatial motion and decorative rings. New actions cancel the previous exposure and retain the latest destination.

The photo direction uses the architectural image framing in [Capezzone](https://www.capezzonearchitecture.com/) and [Prime](https://www.primes.com.au/). Continuous scroll progress uses [GSAP ScrollTrigger scrub](https://gsap.com/docs/v3/Plugins/ScrollTrigger/). The supplied Manila reference remains the source for opposing filled and outlined rows.

Verification must inspect intermediate frames, both scroll directions, mobile geometry, interruption, reduced motion, and planner controls. Static screenshots alone cannot prove timing or direction.

## Capture and interaction

The first interruption check finds a browser limitation. Named new snapshots exclude their live elements from pointer hit testing. Disabling pointer events on the overlay does not fix that limitation.

The final exposure captures the previous viewport only. An expanding hole removes that snapshot and reveals the live incoming page. A transparent matching frame preserves viewport bounds. Fine rings trace the hole. This keeps the canvas, navigation, and forms interactive during the exposure.

The bloom variant has two brass rings. The orbit variant expands an olive ellipse. The seal variant adds small registration marks. The ripple variant uses a tighter pair of olive rings. Panel changes use shorter timing than route changes. Public section navigation retains its scroll motion.

The implementation obeys the browser's [captured-element hit-testing rules](https://www.w3.org/TR/css-view-transitions-1/). Browser checks press another navigation control while the first exposure remains paused. They also verify cleanup after interruption and reduced motion.
