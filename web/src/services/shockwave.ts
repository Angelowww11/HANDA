import type { MotionEffect } from './motion';
import { curtainPath, type RevealProfile } from './revealGeometry';

type Point = { x: number; y: number };
let activation: (Point & { time: number }) | undefined;

/** Keep the pressed point before a route preload or React update changes it. */
export function installMotionOrigins() {
  const pointer = (event: PointerEvent) => {
    if (event.isPrimary)
      activation = { x: event.clientX, y: event.clientY, time: performance.now() };
  };
  const keyboard = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const box = (event.target as Element)?.getBoundingClientRect();
    if (box)
      activation = { x: box.x + box.width / 2, y: box.y + box.height / 2, time: performance.now() };
  };
  document.addEventListener('pointerdown', pointer, true);
  document.addEventListener('keydown', keyboard, true);
  return () => {
    document.removeEventListener('pointerdown', pointer, true);
    document.removeEventListener('keydown', keyboard, true);
  };
}

export function motionOrigin(): Point {
  if (activation && performance.now() - activation.time < 1500)
    return { x: activation.x, y: activation.y };
  const focused = document.activeElement;
  const box = focused?.matches('button, a, [role="tab"]') ? focused.getBoundingClientRect() : null;
  return box
    ? { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    : { x: innerWidth / 2, y: innerHeight / 2 };
}

/** The outgoing page opens like fabric. A quiet paper fold leads its edge. */
export function createShockwave(box: DOMRect, point: Point, effect: MotionEffect, panel: boolean) {
  const variant: RevealProfile =
    effect === 'unfold'
      ? 'canopy'
      : effect === 'folio'
        ? 'folio'
        : effect === 'invitation'
          ? 'curtains'
          : 'lens';
  const x = Math.max(0, Math.min(box.width, point.x - box.x));
  const y = Math.max(0, Math.min(box.height, point.y - box.y));
  const duration = panel ? 340 : variant === 'curtains' ? 760 : 680;
  const makeLayer = (name: string, className: string) => {
    const element = document.createElement('div');
    element.className = className;
    element.setAttribute('aria-hidden', 'true');
    Object.assign(element.style, {
      position: 'fixed',
      left: `${box.x}px`,
      top: `${box.y}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      pointerEvents: 'none',
      viewTransitionName: name,
    });
    return element;
  };
  const ink = makeLayer('handa-wave', 'handa-shockwave-ink');
  ink.dataset.waveVariant = variant;
  ink.style.background = variant === 'canopy' || variant === 'lens' ? '#d8ddcf' : '#e6e5de';
  ink.style.zIndex = '2147482000';
  const cover: Keyframe[] = [],
    fold: Keyframe[] = [],
    frames: Keyframe[] = [];
  for (let i = 0; i <= 40; i++) {
    const time = i / 40;
    const progress = time * time * (3 - 2 * time);
    const opening = curtainPath(x, y, box.width, box.height, progress, variant);
    const lead = Math.min(1, progress + Math.sin(progress * Math.PI) * (panel ? 0.025 : 0.045));
    const leadingEdge = curtainPath(x, y, box.width, box.height, lead, variant);
    frames.push({ offset: time, clipPath: `path('${opening}')` });
    cover.push({
      offset: time,
      clipPath: `path(evenodd, 'M0,0H${box.width}V${box.height}H0Z${opening}')`,
      opacity: 1,
    });
    fold.push({
      offset: time,
      clipPath: `path(evenodd, '${leadingEdge}${opening}')`,
      opacity: Math.sin(progress * Math.PI) * 0.65,
    });
  }
  // The live incoming page stays outside the snapshots and remains interactive.
  const scene = makeLayer('handa-scene', 'handa-shockwave-frame');
  return { variant, duration, ink, fold, cover, scene, frames, x, y };
}
