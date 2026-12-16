import { useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionPreference } from '../services/motionPreference';
import './hall-dressing.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);
const captions = [
  'An empty room',
  'becomes a table',
  'becomes your style',
  'becomes the night',
  'Plan your celebration',
];
const tables = [
  [500, 360, 0.8],
  [300, 365, 0.8],
  [700, 365, 0.8],
  [390, 455, 1],
  [610, 455, 1],
  [180, 470, 1],
  [820, 470, 1],
  [325, 575, 1.25],
  [675, 575, 1.25],
];

export function HallDressing({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null),
    reduced = useMotionPreference();
  const [step, setStep] = useState(reduced ? 4 : 0);
  const current = useRef(step),
    id = useId().replaceAll(':', '');
  useGSAP(
    () => {
      const host = root.current;
      if (!host || !ready) return;
      if (reduced) {
        setStep(4);
        host.dataset.hallProgress = '1';
        return;
      }
      const objects = host.querySelectorAll('.hall-table-place'),
        dressing = host.querySelectorAll('.hall-table-dressing');
      const copy = host.querySelectorAll('.hall-scene-caption');
      gsap.set(objects, { opacity: 0, y: -16, scale: 1.03, svgOrigin: '0 0' });
      gsap.set(dressing, { opacity: 0 });
      gsap.set(copy, { opacity: 0, y: 16 });
      gsap.set(copy[0], { opacity: 1, y: 0 });
      const timeline = gsap.timeline({
        scrollTrigger: {
          id: 'hall-dresses-itself',
          trigger: host,
          start: 'top top',
          end: '+=300%',
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          onRefresh: (self) => {
            host.dataset.hallStart = String(self.start);
            host.dataset.hallEnd = String(self.end);
          },
          onUpdate: (self) => {
            host.dataset.hallProgress = self.progress.toFixed(3);
            const next = Math.min(4, Math.floor(self.progress * 5));
            if (next !== current.current) {
              current.current = next;
              setStep(next);
            }
          },
        },
      });
      timeline.to({}, { duration: 1 });
      timeline.to(
        objects,
        { opacity: 1, y: 0, scale: 1, duration: 0.09, stagger: 0.011, ease: 'power3.out' },
        0.2,
      );
      timeline.to(dressing, { opacity: 1, duration: 0.15, stagger: 0.004, ease: 'none' }, 0.4);
      timeline.fromTo(
        host.querySelector('.hall-evening-veil'),
        { opacity: 0 },
        { opacity: 0.78, duration: 0.2, ease: 'none' },
        0.6,
      );
      timeline.fromTo(
        host.querySelectorAll('.hall-candle'),
        { opacity: 0 },
        { opacity: 1, duration: 0.09, stagger: 0.01, ease: 'none' },
        0.63,
      );
      timeline.to(
        host.querySelector('.hall-scene-camera'),
        { scale: 1.2, svgOrigin: '500 270', duration: 0.2, ease: 'none' },
        0.8,
      );
      copy.forEach((node, index) => {
        if (index > 0)
          timeline.to(node, { opacity: 1, y: 0, duration: 0.035, ease: 'none' }, index * 0.2);
        if (index < 4)
          timeline.to(
            node,
            { opacity: 0, y: -12, duration: 0.025, ease: 'none' },
            (index + 1) * 0.2 - 0.025,
          );
      });
    },
    { scope: root, dependencies: [ready, reduced], revertOnUpdate: true },
  );
  return (
    <section
      ref={root}
      className="hall-dressing"
      data-hall-stage={reduced ? 4 : step}
      aria-label="The hall dresses itself"
    >
      <div className="hall-scene-top">
        <span>THE HALL, ILLUSTRATED</span>
        <a href="#gallery">Skip this scene ↓</a>
      </div>
      <svg
        viewBox="0 0 1000 700"
        className="hall-scene-art"
        role="img"
        aria-label="A layered illustration of a hall becoming a dressed evening celebration"
      >
        <defs>
          <radialGradient id={`${id}-candle`}>
            <stop stopColor="#eac27b" stopOpacity=".7" />
            <stop offset="1" stopColor="#c9a46a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-evening`} x2="0" y2="1">
            <stop stopColor="#141b20" />
            <stop offset="1" stopColor="#232520" stopOpacity=".6" />
          </linearGradient>
          <linearGradient id={`${id}-day`}>
            <stop stopColor="#f4f1e8" stopOpacity=".8" />
            <stop offset="1" stopColor="#f4f1e8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="hall-scene-camera">
          <path d="M40 620V65H960V620Z" fill="#dce2d9" stroke="#737e61" />
          <path d="M40 620 185 280H815L960 620Z" fill="#e8e2d2" stroke="#9aa57e" />
          <path d="M185 65V280M815 65V280M185 280H815" stroke="#9aa57e" fill="none" />
          {[285, 500, 715].map((x) => (
            <g key={x}>
              <path
                d={`M${x - 65} 260V150a65 65 0 0 1 130 0V260Z`}
                fill="#f4f1e8"
                stroke="#9aa57e"
              />
              <path d={`M${x} 85V260M${x - 65} 170h130`} stroke="#9aa57e" />
            </g>
          ))}
          <path d="M70 110 380 280 190 620H40Z" fill={`url(#${id}-day)`} />
          <g className="hall-table-place">
            <path d="M405 263H595V290H405Z" fill="#b7aa8c" stroke="#737e61" />
            <g className="hall-table-dressing">
              <path d="M400 259H600V290H400Z" fill="#f4f1e8" stroke="#9aa57e" />
              <path d="M415 260Q500 236 585 260" fill="none" stroke="#737e61" strokeWidth="6" />
              {[440, 470, 500, 530, 560].map((x) => (
                <circle key={x} cx={x} cy="251" r="5" fill="#c9a46a" />
              ))}
            </g>
          </g>
          {tables.map(([x, y, scale], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
              <g className="hall-table-place">
                {Array.from({ length: 8 }, (_, chair) => {
                  const angle = (chair * Math.PI) / 4,
                    cx = Math.cos(angle) * 62,
                    cy = Math.sin(angle) * 24;
                  return (
                    <g key={chair}>
                      <rect
                        x={cx - 7}
                        y={cy - 19}
                        width="14"
                        height="25"
                        rx="5"
                        fill="#a5aa91"
                        stroke="#737e61"
                      />
                      <path
                        className="hall-table-dressing"
                        d={`M${cx - 7} ${cy - 9}h14`}
                        stroke="#c9a46a"
                        strokeWidth="5"
                      />
                    </g>
                  );
                })}
                <path d="M-51 0V25Q0 48 51 25V0Z" fill="#b7aa8c" />
                <ellipse rx="51" ry="22" fill="#c7bea8" stroke="#737e61" />
                <g className="hall-table-dressing">
                  <path d="M-52 0V25Q0 48 52 25V0Z" fill="#f4f1e8" />
                  <ellipse rx="52" ry="22" fill="#f4f1e8" stroke="#9aa57e" />
                  {[-1, 1].map((side) => (
                    <ellipse
                      key={side}
                      cx={side * 31}
                      cy="1"
                      rx="10"
                      ry="5"
                      fill="#dce2d9"
                      stroke="#9aa57e"
                    />
                  ))}
                  <path d="M0 0V-28m0 14-10-10m10 15 11-13" stroke="#737e61" strokeWidth="2" />
                  <circle cy="-28" r="8" fill="#c9a46a" />
                  <circle cx="-9" cy="-23" r="6" fill="#dce2d9" />
                  <circle cx="9" cy="-23" r="6" fill="#dce2d9" />
                </g>
              </g>
            </g>
          ))}
          <path
            d="M40 65H960V620H40Z"
            className="hall-evening-veil"
            fill={`url(#${id}-evening)`}
            opacity={reduced ? 0.78 : 0}
          />
          {tables.map(([x, y, scale], i) => (
            <g
              key={i}
              className="hall-candle"
              transform={`translate(${x} ${y}) scale(${scale})`}
              opacity={reduced ? 1 : 0}
            >
              <ellipse rx="95" ry="52" fill={`url(#${id}-candle)`} />
              <path d="M-16 0V-13M16 0V-13" stroke="#f4f1e8" strokeWidth="3" />
              <ellipse cx="-16" cy="-15" rx="2" ry="4" fill="#f4d69c" />
              <ellipse cx="16" cy="-15" rx="2" ry="4" fill="#f4d69c" />
            </g>
          ))}
        </g>
      </svg>
      <div className="hall-scene-bottom">
        <div className="hall-scene-captions">
          {captions.map((caption, index) => (
            <h2
              key={caption}
              className="hall-scene-caption"
              aria-hidden={(reduced ? 4 : step) !== index}
            >
              {caption}
            </h2>
          ))}
        </div>
        <a
          className="venue-pill"
          href="#signup?next=create"
          tabIndex={reduced || step === 4 ? 0 : -1}
          aria-hidden={!reduced && step !== 4}
        >
          Plan your celebration ↗
        </a>
      </div>
      <p className="hall-scene-note">
        Illustrated concept · The venue team will review your actual room and setup.
      </p>
    </section>
  );
}
