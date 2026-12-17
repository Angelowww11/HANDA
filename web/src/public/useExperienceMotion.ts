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
          start: 'top 72%',
          end: 'bottom top',
          toggleActions: 'play reset play reverse',
          onLeave: () => {
            host.dataset.experienceReveal = '0';
          },
        },
      });
      // Both side words rise together. A timed entrance remains visible after
      // a quick scroll, and resets only after this scene leaves the viewport.
      ['one', 'two'].forEach((side) => {
        entrance.fromTo(
          select(`.venue-experience-word--${side} .experience-letter-window > span`),
          { yPercent: 115, xPercent: 0, rotation: 0, opacity: 0 },
          {
            yPercent: 0,
            xPercent: 0,
            rotation: 0,
            opacity: 1,
            duration: 1.6,
            stagger: 0,
            ease: 'power3.out',
          },
          0,
        );
      });
      entrance
        .fromTo(
          select('.venue-experience-images'),
          { opacity: 0.45, scale: 1.1 },
          { opacity: 1, scale: 1, duration: 2.1, ease: 'power2.out' },
          0,
        )
        .fromTo(
          select('.venue-experience-list > a'),
          { '--link-reveal': 0 },
          {
            '--link-reveal': 1,
            duration: 1.5,
            stagger: { amount: 0.28, ease: 'power2.out' },
          },
          0,
        )
        .fromTo(
          select('.venue-experience-action'),
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.9,
          },
          0.85,
        );
      entrance.fromTo(
        select('.experience-scene-note'),
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.55 },
        1,
      );
      select('.experience-row-ink').forEach((row: HTMLElement, rowIndex: number) => {
        entrance.fromTo(
          row.querySelectorAll('.experience-caption-ink'),
          { yPercent: 118, rotationX: 0, opacity: 0 },
          {
            yPercent: 0,
            rotationX: 0,
            opacity: 1,
            duration: 1.5,
            stagger: 0,
            ease: 'power4.out',
          },
          0.18 + rowIndex * 0.14,
        );
      });
      entrance.eventCallback('onUpdate', () => {
        host.dataset.experienceReveal = entrance.progress().toFixed(3);
      });
      const focus = () => entrance.progress(1).pause();
      host.addEventListener('focusin', focus);
      return () => {
        host.removeEventListener('focusin', focus);
        host.removeAttribute('data-experience-reveal');
      };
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
            { transform: 'scale(1.015)', offset: 0.45 },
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
            duration: selected ? 1200 : 350,
            delay: 0,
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
