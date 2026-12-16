import type { MotionEffect } from './motion';
import { leafPath, ornamentPath, waveRadius, type Ornament } from './revealGeometry';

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

/** Draw a different invitation object for each chapter family. */
function artwork(variant: Ornament, panel: boolean) {
  const petals = Array.from({ length: variant === 'seal' ? 12 : 6 }, (_, i) => {
    const a = (i * Math.PI * 2) / (variant === 'seal' ? 12 : 6),
      r = variant === 'seal' ? 46 : 49;
    return `<path d="${leafPath(Math.cos(a) * r, Math.sin(a) * r, 14, 4.8, a + 0.55)}"/>`;
  }).join('');
  const frame = `<circle r="43" fill="#efe9de"/><g fill="${variant === 'bloom' ? '#b59b72' : '#7d8d74'}">${petals}</g>`;
  const subject =
    variant === 'bloom'
      ? '<image href="./images/albertos-logo.png" x="-33" y="-33" width="66" height="66"/>'
      : variant === 'orbit'
        ? '<g stroke="#63745c" stroke-width="1.2" fill="none"><path d="M-29-24h58v48h-58zM-23-18h46v8h-46zM-29 30h58M-35-24v48"/><g fill="#d8ddcf"><circle cx="-13" cy="5" r="6"/><circle cx="13" cy="5" r="6"/></g><path d="M-22 5h-4m26 0h-4m26 0h4M-13-4v-4m0 22v4m26-22v-4m0 22v4"/></g>'
        : variant === 'seal'
          ? '<g stroke="#8c7756" stroke-width="1.25" fill="none"><path d="M-19-28h29l12 12v44h-41zM10-28v12h12M-11-10h18M-11-3h24M-11 4h9"/><circle cx="8" cy="14" r="12" fill="#e5dfd0"/><path d="m1 14 5 5 10-12"/></g>'
          : '<g stroke="#65775e" stroke-width="1.2" fill="none"><path d="M-29-19h58v40h-58zM-29-19 0 6 29-19M-29 21l21-23m37 23L8-2"/><path d="M0-31c-9-10-17 2 0 12c17-10 9-22 0-12Z" fill="#d2d9c7"/></g>';
  return `<g transform="scale(${panel ? 0.72 : 1.35})">${frame}${subject}</g>`;
}

export function createShockwave(box: DOMRect, point: Point, effect: MotionEffect, panel: boolean) {
  const variant: Ornament =
    effect === 'unfold'
      ? 'orbit'
      : effect === 'folio'
        ? 'seal'
        : effect === 'invitation'
          ? 'bloom'
          : 'ripple';
  const ratio = variant === 'orbit' ? 1.28 : variant === 'seal' ? 0.86 : 1;
  const x = Math.max(0, Math.min(box.width, point.x - box.x));
  const y = Math.max(0, Math.min(box.height, point.y - box.y));
  const radius = Math.hypot(Math.max(x, box.width - x) / ratio, Math.max(y, box.height - y)) + 48;
  const duration = panel ? (variant === 'orbit' ? 720 : 660) : variant === 'bloom' ? 1140 : 1040;
  const tone = variant === 'seal' || variant === 'bloom' ? '#b6a07b' : '#7f8f73';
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
  ink.style.background = tone;
  ink.style.zIndex = '2147482000';
  const art = makeLayer('handa-wave-art', 'handa-shockwave-art');
  art.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${box.width} ${box.height}"><g transform="translate(${Math.max(82, Math.min(box.width - 82, x))} ${Math.max(82, Math.min(box.height - 82, y))})">${artwork(variant, panel)}</g></svg>`;
  const cover: Keyframe[] = [],
    rings: Keyframe[] = [],
    frames: Keyframe[] = [];
  const hem = panel ? 10 : variant === 'orbit' ? 24 : 17;
  for (let i = 0; i <= 40; i++) {
    const time = i / 40;
    const progress =
      time < 0.16
        ? 0.06 * Math.sin(((time / 0.16) * Math.PI) / 2)
        : 0.06 + (0.94 * (1 - Math.cos(((time - 0.16) / 0.84) * Math.PI))) / 2;
    const opening = ornamentPath(x, y, radius, progress, variant);
    frames.push({ offset: time, clipPath: `path('${opening}')` });
    cover.push({
      offset: time,
      clipPath: `path(evenodd, 'M0,0H${box.width}V${box.height}H0Z${opening}')`,
      opacity: 1,
    });
    // A filled hem carries leaf cutouts. It is artwork, not another hairline.
    let pattern = ornamentPath(x, y, radius, progress, variant, -hem) + opening;
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + (variant === 'orbit' ? 0.12 : 0);
      const r = waveRadius(radius, progress, a, variant) + hem * 0.55;
      const cx = x + Math.cos(a) * r * ratio,
        cy = y + Math.sin(a) * r;
      if (variant === 'seal') {
        pattern += leafPath(cx, cy, panel ? 3 : 6, panel ? 1.2 : 2.3, a + Math.PI / 2);
      } else {
        pattern += leafPath(cx, cy, panel ? 7 : 13, panel ? 2 : 3.5, a + Math.PI / 2 + 0.25);
      }
    }
    if (variant === 'bloom' || variant === 'ripple') {
      const count = panel ? 8 : 16;
      const growth = Math.min(1, (radius * progress) / 120);
      for (let j = 0; j < count; j++) {
        const angle = (j * Math.PI * 2) / count;
        const r = waveRadius(radius, progress, angle, variant) - (panel ? 8 : 16);
        for (const side of [-1, 1]) {
          pattern += leafPath(
            x + Math.cos(angle) * r,
            y + Math.sin(angle) * r,
            (panel ? 10 : 24) * growth,
            (panel ? 3 : 7) * growth,
            angle + side * 0.75 + Math.PI,
          );
        }
      }
    }
    rings.push({
      offset: time,
      clipPath: `path(evenodd, '${pattern}')`,
      opacity:
        progress === 0 || progress === 1 ? 0 : Math.min(0.78, progress * 9, (1 - progress) * 5),
    });
  }
  const origin = `${x}px ${y}px`;
  const artFrames: Keyframe[] = [
    { opacity: 0, transform: 'scale(.45) rotate(-9deg)', transformOrigin: origin },
    { opacity: 1, transform: 'scale(.95) rotate(-2deg)', transformOrigin: origin, offset: 0.13 },
    { opacity: 1, transform: 'scale(1) rotate(0deg)', transformOrigin: origin, offset: 0.34 },
    { opacity: 0, transform: 'scale(1.13) rotate(3deg)', transformOrigin: origin, offset: 0.7 },
    { opacity: 0, transform: 'scale(1.13) rotate(3deg)', transformOrigin: origin },
  ];
  // The live incoming page stays outside the snapshots and remains interactive.
  const scene = makeLayer('handa-scene', 'handa-shockwave-frame');
  return { variant, duration, ink, art, artFrames, rings, cover, scene, frames, x, y };
}
