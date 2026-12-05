# HANDA workflow and measurement guide

The November 9 proposal, consultation, workflow, responsibility and technology documents define the system. The November 25 feedback adds venue attribution, three setup records, late exceptions and guidance review. The interview material stays outside the published site.

## Workflow coverage

| Study area | Working prototype | Planned integration |
| --- | --- | --- |
| Account and consultation | Customer and owner demo views, event creation, validated brief, exact color notes, branch, package, external venue name and restricted floor areas | Registration, contact verification, access recovery, customer record isolation and shared calendar |
| Venue and feasibility | Physical dimensions, item quantities, shared chair and table stock, blocked spaces, budget, seat count, owner review and sample date holds | Surveyed venue layouts, supplier stock, staffing and live availability |
| Brief interpretation and references | Typed requests, manual image tags, consented temporary previews, English and Filipino catalog search, material evidence and owner review | Server-side text and vision interpretation, embeddings, permission-filtered history and catalog revisions |
| Design and catalog | Ten measured kits, catalog kiosk, finishes, quantities, components, a versioned layout, advanced editing and approved guidance | Owner catalog administration, supplier photos and optional AI concept generation |
| Quotation and agreement | Exact item, rate, quantity, position, finish and version checks, revision or decline, scope acknowledgement, measured PDF and two-party demo confirmation | Immutable server records, electronic signatures, document hashes and private delivery |
| Payments and reservation | Receipt reference, owner verification, accepted amount, balance and separate hold, confirmation or release | Bank verification, proof uploads, live payment or refund processing and official receipts |
| Changes | Quantity additions and credits, declared request date, sample three-day cutoff, late exception, owner review and customer acceptance | Configured policies, live resource holds, staff dispatch and atomic shared transactions |
| Completion | Separate signed, current and observed records, source references, cause, verification status and actual costs | Shared private evidence, audit retention, backup and restore |
| Owner reporting | Inquiry, sales, cash, direct costs, operating contribution, conformance, cause analysis, Apriori, guidance and scenario comparison | Verified shared data, scheduled SQL or Python reporting and automatic guidance jobs |

## Measurement definitions

| Measure | Calculation and interpretation |
| --- | --- |
| Inquiry conversion | Signed events divided by unique inquiries in the inquiry-date cohort. |
| Quotation acceptance | Accepted offers divided by accepted plus declined offers. Pending offers appear separately. |
| Scope understanding | Resolved offers with a recorded scope acknowledgement divided by resolved offers. This measures recorded acknowledgement. |
| Alternative acceptance | Applied priced options divided by all priced options presented to the inquiry cohort. Pending options appear beside the rate. |
| Net sales | Original charges plus accepted addenda, less discounts and refunds. The completion date selects the sales period. |
| Average event value | Net sales divided by completed events. |
| Verified cash | Verified receipts summed by payment date. A pending receipt has no effect on the balance. |
| Cost completeness | Completed events with all three direct cost categories divided by completed events. |
| Gross margin | Net sales less verified direct cost, divided by net sales for the same cost-complete events. |
| Operating contribution | Monthly net sales less verified direct cost and reconciled monthly overhead. Unallocated segments and incomplete months have no contribution figure. |
| Conformance | Exact matches divided by verified actual setups. Check item identity, quantity, finish, placement and orientation. |
| Recurring differences | Count events with a verified difference. Rank owner-reviewed causes. Show cumulative shares and counts by event type, item and difference. |
| Financial effect | Sum accepted charges and credits once per original event. Report evidence-backed cost effects separately. |
| Apriori support | Eligible baskets containing all items in a rule divided by all eligible baskets. |
| Apriori confidence | Baskets with the full rule divided by baskets with the first selection. |
| Apriori lift | Confidence divided by the usual frequency of the second selection. A lift of one means the usual frequency. |
| Guidance adoption | Completed events that applied guidance divided by completed events with a preview. |
| Later recurrence | Verified adopters with a later difference on a tracked item divided by verified adopters with tracked items. |
| Projected margin | Proposed price less estimated direct costs, divided by proposed price. Recheck the budget, geometry, seats, stock and owner pricing rule. |

The association model uses one final accepted basket per completed event. It excludes fixed packages and counts each catalog ID once. Included chairs and linens stay inside each set. The default thresholds are 20% support, 60% confidence, three occurrences and five eligible events. Customers receive guidance after owner publication. The owner can revise, reject or withdraw it.

The seeded archive contains ₱970,500 in net sales. Seventeen cost-complete events contribute ₱922,000 in sales and ₱488,000 in direct costs. Their gross margin is 47.1%. Verified cash totals ₱960,500. These amounts describe fictional events.

## Physical references

The editable demonstration room measures 22 × 15 m. The chair placement uses a sample 0.04 m table-to-chair gap. The planner also accounts for the chair corners. The owner reviews circulation and measures the actual venue.

| Reference | Use in the planner |
| --- | --- |
| [Lifetime round table](https://www.lifetime.com/image/getfile?name=72-inch-Round-Table.pdf) | 72-inch top, 1.8288 m diameter |
| [Lifetime banquet table](https://www.lifetime.com/library/pdf/8-foot_folding_table.pdf) | 96 × 30-inch top, 2.4384 × 0.762 m |
| [Chivari chair](https://chivari.com/products/classic-gold-resin-steel-skeleton-chiavari-chair) | 15.5 × 15.75-inch chair, 0.3937 × 0.40005 m |
| [Premier Table Linens](https://magento.premiertablelinens.com/default/table-linen-sizing-guide) | Linen sizing guide for catalog sets |
| [Drape Kings](https://www.drapekings.com/pages/what-is-pipe-and-drape) | Fabric fullness guidance for the sample 3 m curtain bay |

The advanced tools draw on common event diagramming controls, including free rotation and point-to-point measurement. [Cvent rotation](https://support.cvent.com/s/communityarticle/Rotating-Objects-in-Event-Diagramming) · [Iventis measurement](https://support.iventis.com/how-to-use-the-measurement-tools)

The report uses the standard definitions for support, confidence and lift. [Association-rule reference](https://rasbt.github.io/mlxtend/user_guide/frequent_patterns/association_rules/)
