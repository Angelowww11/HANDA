import { type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** The letter masks, selection rolls and photograph each own a separate surface. */
export function useExperienceMotion(root: RefObject<HTMLElement | null>, reduced: boolean) {
  useGSAP(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const select = gsap.utils.selector(host);
      const stage = host.querySelector('.venue-experience-stage');
      const entrance = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: {
          trigger: stage,
          start: 'top 82%',
          end: 'bottom top',
          toggleActions: 'play reverse play reverse',
        },
      });
      entrance
        .fromTo(
          select('.experience-letter-window > span'),
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 1.25,
            stagger: { amount: 0.24, ease: 'power2.out' },
          },
          0,
        )
        .fromTo(
          select('.experience-row-ink'),
          { yPercent: 112 },
          {
            yPercent: 0,
            duration: 1.05,
            stagger: { amount: 0.18, ease: 'power2.out' },
          },
          0.1,
        )
        .fromTo(
          select('.venue-experience-list > a'),
          { '--link-reveal': 0 },
          {
            '--link-reveal': 1,
            duration: 1.1,
            stagger: { amount: 0.13, ease: 'power2.out' },
          },
          0,
        )
        .fromTo(
          select('.venue-experience-action'),
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.8,
          },
          0.25,
        );

      const media = gsap.matchMedia();
      media.add('(min-width: 768px) and (min-height: 601px)', () => {
        ['one', 'two'].forEach((side, i) => {
          gsap
            .timeline({
              defaults: { ease: 'none' },
              scrollTrigger: {
                trigger: stage,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.75,
              },
            })
            .fromTo(
              select(`.venue-experience-word--${side} .experience-word-ink`),
              { xPercent: i ? 24 : -24 },
              { xPercent: 0, duration: 1 },
            )
            .to(select(`.venue-experience-word--${side} .experience-word-ink`), {
              xPercent: i ? -18 : 18,
              duration: 1,
            });
        });
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );
}
