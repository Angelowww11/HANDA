import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import { EventPhoto } from '../components/EventPhoto';
import './process-steps.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const stages = [
  ['Occasion', 'Wedding', 'Choose your date, guest count, budget and starting package.'],
  ['Style', 'Debut', 'Pick your colours and tell us how you want the room to feel.'],
  ['Venue', 'Corporate', 'Arrange the tables and check the view from a guest’s seat.'],
  ['Inspiration', 'Birthday', 'Share a photograph or describe a detail you want us to include.'],
  ['Contact', 'Family gathering', 'Tell us who to contact about your event and how to reach them.'],
  [
    'Review',
    'Wedding',
    'Check the room layout, event details and estimate before you send your brief.',
  ],
] as const;

export function ProcessSteps({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useMotionPreference();
  useGSAP(
    () => {
      const host = root.current;
      if (!host || !ready || reduced) return;
      const media = gsap.matchMedia();
      media.add({ wide: '(min-width: 768px)', tall: '(min-height: 550px)' }, ({ conditions }) => {
        if (!conditions?.tall) return;
        const wide = conditions.wide;
        const scene = host.querySelector<HTMLElement>('.brief-scene')!;
        const rows = [...host.querySelectorAll<HTMLElement>('.process-stage')];
        const prints = [...host.querySelectorAll<HTMLElement>('.brief-print')];
        host.classList.add('has-process-pin');

        gsap.to('.brief-ribbon-track', {
          xPercent: -25,
          ease: 'none',
          scrollTrigger: { trigger: host, start: 'top bottom', end: 'top top', scrub: true },
        });
        const story = gsap.timeline({
          scrollTrigger: {
            trigger: scene,
            pin: true,
            start: 'top top',
            end: '+=440%',
            scrub: 0.25,
            invalidateOnRefresh: true,
          },
        });

        // The opening photo becomes the first print in the stack.
        story.from(
          '.brief-stack',
          {
            width: wide ? '91%' : '90%',
            left: wide ? '4.5%' : '5%',
            height: '84%',
            top: '9%',
            duration: 1,
            ease: 'power2.inOut',
          },
          0,
        );
        story.from(
          '.brief-bands',
          {
            clipPath: wide ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)',
            duration: 0.75,
            ease: 'power2.out',
          },
          0.45,
        );
        story.fromTo(rows[0], { '--wash': 0 }, { '--wash': 1, duration: 0.6 }, 0.8);
        rows.slice(1).forEach((row, i) => {
          const start = 1.65 + i * 1.12;
          const previous = rows[i];
          const picture = prints[i + 1];
          story
            .to(previous, { '--open': 0, '--wash': 0, duration: 0.7, ease: 'power2.inOut' }, start)
            .to(row, { '--open': 1, duration: 0.7, ease: 'power2.inOut' }, start)
            .to(row, { '--wash': 1, duration: 0.55, ease: 'power2.out' }, start + 0.18)
            .fromTo(
              picture,
              { yPercent: 170, rotation: i % 2 ? 5 : -5 },
              { yPercent: 0, rotation: i % 2 ? 2 : -2, duration: 0.85, ease: 'power3.inOut' },
              start - 0.08,
            );
        });
        // Leave a reading interval for the last step before the pin releases.
        story.to({}, { duration: 0.62 });
        return () => {
          host.classList.remove('has-process-pin');
          // Remove inline values so every description opens in the static list.
          for (const row of rows) {
            row.style.removeProperty('--open');
            row.style.removeProperty('--wash');
          }
        };
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [ready, reduced], revertOnUpdate: true },
  );

  return (
    <section ref={root} className="venue-details setting-process" aria-label="Your event brief">
      <h2 className="brief-ribbon" aria-label="Your event brief in six steps">
        <span className="brief-ribbon-track" aria-hidden="true">
          {[0, 1, 2, 3].map((n) => (
            <span key={n}>
              Your event brief <em>in six steps</em>
            </span>
          ))}
        </span>
      </h2>
      <div className="brief-scene">
        <div className="brief-stack" aria-hidden="true">
          {stages.map(([name, type]) => (
            <div key={name} className="brief-print">
              <EventPhoto type={type} />
            </div>
          ))}
        </div>
        <ol className="brief-bands">
          {stages.map(([name, , copy], i) => (
            <li className="process-stage" key={name}>
              <div className="brief-step-copy">
                <span className="venue-large-number" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3>Your {name.toLowerCase()}</h3>
                <div className="brief-description">
                  <p>{copy}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
