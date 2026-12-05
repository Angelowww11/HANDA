# HANDA · Alberto’s Banquet Hall

A working **prototype** of the event design and contract management system described in the synchronized HANDA proposal and workflows. Built with React, TypeScript, Konva, and Vite. The selected visual direction is design 1: ivory, charcoal, gold, event photography, and flat surfaces with no decorative shading.

![HANDA prototype overview](design/prototype-preview.jpg)

See the [architecture](docs/architecture.md) for future integrations and the [review report](design-qa.md) for browser evidence, checks and known prototype limits.

## Run locally

```powershell
cd web
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173. No API keys, cloud account, or database is required. Node 22 or later is recommended. The server is already started during the prototype handoff.

## Try the complete flow

1. Open **Design studio** for Maya & Luis. The starting design has 80 seats for 100 guests, so quotation review is correctly blocked.
2. Add two **Round dining sets**. Try drag, exact coordinates, rotation, duplication, deletion, zoom, undo and redo. Save the valid layout.
3. Open **Quotations** and generate the sample offer: PHP 45,500.
4. Use the sidebar’s **Owner workspace** switch to approve the quotation; switch back and accept it as the customer.
5. Prepare an agreement. Confirm its exact version in both workspaces. These are nonbinding demo confirmations.
6. Request one cake display table. Review and approve it as the owner, then accept as the customer. The active design, quote and agreement update together to PHP 46,700. The original V1 is preserved.
7. Record a PHP 5,000 sample payment. Only owner verification changes the outstanding balance, to PHP 41,700.
8. In the owner workspace, explore **Business insights**, change the reporting period, and export the fictional ledger.

Create new events, edit their briefs, search or filter the event collection, browse the calendar, and try the scripted planning companion under **Design board**. Reloading retains saved changes in this browser. **Reset sample data** restores the original fictional workspace after a confirmation dialog.

## What works now

- Event creation, editable confirmed briefs, event search/filter and calendar navigation.
- Measured 2D furniture placement with fixed physical sizes, 0.1 m drag snapping, exact coordinate editing, rotation in 90° steps, zoom, undo/redo and a keyboard-accessible placement list.
- Boundary, overlap, entrance-approach and seat-count checks. These support owner review, not safety certification.
- Itemized deterministic quotations, exact item/quantity/version checks, separate owner and customer approval, sample PDF exports.
- Two-party demo agreement confirmation, original baseline preservation, additions with feasible proposed placements, reviewed reasons and version checks.
- Payment record submission and separate owner verification. No payment collection.
- Owner sample sales, cost completeness, gross margin, reviewed-change counts and item-pair support with period filters, chart data and CSV export.
- Browser persistence, focus-managed dialogs, responsive navigation, reduced-motion support and local fonts/assets.

## Deliberately not connected

The workspace switch is a demonstration, **not authentication**. All prices, costs, clients, dimensions and reports are fictional. Data is kept in localStorage on one browser; there is no cross-device or multi-user synchronization. AI answers are scripted, references are not interpreted, and concept imagery is illustrative. There are no live bookings, inventory holds, real signatures, payment integrations, emails or notifications to other people.

The architecture documents the production work still required: private accounts and files, server pricing and geometry checks, approved catalog retrieval, text/image interpretation, concept-generation jobs, immutable version history, amendment cutoffs, stock checks, full analytics and operational security. Do not enter real customer or payment information in this prototype.

## Project map

| Location                         | Purpose                                                          |
| -------------------------------- | ---------------------------------------------------------------- |
| `web/src/App.tsx`                | Workspace, navigation, role demonstration and persistence        |
| `web/src/components/`            | Event, planner, quotation, agreement, payment and report screens |
| `web/src/domain/`                | Types, catalog, fixtures, geometry, calculations and state rules |
| `web/src/services/repository.ts` | Local persistence adapter                                        |
| `web/src/services/assistant.ts`  | Scripted assistant boundary                                      |
| `web/src/services/contracts.ts`  | Typed contracts for future server and AI adapters                |
| `web/src/services/pdf.ts`        | On-demand sample PDF generation                                  |
| `docs/architecture.md`           | Production architecture, data model, API and rollout             |
| `docs/requirements-and-kpis.md`  | Document traceability, metric definitions and scope gaps         |
| `design/selected-direction.png`  | User-selected design reference                                   |
| `design-qa.md`                   | Browser checks and visual comparison results                     |

## Checks

```powershell
cd web
npm test
npm run build
npm run test:sites
```

The build type-checks TypeScript and creates `web/dist/client`. The original hosting worker and metadata remain available for an optional future Sites handoff. No site is published by the build.

The supplied Alberto’s logo is used as provided. Banquet imagery was generated as illustrative prototype content, not represented as a photograph of the actual venue. Fonts are bundled locally through Fontsource. Production business content must be owner-verified.
