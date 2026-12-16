# Invitation, fabric, and ink

The audience plans celebrations at Alberto’s. The public website introduces the venue. The planning workspace turns an occasion into a complete event plan.

The supplied screenshot shows twelve rules around six numbers. This revision removes the six lower rules and all six individual upper rules. One slow section rule replaces them. Six small drawings explain the actual planning steps.

The palette remains paper #e6e5de, ink #242823, sage #d8ddcf, ivory #efe1c6, and olive #6b7561. Cormorant Garamond remains the display face. DM Sans remains the control face. The business logo remains unchanged.

The signature is an illustrated invitation opening into the next environment. The transition edge has floral, folded-fabric, seal, or woven geometry. Each family has its own artwork and rhythm. A plain circle with two thin rings no longer defines every transition.

| Surface | Treatment | Timing and relationship |
| --- | --- | --- |
| Heritage line | One continuous stem, darker travelling ink, and a small floral pen | Scroll covers the full section; 2.2s catch-up makes the draw visible |
| Process section | One shared rule, six event drawings, outlined numbers filling with ink | Rule leads; illustrations and number impressions overlap across a long scroll range |
| Public headings | Outlined type becomes solid ink through a shaped aperture | No diagonal movement; each line retains its reading position |
| Intro photographs | Curved fabric edges open in opposite directions | The image camera follows the edge; captions stay still |
| Moodboard | Arched windows expand into rectangular photographs | Camera settling overlaps the shaped opening |
| Invitation text | Ink impressions resolve inside each fixed line | No diagonal entry or moving line boxes |
| FAQ and contact | Soft apertures reveal text; writing rules draw slowly | Inputs stay visible and fixed |
| Workspace routes | Floral, folded, seal, and woven exposures with matching artwork | About 1s; the incoming interface stays live |
| Workspace panels | Smaller artwork and shorter related exposures | About 650ms; interruption keeps the latest request |

The first plan added more concentric rings. That repeated the rejected design. The revised plan changes the edge geometry, artwork, and composition instead.

The research uses [Codrops’ scroll mask study](https://tympanus.net/codrops/2026/03/11/svg-mask-transitions-on-scroll-with-gsap-and-scrolltrigger/) and [its custom page transition study](https://tympanus.net/codrops/2026/04/08/creating-custom-page-transitions-in-astro-with-barba-js-and-gsap/). These show shaped masks and separate transition phases. The implementation keeps React and the existing GSAP runtime.

Skill discovery finds the [official GSAP skill collection](https://github.com/greensock/gsap-skills). The installed scroll skill covers timing, scrub, interruption, and cleanup. No additional runtime dependency is required.

The canvas, inputs, navigation, captions, and reading baselines retain their layout positions. Reduced motion shows complete content and removes spatial artwork. Verification must inspect partial frames, fast scrolls, reversed scrolls, rapid navigation, and mobile layouts.

## Verification

All 84 browser checks pass on the production build. The checks cover the public website, event creation, documents, payments, and the drawing canvas. All 39 domain checks and four hosting checks also pass.

New checks sample intermediate drawing frames after 450–1300ms. They verify fixed number baselines, six illustrations, and one shared process rule. They verify four distinct transition profiles and artwork subjects. They also verify that opened pixels remain open, incoming controls remain usable, and interruption removes temporary layers.

Desktop and phone captures show the normal and reduced-motion layouts. Six-frame sequences show each transition family. The research, visual captures, and test logs support the implementation; they do not establish a device-independent frame rate.
