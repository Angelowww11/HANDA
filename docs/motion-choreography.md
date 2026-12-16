# Invitation and celebration-thread motion

Reviewed on December 15, 2026.

The website uses an opening invitation and a flowing celebration thread. The same shapes connect the public venue and planning workspace.

## Sources and tools

This research section uses normal English for comparisons and performance caveats.

[BBF](https://bbf.com/) informs the photographic handover and coordinated scene changes. [Capezzone Architecture](https://www.capezzonearchitecture.com/) informs the large photographic scenes and separate headline masks. [BeeVrac](https://beevrac.fr/) informs the flowing line and independent image movement. Alberto’s retains its original logo, content, photographs, and established visual direction.

The skills.sh review verifies two guides from [Emil Kowalski’s repository](https://github.com/emilkowalski/skills), which reports 65.4K stars. [Choreograph](https://skills.sh/emilkowalski/skills/choreograph) reports 92.2K installs. [Review animations](https://skills.sh/emilkowalski/skills/review-animations) reports 384.8K installs. These are observations from the review date, not fixed quality guarantees.

Both guides are installed for Codex:

```powershell
npx skills add emilkowalski/skills --skill choreograph review-animations --agent codex --global --yes
```

Three agents divide planner behavior, public motion, and workspace motion. An independent motion review identifies the interrupted image wipe and redundant inherited progress update. Both receive corrections before the final review.

## Shared design decisions

| Token          | Value                        | Use                                     |
| -------------- | ---------------------------- | --------------------------------------- |
| Ink            | `#252b27`                    | Main invitation and navigation surfaces |
| Deep ink       | `#141815`                    | Opening invitation                      |
| Linen          | `#f3f2ef`                    | Quiet content surfaces                  |
| Sage           | `#d8ddd2`                    | Celebration section                     |
| Warm paper     | `#e5ddd3`                    | Inspiration gallery                     |
| Display        | Cormorant Garamond           | Venue and invitation headings           |
| Controls       | DM Sans                      | Fields, actions, and captions           |
| Response curve | `cubic-bezier(.23,1,.32,1)`  | Quick interface response                |
| Movement curve | `cubic-bezier(.77,0,.175,1)` | Invitation movement                     |
| Drawer curve   | `cubic-bezier(.32,.72,0,1)`  | Mobile navigation                       |

The public entrance has room for a readable anniversary composition. Frequent form and studio changes use short masks. All surfaces remain flat.

## Part 1 — Element timelines

Times start at each scene’s trigger. The photographic handover starts after decoded images, ready fonts, and the minimum introduction time.

| Element                          | Role       |          Start |                  Duration | Motion                              | Relationship                          |
| -------------------------------- | ---------- | -------------: | ------------------------: | ----------------------------------- | ------------------------------------- |
| Startup logo                     | Static     |              — |                         — | Keeps its exact position            | Bridges HTML startup and React        |
| Invitation panels                | Lead       |            0ms |                   2,200ms | Open a narrow photographic seam     | Carry the invitation composition      |
| Anniversary paragraph            | Support    |          100ms |                   1,050ms | One short rise and fade             | Overlaps the panels                   |
| Invitation caption               | Decoration |          180ms |                     850ms | Fade                                | Overlaps the paragraph                |
| Invitation panels at handover    | Lead       |            0ms |                   1,188ms | Open from the center                | Reveal the matched photograph         |
| Matched photograph               | Support    |            0ms |                   1,080ms | Brightens                           | Moves with the shared hero zoom       |
| Introduction opacity             | Support    |          459ms |                     891ms | Fades after a real clock hold       | Finishes the 1,350ms handover         |
| Hero heading                     | Lead       |           50ms |                   1,350ms | Separate line masks                 | Second line overlaps by 110ms         |
| Shared photograph zoom           | Support    |            0ms |                   2,300ms | Gentle scale                        | Keeps both image layers aligned       |
| Celebration base line            | Lead       |            0ms |                   2,600ms | Fractional stroke drawing           | Introduces the thread                 |
| Thread curve                     | Support    |        In view |    7,200ms each direction | Slow continuous curve change        | All strokes share one path owner      |
| Travelling ink                   | Support    |        1,800ms |     14,000ms and 21,000ms | Continuous line segments            | Follows the same curve                |
| Journal frame                    | Lead       | 0/70/115/145ms |                     950ms | Short frame entrance                | Shrinking overlap intervals           |
| Experience photograph            | Support    |      Selection |                     720ms | Continues the current opacity blend | Fixed layers retain an opaque backing |
| Desktop links                    | Support    |          Hover |                     220ms | Appear together                     | Keep their layout position            |
| Mobile menu                      | Lead       |           Open |                     420ms | One panel mask                      | Carries its still links               |
| Mobile close control             | Support    |           Open |                     240ms | Two lines turn into an X            | Overlaps the panel                    |
| Page invitation                  | Lead       |           42ms | 440ms cover, 720ms reveal | One solid mask                      | Changes the view at 482ms             |
| Page leading/trailing edge       | Support    |   0ms / reveal |             440ms / 776ms | Same mask direction                 | Leads by 42ms and trails by 56ms      |
| Form or studio panel mask        | Lead       |           12ms | 160ms cover, 240ms reveal | One solid mask                      | Changes the view at 172ms             |
| Panel leading/trailing edge      | Support    |   0ms / reveal |             160ms / 258ms | Same mask direction                 | Leads by 12ms and trails by 18ms      |
| Independent workspace photograph | Support    |         Change |                     240ms | Short fade                          | Runs only without a page curtain      |

The skip handover takes 900ms. The logo stays still. The opacity hold uses a linear master clock with a separate fade curve.

## Part 2 — Still elements

- The original logo keeps its position through startup.
- Form fields and headings stay still to keep the text readable.
- The live canvas keeps its dimensions and position.
- Card captions and menu link groups stay still inside their moving surfaces.
- Summaries and list rows avoid a second entrance after a curtain opens.

## Part 3 — Feel checks

Inspect the first photograph reveal and the first third of the handover. The invitation must remain visible while its panels start opening.

Inspect the thread’s change of direction. Its curve and travelling ink must stay connected. The thread stops outside its section and in hidden documents.

Change experience selections rapidly. The current blend continues without a completed-wipe jump, changed layer order, or unbounded image copies.

Inspect page changes at 482ms and panel changes at 172ms. The solid mask must cover the old view before the content changes.

Reverse the mobile menu halfway through its opening. The panel must respond without a second entrance for each link.

The operating system motion preference removes spatial and continuous movement. The website removes the visible motion toggle and ignores the old saved manual pause flag.

Recordings and frame captures remain in the ignored `qa/motion-audit` directory. [The visual review](../design-qa.md) records the final findings and selected captures.


## December 16 restoration

The user requests visible, themed animation throughout the public site and planning workspace. The previous uniform fade removes too much motion.

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Loading ink | Lead | 0ms | 2400ms | Continuous SVG drawing | Draws with the progress rail |
| Loading text | Support | 90ms | 1250ms | Separate line masks | Arrives while the ink draws |
| Loading panels | Lead | Assets ready and rail complete | 1125ms | Opposite horizontal opening | Reveals the aligned photograph |
| Route photograph | Lead | Navigation capture | 600–680ms | Directional or central mask | Covers the outgoing view |
| Experience words | Lead | Scene entry | 1250ms | Individual letter masks | Arrives with the center rows |
| Experience selection | Lead | Focus, pointer, or idle change | 850ms | Masked text roll | Accompanies the photograph blend |
| Experience photograph | Support | Selection change | 1050ms | Interrupted blend continues | Settles its framing over 1650ms |
| Process numbers | Lead | Column enters view | 1250ms | Vertical number masks | Keeps the six stable stage labels |
| Contact rules | Support | Field enters view | 1200ms | Drawn writing lines | Keeps live form controls fixed |

The live floor canvas retains its geometry. Forms keep their text positions during editing. Captured route views carry page transitions.

The desktop Menu now opens full navigation on click. Hover still exposes the inline links. Mobile navigation uses a separate vertical mask.

The normalized heritage dashes use the path coordinate system. A non-scaling stroke produces a visible gap when the SVG stretches vertically.

The provisional business opening date is 16 December 2011. The user requests a temporary 15-year history. Calendar arithmetic uses Manila dates.

Reference inspection uses [Awwwards transitions](https://www.awwwards.com/websites/transitions/) and the four supplied websites. Live Capezzone inspection confirms opposing horizontal words, vertically arriving center links, and rolling figures. Walton supplies the existing paired frame/interior movement. The implementation retains Alberto’s imagery and composition.

The performance review uses [web.dev animation guidance](https://web.dev/articles/animations-guide). Photo movement uses transforms and opacity. Scoped GSAP cleanup, visibility pauses, and operating-system reduced motion remain active.

Validation includes 58 browser checks, 38 logic checks, and 4 Sites checks. Added pixel sampling verifies the continuous heritage line. Captured intermediate frames verify masked word rolls. Rapid navigation checks verify interruption and state retention.

## Visible motion and live business clock

The December revision uses the user's [Moa Staycation Plan](https://angelowww11.github.io/Moa_Staycation_Plan/) as a type-motion reference. Live inspection shows an assembling letter introduction, three large repeated masthead rows, outlined letter echoes, opposing horizontal movement, and a photograph aperture. Alberto’s keeps its own serif typography, venue photographs, muted palette, and flat surfaces.

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Opening text letters | Lead | 80ms | 1300ms per letter, compressed stagger | Alternating vertical arrivals and rotation | Assembles while the ink draws |
| Public headline letters | Lead | Section enters | 900–1400ms | Perspective wave and opposing travel | Leads the photograph sequence |
| Photograph paper shutters | Lead | Photograph enters | 1100–1500ms | Three alternating leaves | Opens with the photograph camera settle |
| Business registers | Lead | Counter enters | 1400ms | Large rolling years, months, days | Shares the live clock typography |
| Live second register | Support | Each second | 620ms | Previous digit rolls to the current digit | Uses actual Manila time |
| Planning profile | Lead | Public planning action | Route capture | Photographic multi-column aperture | Preserves the selected occasion |

Form controls and the live floor canvas keep their layout positions. Captured page views carry spatial page effects. Public section links remain direct. Returning from the workspace or profile screen restarts the invitation. The operating system motion preference removes spatial movement.

Inspect the opening letters before the leaves open. Inspect the photograph shutters at the middle of their reveal. Inspect the seconds register over a minute boundary. Inspect rapid event changes and returning to the homepage while a page transition runs.
