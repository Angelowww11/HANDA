export type Ornament = 'bloom' | 'orbit' | 'seal' | 'ripple';
type Point = { x: number; y: number };
const count = 24;
const angles = Array.from({ length: count }, (_, i) => (i * Math.PI * 2) / count);
const n = (value: number) => Math.round(value * 100) / 100;

/** Matching cubic segments keep interpolation continuous between every pose. */
export function closedCurve(points: Point[]) {
  const p = (i: number) => points[(i + points.length) % points.length];
  let d = `M${n(p(0).x)},${n(p(0).y)}`;
  for (let i = 0; i < points.length; i++) {
    const a = p(i - 1),
      b = p(i),
      c = p(i + 1),
      e = p(i + 2);
    d += `C${n(b.x + (c.x - a.x) / 6)},${n(b.y + (c.y - a.y) / 6)} ${n(c.x - (e.x - b.x) / 6)},${n(c.y - (e.y - b.y) / 6)} ${n(c.x)},${n(c.y)}`;
  }
  return d + 'Z';
}

export function waveRadius(radius: number, progress: number, angle: number, variant: Ornament) {
  const decay = 1 - progress;
  const modulation =
    variant === 'bloom'
      ? 0.35 * Math.cos(6 * angle + progress * 0.5)
      : variant === 'orbit'
        ? 0.18 * Math.sin(2 * angle - 0.5 + progress * 0.3)
        : variant === 'seal'
          ? 0.22 * Math.cos(8 * angle)
          : 0.15 * Math.sin(3 * angle + progress * 0.8);
  return Math.max(0.5, radius * progress * (1 + modulation * decay));
}

export function ornamentPath(
  x: number,
  y: number,
  radius: number,
  progress: number,
  variant: Ornament,
  inset = 0,
) {
  const ratio = variant === 'orbit' ? 1.28 : variant === 'seal' ? 0.86 : 1;
  return closedCurve(
    angles.map((angle) => {
      const r = Math.max(0.1, waveRadius(radius, progress, angle, variant) - inset);
      const power = variant === 'orbit' ? 0.55 : variant === 'seal' ? 0.44 : 1;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      return {
        x: x + Math.sign(c) * Math.abs(c) ** power * r * ratio,
        y: y + Math.sign(s) * Math.abs(s) ** power * r,
      };
    }),
  );
}

/** A small filled leaf, aligned to its stem. No texture or shadow is required. */
export function leafPath(x: number, y: number, length: number, width: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const p = (a: number, b: number) => `${n(x + a * c - b * s)},${n(y + a * s + b * c)}`;
  return `M${p(0, 0)}Q${p(length * 0.35, -width)} ${p(length, 0)}Q${p(length * 0.35, width)} ${p(0, 0)}Z`;
}

/** A bowed fabric edge has an intermediate pose, rather than a straight wipe. */
export function drapePath(width: number, height: number, progress: number, reverse = false) {
  const edge = progress * (width + 4),
    bow = Math.sin(progress * Math.PI) * width * 0.2;
  const x = (value: number) => n(reverse ? width - value : value);
  const origin = reverse ? width : 0;
  return `M${origin},0H${x(edge)}C${x(edge + bow)},${n(height * 0.18)} ${x(edge - bow)},${n(height * 0.38)} ${x(edge)},${n(height * 0.55)}S${x(edge + bow)},${n(height * 0.85)} ${x(edge)},${height}H${origin}Z`;
}

/** An arched invitation window resolves into the photograph's full rectangle. */
export function windowPath(width: number, height: number, progress: number) {
  const l = (width * (1 - progress)) / 2,
    r = width - l;
  const t = (height * (1 - progress)) / 2,
    b = height - t;
  const arch = Math.sin(progress * Math.PI) * height * 0.32;
  return `M${n(l)},${n(b)}V${n(t + arch)}C${n(l)},${n(t)} ${n(r)},${n(t)} ${n(r)},${n(t + arch)}V${n(b)}Z`;
}
