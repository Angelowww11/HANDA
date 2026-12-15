# Alberto’s public venue website

The public website introduces the event venue. It connects to the existing HANDA planning workspace through a prototype sign-in gate.

The user selected Capezzone Architecture as the visual and motion reference. The user confirmed that the venue takes priority over food.

## Reference research

This section uses normal English for the research summary.

The live reference was inspected at desktop and mobile widths. Public styles and animation code were measured after the browser inspection. The implementation recreates the reference’s major composition and scroll sequences with Alberto’s branding and illustrative event photos. It does not use Capezzone’s copy, identity, project images, or proprietary font files. [Reference website](https://www.capezzonearchitecture.com/).

| Reference behavior | Alberto’s implementation |
| --- | --- |
| Full-height hero, small navigation, large two-line serif title | Venue hero with a local illustrative photograph, original logo, and masked title entrance |
| Opposing headline rows and a portrait/text grid | Venue introduction, 12-column grid, opposite horizontal scroll movement |
| Text becomes readable with scroll progress | Word-opacity reveal in the introduction |
| Four pinned full-screen project scenes | Four occasion scenes with bottom-up image wipes |
| Scrub of 0.6 seconds; 1.15 viewport heights per transition | The same scrub and scroll-distance values |
| Incoming image scale 1.25 to 1; outgoing image moves up 14% | The same image transition values |
| Image wipe uses power2.inOut; title reveal uses power3.out | The same easing curves and masked title sequence |
| Split central services title and revealed category list | YOUR / WAY with celebration, setting, and story links |
| Full-height image statement, four-image journal, dark contact section | Event statement, interactive inspiration gallery, venue contact placeholders |
| Mobile overlay menu, 0.35-second fade and 0.45-second position transition | Responsive menu with the same timing and cubic-bezier(0.16,1,0.3,1) |

GSAP recommends animating children of a pinned scene and cleaning up animations when React removes the component. The motion hook scopes its animations and reverts them when the route or motion setting changes. [GSAP React guidance](https://gsap.com/resources/React/), [ScrollTrigger documentation](https://gsap.com/docs/v3/Plugins/ScrollTrigger/).

The animation implementation uses transforms, opacity, and clip masks. It avoids React state updates on each scroll frame. The header uses a passive scroll listener with one pending animation frame. [Animation performance guidance](https://web.dev/articles/animations-guide).

The reduced-motion mode removes pinning and spatial movement. Every occasion remains available in normal document order. A persistent footer control also requests reduced motion for workspace transitions. [Accessible motion guidance](https://web.dev/learn/accessibility/motion).

The booking form retains six named steps, a progress indicator, editable completed steps, and validation. The page title includes the current step. A solid curtain covers each panel before its content changes. The live text and canvas stay still. [W3C multi-page form guidance](https://www.w3.org/WAI/tutorials/forms/multi-page/).

The skills search checked the skills.sh leaderboard and official source repositories. The installed GSAP React and ScrollTrigger guides supplement the existing frontend-design and Vercel React guidance. [Official GSAP skills](https://github.com/greensock/gsap-skills), [ScrollTrigger skill listing](https://skills.sh/greensock/gsap-skills/gsap-scrolltrigger).

## Routes and boundaries

```mermaid
flowchart LR
  Public[Public venue website] --> Gate[Prototype sign-in gate]
  Gallery[Occasion and inspiration choices] --> Intent[Selected occasion]
  Intent --> Gate
  Gate --> Brief[Six-step event brief]
  Gate --> Studio[Design studio]
  Gate --> Workspace[Existing HANDA workspace]
  Public --> Draft[Browser-local enquiry draft]
  Auth[Future server authentication] -. replaces .-> Gate
  Enquiry[Future enquiry endpoint] -. replaces .-> Draft
```

- `SiteApp.tsx` separates public routes from workspace routes. It loads the workspace only when needed.
- `public/VenueWebsite.tsx` contains the venue information, gallery, contact form, and public navigation.
- `public/useVenueMotion.ts` owns the public scroll scenes. It cleans up pins before the workspace opens.
- `services/auth.ts` defines the authentication boundary. Its current adapter saves a temporary demo session in session storage.
- `services/enquiries.ts` saves and restores a local enquiry draft. Its future submission interface has no connected adapter.
- `services/contracts.ts` retains the planned server boundaries for events, operations, and integrations.

The sign-in gate checks direct workspace links. It preserves the destination and rejects external return URLs. The gallery preserves the selected occasion.

The demo session is a navigation demonstration. It does not provide server authentication, identity checks, or data isolation between customers.

## Production implementation

1. Replace the demo authentication adapter with server-issued sessions.
2. Enforce event ownership and owner permissions on the server.
3. Store each customer’s event records in the database.
4. Connect the enquiry interface to a rate-limited server endpoint.
5. Add verified venue photographs, contact details, capacity, and facilities.
6. Connect approved AI services through the existing server contracts.

Keep API keys on the server. Require the owner to confirm package prices, venue availability, agreements, and payment records.

The current website does not send enquiries, accept live reservations, process payments, or make official AI recommendations.

## December 15 motion and form improvements

The user confirmed that Alberto’s has operated for 15 years. The anniversary section counts from zero to 15 when it enters view.

The opening sequence shows the original logo, a photograph, a progress rail, and a counter. A dark curtain reveals the homepage after 1.9 seconds. The reveal takes 650 milliseconds. The sequence plays once per browser session. Customers can skip it. Reduced motion removes it.

This paragraph uses normal English for the reference comparison. BeeVrac’s homepage and inner pages use looping paths, moving text bands, image masks, and layered cards. Alberto’s adapts those behaviors with a thin celebration thread, moving occasion names, photographic cards, and muted venue colors. Capezzone’s dark entrance and large photographic scenes remain the other motion reference. The implementation preserves Alberto’s typography and branding; it does not copy either company’s identity or imagery. [BeeVrac](https://beevrac.fr/), [BeeVrac about page](https://beevrac.fr/a-propos-de-beevrac/), [Capezzone](https://www.capezzonearchitecture.com/).

### Motion ownership

| Owner | Behavior |
| --- | --- |
| `public/IntroSequence.tsx` | Session entrance, counter, skip button, and exit mask |
| `public/useVenueMotion.ts` | Scroll scenes, anniversary count, path drawing, card reveals, and section colors |
| `public/VenueWebsite.tsx` | Experience image cycle and hover or focus selection |
| `services/motion.ts` | Opaque route and panel curtains, backward direction, cancellation, and lazy-page readiness |
| `services/motionPreference.ts` | Shared system preference and persistent customer preference |
| `components/useWorkspaceMotion.ts` | Visible headings, event cards, reports, quotations, agreements, and payment content |
| `public/atmosphere.css` | Photo motion, text bands, lines, selection effects, and mobile alignment |

Page curtains cover the old view for 260 milliseconds. They reveal the new view for 520 milliseconds. Panel timings are 170 and 340 milliseconds.

The gallery effect sweeps sideways. The invitation effect sweeps vertically. The unfold effect closes from the sides and opens vertically. The folio effect uses a diagonal mask. The dissolve effect uses a circular mask. Each effect uses a solid, muted color.

The old content becomes inert during the cover. Navigation outside that content remains available. A new request cancels the previous curtain. Pending event and role selections remain intact.

The curtain uses a separate overlay. It does not resize, scale, translate, or remount the room canvas. The browser does not need the View Transition API.

Animations stop when the customer selects Pause motion. The preference applies across public and workspace pages. The system motion preference also applies.

Scroll animation cleanup removes pins, observers, and listeners. The counter does not update React state each frame. Offscreen anniversary and experience animations pause. The experience image cycle stops when the document is hidden.

### Field guidance and mobile layout

Each required field has a specific validation message. An invalid field receives a visible border, `aria-invalid`, and a linked description. The form opens a containing disclosure when needed. It focuses and scrolls to the field. A summary button returns to that field. Editing the field clears its message. [W3C form notification guidance](https://www.w3.org/WAI/tutorials/forms/notifications/).

The creation page has a direct Back to Alberto’s website link. Its existing event list navigation remains available.

The mobile experience section centers each text group and action. It reserves space below the fixed header. Mobile browsers retain image cycles, masked reveals, moving lines, and section color changes. Reduced motion keeps all content available without pinning.

The December 15 build passes 30 domain checks, 30 browser checks, and four hosting checks. Browser checks cover rapid navigation, form guidance, mobile alignment, the anniversary counter, pause behavior, and the complete planning workflow.
