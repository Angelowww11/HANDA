import { useLayoutEffect, useRef } from 'react';
import { EventPhoto } from '../components/EventPhoto';
import { drapePath } from '../services/revealGeometry';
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
      property: 'opacity' | 'transform' | 'clipPath';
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
          const frame = layer.querySelector<HTMLElement>('.experience-photo-aperture');
          if (frame) frame.style.clipPath = 'inset(0%)';
          if (reduced) {
            const image = layer.querySelector<HTMLElement>('img');
            if (image) image.style.transform = 'scale(1.025)';
          }
          return;
        }
        const animation = layer.animate([{ opacity }, { opacity: target }], {
          duration: 1050,
          easing: motionEase.out,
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
        const frame = layer.querySelector<HTMLElement>('.experience-photo-aperture');
        if (frame && index === active) {
          // Start from the interrupted aperture when this image is already in
          // the composite. A newly exposed image opens from left to right.
          const box = frame.getBoundingClientRect();
          const mask = (p: number) => `path('${drapePath(box.width, box.height, p)}')`;
          const current = getComputedStyle(frame).clipPath;
          const from =
            opacity > 0.08 && current.startsWith('path(')
              ? current
              : opacity > 0.08
                ? mask(1)
                : mask(0);
          const reveal = frame.animate(
            opacity > 0.08
              ? [{ clipPath: from }, { clipPath: mask(1) }]
              : [{ clipPath: from }, { clipPath: mask(0.54), offset: 0.58 }, { clipPath: mask(1) }],
            {
              duration: 1550,
              easing: motionEase.drawer,
              fill: 'forwards',
            },
          );
          animations.push({ layer: frame, animation: reveal, property: 'clipPath' });
          void reveal.finished.then(
            () => {
              if (!alive) return;
              frame.style.clipPath = 'inset(0%)';
              reveal.cancel();
            },
            () => undefined,
          );
        }
        if (photograph && index === active) {
          const from =
            opacity > 0.08 ? getComputedStyle(photograph).transform : 'translateX(-8%) scale(1.18)';
          const camera = photograph.animate(
            [{ transform: from }, { transform: 'translateX(0) scale(1.025)' }],
            { duration: 1800, easing: motionEase.out, fill: 'forwards' },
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
