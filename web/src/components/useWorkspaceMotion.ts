import { useLayoutEffect, type RefObject } from 'react';
import { useMotionPreference } from '../services/motionPreference';
import { windowPath } from '../services/revealGeometry';
import { motionEase } from '../services/motionTokens';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

/** A photograph opens inside its frame; its caption stays in the document flow. */
export function useWorkspaceMotion(root: RefObject<HTMLElement | null>, route: string) {
  const reduced = useMotionPreference();
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || reduced) return;
    const seen = new WeakSet<Element>();
    const animations = new Set<Animation>();
    const splits: SplitText[] = [];
    let frame = 0;
    const play = (element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = element.animate(keyframes, { fill: 'both', ...options });
      animations.add(animation);
      void animation.finished.then(
        () => {
          animations.delete(animation);
          animation.cancel();
        },
        () => animations.delete(animation),
      );
      return animation;
    };
    // A direct workspace visit receives one composed entrance. Route snapshots
    // already carry their own entrance, so they never queue this second one.
    if (document.documentElement.dataset.slideState !== 'running') {
      const heading = host.querySelector<HTMLElement>('.page-heading h1');
      if (heading) {
        const split = SplitText.create(heading, {
          type: 'words,chars',
          wordsClass: 'workspace-word-window',
          charsClass: 'workspace-letter',
        });
        splits.push(split);
        split.chars.forEach((letter, index, all) => {
          play(letter, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
            duration: 490,
            delay: (index / Math.max(1, all.length - 1)) * 150,
            easing: motionEase.out,
          });
        });
      }
      const stamp = host.querySelector<HTMLElement>('.hero-date-stamp');
      if (stamp)
        play(
          stamp,
          [
            { transform: 'rotate(-28deg) scale(.66)', opacity: 0 },
            { transform: 'rotate(0deg) scale(1)', opacity: 1 },
          ],
          { duration: 580, easing: motionEase.out },
        );
    }
    const finishEntrance = () => {
      animations.forEach((animation) => {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      });
    };
    document.addEventListener('handa:motion-will-capture', finishEntrance);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const element = entry.target as HTMLElement;
          // Never start a second entrance after a page or panel has already opened.
          if (document.documentElement.dataset.slideState === 'running' || document.hidden) {
            return;
          }
          const lead = element.classList.contains('hero-photo');
          const box = element.getBoundingClientRect();
          const mask = (p: number) => `path('${windowPath(box.width, box.height, p)}')`;
          play(
            element,
            [
              { opacity: 1, clipPath: mask(0) },
              { opacity: 1, clipPath: mask(0.55), offset: 0.56 },
              { opacity: 1, clipPath: mask(1) },
            ],
            { duration: lead ? 840 : 540, easing: motionEase.drawer, fill: 'both' },
          );
          const image = element.querySelector('img');
          if (image && lead)
            play(
              image,
              [
                { transform: 'translateX(-9%) scale(1.2)' },
                { transform: 'translateX(0%) scale(1)' },
              ],
              { duration: 820, easing: motionEase.out },
            );
        });
      },
      { threshold: 0.08 },
    );
    const scan = () => {
      frame = 0;
      const carried = document.documentElement.dataset.slideState === 'running';
      // The event preview owns the full exchange. A second mask would expose
      // the surface beneath the two prints and change the incoming crop.
      host
        .querySelectorAll(
          '.hero-photo, .celebration .event-photo, .event-row .event-photo, .create-photo-strip .event-photo',
        )
        .forEach((element) => {
          if (seen.has(element) || element.closest('[hidden]')) return;
          seen.add(element);
          if (carried) return;
          observer.observe(element);
        });
    };
    scan();
    const mutations = new MutationObserver((records) => {
      // Text edits do not need another image scan.
      if (!records.some((record) => [...record.addedNodes].some((node) => node instanceof Element)))
        return;
      if (!frame) frame = requestAnimationFrame(scan);
    });
    mutations.observe(host, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      document.removeEventListener('handa:motion-will-capture', finishEntrance);
      mutations.disconnect();
      cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
      splits.forEach((split) => split.revert());
    };
  }, [root, route, reduced]);
}
