# Prototype Instructions

User decisions: implement design 1 from `../design/selected-direction.png`. Keep all UI surfaces flat and solid. Never add decorative box shadows, inset shadows, gradients, bevels, glossy rims, or gold edge highlights. Use the supplied Alberto’s logo unchanged. Functional AI features must remain clearly labeled demos until server-side integrations are deliberately added. Keep payment verification separate from agreement confirmation.

Later design feedback: use richer event colors without strong saturation. Keep rotation, duplication, removal, and fabric colors near selected floor items through a right-click menu. Show event creation on a full page, with pictures and customer preferences. Make recommendations visible as clearly labeled sample catalog ideas until the owner publishes verified guidance. Put owner review tasks before detailed reports.

Latest design feedback: use calm neutral surfaces with restrained color. Restore event photo placeholders. Add useful transitions and direct step navigation to event creation. Keep the live event summary visible on desktop. Honor reduced motion. Measure the floor canvas from a non-scrolling frame so adding tables cannot create a resize loop.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

Planner requirements: measurement supports two points and dragging. Keep the measurement result outside the scrollport. Provide front/back controls and a list that selects covered items. Save custom event palettes and custom fabric colors with the event. Layer order changes visual stacking only; room overlap checks still apply.

Chair and motion feedback: let customers change chair frames and cushions separately, including chairs in dining sets. Preserve chair colors when saving, duplicating, and exporting. Page changes need visible slideshow transitions with outgoing and incoming views. Reverse the slide for backward navigation. Apply transitions to tabs and event creation steps. Keep reduced-motion support and stable canvas measurements.

Current visual direction: keep the selected layout and original logo. Make the event identity visible across pages with flat invitation details, event photos, dates, and each event’s color palette. Use different, smooth page effects for browsing events, opening the studio, creating an occasion, and reviewing documents. Keep dark ink, warm linen, restrained brass, and muted occasion colors. Do not add shadows, gradients, bevels, or saturated surfaces.

Make occasion pictures in the new-event header select the occasion and update the preview. Keep the numbered document chapters on empty quotation, agreement, and payment screens. Preload heavy pages when users focus or hover over their navigation buttons. Keep the featured event picture eager and preserve smaller route bundles.

Cover the old content with a solid color before you show new content in event steps, studio tabs, and catalog selections. Keep the text and live canvas still during these changes. Keep page-level effects distinct. Preserve the selected event and role during rapid navigation. Offer Custom and sample premade packages in event creation. Save the package choice as a brief request. Require owner review before any package price or placement becomes official.

Public website direction: use Capezzone Architecture as the selected layout and scroll-motion reference. Focus on the events venue, not food ordering. Use large photographs, light serif headlines, generous spacing, pinned image wipes, and a restrained neutral palette. Preserve Alberto’s original logo. Identify illustrative photos and unverified venue details. Put the public website before the planning workspace. Require prototype sign-in before booking or design. Preserve the requested destination after sign-in. Keep real authentication, messages, and API features behind future server adapters. Keep reduced-motion support and keyboard access.

December motion direction: Alberto’s has operated for 15 years. Show an animated 0–15 anniversary counter. Use the BeeVrac reference for looping lines, card reveals, moving text bands, and idle motion. Use the Capezzone reference for a dark opening sequence and smooth section color changes. Apply distinct color curtains across the public website and all planning pages. Do not use white transition gaps or move live form text. Keep mobile content centered and animated. Provide a persistent motion pause control. Identify each invalid field with a specific message, visible error state, focus, and scrolling. Keep a direct link to the public website on the event creation page.

Motion polish feedback: coordinate the motion in each scene. Inspect both reference websites and their inner pages. Use separate masks for public heading lines. Give each moving photograph one owner for its position and angle. Keep the outgoing photograph visible until the incoming photograph covers it. Keep essential links visible without extra scrolling. Resolve section links after fonts and pin spacing settle. Preserve the visible section during phone rotation. Keep smooth scrolling inside the public website and remove it before the planning workspace opens.
