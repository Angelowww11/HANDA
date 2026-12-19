import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import './process-steps.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);
const stages = [
  [
    'Occasion',
    'Choose the date, guest count, budget and starting package for your event.',
    'Plan my occasion',
  ],
  ['Style', 'Choose your colours and tell us how you want the room to feel.', 'Choose my colours'],
  ['Venue', 'Arrange the tables and check the view from a guest’s seat.', 'Design my layout'],
  [
    'Inspiration',
    'Share a photograph or describe the details you want us to include.',
    'Add inspiration',
  ],
  [
    'Contact',
    'Tell us who to contact about your event and how to reach them.',
    'Add contact details',
  ],
  ['Review', 'Check the plan and the details before you send your brief.', 'Review my brief'],
] as const;

export function ProcessSteps({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useMotionPreference();
  useGSAP(
    () => {
      const host = root.current;
      if (!host || !ready) return;
      const cards = [...host.querySelectorAll<HTMLElement>('.process-stage')];
      const media = gsap.matchMedia();
      media.add(
        { desktop: '(min-width: 1024px) and (min-height: 600px), (min-width: 768px) and (min-height: 850px)', all: 'all' },
        (context) => {
          const pinned = !reduced && !!context.conditions?.desktop;
          host.classList.toggle('has-process-pin', pinned);
          if (reduced) {
            cards.forEach((card) => card.style.setProperty('--reveal', '1'));
            return;
          }
          const trigger = ScrollTrigger.create({
            trigger: host,
            start: pinned ? 'top top' : 'top 80%',
            end: pinned ? '+=180%' : 'bottom 70%',
            pin: pinned,
            scrub: true,
            onUpdate(self) {
              cards.forEach((card, index) => {
                const reveal = gsap.utils.clamp(0, 1, (self.progress - index * 0.115) / 0.25);
                card.style.setProperty('--reveal', String(reveal));
              });
            },
          });
          return () => {
            trigger.kill();
            host.classList.remove('has-process-pin');
            cards.forEach((card) => card.style.removeProperty('--reveal'));
          };
        },
      );
      return () => media.revert();
    },
    { scope: root, dependencies: [ready, reduced], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      className="venue-details setting-process"
      aria-labelledby="venue-details-title"
    >
      <div className="venue-section-top">
        <span className="venue-kicker" id="venue-details-title">
          YOUR EVENT BRIEF
        </span>
        <p>
          Plan your celebration in six steps.
          <br />
          Explore each step below.
        </p>
      </div>
      <i className="process-top-rule" aria-hidden="true" />
      <div className="venue-detail-columns">
        {stages.map(([title, copy], index) => (
          <div className="process-stage" key={title}>
            <div className="process-number-wrap">
              <span className="venue-large-number">
                <span className="process-number-ink">{String(index + 1).padStart(2, '0')}</span>
              </span>
            </div>
            <div className="process-body">
              <h3>
                <span className="process-title-ink">YOUR {title.toUpperCase()}</span>
              </h3>
              <p>{copy}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
