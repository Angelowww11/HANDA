# Invitation, fabric, and ink

The audience plans celebrations at Alberto’s. The public website introduces the venue. The planning workspace turns an occasion into a complete event plan.

The supplied screenshot shows twelve rules around six numbers. One shared rule replaces them. The follow-up removes all six decorative icons. Each number finishes a fixed-position ink fade in 450ms.

The palette remains paper #e6e5de, ink #242823, sage #d8ddcf, ivory #efe1c6, and olive #6b7561. Cormorant Garamond remains the display face. DM Sans remains the control face. The business logo remains unchanged.

The signature is a fluid wave opening into the next page. Four asymmetric profiles vary the opening direction and pace. A subtle paper-colored trail follows the edge. No floating icon, logo badge, leaf pattern, or ornamental border appears during the wave.

| Surface | Treatment | Timing and relationship |
| --- | --- | --- |
| Heritage line | One plain stroke follows scrolling and reverses immediately | No flower, duplicate path, timed catch-up, or easing delay; it completes while the section bottom remains visible |
| Process section | One shared rule and six plain numbered stages | Numbers finish in 450ms; text stays readable |
| Public headings | Outlined type becomes solid ink through a shaped aperture | No diagonal movement; each line retains its reading position |
| Intro photographs | Curved fabric edges open in opposite directions | The image camera follows the edge; captions stay still |
| Moodboard | Arched windows expand into rectangular photographs | Camera settling overlaps the shaped opening |
| Invitation text | Ink impressions resolve inside each fixed line | No diagonal entry or moving line boxes |
| FAQ and contact | Soft apertures reveal text; writing rules draw slowly | Inputs stay visible and fixed |
| Workspace routes | Fluid asymmetric waves with a quiet paper trail | 680–760ms; the incoming interface stays live |
| Workspace panels | Short related waves without icons | 340ms; interruption keeps the latest request |

The user rejects the six process icons and the wave icons. The follow-up removes both sets. It also removes the fully visible heritage track that concealed the drawing effect.

The research uses [Codrops’ scroll mask study](https://tympanus.net/codrops/2026/03/11/svg-mask-transitions-on-scroll-with-gsap-and-scrolltrigger/) and [its custom page transition study](https://tympanus.net/codrops/2026/04/08/creating-custom-page-transitions-in-astro-with-barba-js-and-gsap/). These show shaped masks and separate transition phases. The implementation keeps React and the existing GSAP runtime.

Skill discovery finds the [official GSAP skill collection](https://github.com/greensock/gsap-skills). The installed scroll skill covers timing, scrub, interruption, and cleanup. No additional runtime dependency is required.

The canvas, inputs, navigation, captions, and reading baselines retain their layout positions. Reduced motion shows complete content and removes spatial artwork. Verification must inspect partial frames, fast scrolls, reversed scrolls, rapid navigation, and mobile layouts.

## Verification

The browser checks cover the public website, event creation, documents, payments, and the drawing canvas. The domain and hosting checks cover the shared rules and deployment output.

The updated checks verify icon removal, fixed number baselines, completion within 650ms, and one shared process rule. At 390px and 1440px, they verify direct line tracking within three animation frames. They also verify immediate reversal and no movement after scrolling stops. They verify four distinct wave profiles with no artwork layer. They also verify that opened pixels remain open, incoming controls remain usable, and interruption removes temporary layers.

Desktop and phone captures show the normal and reduced-motion layouts. Six-frame sequences show each transition family. The research, visual captures, and test logs support the implementation; they do not establish a device-independent frame rate.
