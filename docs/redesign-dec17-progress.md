# December 17 redesign record

The complete request is in [redesign-dec17-request.txt](redesign-dec17-request.txt).
The starting commit is `55a6d44`. The working tree was clean. Local main matched origin/main after fetching.

## Starting architecture and measurements

React, strict TypeScript, and Vite serve hash routes. GSAP controls public scenes. Lenis runs on desktop public pages only.
The application uses Konva for the existing editor. Browser storage holds the workspace. IndexedDB holds inspiration pictures.
The existing backend adapters are prototypes. Vercel has no Firebase environment variables at the start of this update.

`SiteApp.tsx` selects public, sign-in, and workspace modes. `App.tsx` selects overview, events, create, studio, quotes, agreements, payments, and analytics.
`IntroSequence.tsx` controls loading. `motion.ts` and the removed `shockwave.ts` control route movement.
`Studio.tsx`, `FloorPlanner.tsx`, `RoomCanvas.tsx`, and `furniture-art.ts` control the venue maker.
`EventForm.tsx` controls the six-part brief. Catalog, geometry, inventory, storage validation, and exports share domain records.

Baseline Chromium captures cover 1440×1000, 768×1000, and 390×844. They are in `design/dec17/before`.
The baseline has no page errors. All process numerals use normal figures. The desktop gap is 22px.
Mobile places the number beside the label. The redesign needs explicit clearance and lining figures.

## Build order and evidence

- [x] Read the request and instructions. Inspect the repository and existing architecture.
- [x] Start the site. Record the three baseline widths before changing application code.
- [x] 1. Define motion tokens. Remove the route cover, geometry, CSS, and timers.
- [x] 2. Add carried photographs, preload, fallback, history, and focus restoration.
- [x] 3. Add scroll-linked process steps, six icons, direct links, and lining numerals.
- [x] 4. Refine the header, hero, occasions, gallery, closing section, footer, and loader.
- [x] 5. Add the room-to-plan entrance and repeat-visit behavior.
- [x] 6. Complete editor scrolling, context menu, chairs, numbers, keyboard tools, history, and autosave.
- [x] 7. Add server validation, private storage, login, staff review, and server tests.
- [x] A. Add the layered hall scene and capture instructions.
- [x] B. Add the circular theme change.
- [x] C. Add the evening lighting.
- [x] D. Add the room preview and interruption handling.
- [x] E. Add the submitted invitation and image download.

## Completion audit

- [ ] No route cover code remains. Back and forward navigation retain the correct view and position.
- [ ] Route changes have no blank frame, jump, or competing entrance.
- [ ] All six numerals use lining figures. Labels have at least 24px clearance at all three widths.
- [ ] The context menu blocks page and canvas movement. Its own contents remain scrollable.
- [ ] Chair changes update seats, inventory, review, exports, and saved records.
- [ ] Table numbers remain unique through edits, duplication, renumbering, undo, save, and reload.
- [ ] The complete flow works at 390px and with reduced motion.
- [ ] Chromium, Firefox, and WebKit checks cover the complete flow. Actual Safari limitations are stated.
- [ ] Server checks prove validation, authorization, rate limiting, upload rules, and staff-only access.
- [ ] The production build and relevant tests pass.
- [ ] Each completed stage has a separate pushed commit.
- [ ] The existing Vercel project serves the newest commit through the requested public alias.
- [ ] Published-site checks pass.

No completion claim applies to unchecked requirements.

Stage 1 checks: 39 domain tests, two route interruption checks, and four hosting checks pass. The production build passes.
The removed route cover has no remaining source imports, CSS, geometry, or timers.

Stage 2 checks: five browser checks pass. They cover the selected photograph, occasion selection, route history, fallback, interruption, and reduced motion.
The production build passes. The shared-frame capture shows the selected debut photograph during travel.
Firebase project creation: Google Cloud project `handa-albertos-2026` exists. Adding Firebase returns PERMISSION_DENIED despite the required IAM permissions.
The user received the account terms step. No paid plan has been enabled.

Stage 3 checks: four browser checks pass. All three widths use lining figures and at least 24px of numeral clearance.
Desktop uses a 150% scroll pin. Mobile uses a vertical path without a pin. Reduced motion removes the pin.
The keyboard step link opens Inspiration directly. The production build passes.
The user selected Firebase project `handa-bd618`. Use that project for all backend setup.

Stage 4 checks: 18 targeted browser checks pass across the public sections, process, navigation, and carried photographs.
The 39 domain checks and four hosting checks pass. The production build passes.
The public website uses an arched hero, three occasion cards, and a separate gathering option. All existing occasion copy remains available.
The gallery supports dragging, momentum, arrow controls, keyboard navigation, and a carried lightbox. The lightbox also supports touch swipes.
The header becomes solid after 80px. Upward wheel input reveals it immediately, including during Lenis deceleration.
Direct contact links settle after font and pin geometry. The mobile menu works at 768px and 390px.
The loader uses completed asset requests for its plate and chair marks. It lasts 800–2500ms and has a four-second release deadline.
The loader appears once per session. It retains the original logo, text, and thread artwork. GSAP Flip moves the logo into the header.
Captured frames exposed clipped loading letters. Explicit zero translation repairs the final letter position. A browser check now measures visible letter clearance.
The three responsive captures and two loader frames are in `design/dec17/stage4-*`.
The unknown-hash page provides the requested empty-chair message and a working home link.
New color variables use a setting-specific prefix. Existing workspace color variables retain their earlier values.
Routine browser runs save temporary captures under the ignored QA directory. Earlier stage images remain unchanged.

Backend setup evidence: Firebase web app `1:234446486326:web:302669c9f576825d1b9197` exists in project `handa-bd618`.
No server integration or production backend completion claim applies yet.

Stage 5 checks: nine browser checks pass. The production build passes.
The room entrance uses the existing occasion picture, a 35-degree photograph tilt, measured SVG walls, and saved Konva items.
Saved items settle from the centre outward within a 500ms group window. The toolbar and inspector arrive after the room drawing.
The editor keeps the same canvas node between studio tabs. Its measured frame does not change during the entrance.
A click or key completes the entrance in 300ms. Repeat visits use a short fade. Reduced motion uses a 150ms fade.
The reverse room transition lasts 700ms. A shorter page fade keeps route departure below one second.
A bounded image decode prepares the photograph. A failed photograph releases the measured editor.
The regression checks retain fractional-width stability, measurements, layer order, chair colors, duplication, save, and reload.
Event steps now use the requested 24px panel movement. Frequent catalog changes keep their short stationary fade.

Stage 6 remains open. It includes context-menu scroll locking, wheel panning and zoom, long-press access, chair steppers and animation,
number swapping and renumbering, item locks, multi-selection, alignment guides, keyboard tools, 50-step history, autosave,
the three-column editor, and mobile sheets. Preserve the existing planner controls throughout these changes.
Keep older layouts and document snapshots recoverable. Keep every physical footprint conservative when chair counts decrease.

Stage 6a checks: ten browser checks pass across menu scrolling, canvas stability, chair edits, and document export.
The production build passes. The menu blocks background wheel, touch, page keys, and canvas zoom.
Its own scrollport remains active. Escape restores canvas focus and document scrolling. Outside clicks close the menu.
The canvas wheel pans its camera. Ctrl or Cmd plus wheel changes zoom around the pointer. Fit resets the camera.
A 500ms touch hold opens the same editor. Camera movement does not change the measured frame or saved placement coordinates.

Stage 6b checks: 41 domain checks and ten browser checks pass. The production build passes.
New round tables start with eight chairs. New rectangular tables start with six. One configuration supplies the defaults and limits.
Saved tables without explicit counts retain their earlier maximum. Duplicates retain the source count and chair colors.
Chair steppers and number fields share inventory validation. Chairs reposition in 300ms; removed chairs fade. Reduced motion removes that movement.
Numbers roll in the change direction. Table footprints remain fixed. Materials, seating, quotation snapshots, and exports use the edited count.
Duplicate table numbers offer an atomic swap. Renumbering sorts by horizontal position, then vertical position, without changing layer order.
Double-clicking a table number opens its number field. The number remains upright. Saving retains the selection and undo history.
Quotation fixtures explicitly request ten chairs where their original scenario needs 100 seats. New checks separately verify the eight/six defaults.

Stage 6c checks: 41 domain checks and 18 distinct browser checks pass. The production build passes.
Shift, Ctrl, or Cmd selection supports grouped movement, duplication, deletion, and one-step undo. Chair counts and colors remain attached.
Arrow keys move one canvas pixel. Shift plus an arrow moves ten pixels. Ctrl or Cmd plus Z undoes; Shift adds redo.
The editor retains fifty undo steps across automatic saves. Text fields retain their normal keyboard behavior.
Dragging shows alignment guides and aligns to nearby item centres or room centres. Grid snap remains optional.
Selected unlocked items have a rotation handle. Item locks prevent movement, properties edits, deletion, number swapping, and renumbering.
One-second automatic saving preserves valid layouts. Unfinished invalid layouts remain in a validated device draft and recover after refresh.
The status reports Saving, Saved, or Offline, kept on this device. Offline recovery keeps the same draft.
Automatic saves retain the selection and history. They do not add repeated activity messages or notifications.
Resetting the sample workspace also clears its device layout drafts. Confirmed agreement layouts remain locked.

Stage 6d checks: 42 domain checks and 27 distinct browser checks pass across the final editor source. The production build passes.
Desktop uses a left catalog, centre canvas, and right properties panel. The side panels have separate scrollports.
At 768px and 390px, Tools and Properties open bottom sheets. Opening either sheet keeps the same canvas node and frame width.
The top controls include six brief stages, undo, redo, saving status, and Review. Stage links preserve the mounted floor plan.
The library retains all ten catalog items. The head-table action uses the existing banquet set and its existing sample price.
Dance-floor and protected-area editing opens Venue. The existing physical entrance remains fixed and clearly marked.
Empty plans show a dotted table and Wedding, Debut, and Dinner starters. Each suggestion uses the guest count and shared fit and inventory checks.
Small rooms receive only the items that fit. Existing seat warnings identify any shortfall. New items settle within 500ms and remain interruptible.
The fifty-edit browser scenario now moves upward, where all intermediate layouts fit the narrower canvas. Invalid positions still remain recoverable locally.
Responsive screenshots are in `design/dec17/stage6-*`. The remaining planner review composition belongs to the full brief and submission work in stage 7.

Firebase setup: project `handa-bd618` has billing disabled. The Firestore, Identity Toolkit, Secure Token, and IAM APIs are enabled.
The Authentication configuration does not exist yet. No paid plan or Identity Platform upgrade has been enabled.

Stage 7a checks: 51 domain and server checks pass. Four hosting checks and the production build pass.
The TypeScript check includes the Vercel function and all server modules.
Firebase Authentication now enables anonymous and email/password sign-in. The configuration reports the Identity Platform subtype; billing remains disabled.
The default Firestore database exists in Singapore. Deployed rules block all direct browser reads and writes.
The Vercel API checks Firebase tokens, revoked sessions, ownership, optimistic versions, staff access, field bounds, and duplicate table numbers.
Submitted briefs receive a stable reference and enter the private staff queue. Repeated submission returns the same reference.
Image parts stay below the Vercel request limit and Firestore document limit. The server checks file signatures, decoding, size, dimensions, and ownership.
The server limits images to 5,000,000 bytes and eight files. A shared schema validates the client and server contract.
Request limits use keyed hashes. The submission also has a honeypot. Server tests exercise concurrent request limits and rejected access.
Vercel uses workload identity federation with a dedicated service account. The provider restricts the team, project, and environment.
The service account has Firestore data access and Firebase Authentication viewer access. It has no private key.
Production and preview environment secrets hold the staff allowlist and request-limiter secret. Public Firebase configuration uses separate environment variables.
A real cloud check passes on Node 24. It verifies anonymous sign-in, token checks, draft creation, reads, ownership, versions, submission, and browser rule rejection.
The cloud check removes its temporary accounts and records. `web/scripts/check-firebase-cloud.mts` makes this check repeatable.
The Firebase CLI and REST setup use the user's selected project. No paid plan or Storage bucket has been enabled.
Stage 7 remains open. The frontend sign-in, private draft sync, complete six-step brief, staff screen, and published API flow still need integration.

Stage 7b checks: 13 browser checks pass. The 51 domain and server checks and the production build pass.
The sign-in screen supports Firebase email/password accounts and anonymous guests. The sample workspace remains an explicit separate choice.
Real accounts use separate local workspace records. A new real account starts without fictional sample events or the prototype role switch.
Firebase sign-in survives refresh. A guest can add email/password credentials while keeping the same owner ID, then sign in again.
The real Firebase browser checks remove their temporary accounts. They do not send verification or password-reset messages.
Field errors keep stable screen-reader labels. Failed account code loading reports an error and restores active controls.
The account screen fits 390px. Route checks retain the selected occasion, photograph carry, scroll restoration, and heading focus.
Three older navigation checks now obey the once-per-session loader and the removal of route covers. Their navigation checks remain active.
The public page loads the Firebase SDK only when account access needs it or a saved Firebase session needs restoration.
Private draft synchronization, the complete brief, and the staff page remain open work. The `#staff` screen is not implemented yet.

Stage 7c checks: 59 domain and server checks pass. Eleven relevant browser checks, four hosting checks, and the production build pass.
Brief answers, the current step, the furthest valid step, and picture permission survive refresh. Checks cover 1440px and reduced motion at 390px.
Incomplete answers remain recoverable. Confirmed event records retain their stricter validation. Empty dates have a readable placeholder.
Restoring changed brief answers keeps newer floor plans and business documents. Finishing a brief clears its active form draft.
Form drafts and layout drafts use the current account's storage scope. Existing layout drafts migrate without removing their earlier copy.
Resetting the sample workspace removes only its associated layout drafts and form drafts.
A tested draft coordinator serializes writes, keeps edits made during requests, waits offline, and detects version conflicts.
It recovers an identical saved draft after a lost acknowledgement. It does not overwrite a different remote answer.
The private API now lists only the signed-in visitor's drafts and submitted briefs. The deployed Firestore index supports that owner query.
The real Node 24 cloud check verifies the owner list as well as creation, token checks, private reads, submission, and closed browser rules.
The coordinator and private API adapter still need connection to the workspace and six-step form. Inspiration uploads still need refresh recovery and server integration.

Stage 7d checks: the real cloud browser check passes across two independent browser contexts and an offline edit.
The workspace connects private drafts to the API. A signed-in visitor can reopen a draft from another device.
The form retains unfinished answers on the device. Reconnection synchronizes pending answers without replacing a newer, different remote draft.
Acknowledged form baselines prevent stale cached answers from replacing later cloud changes. React Strict Mode retains the coordinator and occasion intent.
The 59 domain and server checks, four hosting checks, and production build pass.
The local API adapter runs the actual Vercel handler. The Windows Vercel builder still fails because its symlink creation returns EPERM.
The remote Vercel build and published API still require verification. The complete planner, uploads, submission screen, and staff screen remain open.

Stage 7e checks: six picture and event browser checks pass. The real cloud check also passes with picture upload, recovery, and removal.
Pictures save immediately in IndexedDB. Refresh retains the pictures and their order. Dragging and arrow buttons both change the order.
The picker accepts eight JPG, PNG, WebP, or AVIF files, up to 5,000,000 bytes each. The server separately validates their decoded contents.
Private uploads use bounded chunks and retain interrupted upload IDs for retry. A second browser can recover the original picture.
Removing a picture first detaches it from the versioned draft. Deleting the detached upload does not change the draft version.
The inspiration step now accepts eight http or https links and bounded notes. Invalid links receive an adjacent error.
The 59 domain and server checks and production build pass. The complete planner and staff screen remain open.

Stage 7f checks: 60 domain and server checks, twelve production-browser checks, four hosting checks, and the production build pass.
The real cloud browser check completes submission at 390px with reduced motion. The server returns a stable reference and the New status.
The brief uses a 40/60 desktop composition, a live illustrated hall, guest controls, a running summary, and preferred contact details.
The venue step embeds the existing editor. Its canvas remains mounted between steps. A guest-based starter respects room and catalog limits.
The review shows the actual miniature plan, seats, table numbers, theme, and contact details. A carried plan connects the preview and review.
Field validation runs when focus leaves a field. Preferred contact validation identifies missing email or phone details.
The contact explanation identifies the purpose and visibility of saved details. Real submission uses the shared schema, honeypot, and serialized private API.
The receipt shows the server reference. Submitted briefs become read-only. The later invitation stage still requires its fold, envelope, and download.
A new coordinator regression verifies remote-version adoption after a clean refresh. Later offline edits now use the refreshed version.
The development servers ignore build and test artifacts. Production builds no longer reload active development forms.
The staff page remains the next stage. No signature moment or final deployment completion claim applies yet.

Stage 7g checks: nine access and navigation browser checks pass. Two opt-in Firebase checks remain skipped in this routine run.
The complete real cloud browser flow passes separately. It verifies visitor denial, approved staff access, private pictures, and the read-only floor plan.
The staff screen saves New, Contacted, and Confirmed states through the private API. Refresh retains the saved state.
The staff screen fits 390px. Its sign-in link preserves the staff destination. An explicit button requests email verification when needed.
The test creates a fresh temporary account. A restricted helper grants its test-only staff claim. Cleanup removes the account and its records.
The production build passes. All sixty domain and server checks remain green. Signature moments A through E and final deployment remain open.

Signature A checks: six production-browser checks pass across the hall scene and route carry. The production build passes.
The 300% scroll pin dresses a layered SVG hall through the five requested captions. Scrolling backward reverses the room and captions.
Tables settle from the centre outward. Linens, flowers, plates, evening light, and candles appear before the head-table camera movement.
The Skip link stays below the fixed header, including after upward scrolling. It opens the existing gallery directly.
Reduced motion shows the complete room without a pin or camera movement. The 390px capture is in `design/dec17/signature-a-390.png`.
The project has no matching fixed-camera photo layers. The visible concept label identifies the SVG fallback.
`docs/hall-scene-photographs.md` lists the photographs and camera settings for a later photographic replacement.
Signature moments B through E and the final deployment remain open.

Signature B checks: seven production-browser checks and the production build pass.
A 600ms circular mask starts at the selected swatch. It repaints linens, chair ties, flowers, and accent lines together.
Rapid selections adopt the latest theme. Keyboard selection uses the focused swatch. Reduced motion uses a 150ms fade.
Text stays on the same ink and ivory surfaces. Theme selections also update unlocked table fabrics and chair cushions in the saved plan.
The selected swatch rises four pixels and draws its selection ring. Reduced motion keeps the swatch still.
The 390px check verifies keyboard access, plan persistence, and no horizontal overflow. The hall capture is in `design/dec17/signature-b-theme.png`.
Signature moments C through E and the final deployment remain open.

Signature C checks: eleven production-browser checks and the production build pass.
The Day and Evening controls retain the same measured canvas. Evening dims the room over 900ms and lights tables 40ms apart.
Named dance-floor areas receive a slow warm light. The light stops when the editor leaves the viewport, loses its active tab, or becomes hidden.
The overlay follows panning, zoom, and item positions. It does not intercept canvas input or change saved placements.
The selected view survives refresh in the current browser session. Reduced motion uses a 150ms fade and removes the moving dance-floor light.
The 390px check finds no horizontal overflow. The evening capture is in `design/dec17/signature-c-evening.png`.
Signature moments D and E and the final deployment remain open.

Signature D checks: eight production-browser checks and the production build pass.
Preview room uses the existing furniture painter, positions, chair counts, colours, and room restrictions. CSS transforms add table height and a warm shadow.
The six-second camera moves from the entrance toward the head-table position. Completion returns to editing.
Any pointer press or key returns to the same canvas. The dialog restores keyboard focus and preserves the saved plan and editor history.
Reduced motion shows a static plan without tilt or camera travel. The 390px check finds no horizontal overflow.
The room capture is in `design/dec17/signature-d-room-preview.png`. Signature E and the final deployment remain open.

Signature E checks: seven production-browser checks and the production build pass. The full real cloud browser flow also passes.
The submitted brief settles into an invitation, closes its envelope, presses the wax seal over 500ms, and reveals the server reference.
The invitation retains the occasion, date, colours, and actual miniature plan. It offers a PNG download and links to home and saved briefs.
The exported PNG measures 1200×1700. It includes the original logo and submitted details. It identifies the brief as an event request.
The real cloud check now includes a saved numbered layout, pictures, submission, PNG download, visitor denial, and staff status changes.
Reduced motion uses a short fade with a still envelope. The 390px check finds no horizontal overflow.
The invitation capture is in `design/dec17/signature-e-invitation.png`. The final browser, performance, acceptance, and deployment checks remain open.

Audit repair: the business register's observer had no attached element. Its timer stopped after the initial reading.
The register now attaches its existing element reference. Three production-browser checks pass for second updates, midnight rollover, reduced motion, and both widths.
The production build passes. The audit also identifies older tests that still request removed waves, icon-free process steps, and repeated loaders.
Those assertions require revision to the December 17 brief. Their functional navigation and editing coverage must remain active.

Performance update: 22 production-browser checks and the production build pass after the asset changes.
The logo now uses a 103,366-byte lossless WebP. Its 500×500 decoded pixels exactly match the original 180,331-byte PNG.
The original PNG remains unchanged. A small separate favicon removes a second full-size logo request. Critical font preloads retain the existing typefaces.
The gallery loads its drag and inertia code near the viewport. Keyboard navigation remains available before those optional modules arrive.
The initial JavaScript falls from 534.70kB to 497.17kB before compression. The large-chunk build warning disappears.
Local Chrome measurements use a 390px viewport, fourfold CPU throttling, 150ms latency, and a 4Mbps download limit.
Three cold normal-motion runs have a median LCP of 2.428 seconds, against 2.736 seconds before this update.
The new range is 2.284–2.560 seconds. The reduced-motion run is 2.476 seconds. All four new runs report zero layout shift.
Measured resource bodies fall from 793,441 to 522,668 bytes. These are browser emulation measurements, not measurements from a physical phone.
The final published deployment still requires the same measurement and functional checks.

Firefox repair: Ctrl-wheel inside the item editor no longer zooms the browser. Ordinary menu scrolling remains available.
Nine production-browser scroll checks pass across Chrome, Firefox, and WebKit. The production build passes.

Focus repair: Preview room explicitly focuses its opening control before showing the dialog.
The dialog returns focus to Preview room in WebKit, Chrome, and Firefox. All nine room-preview checks and the production build pass.

WebKit route repair: native shared-image transitions remain active for carried photographs. Other routes fade the existing surface.
A WebKit crash occurred when a tall page snapshot changed to a canvas workspace. The existing fade avoids that snapshot.
All 39 route, brief, picture, and process checks pass across Chrome, Firefox, and WebKit.

Picture compatibility repair: new IndexedDB records store image bytes as array buffers. Existing Blob records remain readable.
WebKit rejects Blob/File writes in this environment. Array-buffer writes retain pictures, metadata, refresh recovery, and ordering.
The 39 cross-browser checks include picture persistence and complete demo brief creation. The production build passes.

Production module repair: Vercel starts the API as native ES modules. Shared validators now use explicit .js import paths.
The earlier production startup failed before request validation because extensionless imports could not resolve. Local TSX checks did not expose that failure.
A new test:server-esm command compiles separate modules and imports the real handler in Node 24. It verifies 401 and 405 responses.
That check, all sixty domain/server checks, and the production build pass. Published cloud verification remains open.

Browser acceptance update: the complete routine suite passes 145 checks. Its three real-cloud checks remain opt-in.
The revised assertions obey the December 17 motion brief. They retain route history, keyboard, forms, photographs, editor tools, quotes, payments, and reports.
Thirty-nine compatibility checks pass across installed Chrome, Firefox, and Playwright WebKit. Earlier editor and signature checks also pass after targeted repairs.
The final published Firebase sign-in checks pass for guest persistence and account upgrade without changing ownership. Published draft saving still awaits the module repair.
Actual Safari is unavailable on this Windows computer. Playwright WebKit does not establish actual Safari compatibility.

Firebase runtime repair: the locked jwks-rsa 4.1.0 package loads jose 6 through dynamic imports after installation.
This narrow repair retains the current cryptographic dependency. Its version and source assertions stop an incompatible future patch.
The upstream issue describes the Vercel loader failure: https://github.com/auth0/node-jwks-rsa/issues/507.
The native-module check now disables require(ESM), matching the failed production loader. Node 24 passes that check and all sixty server/domain checks.
The production build passes. The next deployment still requires a real cloud submission check.

Accessibility repair: the public skip link now has a real focusable target and moves keyboard focus to the venue section.
Decorative words no longer use prohibited generic-element labels. The animated YOUR and WAY words retain complete screen reader text.
Sixteen public and route browser checks pass after this repair. The production build passes.
The public axe check reports zero violations and 49 passes. Photo and animated-text contrast still requires manual review.

Contrast repair: the hero keeps a brighter arch above a stronger ink veil behind its text.
The earlier 390px capture includes a 2.94:1 background sample beside the small hero caption. The repaired sample measures 7.64:1.
Six samples beside the hero copy now measure 7.64:1 to 11.24:1. These samples supplement the manual photo review.
Seven public browser checks and the production build pass after this repair.

History refinement: Back and Forward now carry the chosen photograph between its original card and the profile.
The history listener records the outgoing position before hash traversal changes the scroll. The transition restores that position before its snapshot.
Matching destination photographs receive the same shared name. Brand logos remain separate. Text-only and canvas routes retain their existing fade.
Twenty-four route and complete-brief checks pass across Chrome, Firefox, and WebKit. The new check verifies both photograph directions.
