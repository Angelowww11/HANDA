# HANDA prototype review

## December 15 invitation motion and planner controls

final result: passed

The reviewed prototype has no remaining actionable P0, P1, or P2 findings. The existing venue identity and original logo remain.

### Rendered evidence

- The reference and revised opening captures appear together in the image review. The references are BBF, Capezzone Architecture, and BeeVrac.
- Desktop review captures use 1440 × 900 pixels at 1× density. Phone captures use 390 × 844 pixels.
- Startup logo checks also cover 844 × 390 landscape. The static logo and introduction logo differ by less than one pixel.
- The short-viewport planner capture uses 1280 × 500 pixels. The numbered canvas capture uses 1280 × 900 pixels.
- The browser runner records the actual animations. The review checks intermediate invitation frames, thread movement, rapid selections, and panel transitions.
- Selected captures: [invitation](design/invitation-loader.png), [opening](design/invitation-opening.png), [flowing thread](design/invitation-thread.png), [mobile menu](design/invitation-mobile-menu.png), [event creation](design/invitation-create.png), [table editor](design/planner-editor.png), and [numbered tables](design/planner-numbered-tables.png).

### Motion findings

| Before | After | Why |
| --- | --- | --- |
| The session flag suppresses the loader after the first visit. | Play the invitation on a fresh homepage document. | Returning users can see the intended entrance. |
| The startup logo changes position when React starts. | Match its coordinates at three viewport sizes. | The original logo no longer jumps. |
| The initial HTML and final stylesheet reserve different scrollbar space. | Use the same critical layout rules before styles arrive. | The delayed-stylesheet check removes a 7.5px logo-position difference. |
| The header progress line remains when navigation retracts. | Remove the public reading-progress line and its scroll updates. | The creation step indicator remains; the header no longer leaves a line. |
| The line finishes drawing and then appears static. | Morph one shared path and move two ink segments while visible. | The thread has continuous, connected movement. |
| `ExperienceImages.tsx` forces interrupted wipes to full coverage. | Continue the current opacity across four fixed layers. | Rapid selections keep a continuous photograph blend. |
| `IntroSequence.tsx` updates an inherited progress variable each frame. | Update the rail and path directly. | Smaller updates avoid unnecessary inherited style work. |
| Global easing shortens the intended loader hold. | Use a linear master clock and a separate fade curve. | The invitation remains visible while its panels begin opening. |
| Workspace text dims after its curtain has already opened. | Remove the second text entrance. | Forms, headings, and the canvas remain calm and readable. |
| Public and planning changes use disconnected visual treatments. | Carry the same invitation, photograph, and thread through route changes. | Major transitions share one theme. |
| A hidden saved pause choice can suppress motion. | Remove visible motion controls and use the operating system preference. | The requested motion remains available without a floating toggle. |

**Review decision: Approve.** The main route invitation uses deliberate longer timing because the user requests cinematic page changes. Frequent panel phases stay below 300ms. The local SVG morph has no equivalent transform-only geometry change. Its offscreen pause and measured scroll path constrain its cost.

### Planner findings

| Finding | Correction | Evidence |
| --- | --- | --- |
| The right-click editor cannot scroll through all controls. | Give the anchored dialog its own contained scroll area. | The short-viewport check scrolls the editor while the page and canvas stay still. |
| Dining sets use a fixed included chair count. | Store each table’s actual chair count within catalog limits. | Seats, materials, stock, colors, snapshots, and export checks pass. |
| Tables lack visible numbers. | Add unique editable numbers with automatic defaults. | The canvas, placement list, and PDF retain the numbers. |
| Duplication checks default chairs before applying the saved count. | Apply the saved count before shared stock validation. | The reduced-chair stock regression passes. |
| Clicking Save dismisses the editor before its pending value commits. | Blur the focused field before dismissal. | A pending value of five saves as five. |
| New table fields lack their own invalid state. | Add field-specific messages, linked descriptions, and `aria-invalid`. | Existing invalid-number and capacity checks cover the fields. |

### Fidelity review

| Surface | Result |
| --- | --- |
| Typography | Existing Cormorant and DM Sans remain. Menus and card captions retain a stable reading position. |
| Layout | The invitation opens around the photograph. The editor remains within the viewport. Number badges stay upright. |
| Colors | Existing ink, linen, sage, and muted event colors remain flat. The revision adds no shadows, gradients, or bevels. |
| Images | The original business logo and event photographs remain. The experience backing uses the same crop as its visible Wedding layer. |
| Content | Existing venue text, captions, package choices, and the six-step event flow remain available. |

### Validation

The production build and TypeScript checks pass. The checks cover 50 browser scenarios, 35 domain cases, and four hosting cases.

The motion regressions cover startup continuity, the visible loader hold, moving and offscreen lines, interrupted image changes, stable text, and operating system preference changes. The planner regressions cover scrolling, field validation, direct saving, duplication, undo, reload, stock, and PDF quantities.

All 18 published-site checks pass on Vercel. They cover desktop, phone, landscape, public navigation, event creation, motion, planner controls, and PDF exports.

The loader test samples native opacity at 150ms and checks recorded blend frames. Scroll tests wait for the font-aware destination. Export tests use the rendered navigation after reload.

The local scroll sample records a 16.7ms 95th-percentile frame interval. [The research record](docs/motion-research.md) contains the figures and their limits. [The choreography record](docs/motion-choreography.md) contains the complete timelines.

## December 15 motion continuity after the BBF review

final result: passed

The reviewed flows have no remaining actionable P0, P1, or P2 findings. All 74 checks pass.

### Source and rendered evidence

- The review inspects [BBF](https://bbf.com/), its menu, and its About page. It also replays [Capezzone Architecture](https://www.capezzonearchitecture.com/) and the earlier [BeeVrac](https://beevrac.fr/) evidence.
- Source and implementation captures use 1440 × 900 pixels at 1× density. The menu, photographic handover, moving text, and cards receive focused review.
- The supplied introduction image measures 1865 × 581 pixels. The repaired introduction uses the same viewport and photograph position.
- The supplied experience image measures 1561 × 671 pixels. The revised experience uses the same viewport and a settled section position.
- Both supplied images appear beside their revised captures in the same image results. The text, photograph, and caption remain visible.
- Phone captures use 390 × 844 pixels at 1× density. The review checks the centered experience and the complete mobile menu.
- The loader review compares BBF and Capezzone handovers with Alberto’s handover. A separate capture checks an actual intermediate crossfade frame.
- The interactive preview remains unavailable in this chat. The project’s browser runner supplies rendered recordings, screenshots, and frame measurements.
- Selected captures: [introduction](design/continuity-introduction.png), [experience](design/continuity-experience.png), [loader crossfade](design/continuity-loader-crossfade.png), [phone](design/continuity-mobile.png), and [mobile menu](design/continuity-mobile-menu.png).
- Raw recordings, frame captures, and performance measurements remain in the ignored `qa/motion-audit` directory.

### Findings and corrections

| Priority | Finding | Correction | Evidence |
| --- | --- | --- | --- |
| P1 | The SVG line jumps from hidden to complete. | Disable integer rounding for its normalized dash offset. | Frame samples contain gradual fractional positions. |
| P1 | The loader exposes the homepage before the photograph is ready. | Wait for decoded photographs and fonts, then overlap the exit and entrance. | Delayed-image checks retain a loaded photograph during the fade. |
| P1 | Different photograph crops and zoom clocks create a double image. | Match the photograph geometry and use one zoom tween. | Desktop and phone frame samples keep alignment within one pixel. |
| P1 | An empty grid row appears to contain missing text. | Place the existing welcome text, note, and action beside the detail photograph. | Equal-viewport comparison retains all content. |
| P1 | Resize restoration overrides a newer section request. | Give recent section navigation priority and clear it after manual scrolling. | The concurrent resize and navigation check reaches the requested section. |
| P2 | Scroll frames change inherited styles and repeatedly read section geometry. | Cache geometry and update the local progress element and separate background surface. | The measured scroll path uses less layout and style time. |
| P2 | Header position and colors change abruptly. | Keep fixed geometry and blend local colors. Retract links after pointer departure. | Hover, keyboard, Escape, and theme checks pass. |
| P2 | The Menu control misses hover when the pointer already sits inside the header. | Handle pointer entry on the Menu control as well as the header. | The regression reproduces the failure before the fix and passes after the fix. |
| P2 | Card and experience motion lacks separation and response. | Animate card frames, photographs, and letters separately. | Pointer checks keep captions still while photographs move. |
| P2 | The loader logo sits off center during the local review. | Center its existing image with automatic inline margins. | The revised loader recording retains the original logo. |

### Fidelity review

| Surface | Result |
| --- | --- |
| Typography | Existing Cormorant and DM Sans fonts remain. Separate line and letter masks preserve readable text. |
| Spacing and layout | Existing text now fills the empty introduction row. Desktop and phone experience groups retain their centers and visible actions. |
| Colors | Muted linen, sage, brown, and ink remain flat. Header colors blend between sections. No decorative shadows, gradients, or bevels appear. |
| Images | The original logo remains unchanged. Optimized photographs retain the existing subjects and crops. Both loader photographs use the same geometry. |
| Content | All supplied content remains. Venue celebrations stay central. Existing captions identify illustrative photographs and unverified venue details. |

The reference comparison uses normal English for its caveats. Alberto’s adapts the references’ timing, continuity, and photographic movement. Its branding, imagery, typography, and venue content intentionally differ from the source websites.

### Performance comparison

The same Chromium scroll path uses a 1440 × 900 viewport without video recording. The final run measures 0.540 seconds of style recalculation, versus 3.437 seconds before. Main-thread task time falls from 4.792 to 1.833 seconds. The sampled 95th-percentile frame interval falls from 33.3 to 16.8 milliseconds.

These development measurements do not guarantee a frame rate on every device. [The research record](docs/motion-research.md) contains the method, full figures, sources, and implementation decisions.

### Validation

The production build and TypeScript checks pass. Frame checks verify the loader alignment, image readiness, crossfade, gradual line drawing, moving words, and card response.

The loader check starts before image loading completes. It measures alignment while both photograph layers are visible. Opaque preparation frames remain outside that alignment comparison.

All 40 browser checks, 30 domain checks, and four hosting checks pass. The complete planning workflow retains package choices, stable canvas measurements, chair colors, layers, agreements, and payment demonstrations. Reduced motion, keyboard navigation, phone rotation, and form guidance remain available.

## December 15 motion polish after reference replay

final result: passed

The reviewed flows have no remaining actionable P0, P1, or P2 findings. All 68 checks pass.

### Source and rendered evidence

- Source captures come from [BeeVrac](https://beevrac.fr/), its [about page](https://beevrac.fr/a-propos-de-beevrac/), and [Capezzone Architecture](https://www.capezzonearchitecture.com/).
- The review records both homepages, scrolling scenes, and inner pages. The source files remain in the ignored `qa/motion-audit` directory.
- Desktop captures use 1440 × 900 CSS pixels and 1× density. Phone captures use 390 × 844 pixels. Landscape captures use 844 × 390 pixels.
- The source and implementation appear together in the image result that contains `cape-scene-3.png` and `polished-manifesto.png`.
- The comparison checks the source’s two-row heading, photographic rhythm, moving lines, and layered transitions. Alberto’s retains its existing typography, colors, content, and imagery.
- The full-size phone capture provides a focused review of the text, links, fixed header, and main action. A further crop adds no useful detail.
- The interactive preview is unavailable in this chat. The project’s browser runner records and captures the rendered website.
- Final implementation captures: [desktop](design/motion-polish-desktop.png), [phone](design/motion-polish-mobile.png), and [landscape](design/motion-polish-landscape.png).
- The revised landscape capture retains the experience section after rotation. Its text and main action clear the fixed header.

### Findings and corrections

| Priority | Finding | Correction | Evidence |
| --- | --- | --- | --- |
| P1 | Direct links resolve before the font layout and pin spacing. | Resolve the section after both complete. | Direct-link checks at 390, 768, and 1440 pixels. |
| P1 | The experience links require extra scrolling to appear. | Replace the second pinned scene with a complete timed entrance. | Entry captures and visibility checks. |
| P1 | Photograph layers can cover the text. | Keep the image stack inside its own lower stacking context. | Revised desktop and phone captures. |
| P1 | Changing photographs can expose the empty background. | Retain the outgoing image until the incoming image covers it. | Wipe and settled captures. |
| P2 | Separate card movements compete for position and angle. | Use one scroll tween for these properties. | Anniversary capture and scene recording. |
| P2 | A full-heading mask clips or misaligns the manifesto rows. | Give each original row a separate mask. | Revised source and implementation comparison. |
| P2 | Desktop Home navigation can stop before the top. | Remove competing native smooth behavior and lock the programmed return. | Endpoint recording and repeated Home checks. |
| P2 | Phone rotation changes the visible section. | Restore the section and relative position after the layout refresh. | Rotation regression and landscape capture. |

### Fidelity review

| Surface | Review |
| --- | --- |
| Typography | Existing Cormorant and DM Sans faces remain. Separate line masks preserve line spacing and italic rows. |
| Spacing and layout | The original page structure remains. Mobile links and actions share a center. The fixed header clears the content. |
| Colors | A shared paper surface blends between muted colors. Transition layers remain flat and solid. |
| Images | Existing local photographs retain their subjects and crops. The original Alberto’s logo remains unchanged. |
| Content | The website focuses on the events venue. The 15-year statement and prototype labels remain. |

### Verification

- [x] Capture and open both reference websites and their inner pages.
- [x] Compare the source and implementation together.
- [x] Correct the text and photograph layering findings.
- [x] Complete the final browser checks and responsive captures.

All 34 browser checks, 30 domain checks, and four hosting checks pass. The final recorded desktop flow reports no application errors.

The review adapts the references’ motion to Alberto’s existing identity. It does not claim a literal visual clone of either reference.

## December 15 anniversary, motion, and form guidance

final result: passed

The current build has no actionable P0, P1, or P2 findings in the reviewed flows.

### Evidence and comparison

- Sources: [BeeVrac](https://beevrac.fr/), its [about page](https://beevrac.fr/a-propos-de-beevrac/), and [Capezzone Architecture](https://www.capezzonearchitecture.com/).
- The user also supplied mobile layout and form-error screenshots. Their paths end in `8e23d7d2-b82d-42fa-b499-5227c867b909/image-1.png` and `image-2.png`.
- Implementation: the production build at `http://127.0.0.1:5174/`.
- The source and implementation appear together in the browser result titled “Reviewing the settled reference comparison.”
- Both desktop CSS viewports measure 1440 × 900. Both browser captures measure 1425 × 891 pixels. The reported density is 1.0000000149011612.
- The comparison shows BeeVrac’s moving headline and looping line beside Alberto’s completed anniversary section. It compares motion and composition, not literal branding.
- [Mobile experience](design/motion-mobile-experience.png) and [mobile field error](design/motion-mobile-field-error.png) use a 390 × 844 viewport and 1× captures.
- The user’s older mobile image measures 447 × 760 pixels. It provides defect evidence, not an equal-viewport pixel target.
- The user image and current mobile capture appear together in one image review. The current heading clears the header. Every text group shares the content center.
- The form capture shows the exact missing field, its message, and its focused border. The full-size capture makes a further crop unnecessary.
- A browser capture shows the fully opaque green sign-in curtain. A later capture shows the completed overview.
- The final local overview console contains no application warnings or errors.

### Findings and corrections

| Priority | Earlier finding | Correction | Current evidence |
| --- | --- | --- | --- |
| P1 | The light background appeared between sign-in views. | Add an opaque green curtain before the content change. | Browser capture and curtain color/timing assertions. |
| P1 | Mobile experience links stayed invisible after resizing. | Give the child links explicit starting and ending opacity. | Resize test and current mobile capture. |
| P1 | Rapid navigation cancelled the selected event or workspace role. | Preserve pending selections and make outgoing content inert during the cover. | Event selection, role changes, owner offers, and complete workflow checks pass. |
| P2 | The generic field error appeared far from the missing field. | Add specific field messages, linked descriptions, focus, and scrolling. | Phone test covers occasion, date, style, and contact errors. |
| P2 | Mobile content retained an unnecessary scrollbar gutter. | Remove the reserved gutter at mobile widths. | Center measurements differ by less than three pixels. |
| P2 | The website lacked the requested anniversary and ambient motion. | Add the 15-year counter, moving thread, photographic cards, text band, and image cycle. | Counter, stroke progress, color changes, and idle cycle checks pass. |
| P2 | The creation page lacked a direct public website link. | Add Back to Alberto’s website beside My events. | The phone workflow returns to the public homepage. |

### Fidelity review

| Surface | Result |
| --- | --- |
| Typography | Thin Cormorant headlines and DM Sans controls retain Alberto’s established hierarchy. Mobile display text clears the fixed header. |
| Spacing and layout | The anniversary has a large counter, paired photos, and open space. Mobile text and actions share a center. Form guidance remains beside its field. |
| Colors | Linen, sage, ink, muted brown, and slate remain flat. Curtains use visible solid colors. The implementation adds no gradients, bevels, or decorative shadows. |
| Images | The original logo remains unchanged. Existing illustrative event photos retain their crops and labels. Photo motion affects the image, not the room canvas. |
| Content | Venue celebrations remain the focus. The 15-year statement comes from the user. The prototype does not invent a future anniversary date or verified venue details. |

BeeVrac’s heavy display font, orange saturation, grain, and food imagery are intentional exclusions. Alberto’s retains the quieter venue identity requested by the user.

The source’s looping motion becomes a thin animated celebration thread. The source’s architecture and food pictures remain on their source websites.

### Validation

- Production build and TypeScript checks pass.
- All 30 browser checks, 30 domain checks, and four hosting checks pass.
- The browser checks cover page and panel curtains, backward navigation, cancellation, lazy-page readiness, and live canvas stability.
- Mobile checks cover centering, image cycles, field focus, scrolling, menus, and horizontal overflow.
- Reduced motion removes continuous animations and pinned scenes. The manual preference persists after reload.
- Existing package selection, custom palettes, chair colors, layers, measurements, quotations, agreements, and payment demonstrations pass.

### Completed checklist

- [x] Inspect both motion references and their inner pages.
- [x] Compare the source and current implementation together.
- [x] Add the anniversary counter and opening sequence.
- [x] Replace white gaps and plain panel changes with distinct curtains.
- [x] Add motion to public sections and planning pages.
- [x] Correct mobile alignment and form guidance.
- [x] Verify the complete planning workflow and reduced motion.

The entries below describe earlier versions.

## December 12 public venue website

final result: passed

No actionable P0, P1, or P2 visual findings remain in the reviewed prototype. The website focuses on the events venue.

### Visual evidence and normalization

- Source visual truth: [Capezzone Architecture](https://www.capezzonearchitecture.com/), inspected live on December 12, 2026.
- Implementation: `http://127.0.0.1:5174/`, using the production build. The public destination is [Alberto’s](https://handa-albertos.vercel.app/).
- Screenshot evidence: the browser captures appear inline in this task. The browser provides no local screenshot path for these captures.
- Desktop CSS viewport: 1440 × 900. Source and implementation captures: 1425 × 891 pixels. Reported density: 1.0000000149011612.
- Phone CSS viewport: 390 × 844. Captures: 375 × 811 pixels. The same browser capture scaling applies to both sites.
- The comparison uses content screenshots without browser chrome. Both desktop views use the same viewport, scroll position, and density.
- Full comparison: source and implementation hero screenshots appear together in the tool result titled “Reviewing the finished visual comparison.”
- Focused comparison: earlier paired captures show the introduction’s headline, portrait grid, text column, and spacing at the same section position.
- Additional captures show the pinned occasion gallery, mobile hero, mobile menu, gallery, contact section, sign-in, and booking form.
- The corrected contact capture appears under “Comparing the final reference proportions.” Its label starts at 109.96 pixels, below the 82-pixel header.
- Transient captures during viewport changes are excluded. The final hero comparison uses settled animation states.

### Comparison history

| Priority | Finding and impact | Fix | Post-fix evidence |
| --- | --- | --- | --- |
| P1 | Old page text remained visible beneath the incoming page. | Finish the 180ms exit before the incoming page begins. Remove invitation text translation. | Motion tests inspect animation timing and opacity. Settled booking captures show one readable page. |
| P2 | React updates removed the solid header state. | Use a separate data attribute and a passive scroll listener. | Header remains readable after gallery and contact navigation. |
| P2 | The fixed header covered the gallery controls. | Move the gallery count and controls below the header. | Desktop and phone gallery checks preserve visible controls. |
| P2 | Repeated Home links did not return to the top. | Handle clicks when the target hash already matches. | Repeated Home navigation passes the browser regression check. |
| P2 | The first hero heading was too large and too high. | Use the measured 5.4vw heading size and 94px bottom placement. | The final paired hero capture preserves the reference’s hierarchy and lower-left placement. |
| P2 | The phone contact label sat behind the header. | Set a 110px minimum contact top padding. | The final phone capture shows the complete label below the header. |
| P2 | The parent page replaced the first booking step’s title. | Let the event form own the Create page title. | The browser check confirms “Step 1 of 6: Occasion”. |

### Required fidelity surfaces

| Surface | Result |
| --- | --- |
| Fonts and typography | Cormorant Garamond uses the reference’s declared fallback direction. Thin serif headlines, italic accents, line heights, and wrapping retain the measured hierarchy. |
| Spacing and layout | Full-height photographs, a 12-column introduction, pinned scenes, generous section gaps, and a dark contact section retain the reference composition. |
| Colors and tokens | Neutral ink and linen surfaces use restrained image saturation. Flat buttons and separators obey the user’s request to remove edge shading. |
| Image quality | The original Alberto’s logo remains unchanged. Local illustrative event photographs replace unrelated architecture media. Labels identify the placeholders. |
| Copy and content | Venue, occasion, visit, and event-planning language replaces architecture copy. Food receives one short supporting paragraph. Contact details remain explicit placeholders. |

The website adapts the reference to Alberto’s. It does not claim a literal pixel-identical copy of the source.

The prototype uses a photograph instead of the source’s hero video. It uses the open-source fallback instead of proprietary font files.

The public gallery uses the measured 0.6-second scrub, 1.15-viewport transition distance, bottom-up masks, image scaling, and title timing. [Research and architecture](docs/public-website.md).

### Functional and accessibility checks

- The full suite passes 30 domain tests, 25 browser tests, and 4 hosting tests.
- Targeted checks cover the final contact spacing, step title, page transitions, and chair colors.
- The sign-in gate preserves direct workspace destinations and selected occasions.
- The gallery dialog supports arrow keys and Escape. The mobile menu contains keyboard focus and closes with Escape.
- Reduced motion removes pinned scenes and keeps all four occasions available.
- Enquiry drafts save and restore locally. The interface confirms that no message is sent.
- The existing suite checks booking progress, package choices, canvas stability, measurements, layer controls, and saved chair colors.
- Desktop and phone checks show no horizontal page overflow.
- The production build and TypeScript checks pass. The final local browser console contains no application warnings or errors.

Real authentication, shared records, enquiry delivery, live reservations, and AI remain future integrations. Their adapters and boundaries appear in the architecture documents.

### Implementation checklist

- [x] Inspect the live reference at desktop and phone widths.
- [x] Compare source and implementation captures together.
- [x] Review all five fidelity surfaces.
- [x] Correct the recorded P1 and P2 findings.
- [x] Verify the corrected desktop and phone layouts.
- [x] Verify the primary interactions, reduced motion, and console output.
- [x] Document the prototype boundaries and future integrations.

The entries below describe earlier versions.

## December 6 panel repair and sample packages

The event form and studio fade out the old panel before new content appears. The text stays still. Rapid tab changes keep the last selection and the floor plan width. Page changes retain their distinct effects.

Event creation offers Custom, Celebration, Signature, and Venue styling sample packages. A selection updates the preview and saves a starter brief. Customer edits remain intact. The owner checks package fit, stock, and prices before an offer.

The production build passed. All 30 domain checks, 19 browser checks, and 4 hosting checks passed. Browser checks cover package selection, rapid studio tabs, and panel motion.

Desktop and phone captures in `qa/` show the package picker and transition frames. The reviewed phone screens have no horizontal overflow.

## December 6 occasion design and motion

The interface uses flat ink, linen, brass, and occasion colors. The event picker updates the event form and its preview. Document pages use numbered chapter artwork. The featured event picture loads early.

Page changes use distinct gallery, invitation, unfold, folio, and dissolve effects. The design studio keeps its local plan state when the user changes pages. Reduced-motion settings remove the effects.

The production build passed. All 30 domain checks, 18 browser checks, and 4 hosting checks passed. Browser checks include event selection, page motion, chair colors, planner stability, and the booking flow.

The desktop and phone captures in `qa/theme-refresh/` show the overview, event form, studio, document pages, and owner dashboard. The page has no horizontal overflow at the reviewed phone widths. Timed captures show smooth intermediate reveal frames.

The Vercel build uses `web/vercel.json` and serves `dist/client`. The branded public address loads the current assets without sign-in. The GitHub Pages build uses the same application output.

## December 5 redesign

The redesign adds a full-page event brief, saved browser pictures, richer event colors, sample style ideas, and an item menu beside the floor plan. The owner review tasks now appear before detailed reports.

The canvas waits for a positive width before it draws. This change removes the 150-pixel stage created while the studio tab was hidden. The new browser check switches tabs repeatedly and checks the stage width on desktop and phone screens.

The local review captured the Overview, event form, design studio, design board, owner dashboard, and phone layouts in `qa/redesign-*.png`. The form and studio had no horizontal page overflow at a 390-pixel viewport.

The production build passed. All 26 domain checks, 7 browser checks, and 4 hosting checks passed. The new browser checks cover picture persistence, right-click rotation, and tab switching. Sample style ideas come from the catalog; they do not claim historical customer evidence.

The notes below record earlier versions. The current calendar uses today’s date, and event cards show different flat illustrations.

## December 5 public prototype

The current browser suite checks the path from a measured design to delivery. It also checks owner filters, guidance, mobile navigation and catalog selection. The test runner saves screenshots from desktop and phone layouts.

The domain suite covers physical dimensions, shared materials, quotation consistency, late credits, actual delivery, financial reconciliation and Apriori calculations. The hosting suite checks static assets and the application entry point.

Use the latest public-preview run and its browser artifacts for the published version. [Prototype checks](https://github.com/Angelowww11/HANDA/actions/workflows/checks.yml)

## November 17–19 local prototype

The following record describes the original design review. The December revision extends the editor, reporting and booking workflow.

## Findings

No actionable P0, P1 or P2 findings remain in the reviewed prototype flows. The design preserves the selected option’s overall composition and event-management character, with the user’s requested flat surfaces. It is not a pixel-identical reproduction; accepted differences are listed below.

## Visual evidence and normalization

- Source: [selected option 1](design/selected-direction.png), 1487 × 1058 pixels.
- Implementation: [final desktop](design/prototype-preview.jpg), 1425 × 1013 pixels, from `http://127.0.0.1:5173/#overview` in the in-app browser.
- Desktop CSS viewport: 1440 × 1024; reported device pixel ratio approximately 1. The vertical scrollbar leaves a 1425-pixel document width. Browser capture output is 1425 × 1013; this small capture-size difference is accounted for before comparison.
- Full comparison: [source left, implementation right](design/comparison-final.jpg). Source resized to the exact implementation capture dimensions, without adding device frames or browser chrome.
- Focused comparisons: [heading, hero and calendar](design/comparison-heading-hero.jpg), crop `(220, 90, 1400, 620)` of each normalized image; [event rows and next steps](design/comparison-table.jpg), crop `(220, 620, 1400, 1005)`.
- Each comparison was inspected with both images in the same image input. Full composition and readable focused regions were reviewed separately.
- State: customer workspace, Overview, original three sample events, Maya & Luis selected, November 2026 calendar. The mock shows illustrative task/progress states; the implementation shows its actual stored workflow state. The demo date is fixed at November 17 to keep the fictional scenario reproducible.
- Mobile: [final overview](design/prototype-mobile.jpg), CSS viewport 390 × 844; capture 375 × 811. Document width 375, with no horizontal page overflow. This is a responsive adaptation; there is no separate selected mobile mock.
- Tablet: CSS viewport 1024 × 900, capture `qa/overview-tablet.jpg` at 1009 × 887, inspected before the final typography-only refinement. Final desktop and mobile were recaptured after that refinement.

## Comparison history

| Priority | Earlier finding and impact | Fix | Post-fix evidence |
| --- | --- | --- | --- |
| P2 | First desktop pass had undersized headings and hero text, weakening the reference’s hierarchy. | Increased headline and hero typography, then used Georgia for the overview’s broader serif forms and stronger optical weight. | `qa/overview-desktop-v1.jpg`, `qa/overview-desktop-v2.jpg`, final full and focused comparisons above. |
| P2 | The supplied square logo showed a white perimeter against the charcoal sidebar. | Preserved the original asset and applied a circular display mask inside its white margin. | Final desktop screenshot; the original logo remains in `web/public/images/albertos-logo.png`. |
| P2 | The mobile quotation table widened its parent and could push controls outside the viewport. | Added minimum-width containment to document-layout children and a named horizontal table scrolling region. | `qa/quotation-mobile-fixed.jpg`; mobile document width measured 375 within a 390-pixel viewport. |
| P2 | The mobile navigation needed reliable keyboard containment and focus restoration. | Added focus trapping, inert background content, Escape dismissal and return focus to the opener. | Keyboard checks: Shift+Tab wraps, Escape closes and restores focus; browser state verified. |
| P2 | The final display font caused unnecessary three-line mobile headline wrapping and squeezed the event-list action. | Removed the mobile headline width constraint, adjusted the section-heading size and prevented action-label wrapping. | `qa/overview-mobile-before-type-fix.jpg` versus the final mobile screenshot above. |

An incomplete mobile capture from the earlier session was discarded and replaced by a clean November 19 capture after reloading and returning to the top of the page. It is not used as acceptance evidence.

## Required fidelity surfaces

| Surface | Result |
| --- | --- |
| Fonts and typography | Georgia gives the overview headline, hero and event names the intended serif character. Cormorant Garamond remains in other display contexts; DM Sans handles controls and supporting text. Fonts load locally where bundled. Desktop hierarchy and two-line mobile headline were inspected. Supporting text is smaller than the mock, an accepted compact workspace treatment; no critical text is clipped. |
| Spacing and layout | Charcoal sidebar, broad ivory workspace, primary banquet hero, right calendar/tasks and event rows retain the source’s proportions and alignment. Responsive layouts stack these regions; the sidebar becomes a keyboard-managed menu. Buttons and panels use flat fills, small radii and simple separators. |
| Colors and tokens | Ivory, charcoal and muted gold are consistent with the business logo. Source button sheen and gold edge effects are intentionally removed at the user’s request. No gradient, box-shadow or text-shadow declarations occur in the application CSS. State labels include words rather than relying only on color. |
| Image quality and assets | Original supplied business logo is used, not redrawn. The generated banquet image matches the ivory/gold floral direction and remains sharp at its rendered size. It is explicitly identified as illustrative venue imagery. Lucide supplies standard interface icons. No screenshot is substituted for live UI. |
| Copy and content | Event, brief, design, quote, agreement and payment language reflects the supplied HANDA workflows. Real stored progress replaces the mock’s arbitrary progress dots. Demo roles and nonbinding confirmations are labeled. No API-provider configuration or secrets are exposed in customer flows. |

## Accepted differences and follow-up polish

- Flat solid buttons replace the mock’s shaded buttons, as explicitly requested.
- The exact original logo takes precedence over the mock’s generated rendition.
- The generated hero is a new banquet scene in the selected art direction, rather than an identical photo.
- Date and guest count share one table column; textual workflow status replaces the decorative progress track. The table still conveys the same event information and opens the selected event.
- Next steps link to actual workflow stages. Payments and owner analytics extend the initial mock to support the documented system.
- P3: All three sample event rows currently reuse the illustrative banquet image. Distinct owner-approved event photos would make them easier to identify visually.
- P3: Supporting text and calendar labels can be brought closer to the mock’s larger sizing in a future visual iteration. Current controls remain readable and usable at the tested sizes.

## Functional and accessibility checks

Verified in the rendered browser, in addition to the automated domain tests:

- Create an event, validate brief fields, edit details, switch events, search, clear filters and use empty results.
- Navigate the calendar by month and date, and open the matching celebration.
- Add two round dining sets to the 80-seat seed layout, use undo/redo, save 100 seats and reload the saved layout. Inspect desktop and mobile planners.
- Generate the PHP 45,500 sample quote; separately approve it as owner and accept as customer. Export a readable one-page sample PDF and inspect the total.
- Prepare an agreement and confirm it in both demo workspaces. Add one PHP 1,200 cake display, review and accept the amendment. Active design, quote and agreement move to PHP 46,700 while the original PHP 45,500 baseline remains preserved.
- Record PHP 5,000 as pending: balance does not change. Verify as owner: outstanding balance becomes PHP 41,700.
- Filter owner reports, inspect chart data and export CSV. Full sample sales are PHP 970,500 across 18 completed events; margin uses only the 17 records with known actual costs. November filtering recomputes the denominators.
- Exercise the scripted planning companion with the selected event’s guest count.
- Check mobile navigation focus wrapping, Escape dismissal and focus restoration. Inspect responsive overview, planner and quotation screens; confirm no horizontal page overflow.
- Reset test data and return to the original three fictional events before handoff.

Additional local screenshots are retained in `qa/`: planner desktop/mobile, mobile quotation, payments, analytics and rendered PDF. The `qa/` directory is intentionally ignored by Git; the final reference, preview and comparison evidence above are retained under `design/`.

## Build and runtime checks

- `npm test`: 12 domain tests passed, including geometry, quote conformance, stale versions, immutable baselines, amendment validation, payment verification, saved-data validation and reporting denominators.
- `npm run build`: TypeScript check and production build passed. Planner, PDF and reports are loaded separately.
- `npm run test:sites`: 4 hosting-worker and packaging checks passed.
- Browser checks during the primary workflow produced no application warnings or errors. The final log inspection contained one Vite development-websocket connection error from the interrupted preview session (`2026-11-18T16:09:18Z`). The preview server was restarted, HTTP returned 200, and the page reloaded and rendered correctly. This development reconnect message did not prevent the tested local interactions; it is recorded rather than represented as an empty console.
- Local preview is running and the browser tab is retained. No external deployment or GitHub push was performed.

## Scope and residual test gaps

This review does not establish production authentication, database isolation, concurrency, real payment collection, legal signature validity, live inventory or AI quality. Those integrations are deliberately absent and are specified in [the architecture](docs/architecture.md). Browser storage is local to one browser; prices and reports are fictional. The complete automated and manual checks apply to this prototype, not all future server implementations.

No open decision blocks the prototype handoff.

## Implementation checklist

- [x] Selected source and final implementation opened and compared together.
- [x] Full view and focused regions inspected; all five fidelity surfaces reviewed.
- [x] Actionable P0/P1/P2 findings fixed and recaptured.
- [x] Desktop, tablet and mobile layouts inspected, with final desktop/mobile evidence retained.
- [x] Main workflow, stored state and sample exports checked.
- [x] TypeScript/build and all 16 automated checks passed.
- [x] Production boundaries and future architecture documented.
- [x] Original sample workspace restored and local preview left available.

## Chair colors and slideshow transitions — 2026-12-06

This update adds visible outgoing and incoming slides across pages, studio tabs, event steps, catalog views, celebration photos and owner reports. Backward navigation reverses the slide. The navigation highlight moves behind readable labels. Dialogs, menus and controls provide movement. Reduced-motion mode removes spatial animation.

Customers can set chair frames and cushions separately. These colors apply to individual chairs and all chairs in dining sets. Duplication, undo, saved layouts, quotation snapshots, material lists and PDFs retain the colors. Shared chair stock still limits every color combination.

- Production build and TypeScript checks pass.
- All 30 domain checks pass.
- All 17 browser checks pass.
- All four hosting checks pass.
- Browser checks inspect both slide images and their full-width movement. They also check reverse navigation, rapid navigation and the older-browser fallback.
- Desktop and mobile checks show no horizontal overflow. Planner checks confirm stable canvas dimensions after adding tables and changing zoom.
- Chair checks inspect rendered colors, duplication, undo, save, reload and mobile controls.

Local visual evidence is in `qa/motion-check/`. Earlier review entries above describe the original prototype and its earlier test results.
