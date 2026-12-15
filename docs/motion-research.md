# Motion continuity research

Reviewed on December 15, 2026.

The user requests connected motion, readable text, lighter scrolling, and different desktop and mobile menu behavior. The user confirms that all content stays.

## Observed references

This comparison uses normal English because timing and performance caveats matter.

| Source | Observed sequence | Application to Alberto’s |
| --- | --- | --- |
| [BBF](https://bbf.com/) | The simple branded introduction hands over to a visible photographic scene. Project photographs reveal in a staggered group. The menu uses opposing surfaces and overlapping link entrances. | Retain a decoded photograph throughout the loader handover. Sequence the photograph, heading, and controls. Give cards an entry and a distinct hover response. |
| [Capezzone Architecture](https://www.capezzonearchitecture.com/) | The dark photographic introduction overlaps the homepage entrance. Large text moves inside separate line masks. Image changes retain a photographic background. | Crossfade the same image between the loader and hero. Move the experience text inside stable wrappers. Keep links readable throughout the movement. |
| [BeeVrac](https://beevrac.fr/) | Lines draw across scenes. Headline rows move in opposite directions. Photographic cards move separately from their text. | Hide the undrawn line before JavaScript starts. Give each moving surface one animation owner. Separate card movement from caption readability. |

The review captures each homepage and scroll sequence. It also inspects public animation modules. BBF’s menu uses overlapping 0.6-second entrances and 0.5-second exits. Its card sequence uses 0.18-second staggering. These are reference measurements, not required timings for every Alberto’s control.

## Performance findings

The baseline uses Chromium at 1440 × 900 pixels. It repeats twenty 500-pixel wheel movements with 250-millisecond intervals. The measurement excludes video recording.

| Baseline measure | Result |
| --- | ---: |
| Layout operations | 641 |
| Style recalculation operations | 1,175 |
| Style recalculation time | 3.437 seconds |
| Script time | 0.295 seconds |
| Total main-thread task time | 4.792 seconds |
| Sampled frame interval, 95th percentile | 33.3 milliseconds |

This is a repeatable development comparison, not a claim about every customer’s device. The measurement records no frame interval above 34 milliseconds. It still exposes avoidable style and layout work.

The scroll listener writes inherited custom properties on the full website. It then reads section geometry. The image components also decode a shared large photograph sheet for separate event crops.

[web.dev](https://web.dev/articles/animations-guide) and [MDN](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate) explain the costs of repeated layout and paint. They recommend transforms and opacity where suitable. [GSAP’s refresh documentation](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.refresh()/) explains when layout measurements become valid.

## Implementation decisions

1. Measure section geometry after layout changes.
2. Update the progress element directly.
3. Change the paper background on a separate surface.
4. Use smaller event photographs with the same subjects and crops.
5. Decode the hero photograph before the loader exits.
6. Overlap the loader exit and homepage entrance.
7. Draw decorative rules from a hidden initial state.
8. Keep desktop navigation behind a visible Menu control.
9. Retain a direct mobile menu control.
10. Keep essential text visible during scroll animation.

Reduced motion removes spatial effects and continuous movement. Keyboard focus keeps navigation available.

## Measured result

The final comparison repeats the same scroll path, viewport, and browser. It runs without other browser checks or video recording.

| Measure | Before | After |
| --- | ---: | ---: |
| Layout operations | 641 | 285 |
| Style recalculation operations | 1,175 | 1,317 |
| Layout time | 0.187 seconds | 0.083 seconds |
| Style recalculation time | 3.437 seconds | 0.540 seconds |
| Script time | 0.295 seconds | 0.266 seconds |
| Total main-thread task time | 4.792 seconds | 1.833 seconds |
| Sampled frame interval, 95th percentile | 33.3 milliseconds | 16.8 milliseconds |
| Sampled frame intervals above 34 milliseconds | 0 | 0 |

Style recalculation takes about 84% less time. Total main-thread task time falls by about 62%. Layout operations fall by about 56%.

The final run has more style operations but less total style time. The measurements track cost as well as count.

These figures describe this development run. They do not guarantee a frame rate on every device. Frame recordings and functional checks complement the measurements.

The new WebP files total 403,550 bytes. The two original PNG files total 4,840,981 bytes. These totals compare asset sets, not a single visit's transfer size. Responsive image selection and caching determine the actual transfer. The original files remain available.

## Defects confirmed through frame checks

The decorative SVG path uses a normalized length of one. GSAP rounded its CSS dash offset to integers. The visible result jumped from hidden to complete. Disabling `autoRound` preserves fractional offsets. The regression check samples the drawing on animation frames.

The loader previously uncovered the page without waiting for decoded photographs. The new sequence waits for both photographs and the fonts. It then brightens the shared image while the loader fades. A delayed-image check verifies that intermediate opacity frames retain a loaded hero photograph.

The visual review also found a double image during the crossfade. The loader and hero had different crops and zoom clocks. They now share one zoom tween, matching dimensions, image filters, and object position. Frame checks verify their alignment at desktop and phone widths.

The first supplied screenshot shows an empty grid row beside the detail photograph. The existing welcome paragraph, photograph note, and action now occupy that row. All text, photographs, captions, and the original logo remain.

A width change also exposed a navigation race. The resize restoration sometimes overrode a newer section request. Recent explicit navigation now takes priority. A wheel or touch gesture clears that priority so manual scrolling remains responsive.

The desktop navigation keeps a visible Menu control. Hover or keyboard focus opens the links. Pointer departure retracts them after a short delay. The mobile menu uses a separate masked entrance and an animated close control.

The automated release check also exposes a hover boundary defect. The header originally listens only for pointer entry across its outer boundary. Moving from inside the header to the Menu control does not cross that boundary. A handler on the control opens the navigation in that case. The regression reproduces the earlier failure after Escape closes the navigation.

The card frame, photograph, caption, and experience letters have separate motion responsibilities. The photograph responds to the pointer while its caption remains still.

Raw measurements, reference recordings, and intermediate captures remain in the ignored `qa/motion-audit` directory. The selected final captures appear in [the visual review](../design-qa.md).

## Invitation and thread revision

The later revision uses an opening invitation and a continuously changing thread. [The choreography record](motion-choreography.md) contains the element timelines and verified specialist guides.

The session flag previously suppresses the entrance after the first visit. The revised homepage starts the invitation on each fresh document. Internal navigation keeps it complete. Direct section and workspace links bypass it.

The static startup logo and animated introduction use identical coordinates. Frame and geometry checks cover desktop, phone, and landscape sizes.

An independent review finds that interrupted wipes force a partial image to full coverage. The revision replaces them with fixed opacity layers. A permanent opaque backing prevents gaps. Each new selection continues the current blend.

The review also removes a redundant inherited progress update. The loader now updates only its progress rail, line, and number.

The final timing review finds that global easing compresses the intended opacity hold. The master clock now stays linear. A separate curve controls the fade after the first 34% of the handover. Frame samples verify the visible hold.

### Development scroll comparison

Both runs use the same 1440 × 900 viewport and twenty 500-pixel wheel movements. The measurements exclude video recording.

| Measure | Previous release | Invitation revision |
| --- | ---: | ---: |
| Layout operations | 265 | 293 |
| Layout time | 0.052 seconds | 0.088 seconds |
| Style recalculation operations | 1,203 | 913 |
| Style recalculation time | 0.462 seconds | 0.443 seconds |
| Script time | 0.325 seconds | 0.238 seconds |
| Main-thread task time | 1.838 seconds | 1.540 seconds |
| Sampled frame interval, 95th percentile | 16.8 milliseconds | 16.7 milliseconds |
| Sampled intervals above 34 milliseconds | 7 | 0 |

These are individual development runs. Background load can vary. The comparison checks that the added line movement does not introduce an obvious scroll regression. It does not guarantee the same frame rate or percentage improvement on another device.

The final loader-clock correction does not affect this deep-linked scroll path. The path bypasses the introduction.

The final header cleanup removes the public reading-progress line. The event-creation step indicator and loading rail remain. Critical HTML also reserves the same scrollbar space as the final stylesheet. A delayed-stylesheet check covers the earlier 7.5px logo-position difference.
