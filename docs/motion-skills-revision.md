# Skill-guided motion revision

## Installation gate

Installed and read the requested packages before changing website source. Used the named skill-installer helper with each GitHub repository and skill path. Verified all 14 installed SKILL.md files as non-empty.

| Requested source | Installed skills | Applied guidance |
| --- | --- | --- |
| iart-ai/web-animation-skills | 60fps-animation, accessible-animation, ascii-animation, glassmorphism, gsap-web, lottie-animation, micro-interaction, page-transition-animation, svg-animation | GSAP scene timelines, compositor-friendly transforms, scroll progress, reduced motion, stable hit areas, and shared-element continuity |
| Jakubantalik/transitions.dev | transitions-dev, transitions-polish, transitions-ui-generation | Distinct motion roles, short panel changes, asymmetric exits, text rises, and coordinated timing |
| emilkowalski/skills | animation-vocabulary | Scroll-driven reveals, stagger, shared-element transitions, and interruptible motion |
| imskyleen/animate-ui | animate-ui | Custom-component path, calm surface motion, keyboard parity, immediate feedback, preserved focus, and intermediate-frame checks |

The project keeps React, GSAP, native Web Animations, and CSS. It does not need another animation runtime. The custom-component CSS guidance supplies the motion rules. The existing controllers supply their lifecycle. Style adaptation: no decorative glare, glass, shadows, bouncing form text, or large animated blur. Those effects conflict with the requested event theme or frame performance. Installed ASCII and Lottie guidance does not justify adding those effects.

## Rollback

The saved GitHub tag is `rollback/motion-before-door-revision-20261217`, at functional base `570ccf7`. The save predates all website edits in this revision. Published history remains intact.

## Requirements and implementation

| User objective | Implementation |
| --- | --- |
| Restore opening doors | Two opaque invitation panels open after the flowing line and loading rail complete. The matched photograph stays behind them. |
| Restore upward occasion changes | Full-height straight photograph sheets rise. Counter-moving interiors keep captions at their final screen position. Scrolling upward reverses them. |
| Hide numbers and slow the process | Unreached numbers have zero opacity and remain inside masks. Desktop has 160vh of direct scroll travel. Phone retains its vertical line. A longer tail gives the last number time to arrive. |
| Repair the small static statement | Explicit display typography overrides the generic paragraph size. Three masked lines rise in sequence while the photograph moves locally. |
| Give YOUR / WAY proper movement | The large words rise into their masks. The selected caption rolls upward, returns from below, and settles. The photograph blend remains interruptible. |
| Improve cards and repair hover | Photographs spread from a gathered fan. Flat card wrappers own pointer input. Nested images move within overscan bounds. Captions and hit areas remain still during hovering. |
| Overhaul planner motion | Distinct small direction-aware transitions replace the repeated long fade and 24px movement. Outgoing content disappears before incoming content arrives. Headers rise independently. Live canvas ancestors stay still. Dialogs and notices share calibrated timings. |
| Keep the creative photograph fitting | The carried-photograph code and native snapshot branch remain unchanged. Existing photo carry and editor arrival checks remain active. |
| Preserve functionality | No domain, authentication, Firebase, storage, route history, form handlers, or editor controllers change. Only motion orchestration, public presentation, and scoped CSS change. |

## Reference observations

Opened Capezzone, Walton, and Prime through the web tools. Viewed the rendered Capezzone loader and introduction in the browser. Viewed Walton’s scattered photographs moving around its central text. The moodboard borrows that gathered-to-spread relationship. The venue keeps Alberto’s own photographs, typography, colors, and logo. No exact timing claim is made for reference media that the captures do not show.

## File summary

- `web/src/public/IntroSequence.tsx`: restored doors and delayed the final overlay fade until the doors open.
- `web/src/public/useOccasionMotion.ts`: restored upward sheets and counter-moving interiors.
- `web/src/public/useEditorialMotion.ts`: replaced the small letter treatment with large rising statement lines.
- `web/src/public/useExperienceMotion.ts`: introduced upright word entrances and selected-word rolls.
- `web/src/public/useVenueMotion.ts`: introduced fan-to-strip photograph movement and stable bounded hover.
- `web/src/sections/ProcessSteps.tsx`: hid unreached numbers, extended travel, kept direct reversal, and handled breakpoint changes.
- `web/src/services/motion.ts`: replaced planner presentation frames; preserved commit, cancellation, focus, route, and photograph handoff logic.
- `web/src/skill-motion.css`: scoped typography, panels, interaction timing, and reduced-motion overrides.
- `web/src/main.jsx`: loads the final scoped motion styles after legacy styles.
- `web/AGENTS.md`: records the latest user direction above conflicting historical directions.

## Verification so far

The initial and updated type checks pass. All 70 unit tests pass. All 20 protected planner, canvas, chair, and photograph-carry checks pass. The new scene checks verify actual number bounds, door movement, visible line motion, rising captions, fan movement, and hover geometry. Final production and public checks follow before release.
