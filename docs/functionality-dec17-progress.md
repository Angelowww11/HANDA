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

The production build passes. The domain and API suite passes 64 tests.
The functionality suite passes 53 tests. Its four optional cloud checks run separately with real Firebase.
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
