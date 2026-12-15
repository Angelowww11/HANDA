import { useLayoutEffect, useRef } from 'react';
import { EventPhoto } from '../components/EventPhoto';
import { motionEase } from '../services/motionTokens';

/** Fixed photograph layers keep the current blend intact when the customer changes direction. */
export function ExperienceImages({ active, reduced }: { active: number; reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<number | null>(null);
  useLayoutEffect(() => {
    const layers = [
      ...(root.current?.querySelectorAll<HTMLElement>('[data-experience-layer]') ?? []),
    ];
    const shouldAnimate = previous.current !== null && previous.current !== active && !reduced;
    previous.current = active;
    const animations: { layer: HTMLElement; animation: Animation }[] = [];
    layers.forEach((layer, index) => {
      const target = index === active ? 1 : 0;
      const opacity = Number(getComputedStyle(layer).opacity);
      if (!shouldAnimate || typeof layer.animate !== 'function') {
        layer.style.opacity = String(target);
        return;
      }
      const animation = layer.animate([{ opacity }, { opacity: target }], {
        duration: 720,
        easing: motionEase.out,
        fill: 'forwards',
      });
      animations.push({ layer, animation });
      void animation.finished.then(
        () => {
          layer.style.opacity = String(target);
          animation.cancel();
        },
        () => undefined,
      );
    });
    return () => {
      // Capture before cancellation: the next selection starts from the visible composite.
      animations.forEach(({ layer, animation }) => {
        if (layer.isConnected) layer.style.opacity = getComputedStyle(layer).opacity;
        animation.cancel();
      });
    };
  }, [active, reduced]);
  return (
    <div ref={root} className="venue-experience-images" aria-hidden="true">
      <div className="venue-experience-backing" style={{ opacity: 1, zIndex: 0 }}>
        <EventPhoto type="Wedding" />
      </div>
      {['Wedding', 'Debut', 'Corporate'].map((type, index) => (
        <div
          key={type}
          data-experience-layer={type}
          className={active === index ? 'is-active' : ''}
          style={{ opacity: 0, zIndex: index + 1 }}
        >
          <EventPhoto type={type} />
        </div>
      ))}
    </div>
  );
}
