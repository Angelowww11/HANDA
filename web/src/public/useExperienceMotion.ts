import type { RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionTokens } from '../services/motionTokens';
import './experience-motion.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);
/** The existing YOUR / WAY composition uses one quiet, masked entrance. */
export function useExperienceMotion(
  root: RefObject<HTMLElement | null>,
  reduced: boolean,
  _active: number,
) {
  useGSAP(
    () => {
      const host = root.current;
      if (!host) return;
      gsap.set(host.querySelectorAll('.venue-experience-list>a'), { '--link-reveal': 1 });
      if (reduced) return;
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: host, start: 'top 80%', once: true },
      });
      timeline
        .fromTo(
          host.querySelectorAll('.experience-letter-window>span'),
          { yPercent: 105 },
          { yPercent: 0, ...motionTokens.reveal, stagger: 0.08 },
          0,
        )
        .fromTo(
          host.querySelectorAll('.venue-experience-list>a'),
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, ...motionTokens.place, stagger: 0.08 },
          0.35,
        )
        .fromTo(
          host.querySelector('.venue-experience-action'),
          { y: -16, opacity: 0 },
          { y: 0, opacity: 1, ...motionTokens.place },
          0.7,
        );
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );
}
