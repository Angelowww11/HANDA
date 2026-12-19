import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Joined type opens the space for the three choices, as one reversible scene. */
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
      const stage = host.querySelector<HTMLElement>('.venue-experience-stage');
      const words = [...host.querySelectorAll<HTMLElement>('.venue-experience-word')];
      if (!stage || words.length !== 2) return;
      const media = gsap.matchMedia();
      media.add({ desktop: '(min-width: 768px)', mobile: '(max-width: 767px)' }, (context) => {
        const desktop = Boolean(context.conditions?.desktop);
        host.classList.add('has-experience-motion');
        host.dataset.experienceMode = desktop ? 'split' : 'stack';
        host.dataset.experienceReveal = '0';

        // Read the actual printed widths after fonts and on every resize. The
        // joined title keeps a real word space instead of overlapping letters.
        const joined = (word: HTMLElement) => {
          const [one, two] = words;
          const gap = Math.max(12, Math.min(30, parseFloat(getComputedStyle(one).fontSize) * 0.2));
          const first = word === one;
          if (desktop) {
            const start = (stage.clientWidth - one.offsetWidth - gap - two.offsetWidth) / 2;
            const left = first ? start : start + one.offsetWidth + gap;
            return { x: left - word.offsetLeft, y: 0 };
          }
          const start = (stage.clientHeight - one.offsetHeight - gap - two.offsetHeight) / 2;
          const top = first ? start : start + one.offsetHeight + gap;
          return { x: 0, y: top - word.offsetTop };
        };
        const entrance = gsap.timeline({
          paused: true,
          defaults: { ease: 'power1.out' },
        });
        entrance
          .fromTo(
            words,
            {
              x: (_index: number, word: HTMLElement) => joined(word).x,
              y: (_index: number, word: HTMLElement) => joined(word).y,
              opacity: 1,
            },
            { x: 0, y: 0, opacity: 0.58, duration: desktop ? 0.65 : 0.5 },
            0,
          )
          .fromTo(
            select('.venue-experience-images'),
            { scale: 1.045 },
            { scale: 1, duration: 1, ease: 'none' },
            0,
          )
          .fromTo(
            select('.venue-experience-list'),
            { yPercent: 120, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: desktop ? 0.68 : 0.42 },
            desktop ? 0.18 : 0.5,
          )
          .fromTo(
            select('.venue-experience-list > a'),
            { '--link-reveal': 0 },
            { '--link-reveal': 1, duration: 0.35, stagger: 0.06 },
            desktop ? 0.28 : 0.52,
          )
          .fromTo(
            select('.venue-experience-action'),
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.18 },
            0.82,
          )
          .fromTo(
            select('.experience-scene-note'),
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.18 },
            0.82,
          );
        // Whole rows settle in sequence; the letters never form a diagonal.
        select('.venue-experience-list > a').forEach((row: HTMLElement, index: number) => {
          entrance.fromTo(
            row,
            { yPercent: [0, 30, 117][index] ?? 0 },
            { yPercent: 0, duration: desktop ? 0.55 : 0.38 },
            desktop ? 0.3 : 0.54,
          );
        });
        entrance.eventCallback('onUpdate', () => {
          host.dataset.experienceReveal = entrance.progress().toFixed(3);
        });
        // One playhead presents both scroll and keyboard arrival. A focused
        // choice remains readable until focus leaves the photographic stage.
        const render = (progress: number) =>
          // Scroll positions use whole pixels. Snap the last fractional pixel to the final pose.
          entrance.progress(
            host.contains(document.activeElement) || progress >= 0.999 ? 1 : progress,
          );
        const trigger = ScrollTrigger.create({
          id: 'your-way',
          trigger: host,
          start: desktop ? 'top top' : 'top 92%',
          end: desktop ? 'bottom bottom' : 'top 8%',
          onRefreshInit: () => {
            entrance.invalidate();
          },
          onRefresh: (self) => {
            render(self.progress);
          },
          onUpdate: (self) => {
            render(self.progress);
          },
        });
        let focusFrame = 0;
        const focus = () => {
          render(1);
        };
        const blur = () => {
          cancelAnimationFrame(focusFrame);
          focusFrame = requestAnimationFrame(() => {
            render(trigger.progress);
          });
        };
        host.addEventListener('focusin', focus);
        host.addEventListener('focusout', blur);
        if (host.contains(document.activeElement)) focus();
        return () => {
          cancelAnimationFrame(focusFrame);
          trigger.kill();
          host.removeEventListener('focusin', focus);
          host.removeEventListener('focusout', blur);
          // Refresh can recapture a from-tween's printed pose. Clear only this
          // scene's owned surfaces when the motion preference changes.
          [
            ...words,
            ...select(
              '.venue-experience-images, .venue-experience-list, .venue-experience-list > a, .venue-experience-action, .experience-scene-note',
            ),
          ].forEach((node: HTMLElement) => {
            node.style.removeProperty('transform');
            node.style.removeProperty('opacity');
            node.style.removeProperty('--link-reveal');
          });
          host.classList.remove('has-experience-motion');
          host.removeAttribute('data-experience-reveal');
          host.removeAttribute('data-experience-mode');
        };
      });
      return () => {
        media.revert();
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
      host.querySelectorAll<HTMLElement>('.experience-word-pose').forEach((node) => {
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
