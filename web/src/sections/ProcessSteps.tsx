import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import { EventPhoto } from '../components/EventPhoto';
import '@fontsource/bowlby-one/latin.css';
import './process-steps.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const stages = [
  [
    'Occasion',
    'Wedding',
    'Start with the day you have in mind. Choose a date, estimate how many guests will join you and set a budget. Compare the packages to see which one fits your celebration.',
    'A rough guest count is enough to start.',
  ],
  [
    'Style',
    'Debut',
    'Think about how you want the room to feel when your guests arrive. Choose a main colour and a few accents for the tables, flowers and backdrop.',
    'Describe one detail you want your guests to remember.',
  ],
  [
    'Venue',
    'Corporate',
    'Place the tables around the room and leave a clear path from the entrance to each seat. Check the view of the stage from the back of the room. Make room for guests to move between tables during dinner.',
    'Try the view from a guest’s seat before you settle on a layout.',
  ],
  [
    'Inspiration',
    'Birthday',
    'Share a photograph of a table setting, a bouquet or a room you love. Tell us which details caught your eye so we can use them in your plan.',
    'A few words work just as well as a photograph.',
  ],
  [
    'Contact',
    'Family gathering',
    'Choose the person who will answer questions about the celebration. Add their name and contact details so the venue team knows who to reach.',
    'Check the spelling of the name and the contact details.',
  ],
  [
    'Review',
    'Wedding',
    'Read through your event brief. Compare the date and guest count with your layout, then check the package and the estimate against your budget.',
    'Send your brief when the details look right.',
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
        const bands = host.querySelector<HTMLElement>('.brief-bands')!;
        const rows = [...bands.querySelectorAll<HTMLElement>('.process-stage')];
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
        story.to(rows[0], { '--arrive': 1, duration: 0.85, ease: 'power3.inOut' }, 0.4);
        story.to(rows[0], { '--wash': 1, duration: 0.52, ease: 'power2.out' }, 0.88);

        // A new sheet covers the previous description and leaves its heading in place.
        rows.slice(1).forEach((row, i) => {
          const start = 1.65 + i * 1.12;
          const rise = { duration: 0.8, ease: 'power3.inOut' };
          story
            .to(rows[i], { '--wash': 0, duration: 0.48 }, start)
            .to(row, { '--arrive': 1, ...rise }, start)
            .to(row, { '--wash': 1, duration: 0.42, ease: 'power2.out' }, start + 0.45)
            .fromTo(
              prints[i + 1],
              { yPercent: 140, rotation: i % 2 ? 5 : -5 },
              { yPercent: 0, rotation: i % 2 ? 1.5 : -2, ...rise },
              start - 0.06,
            );
          if (i >= 2) story.to(bands, { '--shift': i - 1, ...rise }, start);
        });
        // Leave a reading interval for the last step before the pin releases.
        story.to({}, { duration: 0.62 });
        return () => {
          host.classList.remove('has-process-pin');
          bands.style.removeProperty('--shift');
          // Remove inline values so every description opens in the static list.
          for (const row of rows) {
            row.style.removeProperty('--arrive');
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
          {stages.map(([name, , copy, tip], i) => (
            <li className="process-stage" key={name} style={{ '--step': i } as React.CSSProperties}>
              <div className="brief-step-copy">
                <h3>{name}</h3>
                <div className="brief-description">
                  <p>
                    {copy} <strong>{tip}</strong>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
