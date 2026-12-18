import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Modal } from './ui';
import { MiniPlan } from './MiniPlan';
import { paintFurniture, diningChairPoses } from './furniture-art';
import { banquetTop, roundTop, isDiningTable } from '../domain/catalog';
import { modelSize, roomZones } from '../domain/geometry';
import { useMotionPreference } from '../services/motionPreference';
import type { EventRecord, Placement } from '../domain/types';
import './room-walkthrough.css';

function WalkFurniture({ placement, event }: { placement: Placement; event: EventRecord }) {
  const base = useRef<HTMLCanvasElement>(null),
    top = useRef<HTMLCanvasElement>(null),
    size = modelSize(placement);
  const table = isDiningTable(placement.itemId),
    round = placement.itemId === 'round-set';
  useEffect(() => {
    for (const [canvas, raised] of [
      [base.current, false],
      [top.current, true],
    ] as const) {
      if (!canvas) continue;
      const g = canvas.getContext('2d');
      if (!g) continue;
      canvas.width = Math.ceil(size.width * 80);
      canvas.height = Math.ceil(size.height * 80);
      g.translate(canvas.width / 2, canvas.height / 2);
      g.scale(80, 80);
      paintFurniture(
        g,
        { ...placement, rotation: 0 },
        false,
        raised ? [] : diningChairPoses(placement),
      );
    }
  }, [placement, size.width, size.height]);
  return (
    <div
      className={`walk-item ${round ? 'walk-item--round' : ''}`}
      data-item-id={placement.id}
      style={{
        left: `${(placement.x / event.width) * 100}%`,
        top: `${(placement.y / event.height) * 100}%`,
        width: `${(size.width / event.width) * 100}%`,
        height: `${(size.height / event.height) * 100}%`,
        transform: `translate(-50%,-50%) rotateZ(${placement.rotation}deg)`,
      }}
    >
      <canvas ref={base} className="walk-item-base" />
      {table && (
        <>
          {Array.from({ length: 6 }, (_, index) => (
            <i
              key={index}
              className="walk-table-core"
              style={{
                width: `${((round ? roundTop : banquetTop.width) / size.width) * 100}%`,
                height: `${((round ? roundTop : banquetTop.depth) / size.height) * 100}%`,
                transform: `translate(-50%,-50%) translateZ(calc(var(--table-rise) * ${index / 6}))`,
              }}
            />
          ))}
          <canvas ref={top} className="walk-table-top" />
          <span
            className="walk-table-number"
            style={{
              transform: `translate(-50%,-50%) translateZ(calc(var(--table-rise) + 3px)) rotateZ(${-placement.rotation}deg)`,
            }}
          >
            {placement.tableNumber}
          </span>
        </>
      )}
    </div>
  );
}

export function RoomWalkthrough({
  event,
  evening,
  onClose,
}: {
  event: EventRecord;
  evening: boolean;
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    camera = useRef<HTMLDivElement>(null),
    close = useRef(onClose);
  close.current = onClose;
  const reduced = useMotionPreference();
  useEffect(() => {
    const stop = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      close.current();
    };
    window.addEventListener('pointerdown', stop, true);
    window.addEventListener('keydown', stop, true);
    return () => {
      window.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('keydown', stop, true);
    };
  }, []);
  useGSAP(
    () => {
      if (reduced || !camera.current || !root.current) return;
      const host = root.current,
        head =
          event.placements.find((p) => p.itemId === 'long-set') ??
          event.placements.find((p) => p.itemId === 'arch') ??
          [...event.placements].sort((a, b) => a.y - b.y)[0];
      const width = host.clientWidth,
        height = host.clientHeight;
      gsap.fromTo(
        camera.current,
        { rotationX: width < 540 ? 30 : 46, rotationZ: 0, scale: 1, y: -height * 0.025, x: 0 },
        {
          rotationX: width < 540 ? 14 : 28,
          scale: 1.24,
          y: height * 0.06,
          x: head ? ((event.width / 2 - head.x) / event.width) * width * 0.24 : 0,
          duration: 6,
          ease: 'power1.inOut',
          onUpdate() {
            host.dataset.walkProgress = this.progress().toFixed(3);
          },
          onComplete: () => close.current(),
        },
      );
    },
    { scope: root, dependencies: [reduced, event.id], revertOnUpdate: true },
  );
  return (
    <Modal title="Preview your room" wide onClose={onClose}>
      <p className="walk-instruction">
        From the entrance into your celebration. Click or press any key to return to editing.
      </p>
      <div
        ref={root}
        className={`room-walkthrough ${evening ? 'room-walkthrough--evening' : ''}`}
        data-walk-mode={reduced ? 'still' : 'moving'}
      >
        {reduced ? (
          <MiniPlan event={event} />
        ) : (
          <>
            <div
              ref={camera}
              className="walk-camera"
              style={{
                aspectRatio: `${event.width}/${event.height}`,
                width: `min(86cqw, ${(90 * event.width) / event.height}cqh)`,
              }}
            >
              <div className="walk-floor" />
              <div className="walk-back-wall" />
              {roomZones(event.width, event.height, event.zones).map((zone) => (
                <div
                  key={zone.id}
                  className="walk-room-zone"
                  style={{
                    left: `${(zone.x / event.width) * 100}%`,
                    top: `${(zone.y / event.height) * 100}%`,
                    width: `${(zone.width / event.width) * 100}%`,
                    height: `${(zone.height / event.height) * 100}%`,
                  }}
                >
                  {zone.id === 'entrance' ? null : zone.name}
                </div>
              ))}
              {event.placements.map((placement) => (
                <WalkFurniture key={placement.id} placement={placement} event={event} />
              ))}
              <span className="walk-entrance">ENTRANCE</span>
            </div>
            <MiniPlan event={event} className="walk-fallback" />
          </>
        )}
      </div>
      <button type="button" className="button secondary" onClick={onClose}>
        Return to editing
      </button>
    </Modal>
  );
}
