# Spacing and symmetry correction

Status: published and verified on December 17, 2026.
Rollback: `rollback/before-spacing-symmetry-20261217`.

## Changes

- `moodboard-constellation.css`: replace percentage positions with a three-column gallery and a protected central text cell. Use a heading followed by two photo columns on phones.
- `MoodboardGallery.tsx`: replace the inward photo pile with straight vertical entrances. Remove the separate moving word in the heading.
- `EventForm.tsx`: remove the unstyled SVG ring that renders as a black rectangle. Preserve palette selection and the actual color swatches.
- `setting-table.css`: replace the intro/hero gradient with a uniform translucent overlay.
- `IntroSequence.tsx`: lengthen the door opening from 1350ms to 1700ms and soften its easing.
- `ProcessSteps.tsx`: increase desktop reading distance from 160vh to 220vh. Lengthen each number reveal and give the final stage more visible reading time.
- `useExperienceMotion.ts`: remove diagonal offsets, rotation, and letter delays. Make each selected word rise as one level line.
- `ExperienceImages.tsx`: replace horizontal camera movement with a centered zoom.
- `experience-refinement.css`: keep selected words horizontally centered.
- `AGENTS.md`: record these preferences for future changes.

## Verification

Type checking passes. Sixteen targeted browser checks pass.
The new geometry checks cover 1837×720, 1440×900, 1024×768, 768×1024, and 390×844.
They reject overlapping photo cards, covered heading text, and horizontal overflow.
Additional checks verify the flat overlay, palette swatches, simultaneous letter movement, process reversal, photograph exchanges, and reduced motion.
Visual frames are saved in `design/spacing-symmetry/`.
No backend, Firebase, domain, or routing files change.


## Release

- Website: https://handa-albertos.vercel.app/
- Deployment: https://handa-q3ai0xf29-angelowww11s-projects.vercel.app/
- Published source: `d45cdc9`.
- The production build passes.
- Twenty-two production browser checks pass.
- Seven live checks pass, including every supplied problem and five screen sizes.
- The protected API returns HTTP 401 for an unauthenticated request.
- GitHub workflow 50052743848 is still running at this handoff.

Completed stages are saved as `cc096b4` and `d45cdc9`. The rollback tag preserves the preceding design.
