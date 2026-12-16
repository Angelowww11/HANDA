import { useLayoutEffect, useRef } from 'react';
import { EventPhoto } from '../components/EventPhoto';
import { motionDuration, motionEase } from '../services/motionTokens';

/** Keep the backing photograph visible while each incoming photograph decodes. */
export function ExperienceImages({ active, reduced }: { active: number; reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const layers = [...root.current!.querySelectorAll<HTMLElement>('[data-experience-layer]')];
    const changed = previous.current !== undefined && previous.current !== active;
    previous.current = active;
    let alive = true;
    const animations: Animation[] = [];
    const reveal = () => {
      if (!alive) return;
      layers.forEach((layer, index) => {
        const target = index === active ? '1' : '0';
        const from = getComputedStyle(layer).opacity;
        if (!changed) {
          layer.style.opacity = target;
          return;
        }
        const animation = layer.animate([{ opacity: from }, { opacity: target }], {
          duration: reduced ? motionDuration.reduced : motionDuration.place,
          easing: motionEase.out,
          fill: 'forwards',
        });
        animations.push(animation);
        void animation.finished.then(
          () => {
            if (alive) {
              layer.style.opacity = target;
              animation.cancel();
            }
          },
          () => {},
        );
      });
    };
    const image = layers[active]?.querySelector('img');
    if (image && !image.complete)
      void image
        .decode()
        .catch(() => undefined)
        .then(reveal);
    else reveal();
    return () => {
      alive = false;
      layers.forEach((layer) => (layer.style.opacity = getComputedStyle(layer).opacity));
      animations.forEach((animation) => animation.cancel());
    };
  }, [active, reduced]);
  return (
    <div className="venue-experience-images" ref={root} aria-hidden="true">
      <div className="venue-experience-backing" style={{ opacity: 1, zIndex: 0 }}>
        <EventPhoto type="Wedding" />
      </div>
      {['Wedding', 'Debut', 'Corporate'].map((type, index) => (
        <div
          key={type}
          data-experience-layer={type}
          className={active === index ? 'is-active' : ''}
          style={{ opacity: 0, zIndex: index + 1, clipPath: 'none' }}
        >
          <div className="experience-photo-aperture">
            <EventPhoto type={type} />
          </div>
        </div>
      ))}
    </div>
  );
}
