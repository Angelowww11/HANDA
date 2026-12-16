import type { MotionEffect } from './motion';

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

/** A constant-width ring uses an even-odd path, rather than scaling a border. */
function ellipse(cx: number, cy: number, rx: number, ry: number) {
  const k = 0.55228475;
  return `M${cx + rx},${cy} C${cx + rx},${cy + k * ry} ${cx + k * rx},${cy + ry} ${cx},${cy + ry} C${cx - k * rx},${cy + ry} ${cx - rx},${cy + k * ry} ${cx - rx},${cy} C${cx - rx},${cy - k * ry} ${cx - k * rx},${cy - ry} ${cx},${cy - ry} C${cx + k * rx},${cy - ry} ${cx + rx},${cy - k * ry} ${cx + rx},${cy}Z`;
}

export function createShockwave(box: DOMRect, point: Point, effect: MotionEffect, panel: boolean) {
  const variant =
    effect === 'unfold'
      ? 'orbit'
      : effect === 'folio'
        ? 'seal'
        : effect === 'invitation'
          ? 'bloom'
          : 'ripple';
  const ratio = variant === 'orbit' ? 1.18 : 1;
  const x = Math.max(0, Math.min(box.width, point.x - box.x));
  const y = Math.max(0, Math.min(box.height, point.y - box.y));
  const radius = Math.hypot(Math.max(x, box.width - x) / ratio, Math.max(y, box.height - y)) + 8;
  const mask = (r: number) =>
    ratio === 1
      ? `circle(${r}px at ${x}px ${y}px)`
      : `ellipse(${r * ratio}px ${r}px at ${x}px ${y}px)`;
  const duration = panel ? (variant === 'orbit' ? 560 : 500) : variant === 'bloom' ? 860 : 780;
  const ink = document.createElement('div');
  ink.className = 'handa-shockwave-ink';
  ink.dataset.waveVariant = variant;
  ink.setAttribute('aria-hidden', 'true');
  Object.assign(ink.style, {
    position: 'fixed',
    left: `${box.x}px`,
    top: `${box.y}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    background: variant === 'seal' || variant === 'bloom' ? '#b8a37b' : '#7d8d74',
    pointerEvents: 'none',
    viewTransitionName: 'handa-wave',
    zIndex: '2147482000',
  });
  const rings: Keyframe[] = [];
  const cover: Keyframe[] = [];
  for (let i = 0; i <= 40; i++) {
    const progress = i / 40;
    const r = Math.max(0.5, radius * progress);
    cover.push({
      offset: progress,
      clipPath: `path(evenodd, 'M0,0H${box.width}V${box.height}H0Z${ellipse(x, y, r * ratio, r)}')`,
      opacity: 1,
    });
    const width = panel ? 1.1 : 1.5;
    let path =
      ellipse(x, y, r * ratio, r) +
      ellipse(x, y, Math.max(0.1, r * ratio - width), Math.max(0.1, r - width));
    const second = r - (variant === 'bloom' ? 18 : 11);
    if (second > 1)
      path +=
        ellipse(x, y, second * ratio, second) +
        ellipse(x, y, Math.max(0.1, second * ratio - 0.8), Math.max(0.1, second - 0.8));
    // An invitation seal has small registration marks around its inner ring.
    if (variant === 'seal' && r > 30)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          c = Math.cos(a),
          s = Math.sin(a),
          start = r - 26,
          end = r - 17;
        path += `M${x + c * start - s * 0.6},${y + s * start + c * 0.6}L${x + c * end - s * 0.6},${y + s * end + c * 0.6}L${x + c * end + s * 0.6},${y + s * end - c * 0.6}L${x + c * start + s * 0.6},${y + s * start - c * 0.6}Z`;
      }
    rings.push({
      offset: progress,
      clipPath: `path(evenodd, '${path}')`,
      opacity:
        progress === 0 || progress === 1 ? 0 : Math.min(0.7, progress * 5, (1 - progress) * 4),
    });
  }
  // A transparent matching frame keeps the old viewport bounds stable. The
  // actual incoming page stays outside the snapshot and remains interactive.
  const scene = document.createElement('div');
  scene.className = 'handa-shockwave-frame';
  scene.setAttribute('aria-hidden', 'true');
  Object.assign(scene.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    viewTransitionName: 'handa-scene',
  });
  return {
    variant,
    duration,
    ink,
    rings,
    cover,
    scene,
    frames: [{ clipPath: mask(0) }, { clipPath: mask(radius) }],
    x,
    y,
  };
}
