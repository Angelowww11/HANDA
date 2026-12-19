# HANDA venue studio

## Baseline

The starting revision is 8d0b009. The audit used Chromium at 390 × 844 and 1440 × 900. The browser suite also checks smaller, wider and landscape layouts.

| Area | Finding | Decision |
| --- | --- | --- |
| Entrance, navigation, home | The action touches the photo credit. Returning to the site starts the entrance again. | Keep the entrance for the first visit. Put the action with the headline. |
| Venue, occasions, experience | The photos have little movement. The line crosses the business clock. A timed underline looks like a loading bar. | Reveal photographs through opposing crops. Draw the original loop across the clock as the visitor scrolls. Use text colour for selection. |
| Guide, mood board, viewer | Six identical links compete. The squares start in orbit. Moving the pointer stops the orbit. | Reveal six numbered steps with distinct links. Move the photos and squares inward in pairs. Keep the separate viewer and keyboard navigation. |
| Contact, sign-in, registration, missing page | The forms work. Shared photographs expand on the return trip. | Keep the forward transfer. Remove return transfers. |
| Events, overview, creation | The steps scroll away. A package changes only the request. | Keep a visible meter and prepare an editable arrangement. |
| Studio, quotation, agreement, payment | Exit replays the room photo. Review also creates a floating plan image. The checks repeat status text. | Remove both extra images. Group checks and show corrections first. Keep the approval sequence. |
| Owner and staff | Report tabs clip on phones. The estimate hides event identity. The staff list and the demo ledger have different sources. | Show the event beside the decision. Separate inquiries from verified financial measures. |

## Design

Use Cormorant Garamond for invitations and DM Sans for controls and figures. Use ink #232520, sage #dce2d9, linen #f4f1e8, pine #324333 and brass #bd9856.
Keep photos upright as they move. Let each change reveal the next choice. Keep the canvas still during edits.

## Design references

The research notes use ordinary English outside STE.

- [Capezzone](https://www.capezzonearchitecture.com/) and [BBF](https://bbf.com/) informed the contrast between large hospitality photographs and compact calls to action.
- [Simply Works](https://www.simplyworks.agency/) and [Walton](https://opportunity.waltonfamilyfoundation.org/) informed the circular collection and the staged introduction of its parts.
- [Prime](https://www.primes.com.au/) informed the compact project index. [Awwwards transitions](https://www.awwwards.com/websites/transitions/) and [Quynh Folio](https://www.awwwards.com/sites/quynh-folio) informed the use of short reveals and scrolling.
- [Prismm](https://support.prismm.com/hc/en-us/articles/10241921731740-Floorplan-Layouts-Add-Tables-with-Chairs) informed the switch between overview and guest perspectives. [Three.js](https://threejs.org/docs/pages/InstancedMesh.html) describes batching repeated geometry.
- [Power BI](https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards-design-tips) informed the order of dashboard information. [Shopify](https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/overview-dashboard/using-the-overview-dashboard) informed the link from a measure to its contributing records.

## Customer workflow

1. Open **Plan your celebration**.
2. Choose the occasion, guest count, budget and package.
3. Select the colours in **Style**.
4. Check the room dimensions and restricted areas in **Venue**.
5. Open **Design a layout** to compare a different arrangement.
6. Select **Generate layout** to see the plan, seat count, items, estimate and constraints.
7. Select **Use this layout** to replace an unlocked plan.
8. Use **Undo** to restore the previous plan.
9. Open **Preview room** for the entrance, room overview or a guest's view.
10. Check the estimate and any seat shortage in **Review**.

Celebration includes dining sets, a cake table and a backdrop. Signature includes dining sets, a stage, drapes and a floral arch.
Venue styling supplies decoration for a room with existing seating. Custom leaves the choice to the customer.

The generator uses local catalogue rules. It checks the dimensions, entrance, restricted areas, seat count, prices and shared sample stock.
Changes to a new, untouched package update the starting arrangement. The editor preserves manual edits when the customer selects another package.
The owner must verify the date, stock, staffing, room and final price.

The 3D preview reads the same placements, finishes, chair counts and rotations as the editor. The editor stays open behind the preview.
The browser loads Three.js when a customer opens the preview. The renderer groups repeated geometry and draws on demand.
The sample room used eight draw calls. The scene module measures 561.52 kB before compression and 141.54 kB with gzip.
The production build warns about this module at 500 kB. An unavailable WebGL context leaves a measured plan and a return button.
The system motion preference disables the tour, orbit and animated page changes.

## Review and navigation

The room exit animation restored the entrance photo. A separate transition also created a temporary plan image.
Review now finishes the room animation immediately. It shows the saved plan and the estimated price against the budget.
The checks show the failed conditions first. The owner can inspect the selected event and proposed item before making an offer.

The first visit retains the opening doors. Return navigation skips both the doors and the expanding photo.
The header logo changes colour when the pointer passes over it. At the top of the page, clicking it keeps the page still.
The venue photographs use opposing crops. The original loop draws as visitors scroll down and retracts as they scroll up.
The planning line reaches each number before its heading, description and link appear.
Wide screens show two rows of three steps. Phones show a single column.
The eight gallery photos and six squares move inward in pairs before the slow orbit starts.
Keyboard focus and pointer movement keep the orbit moving. The system motion preference gives a static gallery.

## Staff report and demo reports

Use **Staff review** at `#staff` with a Firebase staff account. The server checks the staff claim or verified address on the approved list.
The report reads submitted briefs. Private drafts stay outside the report. Older submissions use the original brief when the index lacks summary fields.
The report counts each event once. The page reports partial coverage until staff load the remaining records.

| Data | Calculation or control |
| --- | --- |
| Event requests | Count by event month, branch, occasion, package and status. Select a bar to find matching briefs. |
| Budget | Show the median customer budget across briefs with details. |
| Seating | Compare the actual chair counts with the guest count. List missing floor plans separately. |
| Layout items | Count an item once per event. Keep package inclusions visible. |
| Customer text | Match English and Filipino catalogue terms. Exclude unchanged starter descriptions. Check the original wording for intent. |
| Pictures | Count briefs with reference photos. Open a submitted brief to inspect private pictures. |
| Decisions | Keep New, Contacted and Confirmed separate. Confirmation records a review decision. |
| Demo orders | Use Apriori on final accepted items for completed events. Exclude fixed packages and repeated items. Show the matching events. |

The text report uses a small, inspectable vocabulary. It does not run BERT or infer sentiment.
Firebase has no verified sales ledger for these reports. **Owner dashboard** labels the separate sample records.
Sales, payments, direct costs, item associations and delivery comparisons use the demo workflow.
The [measurement guide](requirements-and-kpis.md) defines the measures and thresholds.

## Optional services

The local designer works without provider credentials. The two AI controls stay inactive by default.
The client contracts are in [venueAssistant.ts](../web/src/services/venueAssistant.ts).
A provider account, server credentials and two server handlers remain necessary for live AI.

| Feature | Client flag | Same-origin POST endpoint | Expected response |
| --- | --- | --- | --- |
| AI design assistant and chat | `VITE_VENUE_ASSISTANT=true` | `/api/venue-assistant` | JSON with `answer`, `arrangement` and `items`. The client checks the catalogue IDs. |
| AI concept image | `VITE_VENUE_PREVIEW=true` | `/api/venue-preview` | PNG, JPEG or WebP image of at most 8,000,000 bytes. |

1. Implement the server handlers with the selected provider.
2. Keep provider keys in the server environment.
3. Verify the Firebase ID token and validate the request on the server.
4. Restrict request rates and provider costs.
5. Test both handlers before you enable their client flags.

The connectors omit contact fields and private photos. Free text can contain personal information.
The customer must leave personal information out of the style request.
The generator checks suggested items locally. The owner controls prices and approval.

## Visual comparisons

These images use sample records and illustrative photographs. The staff report study uses fictional records.

| View | Phone | Laptop |
| --- | --- | --- |
| Starting screens | [Before](../design/venue-studio/before390.jpg) | [Before](../design/venue-studio/before1440.jpg) |
| Updated screens | [After](../design/venue-studio/after390.jpg) | [After](../design/venue-studio/after1440.jpg) |
| Home | [Phone](../design/venue-studio/after390home.webp) | [Laptop](../design/venue-studio/after1440home.webp) |
| Heritage loop | [Phone](../design/venue-studio/heritage-390.webp) | [Laptop](../design/venue-studio/heritage-1440.webp) |
| Six steps | [Phone](../design/venue-studio/steps-390.webp) | [Laptop](../design/venue-studio/steps-1440.webp) |
| Mood board entrance | [Phone](../design/venue-studio/arrival-390.webp) | [Laptop](../design/venue-studio/arrival-1440.webp) |
| Mood board orbit | [Phone](../design/venue-studio/orbit-390.webp) | [Laptop](../design/venue-studio/orbit-1440.webp) |
| Previous guide | [Phone](../design/venue-studio/check390guide.webp) | [Laptop](../design/venue-studio/check1440guide.webp) |
| Review | [Phone](../design/venue-studio/review-390.webp) | [Laptop](../design/venue-studio/review-1440.webp) |
| Staff requests | [Phone](../design/venue-studio/report-sample-390.webp) | [Laptop](../design/venue-studio/report-sample-1440.webp) |
| Owner demo | [Phone](../design/venue-studio/owner-390.webp) | [Laptop](../design/venue-studio/owner-1440.webp) |
| Feasibility | [Phone](../design/venue-studio/checks-390.webp) | [Laptop](../design/venue-studio/checks-1440.webp) |

Compare the [room](../design/venue-studio/room-overview.webp), [entrance](../design/venue-studio/room-entrance-phone.webp), [guest view](../design/venue-studio/room-guest.webp) and [ten catalogue items](../design/venue-studio/all-models.webp).

## Verification record

The checks used browser viewports and simulated touch. They do not establish performance on physical phones.

| Check | Result |
| --- | --- |
| Original browser suite at 8d0b009 | 250 passed. Six checks require a separate Firebase run. |
| TypeScript and production build | Passed. The build includes the Sites package. |
| Domain and API tests | 81 passed, including the read-only fallback for older submission indexes. |
| Hosting and server checks | Four hosting tests passed. Native server imports and unauthenticated responses passed. |
| Browser regression | 261 passed before the final palette correction. Two new guest-count checks detected the stale layout. Six Firebase tests ran separately. |
| Customer and owner workflows after the palette correction | 28 passed, including both guest-count checks and a new test for manual table edits. |
| Additional browsers | 12 checks each passed in Firefox and WebKit for package layouts, Review, owner reports, the guide and the AI placeholder. |
| Final palette and manual edit checks | Five checks each passed in Firefox and WebKit after the correction. |
| Firebase | All six opt-in checks passed with temporary test accounts. The tests cover isolation, recovery, sign-in, submissions, staff access, private photos and status changes. |

The studio applies a new palette to the brief and the canvas on successive renders.
It now waits for both before treating a layout difference as a manual edit.
The browser checks cover changes from 64 to 76 guests and back, including the selected linen and cushion colours.

The two-browser test also found a stale save message. The brief now checks the current answers against the last server confirmation.
The test verifies the new guest count in Firebase and in the first browser after a refresh.

The branch starts at `8d0b009`. The public changes, layout generator, 3D preview, reporting, Review and regression fixes have separate commits.
The changes require no data migration. The earlier client can ignore the extra submission summary fields.
