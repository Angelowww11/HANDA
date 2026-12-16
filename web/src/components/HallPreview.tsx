import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import type { EventRecord } from '../domain/types';
import './theme-paint.css';

export function HallPreview({
  event,
  origin,
}: {
  event: EventRecord;
  origin?: { x: number; y: number } | null;
}) {
  const root = useRef<HTMLDivElement>(null),
    overlay = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState(event.palette);
  const previous = useRef(event.palette),
    key = JSON.stringify(event.palette ?? []);
  const lastKey = useRef(key),
    reduced = useMotionPreference();
  useGSAP(
    () => {
      const host = root.current,
        surface = overlay.current;
      if (!host || !surface) return;
      if (lastKey.current === key) {
        setBase(event.palette);
        host.dataset.themeState = 'ready';
        return;
      }
      setBase(previous.current);
      previous.current = event.palette;
      lastKey.current = key;
      const bounds = host.getBoundingClientRect();
      const active = document.activeElement?.getBoundingClientRect();
      const point =
        origin ??
        (active
          ? { x: active.left + active.width / 2, y: active.top + active.height / 2 }
          : { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
      const x = point.x - bounds.left,
        y = point.y - bounds.top;
      const radius =
        Math.max(
          ...[
            [0, 0],
            [bounds.width, 0],
            [0, bounds.height],
            [bounds.width, bounds.height],
          ].map(([cx, cy]) => Math.hypot(cx - x, cy - y)),
        ) + 2;
      host.dataset.themeState = 'painting';
      gsap.fromTo(
        surface,
        { opacity: reduced ? 0 : 1, clipPath: reduced ? 'none' : `circle(0px at ${x}px ${y}px)` },
        {
          opacity: 1,
          clipPath: reduced ? 'none' : `circle(${radius}px at ${x}px ${y}px)`,
          duration: reduced ? 0.15 : 0.6,
          ease: 'power2.out',
          onComplete: () => {
            setBase(event.palette);
            gsap.set(surface, { opacity: 0 });
            host.dataset.themeState = 'ready';
          },
        },
      );
    },
    { scope: root, dependencies: [key, reduced], revertOnUpdate: true },
  );
  return (
    <div ref={root} className="hall-preview-stage" data-theme-state="ready">
      <HallArtwork event={{ ...event, palette: base }} />
      <div ref={overlay} className="hall-theme-paint" aria-hidden="true">
        <HallArtwork event={event} />
      </div>
    </div>
  );
}

function HallArtwork({ event }: { event: EventRecord }) {
  const linen = event.palette?.[0] ?? '#d8c4a1',
    accent = event.palette?.[1] ?? '#9aa57e';
  return (
    <svg
      className="hall-preview"
      viewBox="0 0 700 470"
      role="img"
      aria-label={`Illustrated ${event.type.toLowerCase()} hall in ${event.motif || 'your chosen colours'}`}
    >
      <path d="M20 390V60H680V390" fill="#e7e8dc" stroke="#9aa57e" />
      <path d="M20 390L125 270H575L680 390Z" fill="#f4f1e8" stroke="#9aa57e" />
      {[150, 350, 550].map((x) => (
        <g key={x}>
          <path d={`M${x - 50} 240V130a50 50 0 0 1 100 0V240Z`} fill="#dce2d9" stroke="#9aa57e" />
          <path d={`M${x} 80V240M${x - 50} 170h100`} fill="none" stroke="#9aa57e" />
        </g>
      ))}
      <path d="M270 245h160v28H270z" fill={linen} className="hall-linen" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 180 + (i % 3) * 170,
          y = i < 3 ? 295 : 370;
        return (
          <g key={i}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => {
              const angle = (c * Math.PI) / 4,
                cx = x + Math.cos(angle) * 57,
                cy = y + Math.sin(angle) * 23;
              return (
                <g key={c}>
                  <rect x={cx - 6} y={cy - 10} width="12" height="18" rx="3" fill="#737e61" />
                  <path
                    d={`M${cx - 6} ${cy - 3}h12`}
                    stroke={accent}
                    strokeWidth="5"
                    className="hall-chair-tie"
                  />
                </g>
              );
            })}
            <ellipse cx={x} cy={y + 8} rx="48" ry="23" fill={linen} className="hall-linen" />
            <ellipse
              cx={x}
              cy={y}
              rx="48"
              ry="19"
              fill={linen}
              stroke="#737e61"
              className="hall-linen"
            />
            {[-1, 1].map((side) => (
              <ellipse key={side} cx={x + side * 29} cy={y} rx="8" ry="4" fill="#f4f1e8" />
            ))}
            <path d={`M${x} ${y}v-22m0 8l-8-8m8 12l8-9`} stroke="#737e61" fill="none" />
            <circle cx={x} cy={y - 23} r="7" fill={accent} className="hall-floral" />
          </g>
        );
      })}
      <path d="M100 425H600" stroke={accent} strokeWidth="2" className="hall-accent" />
      <g aria-label={`${event.guests} guests`}>
        {Array.from({ length: Math.min(500, Math.max(0, event.guests)) }, (_, i) => (
          <circle
            key={i}
            cx={100 + (i % 50) * 10}
            cy={442 + Math.floor(i / 50) * 2}
            r="1.3"
            fill="#737e61"
          />
        ))}
      </g>
    </svg>
  );
}
