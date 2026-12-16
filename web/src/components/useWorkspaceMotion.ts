import { useLayoutEffect, type RefObject } from 'react';
import { useMotionPreference } from '../services/motionPreference';
import { motionEase } from '../services/motionTokens';

/** A photograph opens inside its frame; its caption stays in the document flow. */
export function useWorkspaceMotion(root: RefObject<HTMLElement | null>, route: string) {
  const reduced = useMotionPreference();
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || reduced) return;
    const seen = new WeakSet<Element>();
    const animations = new Set<Animation>();
    const prepared = new Map<HTMLElement, string>();
    let frame = 0;
    const restore = (element: HTMLElement) => {
      const opacity = prepared.get(element);
      if (opacity === undefined) return;
      element.style.opacity = opacity;
      prepared.delete(element);
    };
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
          const animation = element.animate(
            [
              { opacity: 0.5, clipPath: 'inset(0 100% 0 0)' },
              { opacity: 1, clipPath: 'inset(0)' },
            ],
            {
              duration: 680,
              easing: motionEase.out,
              fill: 'both',
            },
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
      mutations.disconnect();
      cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
      [...prepared.keys()].forEach(restore);
    };
  }, [root, route, reduced]);
}
