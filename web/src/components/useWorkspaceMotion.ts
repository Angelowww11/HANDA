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
    const prepared = new Map<HTMLElement, string>();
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
          const progress = index / Math.max(1, all.length - 1);
          play(
            letter,
            [
              {
                color: 'transparent',
                webkitTextStrokeWidth: '.6px',
                webkitTextStrokeColor: getComputedStyle(heading).color,
                clipPath: 'ellipse(0% 0% at 50% 70%)',
              },
              {
                color: 'transparent',
                webkitTextStrokeWidth: '.6px',
                clipPath: 'ellipse(110% 110% at 50% 50%)',
                offset: 0.45,
              },
              {
                color: getComputedStyle(heading).color,
                webkitTextStrokeWidth: '0px',
                clipPath: 'ellipse(110% 110% at 50% 50%)',
              },
            ],
            {
              duration: 1400,
              delay: Math.sin((progress * Math.PI) / 2) * 230,
              easing: motionEase.out,
            },
          );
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
          { duration: 960, easing: motionEase.out },
        );
    }
    const restore = (element: HTMLElement) => {
      const opacity = prepared.get(element);
      if (opacity === undefined) return;
      element.style.opacity = opacity;
      prepared.delete(element);
    };
    const finishEntrance = () => {
      animations.forEach((animation) => {
        try {
          animation.finish();
        } catch {
          animation.cancel();
        }
      });
      [...prepared.keys()].forEach(restore);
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
            restore(element);
            return;
          }
          const lead = element.classList.contains('hero-photo');
          const box = element.getBoundingClientRect();
          const mask = (p: number) => `path('${windowPath(box.width, box.height, p)}')`;
          const animation = play(
            element,
            [
              { opacity: 1, clipPath: mask(0) },
              { opacity: 1, clipPath: mask(0.55), offset: 0.56 },
              { opacity: 1, clipPath: mask(1) },
            ],
            { duration: lead ? 1450 : 850, easing: motionEase.drawer, fill: 'both' },
          );
          const image = element.querySelector('img');
          if (image && lead)
            play(
              image,
              [
                { transform: 'translateX(-9%) scale(1.2)' },
                { transform: 'translateX(0%) scale(1)' },
              ],
              { duration: 1400, easing: motionEase.out },
            );
          animations.add(animation);
          const finish = () => {
            restore(element);
            animations.delete(animation);
            animation.cancel();
          };
          void animation.finished.then(finish, finish);
        });
      },
      { threshold: 0.08 },
    );
    const scan = () => {
      frame = 0;
      const carried = document.documentElement.dataset.slideState === 'running';
      host
        .querySelectorAll(
          '.hero-photo, .celebration .event-photo, .event-row .event-photo, .create-photo-strip .event-photo, .event-preview-photo .event-photo, .event-preview-photo > img',
        )
        .forEach((element) => {
          if (seen.has(element) || element.closest('[hidden]')) return;
          seen.add(element);
          if (carried) return;
          const photograph = element as HTMLElement;
          prepared.set(photograph, photograph.style.opacity);
          photograph.style.opacity = '0.5';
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
      [...prepared.keys()].forEach(restore);
      splits.forEach((split) => split.revert());
    };
  }, [root, route, reduced]);
}
