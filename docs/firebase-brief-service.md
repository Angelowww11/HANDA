# Private brief service

HANDA uses Firebase project `handa-bd618`. The default Firestore database uses `asia-southeast1`.
Authentication enables anonymous and email/password sign-in. The project has billing disabled.
The Firebase configuration reports the Identity Platform subtype. No billing account is attached.

The Vercel function lives in `web/api/handa.ts`. It accepts authenticated JSON POST requests.
The browser and server share `web/src/domain/brief.ts`. The schema bounds every field and rejects extra request fields.
Drafts use optimistic versions. Another account cannot read or change a visitor's draft.
Staff cannot read an unsubmitted draft from another account. Submitted briefs enter the private staff queue with status New.
Staff can set New, Contacted, or Confirmed. The server requires a verified allowlisted email or a signed staff claim.
The prototype role switch does not grant server access.

Firestore rules reject all direct browser access. The server uses a dedicated service account through Vercel OIDC federation.
The service account has `roles/datastore.user` and `roles/firebaseauth.viewer`.
The identity provider checks the Vercel team ID, project ID, and environment.
Only this HANDA project can exchange its short-lived Vercel identity for server access.
No service-account private key exists for this integration. The [Vercel GCP guide](https://vercel.com/docs/oidc/gcp) describes this identity flow.

Production and preview keep the request-limiter secret and staff allowlist in Vercel Secret environment variables.
The ignored `.env.local` contains the development configuration. The public example contains names and non-secret identity metadata only.
The request limiter stores keyed hashes of network addresses. It does not store the addresses.
The submission endpoint also checks a honeypot. Retrying a completed submission returns the same reference number.

Images have a 5,000,000-byte limit and an eight-image limit per brief.
The server accepts JPG, PNG, WebP, and AVIF. It checks the actual file signature and decodes the image.
The server rejects animated files, invalid files, and images above 40 megapixels.
Uploads use 600,000-byte parts. Each private Firestore chunk stays below the document limit.
Chunk requests also stay below Vercel's default request limit. [Vercel documents the request limit](https://vercel.com/docs/functions/limitations).
The upload path does not require a Firebase Storage paid plan. The server checks ownership on every upload operation.

The server stores a current layout and an immutable submission version.
Submitted layouts use current catalog footprints. Earlier prototype quotation snapshots retain their earlier values.
The staff view must show the saved layout as read-only. A submitted visitor brief cannot return to an editable draft.

# Checks

Run `npm test` in `web`.
Run `npm run build` in `web`.
Run `npm run test:sites` in `web`.
Run `npm run test:cloud` in `web` to check the real cloud service with temporary records.

Nine server checks cover ownership, versions, staff access, submission retries, the honeypot, file limits, file contents, and concurrent request limits.
A real cloud check confirms anonymous sign-in, server token verification, Firestore writes, private reads, submission, and closed browser rules.
The cloud check removes its test accounts and records after completion.

Firebase account and guest sign-in now work in the frontend. Guest conversion keeps the same owner ID.
Draft synchronization, the staff screen, and the complete published flow remain open work at this stage.
