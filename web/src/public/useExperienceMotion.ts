import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** The letter masks, selection rolls and photograph each own a separate surface. */
export function useExperienceMotion(
  root: RefObject<HTMLElement | null>,
  reduced: boolean,
  active: number,
) {
  const previous = useRef(active);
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
          start: 'top 92%',
          end: 'top 12%',
          scrub: 0.3,
        },
      });
      // The two printed words open away from the center. The scroll track is
      // their parent, so entrance and scroll never write the same transform.
      ['one', 'two'].forEach((side, index) => {
        entrance.fromTo(
          select(`.venue-experience-word--${side} .experience-letter-window > span`),
          { yPercent: 115, xPercent: index ? 12 : -12, rotation: index ? 4 : -4, opacity: 0 },
          {
            yPercent: 0,
            xPercent: 0,
            rotation: 0,
            opacity: 1,
            duration: 1.05,
            stagger: { amount: 0.26, from: index ? 'start' : 'end', ease: 'power2.out' },
            ease: 'expo.out',
          },
          0,
        );
      });
      entrance
        .fromTo(
          select('.venue-experience-images'),
          { opacity: 0.35, scale: 1.12 },
          { opacity: 1, scale: 1, duration: 0.85, ease: 'power2.out' },
          0,
        )
        .fromTo(
          select('.venue-experience-list > a'),
          { '--link-reveal': 0 },
          {
            '--link-reveal': 1,
            duration: 1.3,
            stagger: { amount: 0.11, ease: 'power2.out' },
          },
          0,
        )
        .fromTo(
          select('.venue-experience-action'),
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.7,
          },
          0.3,
        );
      entrance.fromTo(
        select('.experience-scene-note'),
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.55 },
        0.62,
      );
      select('.experience-row-ink').forEach((row: HTMLElement, rowIndex: number) => {
        entrance.fromTo(
          row.querySelectorAll('.experience-caption-ink'),
          { yPercent: 118, rotationX: 0, opacity: 0 },
          {
            yPercent: 0,
            rotationX: 0,
            opacity: 1,
            duration: 1.05,
            stagger: { amount: 0.32, ease: 'power2.out' },
            ease: 'power4.out',
          },
          [0.12, 0.2, 0.25][rowIndex] ?? 0.12,
        );
      });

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
                scrub: 0.3,
              },
            })
            .fromTo(
              select(`.venue-experience-word--${side} .experience-word-ink`),
              { xPercent: i ? 35 : -35 },
              { xPercent: 0, duration: 1 },
            )
            .to(select(`.venue-experience-word--${side} .experience-word-ink`), {
              xPercent: i ? -12 : 12,
              duration: 1,
            });
        });
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );
  useLayoutEffect(() => {
    const changed = previous.current !== active;
    previous.current = active;
    const host = root.current;
    if (!host) return;
    const rows = [...host.querySelectorAll('.venue-experience-list > a')];
    const animations: { node: HTMLElement; animation: Animation }[] = [];
    let alive = true;
    if (changed && !reduced) {
      const note = host.querySelector<HTMLElement>('.experience-note-copy');
      if (note) {
        const animation = note.animate(
          [
            { transform: 'translateY(110%)', opacity: 0 },
            { transform: 'translateY(0)', opacity: 1 },
          ],
          { duration: 680, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' },
        );
        animations.push({ node: note, animation });
      }
      host.querySelectorAll<HTMLElement>('.experience-word-pose').forEach((node, index) => {
        const animation = node.animate(
          [
            { transform: getComputedStyle(node).transform },
            { transform: `translateX(${index ? 14 : -14}px)`, offset: 0.45 },
            { transform: 'translateX(0)' },
          ],
          { duration: 1100, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'both' },
        );
        animations.push({ node, animation });
      });
    } else {
      host
        .querySelectorAll<HTMLElement>('.experience-word-pose, .experience-note-copy')
        .forEach((node) => {
          node.style.transform = 'none';
          node.style.opacity = '1';
        });
    }
    rows.forEach((row, rowIndex) => {
      const letters = [...row.querySelectorAll<HTMLElement>('.experience-caption-char')];
      letters.forEach((node, index) => {
        const style = getComputedStyle(node);
        if (reduced || !changed) {
          node.style.transform = 'none';
          node.style.opacity = '1';
          return;
        }
        const selected = rowIndex === active;
        // One printed face stays inside one fixed row. Interruption preserves
        // the current letter pose; there is no duplicate word underneath it.
        const from = { transform: style.transform, opacity: Number(style.opacity) };
        const animation = node.animate(
          selected
            ? [
                from,
                {
                  transform: 'translateY(-100%)',
                  opacity: 0,
                  offset: 0.28,
                },
                { transform: 'translateY(100%)', opacity: 0, offset: 0.29 },
                { transform: 'none', opacity: 1 },
              ]
            : [from, { transform: 'none', opacity: 1 }],
          {
            duration: selected ? 680 : 220,
            delay: selected ? Math.sqrt(index) * 20 : 0,
            easing: 'cubic-bezier(.22,.7,.2,1)',
            fill: 'both',
          },
        );
        animations.push({ node, animation });
        void animation.finished.then(
          () => {
            if (!alive) return;
            node.style.transform = 'none';
            node.style.opacity = '1';
            animation.cancel();
          },
          () => undefined,
        );
      });
    });
    return () => {
      alive = false;
      animations.forEach(({ node, animation }) => {
        const current = getComputedStyle(node);
        node.style.transform = current.transform;
        node.style.opacity = current.opacity;
        animation.cancel();
      });
    };
  }, [root, reduced, active]);
}
