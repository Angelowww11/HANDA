import { type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './faq-refinement.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** The native details element owns its state. Motion only presents that state. */
export function useFaqMotion(
  root: RefObject<HTMLElement | null>,
  reduced: boolean,
  ready: boolean,
) {
  useGSAP(
    () => {
      const host = root.current?.querySelector<HTMLElement>('.venue-faq');
      if (!host || !ready || reduced) return;
      const introduction = host.querySelector<HTMLElement>('.faq-introduction');
      const removals: (() => void)[] = [];
      const answers = new Map<HTMLDetailsElement, Animation>();
      const replay = (trigger: Element) => ({
        trigger,
        start: 'top 87%',
        end: 'bottom top',
        toggleActions: 'play reset play reverse',
      });

      if (introduction) {
        const entrance = gsap.timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: replay(introduction),
        });
        entrance
          .fromTo(
            introduction.querySelector('.venue-kicker'),
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.65 },
            0,
          )
          .fromTo(
            introduction.querySelectorAll('.faq-heading-line > span'),
            { yPercent: 112, opacity: 0.2 },
            { yPercent: 0, opacity: 1, duration: 1.15, stagger: 0.1, ease: 'power4.out' },
            0.08,
          )
          .fromTo(
            introduction.querySelector(':scope > p'),
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8 },
            0.4,
          );
      }

      host.querySelectorAll<HTMLDetailsElement>('details').forEach((row, index) => {
        const summary = row.querySelector('summary');
        const question = row.querySelector('.faq-question-label');
        const answer = row.querySelector('p');
        if (!summary || !question || !answer) return;
        const entrance = gsap.timeline({
          defaults: { ease: 'power3.out' },
          delay: index * 0.06,
          scrollTrigger: replay(row),
        });
        entrance.eventCallback('onUpdate', () => {
          row.dataset.faqReveal = entrance.progress().toFixed(3);
        });
        entrance
          .fromTo(
            row,
            { '--question-rule': 0 },
            { '--question-rule': 1, duration: 0.95, ease: 'sine.inOut' },
            0,
          )
          .fromTo(
            question,
            { yPercent: 112, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.9, ease: 'power4.out' },
            0.1,
          )
          .fromTo(
            summary.querySelectorAll('svg'),
            { opacity: 0 },
            { opacity: 1, duration: 0.45 },
            0.35,
          );

        // A keyboard user can reach a question before its scroll entrance ends.
        const focus = () => entrance.progress(1).pause();
        const toggle = () => {
          const previous = answers.get(row);
          const current = previous ? getComputedStyle(answer) : null;
          const from = current
            ? { opacity: current.opacity, transform: current.transform }
            : { opacity: row.open ? 0 : 1, transform: `translateY(${row.open ? 8 : 0}px)` };
          previous?.cancel();
          const animation = answer.animate(
            [from, { opacity: row.open ? 1 : 0, transform: 'translateY(0)' }],
            { duration: 250, easing: 'cubic-bezier(.22,1,.36,1)' },
          );
          answers.set(row, animation);
          void animation.finished.then(
            () => {
              if (answers.get(row) === animation) answers.delete(row);
            },
            () => undefined,
          );
        };
        summary.addEventListener('focus', focus);
        row.addEventListener('toggle', toggle);
        if (summary === document.activeElement) focus();
        removals.push(() => {
          summary.removeEventListener('focus', focus);
          row.removeEventListener('toggle', toggle);
          row.removeAttribute('data-faq-reveal');
        });
      });

      return () => {
        removals.forEach((remove) => remove());
        answers.forEach((animation) => animation.cancel());
      };
    },
    { scope: root, dependencies: [reduced, ready], revertOnUpdate: true },
  );
}
