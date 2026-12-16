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
    const animations: {
      layer: HTMLElement;
      animation: Animation;
      property: 'opacity' | 'transform';
    }[] = [];
    let alive = true;
    const incoming = layers[active]?.querySelector<HTMLImageElement>('img');
    const start = () => {
      if (!alive) return;
      layers.forEach((layer, index) => {
        const target = index === active ? 1 : 0;
        const opacity = Number(getComputedStyle(layer).opacity);
        if (!shouldAnimate || typeof layer.animate !== 'function') {
          layer.style.opacity = String(target);
          if (reduced) {
            const image = layer.querySelector<HTMLElement>('img');
            if (image) image.style.transform = 'scale(1.025)';
          }
          return;
        }
        const animation = layer.animate([{ opacity }, { opacity: target }], {
          duration: 720,
          easing: 'cubic-bezier(.4,0,.2,1)',
          fill: 'forwards',
        });
        animations.push({ layer, animation, property: 'opacity' });
        void animation.finished.then(
          () => {
            if (!alive) return;
            layer.style.opacity = String(target);
            animation.cancel();
          },
          () => undefined,
        );
        const photograph = layer.querySelector<HTMLElement>('.event-photo img');
        if (photograph && index === active) {
          const from =
            opacity > 0.08 ? getComputedStyle(photograph).transform : 'translateX(-3%) scale(1.07)';
          const camera = photograph.animate(
            [{ transform: from }, { transform: 'translateX(0) scale(1.025)' }],
            { duration: 850, easing: motionEase.out, fill: 'forwards' },
          );
          animations.push({ layer: photograph, animation: camera, property: 'transform' });
          void camera.finished.then(
            () => {
              if (!alive) return;
              photograph.style.transform = 'translateX(0) scale(1.025)';
              camera.cancel();
            },
            () => undefined,
          );
        }
      });
    };
    if (shouldAnimate && incoming && !incoming.complete)
      void incoming
        .decode()
        .catch(() => undefined)
        .then(start);
    else start();
    return () => {
      alive = false;
      // Capture before cancellation: the next selection starts from the visible composite.
      animations.forEach(({ layer, animation, property }) => {
        if (layer.isConnected) layer.style[property] = getComputedStyle(layer)[property];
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
          <div className="experience-photo-aperture">
            <EventPhoto type={type} />
          </div>
        </div>
      ))}
    </div>
  );
}
