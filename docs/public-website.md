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
| Scrub of 0.6 seconds; 1.15 viewport heights per transition | A 0.65-second scrub and 1.05 viewport heights per transition |
| Incoming image scale 1.25 to 1; outgoing image moves up 14% | A smaller 1.14-to-1 scale and 8% outgoing movement |
| Image wipe uses power2.inOut; title reveal uses power3.out | The same image wipe with a separate expo.out title entrance |
| Split central services title and revealed category list | YOUR / WAY with a timed entrance and complete links |
| Full-height image statement, four-image journal, dark contact section | Event statement, interactive inspiration gallery, venue contact placeholders |
| Mobile overlay menu | A 0.65-second mask with short staggered link entrances |

GSAP recommends animating children of a pinned scene and cleaning up animations when React removes the component. The motion hook scopes its animations and reverts them when the route or motion setting changes. [GSAP React guidance](https://gsap.com/resources/React/), [ScrollTrigger documentation](https://gsap.com/docs/v3/Plugins/ScrollTrigger/).

The animation implementation uses transforms, opacity, and clip masks. It avoids React state updates on each scroll frame. The header uses a passive scroll listener with one pending animation frame. [Animation performance guidance](https://web.dev/articles/animations-guide).

The operating system reduced-motion preference removes pinning and spatial movement. Every occasion remains available in normal document order. The website has no floating or footer motion control. It ignores the earlier saved manual pause flag. [Accessible motion guidance](https://web.dev/learn/accessibility/motion).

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
- `public/useVenueScrollState.ts` caches section geometry, updates the header, and restores the visible section after resizing.
- `public/ExperienceScene.tsx` owns experience selection and the visible image cycle.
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

The opening sequence shows the original logo, a photograph, a progress rail, and a counter. It waits for decoded photographs and the fonts. Its minimum display time is 2.2 seconds. Two invitation panels reveal the photograph as the homepage appears. The automatic handover takes 1,350 milliseconds. The skip handover takes 900 milliseconds. The skip button still waits for the photographs. The sequence plays on each fresh homepage document. Internal navigation does not replay it. Direct section and workspace links bypass it. The operating system reduced-motion preference also bypasses it.

This paragraph uses normal English for the reference comparison. BeeVrac’s homepage and inner pages use looping paths, moving text bands, image masks, and layered cards. Alberto’s adapts those behaviors with a thin celebration thread, moving occasion names, photographic cards, and muted venue colors. Capezzone’s dark entrance and large photographic scenes remain the other motion reference. The implementation preserves Alberto’s typography and branding; it does not copy either company’s identity or imagery. [BeeVrac](https://beevrac.fr/), [BeeVrac about page](https://beevrac.fr/a-propos-de-beevrac/), [Capezzone](https://www.capezzonearchitecture.com/).

### Motion ownership

| Owner | Behavior |
| --- | --- |
| `public/IntroSequence.tsx` | Decoded-image gate, homepage invitation, counter, skip button, and overlapping photograph handover |
| `public/useVenueMotion.ts` | Scroll scenes, anniversary count, path drawing, card reveals, and section colors |
| `public/useVenueScrollState.ts` | Cached section geometry, header theme, and resize restoration |
| `public/ExperienceScene.tsx` | Local experience selection, hover or focus response, and a 4.8-second image cycle |
| `public/VenueWebsite.tsx` | Public content, accessible navigation, enquiry draft, and gallery dialog |
| `public/ExperienceImages.tsx` | Three fixed opacity layers, an opaque backing photograph, and continuous interrupted blends |
| `services/motion.ts` | Opaque route and panel curtains, backward direction, cancellation, and lazy-page readiness |
| `services/motionPreference.ts` | Operating system motion preference |
| `services/motionTokens.ts` | Shared easing curves and route or panel timing |
| `components/useWorkspaceMotion.ts` | Visible headings, event cards, reports, quotations, agreements, and payment content |
| `public/atmosphere.css` | Photo motion, text bands, lines, selection effects, and mobile alignment |
| `public/continuity.css` | Final loader, navigation, paired introduction, cards, and moving-letter styles |

Page curtains cover the old view for 440 milliseconds. They reveal the new view for 720 milliseconds. Panel timings are 160 and 240 milliseconds. A second muted layer leads the cover and trails the reveal. Its page delays are 42 and 56 milliseconds. Its panel delays are 12 and 18 milliseconds.

The gallery effect sweeps sideways. The invitation effect sweeps vertically. The unfold effect closes from the sides and opens vertically. The folio effect uses a diagonal mask. The dissolve effect uses a circular mask. Each effect uses a solid, muted color.

The old content becomes inert during the cover. Navigation outside that content remains available. A new request cancels the previous curtain. Pending event and role selections remain intact.

The curtain uses a separate overlay. It does not resize, scale, translate, or remount the room canvas. The browser does not need the View Transition API.

The operating system motion preference applies across public and workspace pages. A change during a curtain completes the requested navigation and removes the overlays. The website has no visible motion toggle.

Scroll animation cleanup removes pins, observers, and listeners. The counter does not update React state each frame. Offscreen anniversary and experience animations pause. The experience image cycle stops when the document is hidden.

### Field guidance and mobile layout

Each required field has a specific validation message. An invalid field receives a visible border, `aria-invalid`, and a linked description. The form opens a containing disclosure when needed. It focuses and scrolls to the field. A summary button returns to that field. Editing the field clears its message. [W3C form notification guidance](https://www.w3.org/WAI/tutorials/forms/notifications/).

The creation page has a direct Back to Alberto’s website link. Its existing event list navigation remains available.

The mobile experience section centers each text group and action. It reserves space below the fixed header. Mobile browsers retain image cycles, masked reveals, moving lines, and section color changes. Reduced motion keeps all content available without pinning.

The browser checks cover rapid navigation, form guidance, mobile alignment, the anniversary counter, system motion changes, and the complete planning workflow.

### Motion polish after the visual review

The public website uses Lenis for desktop wheel movement and anchor navigation. Touch scrolling remains native. The motion hook removes the Lenis instance and its ticker callback when the public website closes. The shared motion preference removes smooth scrolling. [Lenis integration guidance](https://github.com/darkroomengineering/lenis).

Public headings reveal each line inside its own mask. The large manifesto heading keeps its two original rows and their opposite horizontal movement. Form text stays still.

The experience section uses a timed entrance. Its links appear when the section enters view. It does not require a second pinned scroll sequence. A new photograph reveals over the outgoing photograph. Both photographs remain behind the text.

One tween controls each anniversary card’s position and angle. A separate opacity entrance does not change that position. The moving thread and text band continue while the section remains visible.

Paper sections share a separate fixed background surface. Their color changes continue across section boundaries. The animation changes that surface directly. It does not update an inherited variable across the whole website. The header has no reading-progress line. The event-creation step indicator remains visible.

Direct section links wait for the fonts and pin spacing. A width change records the visible section and its relative position. After the layout refresh, the website restores that section. A later deliberate navigation takes priority.

The workspace waits for the curtain reveal before it starts content entrances. It uses short opacity sequences for text and controls. Photographs, selection lines, and the separate curtain provide spatial movement.

The earlier motion polish build passes 34 browser checks, 30 domain checks, and four hosting checks. The responsive review also checks phone rotation and direct experience links at three widths.

### Connected motion and lighter scrolling

The latest review adds [BBF](https://bbf.com/) to the Capezzone and BeeVrac references. [The research record](motion-research.md) explains the observations, fixes, and measured performance.

The introduction keeps its existing welcome text beside the detail photograph. The experience section gives each letter an entrance mask. Its large words move in opposite directions during scrolling. Essential links remain available without another pinned sequence.

The desktop navigation retracts behind a visible Menu control. Hover or keyboard focus reveals the links. Escape closes the links and focuses the control. The mobile navigation uses a masked panel and an animated close control. Its focus trap and scroll lock remain active.

The Menu control handles its own pointer entry. It opens when the pointer moves within an already hovered header. The regression covers this case after Escape closes the navigation.

The fixed header keeps the same position and height across sections. Its text and surface colors change through CSS transitions. Section geometry updates after layout refreshes. Scroll frames update only necessary header state.

The journal cards have staggered entrances. Their photographs respond to the pointer. Their captions remain still. The shared route curtain includes the venue photograph between the public website, sign-in, and planning workspace.

The image preparation script creates responsive WebP photographs from the existing PNG files. Run `npm run images:optimize` after changing those source photographs. The script keeps the originals and extracts the same occasion crops. The original business logo remains unchanged.

The normalized SVG drawing uses fractional dash offsets. A regression check samples intermediate positions. Another check delays photographs and samples the loader crossfade. The resize check gives a newer section request priority over an older saved position.

The loader and hero share one photograph zoom tween. Their dimensions, image filters, and object positions match throughout the crossfade. Frame checks verify alignment at desktop and phone widths.

The continuity build passes 40 browser checks, 30 domain checks, and four hosting checks. The browser checks include the existing planning workflow and six new motion regressions.

### Invitation and flowing-thread revision

The new revision uses one invitation and celebration-thread theme. The startup logo keeps the same coordinates before and after React starts. The loader panels and photograph open together. Its opacity stays fully visible through the first 34% of the handover clock.

The celebration thread changes its curve while the section remains visible. Two ink segments travel along that curve. The animation stops outside the section and when the document becomes hidden.

Experience photographs use fixed layers and a permanent opaque backing. Rapid selections continue from the current opacity. They do not force an interrupted wipe to its final position. The total layer count stays bounded.

Workspace curtains carry the photograph, wordmark, and thread together. Headings, forms, captions, and the canvas stay still. The workspace removes the earlier delayed text dimming after a curtain finishes.

[The choreography record](motion-choreography.md) contains the shared tokens, element timelines, still elements, and recording checks.
