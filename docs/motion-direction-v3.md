# Alberto’s motion direction

The public surface introduces Alberto’s Banquet Hall and leads visitors into event planning. Its mode is Experience plus Persuade. The workspace mode is Operate.

The user selects the Manila reference’s integrated moving lettering. The main phrase and its outline copies share each row. Detached decorative ribbons are removed. The existing venue photographs and content remain the source of truth.

The palette remains paper #e6e5de, ink #242823, sage #d8ddcf, ivory #efe1c6, and olive #6b7561. Cormorant Garamond remains the display face. DM Sans remains the body and utility face. Surfaces stay flat, with no shadows, gradients, or highlighted edges.

| Element | Lead | Relationship | Motion budget |
| --- | --- | --- | --- |
| Introduction headline | Filled words | Outline words travel on the same baseline | Scroll transforms; finite letter entrance |
| Introduction photographs | Incoming image | Frame and image travel left to right together | 1450ms reveal,1800ms camera settle |
| Business duration | Six equal registers | One desktop row;3×2 mobile grid |620ms tick; updates only while visible |
| Loading text | Letter groups | Each letter starts hidden and assembles with the ink | No static prelude copy |
| Experience | Selected word and photograph | Words turn inside their own masks; image opens horizontally | Rapid selection continues from current blend |
| Sign-in | Photograph plus paper | Complementary exposures retain outgoing context | Bounded route capture |
| Editing tabs | Selected panel | Short directional reveal; still form geometry |355ms total |

The live canvas, form controls, card captions, and click targets keep their layout positions. Reduced motion removes spatial movement. Repeated navigation cancels earlier work and preserves the latest destination.

Research includes live inspection of the [Manila reference](https://angelowww11.github.io/Moa_Staycation_Plan/), the [Awwwards transitions collection](https://www.awwwards.com/websites/transitions/), and [GSAP’s masking documentation](https://gsap.com/docs/v3/Plugins/SplitText/masks/). The existing GSAP and browser APIs express the requested motion without a new runtime dependency.

## Verification

The independent authentication review initially found premature removal of the outgoing heading. The final change preserves that content until the photograph and paper cover it. The post-fix review returns ship for this desktop authentication sequence. Reduced-motion frames retain fixed form positions.

The Impeccable motion recorder reports that the page does not reach rest, including on the static production preview. A separate isolated browser capture supplies the same action, viewport, before frame, interpolation frames, and settled frame. These captures verify composition and continuity. They do not measure device frame rate.

A first-entry regression also reveals a pending React lazy wrapper after the module preload. The site now uses the already loaded workspace component for the first captured view. This prevents the authentication snapshot from capturing a fallback or hidden old panel.

The design detector reports only the existing, untouched superdesign draft. It reports no finding in the changed application source. Browser tests verify actual loading-copy visibility, six-unit clock updates, photograph direction, headline geometry, word clipping, page capture, responsive layouts, and planner controls.
