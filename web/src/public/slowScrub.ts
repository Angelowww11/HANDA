import type gsap from 'gsap';

/** Keep the draw visible through its full catch-up, instead of an early rush. */
export function slowScrub(animation: gsap.core.Animation) {
  const tween = animation.scrollTrigger?.getTween();
  if (tween) {
    tween.vars.ease = 'sine.inOut';
    tween.invalidate();
  }
  return animation;
}
