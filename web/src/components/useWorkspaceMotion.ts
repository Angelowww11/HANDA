import { useEffect, type RefObject } from 'react';
import { useMotionPreference } from '../services/motionPreference';

/** Reveal newly mounted content. Never transform a canvas or its measuring frame. */
export function useWorkspaceMotion(root: RefObject<HTMLElement | null>, route: string) {
  const reduced = useMotionPreference();
  useEffect(() => {
    const host = root.current;
    if (!host || reduced) return;
    const seen = new WeakSet<Element>();
    const animations = new Set<Animation>();
    const waiting = new Set<HTMLElement>();
    const timers = new Set<number>();
    const reveal = (element: HTMLElement, index: number) => {
      // Let the page curtain open before its content entrance starts.
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (!element.isConnected) return;
        const animation = element.animate([{ opacity: 0.12 }, { opacity: 1 }], {
          duration: 520,
          delay: Math.min(index, 5) * 55,
          easing: 'cubic-bezier(.16,1,.3,1)',
          fill: 'backwards',
        });
        animations.add(animation);
        void animation.finished.then(
          () => animations.delete(animation),
          () => animations.delete(animation),
        );
      }, 90);
      timers.add(timer);
    };
    const startWaiting = () => {
      [...waiting].forEach((element, i) => reveal(element, i));
      waiting.clear();
    };
    document.addEventListener('handa:motion-enter', startWaiting);
    document.addEventListener('handa:motion-settled', startWaiting);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const element = entry.target as HTMLElement;
          if (document.querySelector('.motion-curtain')) waiting.add(element);
          else reveal(element, index);
        });
      },
      { threshold: 0.08 },
    );
    const scan = () => {
      host
        .querySelectorAll(
          '.page-heading, .create-intro-copy, .celebration, .event-row, .product-card, .metric-grid > *, .rule-card, .next-steps, .concierge-note, .report-panel, .quote-paper, .agreement-paper, .review-panel, .ledger, .empty',
        )
        .forEach((element) => {
          if (seen.has(element) || element.closest('[hidden]')) return;
          seen.add(element);
          observer.observe(element);
        });
    };
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(host, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
      document.removeEventListener('handa:motion-enter', startWaiting);
      document.removeEventListener('handa:motion-settled', startWaiting);
      timers.forEach(clearTimeout);
      animations.forEach((animation) => animation.cancel());
    };
  }, [root, route, reduced]);
}
