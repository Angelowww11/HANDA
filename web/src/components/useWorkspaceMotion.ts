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
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const element = entry.target as HTMLElement;
          const isCard = element.matches(
            '.celebration, .product-card, .metric-grid > *, .rule-card, .quote-paper, .agreement-paper',
          );
          const animation = element.animate(
            isCard
              ? [
                  { opacity: 0, clipPath: 'inset(0 0 100% 0)' },
                  { opacity: 1, clipPath: 'inset(0)' },
                ]
              : [
                  { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
                  { opacity: 1, clipPath: 'inset(0)' },
                ],
            {
              duration: isCard ? 720 : 620,
              delay: Math.min(index, 4) * 65,
              easing: 'cubic-bezier(.22,1,.36,1)',
              fill: 'backwards',
            },
          );
          animations.add(animation);
          void animation.finished.then(
            () => animations.delete(animation),
            () => animations.delete(animation),
          );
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
      animations.forEach((animation) => animation.cancel());
    };
  }, [root, route, reduced]);
}
