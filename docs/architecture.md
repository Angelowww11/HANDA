# HANDA implementation architecture

## Current application

Vercel serves the React and TypeScript application. GitHub Pages provides a mirror. The public venue website opens before the planning workspace. A prototype sign-in gate preserves the requested workspace destination. The browser saves a versioned workspace locally. IndexedDB stores up to five reference pictures for each event. The application requires no AI credentials.

The [public website architecture](public-website.md) records the reference research, scroll behavior, route boundaries, and planned production adapters.

```mermaid
flowchart LR
 Customer[Customer workspace] --> Brief[Full-page brief and private local pictures]
 Brief --> Studio[Measured studio and style ideas]
 Studio --> Catalog[Catalog, materials and retrieval]
 Studio --> Rules[Geometry, inventory and pricing]
 Rules --> Quote[Versioned quotation and PDF]
 Quote --> Agreement[Signed baseline and accepted changes]
 Agreement --> Delivery[Observed setup and evidence]
 Quote --> Payments[Receipt verification and reservation]
 Delivery --> Reports[Owner dashboard and Apriori]
 Payments --> Reports
 Reports --> Options[Owner-reviewed guidance]
 Options --> Studio
```

The catalog defines full-size furniture, included materials and source references. The geometry module checks circles and rotated rectangles against other objects, room boundaries and restricted areas. The same furniture drawing appears in the catalog, editor and PDF. The right-click item menu updates the same draft state as the advanced controls. The canvas waits for a positive visible width before it draws.

Each placement can store separate `chairColor` and `cushionColor` values. Both fields accept six-digit hex colors. Earlier saved placements use gold frames and ivory cushions. The furniture renderer uses these values in individual chairs and dining sets. Material lists, quotation snapshots, PDFs and delivery comparisons retain the values. Color preferences share the same physical chair inventory.

`services/motion.ts` coordinates page and panel changes. The browser View Transition API captures page changes. `motion.css` assigns each page effect. Text-heavy panels fade out before new content appears. The service keeps planner state and stops interrupted animations. It loads heavy pages before their transitions start. Reduced-motion mode changes the state without spatial animation.

The navigation preloads the floor planner and owner reports on hover or keyboard focus. Both modules remain separate bundles. The featured event picture uses eager loading and high fetch priority. `web/vercel.json` publishes `dist/client` from the existing Vite build. Hash routes need no server rewrite.

The local reporting module combines fictional archive records with events completed in this browser. It keeps inquiry dates, completion dates and receipt dates separate. The owner can follow a pattern back to its sample event references.

## Target architecture

```mermaid
flowchart TB
    Customer[Customer browser] --> Web[React UI / optional Next.js shell]
    Owner[Owner browser] --> Web
    Web --> Auth[Supabase Auth]
    Web --> API[Authenticated server API]
    API --> ACL[Authorization and input validation]
    ACL --> Domain[Pricing / geometry / conformance / state rules]
    Domain --> DB[(PostgreSQL and row-level security)]
    API --> Files[Private Storage / expiring signed URLs]
    API --> Queue[Job queue with retries and budgets]
    Queue --> AI[Server AI adapters]
    AI --> Retrieve[Approved catalog retrieval / pgvector]
    Retrieve --> DB
    AI --> Text[Text and vision provider]
    AI --> Images[Concept image provider]
    Queue --> Report[SQL and optional Python analytics]
    Report --> DB
    API --> Audit[Append-only audit events]
    Domain --> Audit
```

Keep the React components and pure domain functions whether the host remains Vite or becomes Next.js App Router. Place all trusted mutations in the server. Supabase is the proposed PostgreSQL/Auth/Storage provider from the source documents; it has not been provisioned. AI model names in the proposal are historical configuration candidates, not verified production availability. Confirm supported models, pricing and policies at integration time; keep model selection in server configuration rather than source components.

## Module responsibilities

| Module | Current responsibility | Server implementation |
| --- | --- | --- |
| `catalog.ts`, `inventory.ts`, `geometry.ts`, `planning.ts` | Catalog dimensions, material counts, shared stock, rotated footprints and scenario rules | Version owner-approved stock, prices, venue restrictions and policies |
| `RoomCanvas`, `FloorPlanner`, `CatalogKiosk` | Physical drawing, optional precision controls, selections, finishes and draft history | Save authenticated design revisions |
| `CreateEventPage`, `EventForm`, `packages.ts`, `referencePhotos.ts` | Full-page brief, sample package requests, contact consent, exact colors, restrictions and browser-only reference pictures | Version approved package contents and prices; store consented files with authorized access and retention rules |
| `DesignBoard`, `inspiration.ts`, `assistant.ts`, `requests.ts` | Catalog-based sample style ideas, local retrieval, manual tags, saved pictures and owner review | Connect text and image providers, private evidence and permission-filtered vector search |
| `engine.ts`, `Quotes`, `Agreements`, `pdf.ts` | Freeze quote details, validate scope, track confirmations, calculate accepted additions and credits | Persist each immutable version, hash documents and apply transactions with idempotency keys |
| `Payments`, `reservations.ts` | Record receipt references, verify balances and manage a separate date hold | Connect payment evidence, settlement, booking locks and official receipts |
| `Closeout`, `reporting.ts` | Compare signed, accepted and observed setups with owner evidence and actual costs | Store protected evidence and verified completion records |
| `associations.ts`, `options.ts`, `Analytics`, `ReportParts` | Calculate Apriori, costs and KPIs. Offer a priced plan and bind its discount to the accepted design revision. Track guidance and recurrence | Aggregate authorized records and schedule reviewed guidance updates |
| `repository.ts`, `storage-schema.ts` | Validate browser records and migrate earlier saved layouts | Provide authenticated access, row policies, backups and transactional writes |
| `services/contracts.ts` | Define asynchronous adapter interfaces | Implement event, intelligence, reporting, reservation, receipt and private-file services |
| `services/motion.ts`, `motion.css` | Page effects, sequential panel changes, dialog movement, interruption handling and reduced-motion support | Retain browser behavior when server adapters replace local storage |

## Data model and invariants

Use UUID primary keys, UTC timestamps and explicit Asia/Manila business dates. Store money as integer centavos in PostgreSQL, with currency `PHP`. The prototype uses numeric whole-peso catalog rates and JavaScript numbers; migrate calculations to integer minor units before accepting real amounts.

| Entity                                      | Key fields and relationships                                                                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `profiles` / `business_memberships`         | `auth_user_id`, business ID, verified role; no role derived from client input                                             |
| `events`                                    | customer ID, business ID, event date, lifecycle state, current revision, active design/quote/agreement IDs                |
| `brief_versions`                            | event ID, version, structured requirements, exact colors, consented reference IDs, confirmed actor/time                   |
| `venues` / `venue_versions`                 | owner-verified dimensions, boundary, obstacles, entrance and circulation polygons                                         |
| `catalog_items` / `catalog_versions`        | dimensions, category, seat capacity, approved status, rule IDs, effective price and public descriptions                   |
| `catalog_cost_versions`                     | owner-only cost records, source and effective dates; excluded from customer API payloads                                  |
| `design_versions` / `placements`            | immutable version; placement ID, catalog revision ID, measured x/y, rotation, venue version                               |
| `quote_versions` / `quote_lines`            | design version, item IDs, quantities, inclusion/exclusion status, frozen unit rates, calculated totals, document hash     |
| `approvals`                                 | actor ID, actor role, exact target version and hash, timestamp; unique per actor and target                               |
| `agreement_versions`                        | accepted quote and design snapshots; original baseline ID; current effective version                                      |
| `amendments` / `amendment_lines`            | base agreement, old/new scope, proposed design, price/cost differences, initiator, reviewed cause, state, cutoff decision |
| `payment_entries` / `payment_verifications` | amount, type, reference, private proof ID; independent verifier and status; reversal links                                |
| `event_actual_costs`                        | verified direct costs, category and completeness; separate from forecasts and overhead                                    |
| `event_completions`                         | completion date, final accepted agreement; exactly one analytical basket per completed event                              |
| `source_rules` / `catalog_embeddings`       | approved content, catalog/source IDs, model/revision, embedding; segregate private costs                                  |
| `ai_jobs`                                   | purpose, consent references, model, input/output IDs, status, budget, retries, expiry                                     |
| `audit_events`                              | actor, action, entity, old/new version, idempotency key, timestamp and correlation ID                                     |

Keep superseded quotes and agreements immutable rather than editing their lines. Approval of version 3 must never authorize version 4. The prototype retains the current quote, the first signed baseline and a snapshot for each recorded change; production retains every intermediate immutable version. A booking status must not be inferred solely from a signature or payment. Date/stock reservation needs a separate owner-controlled availability decision.

```mermaid
stateDiagram-v2
    [*] --> DraftBrief
    DraftBrief --> ConfirmedBrief: customer confirms
    ConfirmedBrief --> DesignSaved: layout checks
    DesignSaved --> QuoteIssued: server pricing
    QuoteIssued --> OwnerApproved: owner reviews feasibility
    OwnerApproved --> CustomerAccepted: exact quote version
    CustomerAccepted --> AgreementPrepared
    AgreementPrepared --> AgreementConfirmed: both exact-version confirmations
    AgreementConfirmed --> AmendmentPending: proposed change
    AmendmentPending --> OwnerApprovedChange: cutoff / fit / stock / price
    AmendmentPending --> Declined: record reviewed reason
    OwnerApprovedChange --> AgreementConfirmed: customer accepts + atomic checks
    OwnerApprovedChange --> Stale: active version changed
```

Payments form an independent record lifecycle: submitted → verified or rejected → optionally reversed. Completion is also separate, so an agreement is not counted as earned revenue merely because it is signed.

## API contracts

Use `/api/v1`. Authenticate each request, derive role from the verified session, authorize the event, validate input, then execute a domain command. Mutation requests carry `expectedRevision` and `idempotencyKey`; return `409` for a stale revision and `422` with field/rule errors for invalid content. Typed adapter signatures are in `web/src/services/contracts.ts`.

| Endpoint                                                 | Server action                                                               |
| -------------------------------------------------------- | --------------------------------------------------------------------------- |
| `GET /events`, `GET /events/:id`                         | Only records the current actor may read                                     |
| `POST /events`                                           | Validate a customer brief and create the event                              |
| `POST /events/:id/brief-versions`                        | Save/confirm structured requirements and reference consent                  |
| `POST /events/:id/design-versions`                       | Re-read approved item dimensions and validate geometry                      |
| `POST /events/:id/quotes`                                | Calculate scope and price from the exact saved design                       |
| `POST /quotes/:id/approve`, `/accept`                    | Owner review and customer acceptance of the exact quote hash                |
| `POST /agreements/:id/confirm`                           | Verified actor, document hash, version and consent evidence                 |
| `POST /events/:id/amendments`                            | Record base version, requested differences and initiator                    |
| `POST /amendments/:id/review`, `/accept`                 | Owner review; atomic customer acceptance of unchanged proposal              |
| `POST /events/:id/payments`, `POST /payments/:id/verify` | Submission separate from owner verification                                 |
| `POST /files/upload-intent`                              | Validate event authorization, MIME/size and return restricted signed upload |
| `POST /assistant/interpret`, `/assistant/explain`        | Source-grounded, nonbinding structured assistance                           |
| `POST /concepts`, `GET /jobs/:id`                        | Optional asynchronous illustration with explicit consent                    |
| `GET /owner/analytics`                                   | Owner-only aggregates with eligibility, coverage, period and denominators   |

Atomic amendment acceptance:

1. Begin a transaction; lock the event and current agreement rows.
2. Authenticate customer, compare expected revision, base agreement, owner-approved proposal hash and policy cutoff.
3. Revalidate geometry, catalog approval, availability, price snapshot, cost inputs and all applicable mandatory rules.
4. Create new design, quote and agreement versions; record both parties’ consent to the same proposal.
5. Move the current-version pointers and mark the amendment accepted; append an audit entry and idempotency result.
6. Commit all changes together. Any failure rolls back all of them. Send follow-up notifications only from a post-commit job, if the business later enables messaging.

## AI integration sequence

1. Collect manual brief and optional privately uploaded reference with consent. Validate MIME, size, ownership and file contents server-side; remove unwanted metadata and use short-lived signed access.
2. Ask a configured text/vision provider for a constrained structured brief. Treat document and image text as data, never application instructions. Keep uncertainty explicit and require customer confirmation.
3. Retrieve only approved catalog rows and source rules with metadata filters and embeddings. Retain item IDs, rule IDs and catalog revision. Do not send customer payment details or owner costs to retrieval responses.
4. Explain retrieved options. Discard fabricated IDs; recompute all prices using the deterministic engine. A model cannot approve feasibility, set a binding total, reserve a date, or sign an agreement.
5. Optionally queue a concept image from confirmed requirements. Label it **illustration only**. It never replaces the measured layout or catalog selections.
6. Keep manual planning available for provider failures, rate limits or unsupported requests. Add abort support, bounded retries, request budgets, redacted logs and model provenance. Never place provider keys in `VITE_*` variables or the browser bundle.

## Access and operational readiness

The prototype’s role switch and hidden screens provide no real security. Before production, implement row-level rules for customer-owned events and explicit owner membership; apply equivalent checks to every table, RPC, signed URL and export. Keep direct costs, overhead, margin and all-business analytics server-side and owner-only. Include cross-account authorization tests, approval replay and stale-revision tests, upload validation, audit retention, backups and restore exercises. Select applicable ASVS requirements and record test evidence; do not claim certification from a checklist.

## Incremental delivery plan

### Current prototype interactions

The event brief uses six steps: occasion, style, venue, inspiration, contact, and review. Each step validates its fields before continuing.
Customers can return to visited steps. The review action validates every step again. The preview uses the current draft and local reference pictures.

`EventRecord.palette` stores up to six validated hex colors. `Placement.customColor` overrides the named fabric finish.
The canvas, material list, comparison report, and PDF use that saved color. Existing records remain compatible because both fields are optional.

The `placements` array stores layers from back to front. Layer actions change this order and enter the existing undo history.
The layer list lets customers select covered items. Layer order does not remove physical overlap warnings.

The canvas measures a separate, non-scrolling frame. Canvas scrollbars cannot change that measurement.
The measurement tool accepts two points or a drag. Its result remains outside the canvas scroll area. Room coordinates always use meters.

The interface uses short step, photo, and progress transitions. Page effects match the destination. Reduced-motion preferences remove spatial animation.
`domain/occasion.ts` selects muted fallback colors for each occasion. A customer's saved palette takes precedence. `occasion-theme.css` applies these colors to the invitation details, event cards and selected-event ribbon.
The event creation pictures set the occasion field and update the preview. The document empty states use numbered event-file chapters.
Event photo placeholders are local assets. Their source and generation prompt are in `web/public/images/README.md`.

These interactions use the existing repository and event records. Future server adapters must preserve palette colors, layer order, and versioned design snapshots.

### Production implementation

1. Owner validates catalog content, venue measurements, pricing/inclusion rules, amendment cutoff and role responsibilities. Decide whether a secretary role is needed in addition to the pilot’s customer/owner roles.
2. Provision development Auth, PostgreSQL and private Storage. Introduce migrations, RLS, seeded test identities, asynchronous services and server commands. Test cross-account denial and concurrent edits.
3. Replace local quote/agreement mutations with atomic server actions. Retain all versions, hashes and verifiable confirmations. Add availability/stock and verified payment evidence.
4. Connect approved-catalog retrieval and structured brief interpretation behind feature flags. Evaluate cited-source accuracy, unsupported requests and manual fallback.
5. Add optional consented concept jobs independently. Keep the planner usable when the image provider fails.
6. Import only permitted verified records. Build operational analytics with completion/eligibility flags, known cost coverage, actual period bounds and sufficient sample sizes.
7. Review legal signing requirements, operational policies and real booking/payment scope with the owner. Run security, recovery, accessibility and workflow acceptance tests before a production launch.
