# Functionality work, December 17

The user assigns animation, transition, and design work to another chat. This checkout handles functionality only.

The attached checkout is `C:\Users\angel\.codex\worktrees\handa-functionality\HANDA`. Its branch is `codex/functionality-dec17`.
The original checkout remains available for the design chat. Unfinished visual polish is preserved in the named Git stash.

## Scope

- Draft saving, offline recovery, and conflicting versions.
- Floor plan editing and transfer into the review and submission.
- Sign-in, sign-out, saved-draft links, and real submission.
- Staff access, private records, and review status.

## Completed changes

Staff access failure previously retained loaded private details. The page now clears its records, selected brief, and pictures on authorization failure.
Requests use sequence checks. Account changes mount a separate staff view. Refresh updates the selected status and removes duplicate list entries.
The real cloud check grants access to a temporary QA account. It confirms Contacted and Confirmed status changes.
The check then removes staff access. The page removes all loaded private details and pictures.

An outgoing workspace previously cancels the signed-out route and retains its cached screen. Navigation now checks the active account before changing routes.
Real guest sign-out, sign-in persistence, and guest-to-email account conversion pass. The account conversion retains ownership.
Saved-draft links now retain their validated draft ID through sign-in. External destinations remain unavailable.

Draft saving now provides an explicit Retry saving control after a connection failure. The retry uses the latest answers.
A version conflict stops repeated automatic writes. The coordinator retains the checked cloud version and the device answers.
Recover draft opens the existing dialog component. Keep both drafts creates a separate private draft with independent picture identities.
The copy retains the answers, layout, table numbers, chair counts, and colors. It excludes approvals, receipts, and official document records.
The cloud version remains unchanged. The original record adopts the saved answers only after the device copy has durable storage.
A storage failure removes incomplete copies and retains the original answers. Account checks prevent recovery from writing into a different account.
The recovery removes only the original layout cache. Other layout caches remain available.

The embedded editor already sends each placement change into the brief. It does not depend on the delayed layout save.
The browser check now edits table 42 and its chair count before an immediate step change.
The check confirms the changes after refresh and in the drawn review plan.

## Verification

The production build passes. The domain and API suite passes 70 tests.
The functionality suite passes 54 tests. Its six optional cloud checks run separately with real Firebase.
The native server module check passes. The Sites packaging suite passes four tests.
The real account and cloud suite passes six tests. It covers two-device saving, offline edits, private pictures, submission, receipt download, and staff access removal.
The draft recovery check passes with real Firebase in Chromium, Firefox, and WebKit. It includes a forced device storage failure.
The editor-to-review check passes in Chrome, Firefox, and WebKit. WebKit testing does not establish Safari device support.
The functional suite also checks editing, undo, redo, exports, quotations, agreements, payments, and owner reports.

Use `npm run test:functional` for the bounded functionality suite. Set `HANDA_REAL_API=1` for the private cloud and recovery checks.
Set `HANDA_REAL_AUTH=1` for the real guest checks. The checks create temporary QA accounts and remove their data afterward.
The API development server accepts `HANDA_DEV_PORT` and `HANDA_HMR_PORT`. These settings let the design checkout use separate local servers.

The style sheets, animation files, transition files, and motion timing remain unchanged in this update.
The separate design chat owns the remaining visual review. The saved visual work remains recoverable in the named Git stash.

## Incomplete draft repair

Reconnection previously sends older queued answers after the latest numeric answer becomes incomplete. A pending response also incorrectly marks incomplete answers as Saved.
The coordinator now removes the older queued write. It retains Saved on this device until the current answers become valid.
Completing the answer resumes saving with the latest acknowledged version. Two regression tests reproduce both failures before the repair.
All 66 domain and API tests pass after the repair. Five relevant browser checks and the production build also pass.
The keyboard check confirms that Enter advances a valid brief and focuses the next heading in Chrome, Firefox, and WebKit.

## Functional acceptance evidence

| Requirement from the original brief | Evidence |
| --- | --- |
| Preserve the existing framework, content, data, and working features | The update retains React, Vite, existing components, storage schemas, and server adapters. The earlier full functionality suite passes 53 checks. |
| Preserve answers with Back and refresh | `brief-persistence.spec.mjs` checks desktop, 390px, incomplete answers, and the active step. |
| Advance with Enter and focus the new heading | `brief-flow.spec.mjs` checks both behaviors in three browser engines. |
| Validate fields and identify missing contact details | `event-creation.spec.mjs` and `brief-flow.spec.mjs` check field messages, consent, and the preferred contact method. |
| Keep private pictures, ordering, and upload limits | `inspiration.spec.mjs`, `brief-api.test.ts`, and the real cloud flow check storage, ordering, file contents, ownership, and limits. |
| Keep the canvas mounted and retain the edited layout in review | `brief-flow.spec.mjs` checks canvas identity, immediate edits, table 42, its chair count, refresh, and the drawn review plan. |
| Provide independent panels and mobile controls | `editor-layout.spec.mjs` checks desktop, 768px, 390px, and starter layouts. |
| Prevent background scrolling behind the item menu | `editor-scroll.spec.mjs` checks wheel, zoom, keys, closing, and touch opening. |
| Keep chair limits, seating, table numbers, swaps, and exports consistent | `editor-tables.spec.mjs`, `planner-table-editing.spec.mjs`, and domain tests check these behaviors. |
| Keep dragging, alignment, selection, locks, and 50 undo steps | `editor-tools.spec.mjs` and `planner-stability.spec.mjs` check editing and recovery. |
| Keep offline work and resume saving safely | `draft-sync.test.ts`, the cloud flow, and the real recovery flow check serialization, acknowledgement loss, conflicts, and incomplete answers. |
| Enforce authentication, ownership, validation, and submission controls | `brief-api.test.ts` checks server rejection cases. The published cloud flow checks authenticated saving and submission. |
| Provide staff review with private pictures and a read-only plan | The published cloud flow checks visitor denial, staff access, Contacted, Confirmed, and access removal. |
| Show the submitted reference and export the receipt | The published cloud flow checks the server reference and actual PNG download at 390px with reduced motion. |
| Preserve the deployment project and published domain | Production deployment `dpl_Dc5TEjTPH2UwQvLq8FrefrbDvUE5` serves commit `028541d` through `handa-albertos.vercel.app`. The next repair deployment receives a separate verification. |

Animation, transition, and design acceptance remain with the separate chat under the user's later instruction.
Actual Safari and physical phone measurements remain unverified in this Windows environment.

## Pending submission repair

The review previously permits edits while a submission waits. The occasion pictures also remain active during the request.
The form now locks those edit controls during submission. It prevents repeated submission and an earlier step request from changing the pending answers.
A failed request restores editing. A completed submission keeps its occasion controls read-only.
The form reports its busy state to assistive technology. The update retains the existing style sheets and motion timing.
The new browser check holds a submission response. It checks the locked controls, a deliberate 503 failure, restored editing, and a revised real submission.
This check passes in Chrome, Firefox, and WebKit. Nine related form checks and the production build also pass.
The functionality configuration includes this additional optional real-cloud check.

## Account and draft cleanup repair

A delayed submission previously removes the next account's active form cache. The real browser test reproduces that loss before the repair.
Submission now captures its original account before the request starts. Cleanup removes a cache entry only when its draft ID matches the submitted draft.
The cleanup also preserves a newer draft in the same account. Device storage failures do not hide successful server submissions.
Four storage regression tests cover account changes, one captured owner, newer drafts, and unavailable storage.
The real browser test submits for one account, holds the response, signs out, and creates another account's draft.
It then releases the original response. The second account's answers and draft ID survive cleanup and refresh.
The account-switch check passes in Chrome, Firefox, and WebKit. The full functionality suite passes 54 checks and skips its six optional cloud checks.
All 70 domain and storage tests pass. The production build also passes. No style sheet or motion timing changes belong to this repair.
The repair includes the other chat's completed public release through `dad8724`. The fast-forward preserves both histories and all local functional work.
The combined build passes 54 functional browser checks and the account-switch check in all three browser engines.

## GitHub check configuration

The GitHub workflow previously builds without the Firebase client settings. This disables account controls during its browser checks.
The workflow now reads the four settings used by `firebaseClient.ts` from repository variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`

The configured values match the existing Firebase web app. A required settings check identifies missing variable names before installation and build.
The workflow also runs the native server ES module check. It retains the complete browser suite and the existing artifact upload.
Optional real-cloud writes remain disabled in the routine GitHub run. The published Firebase checks run separately with temporary QA accounts.
