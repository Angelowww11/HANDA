import { useRef, type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { Draggable } from 'gsap/Draggable';
import { motionReduced } from '../services/motionPreference';

gsap.registerPlugin(useGSAP);
export function useGalleryStrip(
  root: RefObject<HTMLDivElement | null>,
  onIndex: (index: number) => void,
) {
  const drag = useRef<Draggable | undefined>(undefined);
  const move = useRef<(index: number) => void>(() => {});
  useGSAP(
    () => {
      const host = root.current;
      const viewport = host?.querySelector<HTMLElement>('.venue-journal-viewport');
      const track = host?.querySelector<HTMLElement>('.venue-journal-grid');
      if (!viewport || !track) return;
      const cards = [...track.querySelectorAll<HTMLButtonElement>('button')];
      let active = 0;
      let traveling = false;
      const step = () =>
        Math.max(1, track.scrollWidth - viewport.clientWidth) / Math.max(1, cards.length - 1);
      const update = () => {
        if (traveling) return;
        const index = Math.min(
          cards.length - 1,
          Math.max(0, Math.round(-(Number(gsap.getProperty(track, 'x')) || 0) / step())),
        );
        if (index !== active) {
          active = index;
          onIndex(index);
        }
      };
      const measure = () => {
        const overflow = track.scrollWidth > viewport.clientWidth + 1;
        if (overflow) drag.current?.enable();
        else {
          drag.current?.tween?.kill();
          drag.current?.disable();
          gsap.killTweensOf(track);
          gsap.set(track, { x: 0 });
          traveling = false;
        }
        drag.current?.applyBounds({
          minX: Math.min(0, viewport.clientWidth - track.scrollWidth),
          maxX: 0,
        });
        update();
      };
      let alive = true,
        loading = false;
      const activate = async () => {
        if (loading || drag.current) return;
        loading = true;
        try {
          const [{ Draggable }, { InertiaPlugin }] = await Promise.all([
            import('gsap/Draggable'),
            import('gsap/InertiaPlugin'),
          ]);
          if (!alive) return;
          gsap.registerPlugin(Draggable, InertiaPlugin);
          drag.current = Draggable.create(track, {
            type: 'x',
            inertia: !motionReduced(),
            edgeResistance: 0.85,
            dragClickables: true,
            allowNativeTouchScrolling: true,
            minimumMovement: 6,
            onDragStart: () => {
              traveling = false;
              gsap.killTweensOf(track);
            },
            onDrag: update,
            onThrowUpdate: update,
          })[0];
          measure();
        } catch {
          loading = false;
        }
      };
      const approach = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) void activate();
        },
        { rootMargin: '1000px' },
      );
      approach.observe(viewport);
      viewport.addEventListener('pointerenter', activate);
      viewport.addEventListener('touchstart', activate, { passive: true });
      viewport.addEventListener('focusin', activate);
      move.current = (index: number) => {
        drag.current?.tween?.kill();
        traveling = true;
        active = index;
        onIndex(index);
        const x = Math.max(Math.min(0, viewport.clientWidth - track.scrollWidth), -index * step());
        gsap.to(track, {
          x,
          duration: motionReduced() ? 0 : 0.5,
          ease: 'power3.out',
          overwrite: true,
          onComplete: () => {
            traveling = false;
            drag.current?.update();
          },
        });
      };
      const key = (event: KeyboardEvent) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const index =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? cards.length - 1
              : Math.min(
                  cards.length - 1,
                  Math.max(0, active + (event.key === 'ArrowRight' ? 1 : -1)),
                );
        move.current(index);
        cards[index]?.focus({ preventScroll: true });
      };
      const observer = new ResizeObserver(measure);
      observer.observe(viewport);
      const preference = matchMedia('(prefers-reduced-motion:reduce)');
      const reduce = () => {
        if (drag.current) drag.current.vars.inertia = !preference.matches;
        if (preference.matches) {
          drag.current?.tween?.kill();
          gsap.killTweensOf(track);
          traveling = false;
        }
      };
      preference.addEventListener('change', reduce);
      measure();
      viewport.addEventListener('keydown', key);
      return () => {
        alive = false;
        approach.disconnect();
        viewport.removeEventListener('pointerenter', activate);
        viewport.removeEventListener('touchstart', activate);
        viewport.removeEventListener('focusin', activate);
        observer.disconnect();
        viewport.removeEventListener('keydown', key);
        preference.removeEventListener('change', reduce);
        gsap.killTweensOf(track);
        drag.current?.kill();
        drag.current = undefined;
      };
    },
    { scope: root },
  );
  return (index: number) => move.current(index);
}
