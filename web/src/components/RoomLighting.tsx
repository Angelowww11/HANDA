import { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import { isDiningTable } from '../domain/catalog';
import type { EventRecord, Placement } from '../domain/types';
import './room-lighting.css';

export function RoomLighting({
  event,
  placements,
  width,
  height,
  ox,
  oy,
  scale,
  camera,
  evening,
  active,
}: {
  event: EventRecord;
  placements: Placement[];
  width: number;
  height: number;
  ox: number;
  oy: number;
  scale: number;
  camera: { x: number; y: number };
  evening: boolean;
  active: boolean;
}) {
  const root = useRef<SVGSVGElement>(null),
    id = useId().replaceAll(':', ''),
    reduced = useMotionPreference();
  const [visible, setVisible] = useState(!document.hidden);
  const dance = useRef<gsap.core.Tween | null>(null);
  const sceneKey =
    placements.map((placement) => placement.id).join('|') +
    (event.zones ?? []).map((zone) => zone.id).join('|');
  useEffect(() => {
    let intersecting = true;
    const update = () => setVisible(!document.hidden && intersecting);
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      update();
    });
    if (root.current) observer.observe(root.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  useGSAP(
    () => {
      const host = root.current;
      if (!host) return;
      const veil = host.querySelector('.room-lighting-veil'),
        lights = host.querySelectorAll('.table-candle-glow'),
        floor = host.querySelectorAll('.dance-floor-glow');
      gsap.killTweensOf([veil, ...lights, ...floor]);
      dance.current?.kill();
      const duration = reduced ? 0.15 : 0.9;
      gsap.to(veil, {
        opacity: evening ? 0.78 : 0,
        duration: active ? duration : 0,
        ease: 'power2.out',
      });
      gsap.to(lights, {
        opacity: evening ? 1 : 0,
        duration: active ? (reduced ? 0.15 : 0.5) : 0,
        stagger: active && evening && !reduced ? 0.04 : 0,
        ease: 'power2.out',
      });
      gsap.to(floor, {
        opacity: evening ? 0.8 : 0,
        duration: active ? duration : 0,
        ease: 'power2.out',
      });
      if (evening && active && visible && !reduced && floor.length)
        dance.current = gsap.to(floor, {
          x: 16,
          scale: 1.04,
          duration: 3,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 0.9,
        });
    },
    { scope: root, dependencies: [evening, reduced, active, visible, sceneKey] },
  );
  const tables = placements.filter((placement) => isDiningTable(placement.itemId));
  const floors = (event.zones ?? []).filter((zone) => /dance|sayaw/i.test(zone.name));
  return (
    <svg
      ref={root}
      className="room-lighting"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      data-lighting={evening ? 'evening' : 'day'}
    >
      <defs>
        <radialGradient id={`${id}-warm`}>
          <stop stopColor="#f4d69c" stopOpacity=".72" />
          <stop offset=".3" stopColor="#c9a46a" stopOpacity=".4" />
          <stop offset="1" stopColor="#c9a46a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-room`}>
          <rect
            x={ox + camera.x}
            y={oy + camera.y}
            width={event.width * scale}
            height={event.height * scale}
          />
        </clipPath>
        {floors.map((zone, index) => (
          <clipPath key={zone.id} id={`${id}-floor-${index}`}>
            <rect
              x={ox + camera.x + zone.x * scale}
              y={oy + camera.y + zone.y * scale}
              width={zone.width * scale}
              height={zone.height * scale}
            />
          </clipPath>
        ))}
      </defs>
      <g clipPath={`url(#${id}-room)`}>
        <rect
          className="room-lighting-veil"
          x={ox + camera.x}
          y={oy + camera.y}
          width={event.width * scale}
          height={event.height * scale}
          fill="#151d23"
        />
        {floors.map((zone, index) => (
          <g key={zone.id} clipPath={`url(#${id}-floor-${index})`}>
            <ellipse
              className="dance-floor-glow"
              cx={ox + camera.x + (zone.x + zone.width / 2) * scale}
              cy={oy + camera.y + (zone.y + zone.height / 2) * scale}
              rx={zone.width * scale * 0.65}
              ry={zone.height * scale * 0.8}
              fill={`url(#${id}-warm)`}
            />
          </g>
        ))}
        {tables.map((placement, index) => (
          <g
            key={placement.id}
            className="table-candle-glow"
            data-table={placement.tableNumber}
            data-light-delay={index * 40}
            transform={`translate(${ox + camera.x + placement.x * scale} ${oy + camera.y + placement.y * scale})`}
          >
            <circle r={scale * 2} fill={`url(#${id}-warm)`} />
            <circle cy={-scale * 0.25} r="2.2" fill="#f4d69c" />
            <text y="6" textAnchor="middle" fill="#f4f1e8" fontFamily="Georgia" fontSize="12">
              {placement.tableNumber}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
