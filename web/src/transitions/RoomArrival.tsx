import { useEffect, useImperativeHandle, useRef, type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { EventPhoto } from '../components/EventPhoto';
import { useMotionPreference } from '../services/motionPreference';
import { roomZones, modelSize } from '../domain/geometry';
import { registerRoomDeparture, type RoomArrivalHandle } from './roomDeparture';
export type { RoomArrivalHandle } from './roomDeparture';
import type { EventRecord } from '../domain/types';
import './room-arrival.css';

gsap.registerPlugin(useGSAP, DrawSVGPlugin);
type Props = {
  event: EventRecord;
  active: boolean;
  ready: boolean;
  width: number;
  height: number;
  ox: number;
  oy: number;
  scale: number;
  controller?: RefObject<RoomArrivalHandle | null>;
  onObjects: (phase: 'prepare' | 'settle' | 'finish') => void;
};

/** The measured canvas stays mounted behind the photographic and SVG handover. */
export function RoomArrival({
  event,
  active,
  ready,
  width,
  height,
  ox,
  oy,
  scale,
  controller,
  onObjects,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useMotionPreference();
  const actions = useRef<RoomArrivalHandle>({ exit: () => Promise.resolve(), finish: () => {} });
  useImperativeHandle(
    controller,
    () => ({ exit: () => actions.current.exit(), finish: () => actions.current.finish() }),
    [],
  );
  useGSAP(
    () => {
      const host = root.current;
      if (!host || !ready || !active) return;
      const editor = host.closest('.drawing-workspace');
      const controls = [
        ...(editor?.querySelectorAll<HTMLElement>('.plan-toolbar,.plan-topline .plan-actions') ??
          []),
      ];
      const inspector = [
        ...(editor?.querySelectorAll<HTMLElement>('.design-shelf,.selection-sheet') ?? []),
      ];
      const photo = host.querySelector('.room-arrival-photo')!;
      const paper = host.querySelector('.room-arrival-paper')!;
      const lines = host.querySelector('.room-arrival-lines')!;
      const copy = host.querySelector('.room-arrival-copy')!;
      let seen = false;
      try {
        seen = sessionStorage.getItem(`handa.room-arrival.${event.id}`) === 'seen';
        sessionStorage.setItem(`handa.room-arrival.${event.id}`, 'seen');
      } catch {
        /* The entrance remains usable. */
      }
      let stopped = false;
      let resolveExit: (() => void) | undefined;
      let departurePromise: Promise<void> | undefined;
      let timeline: gsap.core.Timeline | undefined;
      let assetDeadline: ReturnType<typeof setTimeout> | undefined;
      const later: gsap.core.Animation[] = [];
      const visible = () => {
        host.inert = false;
        host.setAttribute('aria-hidden', 'false');
        host.dataset.arrivalState = 'playing';
        gsap.set(host, { opacity: 1 });
      };
      const complete = () => {
        host.dataset.arrivalState = 'ready';
        host.inert = true;
        host.setAttribute('aria-hidden', 'true');
        if (host.contains(document.activeElement))
          host.parentElement
            ?.querySelector<HTMLElement>('.room-canvas')
            ?.focus({ preventScroll: true });
        gsap.set([...controls, ...inspector], { clearProps: 'opacity,transform' });
        onObjects('finish');
        resolveExit?.();
        resolveExit = undefined;
      };
      const finish = () => {
        if (stopped && host.dataset.arrivalState === 'ready') return;
        stopped = true;
        timeline?.kill();
        later.forEach((animation) => animation.kill());
        onObjects('finish');
        gsap.set([...controls, ...inspector], { clearProps: 'opacity,transform' });
        later.push(
          gsap.to(host, {
            opacity: 0,
            duration: reduced ? 0.15 : 0.3,
            overwrite: true,
            onComplete: complete,
          }),
        );
      };
      actions.current = {
        finish,
        exit: () => {
          if (host.dataset.arrivalState === 'leaving' && departurePromise) return departurePromise;
          if (host.dataset.arrivalState === 'departed') return Promise.resolve();
          departurePromise = new Promise<void>((resolve) => {
            timeline?.kill();
            later.forEach((animation) => animation.kill());
            onObjects('finish');
            resolveExit?.();
            resolveExit = resolve;
            stopped = true;
            visible();
            host.dataset.arrivalState = 'leaving';
            gsap.set([paper, photo, lines], { opacity: 0 });
            const departure = gsap.timeline({
              onComplete: () => {
                host.dataset.arrivalState = 'departed';
                host.inert = true;
                resolveExit?.();
                resolveExit = undefined;
              },
            });
            later.push(departure);
            departure
              .to(paper, { opacity: 1, duration: reduced ? 0.15 : 0.3 }, 0)
              .fromTo(
                photo,
                { opacity: 0, rotationX: reduced ? 0 : 35 },
                { opacity: 1, rotationX: 0, duration: reduced ? 0.15 : 0.7, ease: 'power3.out' },
                0,
              )
              .to(lines, { opacity: 0, duration: 0.15 }, 0);
          });
          return departurePromise;
        },
      };
      visible();
      if (seen || reduced) {
        onObjects('finish');
        gsap.set([photo, lines, copy], { opacity: 0 });
        gsap.set(paper, { opacity: 0.3 });
        timeline = gsap
          .timeline({ onComplete: complete })
          .to(paper, { opacity: 0, duration: reduced ? 0.15 : 0.3 });
      } else {
        onObjects('prepare');
        gsap.set([paper, photo, copy], { opacity: 1 });
        gsap.set(lines, { opacity: 1 });
        gsap.set(photo, { rotationX: 0, transformPerspective: 900 });
        gsap.set([...controls, ...inspector], { opacity: 0 });
        timeline = gsap.timeline({ onComplete: complete, paused: true });
        timeline
          .to(copy, { opacity: 0, duration: 0.25 }, 0)
          .to(photo, { rotationX: 35, opacity: 0, duration: 0.5, ease: 'power3.inOut' }, 0.2)
          .fromTo(
            host.querySelectorAll('[data-room-line]'),
            { drawSVG: '0%' },
            { drawSVG: '100%', duration: 0.52, ease: 'power3.out', stagger: { amount: 0.08 } },
            0.5,
          )
          .to(paper, { opacity: 0, duration: 0.2 }, 0.9)
          .call(() => onObjects('settle'), [], 0.9)
          .to(lines, { opacity: 0, duration: 0.2 }, 1.1)
          .fromTo(
            controls,
            { x: -24, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.4, ease: 'power3.out' },
            1.1,
          )
          .fromTo(
            inspector,
            { x: 24, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.4, ease: 'power3.out' },
            1.1,
          );
        const image = host.querySelector<HTMLImageElement>('.room-arrival-photo img');
        const decoded =
          image?.decode().then(
            () => true,
            () => false,
          ) ?? Promise.resolve(false);
        void Promise.race([
          decoded,
          new Promise<boolean>((resolve) => {
            assetDeadline = setTimeout(() => resolve(false), 400);
          }),
        ]).then((loaded) => {
          clearTimeout(assetDeadline);
          if (stopped || !host.isConnected) return;
          timeline?.play(loaded ? 0 : 0.7);
        });
      }
      const interrupt = () => {
        if (host.dataset.arrivalState === 'playing') finish();
      };
      document.addEventListener('pointerdown', interrupt, true);
      document.addEventListener('keydown', interrupt, true);
      const unregister = registerRoomDeparture(actions.current);
      return () => {
        document.removeEventListener('pointerdown', interrupt, true);
        document.removeEventListener('keydown', interrupt, true);
        unregister();
        stopped = true;
        clearTimeout(assetDeadline);
        timeline?.kill();
        later.forEach((animation) => animation.kill());
        onObjects('finish');
        gsap.set([...controls, ...inspector], { clearProps: 'opacity,transform' });
        resolveExit?.();
      };
    },
    { scope: root, dependencies: [event.id, active, ready, reduced], revertOnUpdate: true },
  );
  const right = ox + event.width * scale,
    bottom = oy + event.height * scale,
    door = width / 2;
  return (
    <div
      ref={root}
      className="room-arrival"
      data-arrival-state="idle"
      aria-hidden={!active || !ready}
      inert={!active || !ready}
    >
      <div className="room-arrival-paper" />
      <div className="room-arrival-photo">
        <EventPhoto type={event.type} priority />
      </div>
      <div className="room-arrival-copy">
        <span>YOUR SETTING, TAKING SHAPE</span>
        <p>
          From the room
          <br />
          to <em>your plan.</em>
        </p>
        <small>Illustrative setting · measured sample plan</small>
      </div>
      <svg
        className="room-arrival-lines"
        viewBox={`0 0 ${Math.max(1, width)} ${Math.max(1, height)}`}
        fill="none"
        aria-hidden="true"
      >
        <path
          data-room-line
          d={`M${door - 0.8 * scale} ${bottom}H${ox}V${oy}H${right}V${bottom}H${door + 0.8 * scale}`}
        />
        <path
          data-room-line
          d={`M${door - 0.8 * scale} ${bottom}v${-1.6 * scale}M${door - 0.8 * scale} ${bottom - 1.6 * scale}a${1.6 * scale} ${1.6 * scale} 0 0 1 ${1.6 * scale} ${1.6 * scale}`}
        />
        {roomZones(event.width, event.height, event.zones)
          .filter((zone) => zone.id !== 'entrance')
          .map((zone) => (
            <rect
              data-room-line
              key={zone.id}
              x={ox + zone.x * scale}
              y={oy + zone.y * scale}
              width={zone.width * scale}
              height={zone.height * scale}
            />
          ))}
        {event.placements
          .filter((item) => ['stage', 'stage-deck'].includes(item.itemId))
          .map((item) => {
            const size = modelSize(item),
              x = ox + item.x * scale,
              y = oy + item.y * scale;
            return (
              <rect
                data-room-line
                key={item.id}
                x={x - (size.width * scale) / 2}
                y={y - (size.height * scale) / 2}
                width={size.width * scale}
                height={size.height * scale}
                transform={`rotate(${item.rotation} ${x} ${y})`}
              />
            );
          })}
      </svg>
      <button type="button" className="room-arrival-skip" onClick={() => actions.current.finish()}>
        Skip to the floor plan
      </button>
    </div>
  );
}
