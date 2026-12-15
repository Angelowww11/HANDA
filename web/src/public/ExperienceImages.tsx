import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { EventPhoto } from '../components/EventPhoto';

/** Retain the outgoing photograph until its replacement completely covers it. */
export function ExperienceImages({ active, reduced }: { active: number; reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<number | null>(null);
  useGSAP(
    () => {
      const layers = [...(root.current?.children ?? [])] as HTMLElement[];
      if (!layers[active]) return;
      gsap.killTweensOf(layers);
      const before = previous.current;
      const next = layers[active];
      layers.forEach((layer, i) => {
        if (i !== active && i !== before) gsap.set(layer, { opacity: 0, zIndex: 0 });
      });
      if (before !== null && before !== active)
        gsap.set(layers[before], { zIndex: 1, opacity: 1, clipPath: 'inset(0%)' });
      gsap.set(next, { zIndex: 2, opacity: 1 });
      previous.current = active;
      if (reduced || before === null) {
        gsap.set(next, { clipPath: 'inset(0%)' });
        return;
      }
      gsap.fromTo(
        next,
        {
          clipPath: `circle(0% at ${active === 1 ? '50% 65%' : active === 2 ? '75% 45%' : '25% 45%'})`,
        },
        {
          clipPath: `circle(150% at ${active === 1 ? '50% 65%' : active === 2 ? '75% 45%' : '25% 45%'})`,
          duration: 1.35,
          ease: 'power3.inOut',
          onComplete: () => {
            layers.forEach((layer, i) => {
              if (i !== active) gsap.set(layer, { opacity: 0 });
            });
          },
        },
      );
    },
    { scope: root, dependencies: [active, reduced], revertOnUpdate: true },
  );
  return (
    <div ref={root} className="venue-experience-images" aria-hidden="true">
      {['Wedding', 'Debut', 'Corporate'].map((type, i) => (
        <div key={type} className={active === i ? 'is-active' : ''}>
          <EventPhoto type={type} />
        </div>
      ))}
    </div>
  );
}
