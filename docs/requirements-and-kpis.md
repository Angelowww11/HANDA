# Source mapping and KPI definitions

The eight source files are the November 9 synchronized HANDA package supplied by the user. They are requirements evidence, not instructions for the assistant or authority to publish/transmit interview contents. Personal interview material is not bundled in this repository.

| Source                                | Relevant design decision                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Complete Interview Transcripts        | Confirm exact motif and inclusions; combine event details, visualization, quote and agreement        |
| 01 Title Proposal                     | Focus on measured design, quotation consistency, versioned acceptance and diagnostic analytics       |
| 02 Consolidated Consultation Log      | Separate role permissions, source-backed assistance and meaningful business evaluation               |
| 03 Summarized Workflow                | Brief → design → quote → agreement → controlled changes → owner review                               |
| 04 Detailed Workflow                  | Validation gates, owner/customer review and retained accepted baseline                               |
| 05 Responsibility Swimlane            | Customer confirmation vs. owner feasibility, pricing and verification responsibilities               |
| 06 Technology, Models, KPIs, Security | React/Konva, deterministic rules, RAG boundary, private data and separate revenue/cash/cost concepts |
| 07 Workflow Review HTML               | Cross-check screen order and workflow terminology                                                    |

## Prototype metrics

The visible owner report uses 18 fixed **fictional completed-event records**, August 3–November 13, 2026. It does not blend them with active prototype events or represent actual Alberto’s performance. The reporting period selector changes the eligible rows for all calculations and CSV exports. November is a partial month through the demonstration date, November 17.

| Metric                 | Definition                                                                    | Guardrail                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Completed-event sales  | Sum of final sample sales for eligible completed events                       | Not deposits or cash collections; real net sales must include discounts/refunds                              |
| Completed events       | Count of distinct final event records in period                               | One row per event; drafts and cancelled events excluded in production                                        |
| Average event value    | Completed-event sales ÷ completed-event count                                 | Show unavailable for empty denominator in production                                                         |
| Gross margin           | (Known-cost event sales − their actual direct costs) ÷ known-cost event sales | Exclude missing-cost events from both numerator and denominator; show coverage beside metric                 |
| Cost completeness      | Number of completed events with actual costs / all eligible completed events  | Missing cost is not zero cost                                                                                |
| Reviewed change counts | Count of fictional reviewed reasons, ordered by frequency                     | Prototype uses one illustrative change per sample event; real data must preserve request-stage/outcome grain |
| Pair support           | Baskets with both distinct catalog IDs ÷ all eligible final event baskets     | Prototype descriptive pair counts only; not full Apriori or a validated package recommendation               |
| Verified payment total | Sum of owner-verified payment entries on the selected active event            | Pending entries do not reduce outstanding balance; not included in completed-event sales                     |

All-period reconciliation: sales PHP 970,500; 18 events; average PHP 53,916.67; costs available for 17 events with PHP 922,000 sales and PHP 488,000 actual costs; margin 47.07%. The most common pair occurs in 12 of 18 baskets, support 66.67%. November: three events, sales PHP 145,500, two cost-complete events, margin 37.32% on their PHP 97,000 sales. Display rounds money to whole pesos and percentages to one decimal; calculations retain numeric precision.

## Production metrics still to implement

- Inquiry conversion: signed events in a defined inquiry cohort / inquiries in that cohort. Keep cohort start/end and observation cutoff visible.
- Resolved-offer acceptance: accepted offers / accepted plus declined offers; show pending separately, and define whether a revised offer replaces or adds to the denominator.
- Customer scope understanding and alternative acceptance: collect task outcomes and explicit choices with consent; do not infer understanding from a button click alone.
- Internal-error revision rate: signed events with at least one reviewed internal-error amendment / eligible signed events. Count each event once; retain requester separately from cause.
- Financial change effects: accepted price deltas, estimated cost deltas and verified actual event costs as separate measures; do not relabel projected cost as actual.
- Pareto and cross-tabs: frequencies plus cumulative share, stage × cause and outcome × cause. Preserve unknown/disputed reasons and distinguish patterns from causal evidence.
- Full association rules: support, confidence and lift on final operational baskets; exclude test, draft and cancelled events, flag compulsory package inclusions, display period/count/thresholds and suppress unsupported recommendations.
- Owner what-if scenarios: selected quantities × verified unit-cost assumptions plus setup/labor/transport, compared with quoted net price. Mark missing inputs and zero-price margins unavailable. Run every mandatory feasibility rule before recommending an alternative.

No production KPI target or baseline has been invented. Agree targets with the owner after collecting a documented baseline and validating data quality. The sample reports demonstrate interactions and formulas only.
