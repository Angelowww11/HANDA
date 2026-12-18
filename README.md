# HANDA for Alberto’s Banquet Hall

[Open the public prototype on Vercel](https://handa-albertos.vercel.app/) · [GitHub Pages mirror](https://angelowww11.github.io/HANDA/)

Alberto’s public website introduces the venue, occasions, inspiration gallery, and contact information. It connects to the HANDA planning workspace through prototype sign-in.

HANDA connects event requests, room layouts, quotations, agreements, receipts and owner reports. The prototype saves changes in the current browser. Use fictional information for demonstrations.

## Explore the venue

1. Open the public website.
2. Scroll through the venue introduction and four occasion scenes.
3. Open a gallery picture to inspect its event style.
4. Select **Plan this occasion**.
5. Select **Continue with demo account** on the sign-in page.
6. Complete the six-step event brief.

The selected occasion appears in the brief. Direct workspace links also require prototype sign-in. The sign-in page preserves the requested destination.

The website adapts the Capezzone reference’s scroll motion with Alberto’s branding and illustrative venue pictures. The footer includes a reduced-motion control.

The contact form saves an enquiry draft in this browser. It does not send a message. Contact details and venue photographs remain placeholders.

[Public website research and architecture](docs/public-website.md) explains the motion measurements, route boundaries, and future authentication and enquiry services.

## Explore the studio

See the [planner changes and screen comparisons](docs/planner-usability.md).

1. Open **Create an event** to choose an occasion picture and enter the details, exact colors and reference pictures.
2. Choose **Custom**, **Celebration**, **Signature**, or **Venue styling** as the starting package.
3. Open **Design studio** for Maya & Luis.
4. Select **Full view** in **Floor plan**.
5. Select **Find seats**.
6. Compare the table options and their sample estimates.
7. Select **Round tables** and then **Add 20 seats**.
8. Right-click a placed item to rotate, duplicate, remove or recolor it. Tap an item on a touch screen.
9. Select **Save layout**.

The starting plan seats 80 of 100 guests. In this example, **Find seats** adds two round tables with ten chairs each. The updated sample quotation totals ₱45,500.

Use **Advanced tools** for grid spacing, snapping, free rotation, exact coordinates, measuring, panning and display units. Use **Materials to prepare** for included chairs, linen sizes, curtain panels and stage decks.

Use **Chair colors** to change frames and cushions separately. Dining sets apply these colors to every included chair. Saved layouts, duplicates, material lists and quotation PDFs retain the colors.

Page changes use different effects. The event gallery moves sideways. The event form opens through an invitation mask. The studio unfolds from the center. Quotations, agreements and payments turn vertically. The old page disappears before the new page appears. Text-heavy panels fade without moving the text. The application obeys the device's reduced-motion setting.

The selected event shows its picture, date and colors across the workspace. Choose an occasion picture to set the new event's type and preview. Empty document pages show their stage in the event file. The interface uses flat ink, linen, brass and muted event colors.

Premade packages save a starting setup request in the event brief. The cards show sample catalog items. The owner checks the final layout, stock, and prices before an offer.

Open **Design board** to choose a sample style idea or describe an event in English or Filipino. Each result identifies its catalog item. Up to five reference pictures stay in this browser and reappear after a reload. Reviewed tags help the local search. Sample style ideas do not claim to use historical customer records.

## Explore the owner workspace

Select **Owner workspace** in the navigation. On a phone, open the navigation menu first.

| Report | What it answers |
| --- | --- |
| Overview | How much did completed events earn? Which receipts and costs did the team verify? |
| Inquiries | How many inquiries reached agreement? How many customers accepted a resolved offer? |
| Changes & delivery | What differed from the signed baseline or the latest accepted order? What did it cost? |
| Item patterns | Which accepted items appeared together? How often did customers use reviewed guidance? |
| Cost scenario | Can a change fit the room, inventory, budget and sample pricing rules? |

The owner review tasks appear before the detailed reports. The sample archive includes 18 completed events and 30 inquiries. The three starting workspace events also enter the inquiry report. New delivery records enter completed-event reports.

## Booking workflow

The owner can offer a priced setup from **Cost scenario**. The customer can preview the layout and apply or dismiss the option. An applied discount follows the exact design into its quotation.

The owner reviews the date, stock, staffing and quotation. The customer confirms the scope or requests a revision. Each party confirms the same agreement version.

The payment screen accepts sample deposits after quotation acceptance. The owner verifies receipts and manages date holds separately. An accepted scope change adjusts the agreement and balance once. A delivery difference creates a review record.

Open **Prototype features and integrations** in the footer for the functions that require server connections. These include account verification, private storage, AI generation, live payments and official signing.

## Implementation

The application uses React, TypeScript, Konva, Recharts and Vite. It includes the original supplied business logo and illustrative occasion pictures. Real venue measurements, stock and prices require owner verification. To install the optional design guidance locally, run `npx skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max --plugin --agent claude-code`.

The floor planner and owner reports load when needed. Hover over or focus their navigation buttons to load them before opening the page. The featured event picture loads with high priority.

`web/vercel.json` sets the Vercel build and static output directory. The Vercel project uses `web/` as its root directory and deploys the `main` branch. For a manual production deploy, run `npx vercel deploy . --project handa --prod --yes` from the repository folder after you sign in. The GitHub Pages mirror remains available from the link above.

- The [architecture](docs/architecture.md) describes the current modules, proposed server, interfaces and rollout.
- The [requirements and KPI guide](docs/requirements-and-kpis.md) maps the study functions to screens and defines each measure.
- The [verification record](design-qa.md) describes the browser checks.

## Local development

Use Node.js 24 and npm. Start the development server from the repository folder.

```powershell
cd web
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Open [the local preview](http://127.0.0.1:5173/). Run the checks from the web folder.

```powershell
npm test
npm run build
npm run test:sites
npx playwright install chromium
npm run test:browser
```

GitHub Pages serves the static output from the gh-pages branch. The main branch contains the source. The Prototype checks workflow also accepts a manual public-preview check.
