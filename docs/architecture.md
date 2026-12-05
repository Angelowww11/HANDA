# HANDA implementation architecture

Status: prototype implemented; production services planned. This document describes the boundary between them. The source proposal is **HANDA: An Event Design and Contract Management System Integrating Retrieval-Augmented Generation, Quotation Validation, and Diagnostic Change Analytics for Alberto’s Banquet Hall & Catering Services**, synchronized November 9, 2026.

## Current executable architecture

```mermaid
flowchart LR
    UI[React workspace] --> Domain[TypeScript domain rules]
    UI --> Konva[Lazy-loaded Konva planner]
    UI --> Reports[Lazy-loaded sample analytics]
    Domain --> Repo[Local repository]
    Repo --> Storage[(Browser localStorage)]
    UI --> Demo[Scripted planning assistant]
    UI --> PDF[On-demand pdf-lib export]
    Catalog[Sample approved catalog] --> Domain
    Ledger[Fixed fictional ledger] --> Reports
```

React components own transient interaction state. `domain/engine.ts` calculates geometry, seat capacity, quoted quantities, conformance and amendment effects. `repository.ts` persists the workspace under a versioned localStorage key. PDF, planner and chart engines load when needed. All assets and fonts are local. `services/contracts.ts` specifies asynchronous production interfaces; it is not a connected backend. Refactor `App.tsx` to use an asynchronous application service when replacing the synchronous local repository.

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

| Module     | Prototype                                                                                             | Production extension                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Identity   | Two-role workspace switch                                                                             | Verified identities, sessions, owner membership and event-level authorization                                           |
| Brief      | Validated manual form with exact motif text                                                           | Consented private references; text/vision extraction into editable fields; explicit customer confirmation               |
| Catalog    | Six fictional items with sizes, seats and rates                                                       | Owner-managed catalog revisions, compatibility, price rules, stock, images and inclusion flags                          |
| Geometry   | Fixed footprints, axis-aligned bounds, 90° rotation, overlap and one entrance approach                | Verified venue plans, obstacles, multiple circulation zones, server revalidation, inventory and setup rules             |
| Quotation  | Quantity aggregation, exact item/rate/total/design-version matching                                   | Server-owned prices, discounts/taxes, immutable snapshots, feasibility review and no client-supplied totals             |
| Agreements | Nonbinding two-role confirmation and original baseline                                                | Verified signatures tied to a document hash, signing evidence and full version history                                  |
| Amendments | Additions, proposed placements, price difference, reviewed cause, both roles, stale-version rejection | Remove/substitute/move flows, configured cutoff, availability holds, cost changes and atomic acceptance                 |
| Payments   | Sample references and owner verification                                                              | Private proof uploads, reversal reasons, external reconciliation; optional provider only if requested                   |
| Analytics  | Fixed completed-event ledger and pair counts                                                          | Verified operational datasets, pre-sales cohorts, full Pareto/cross-tabs, Apriori, what-if costs and owner-only reports |
| Documents  | Local sample PDF                                                                                      | Canonical server-rendered document, retained hash, version-specific PDF and private access                              |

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

Keep superseded quotes and agreements immutable rather than editing their lines. Approval of version 3 must never authorize version 4. The prototype retains only the current quote and the first signed baseline; production retains every intermediate immutable version. A booking status must not be inferred solely from a signature or payment. Date/stock reservation needs a separate owner-controlled availability decision.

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

1. Owner validates catalog content, venue measurements, pricing/inclusion rules, amendment cutoff and role responsibilities. Decide whether a secretary role is needed in addition to the pilot’s customer/owner roles.
2. Provision development Auth, PostgreSQL and private Storage. Introduce migrations, RLS, seeded test identities, asynchronous services and server commands. Test cross-account denial and concurrent edits.
3. Replace local quote/agreement mutations with atomic server actions. Retain all versions, hashes and verifiable confirmations. Add availability/stock and verified payment evidence.
4. Connect approved-catalog retrieval and structured brief interpretation behind feature flags. Evaluate cited-source accuracy, unsupported requests and manual fallback.
5. Add optional consented concept jobs independently. Keep the planner usable when the image provider fails.
6. Import only permitted verified records. Build operational analytics with completion/eligibility flags, known cost coverage, actual period bounds and sufficient sample sizes.
7. Review legal signing requirements, operational policies and real booking/payment scope with the owner. Run security, recovery, accessibility and workflow acceptance tests before a production launch.
