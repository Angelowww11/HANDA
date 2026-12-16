export type RevealProfile = 'curtains' | 'canopy' | 'folio' | 'lens';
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

/** A fluid edge opens around the pressed point without moving live text. */
export function curtainPath(
  x: number,
  y: number,
  width: number,
  height: number,
  progress: number,
  profile: RevealProfile,
) {
  const horizontal = (Math.max(x, width - x) + 48) * 1.5;
  const vertical = (Math.max(y, height - y) + 48) * 1.5;
  const power = profile === 'lens' ? 1 : profile === 'folio' ? 0.9 : 0.82;
  return closedCurve(
    angles.map((angle) => {
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const horizontalPace =
        profile === 'curtains'
          ? 1.12
          : profile === 'canopy'
            ? 0.78
            : profile === 'folio'
              ? c < 0
                ? 1.25
                : 0.85
              : 0.75;
      const verticalPace = profile === 'curtains' ? 0.78 : profile === 'canopy' ? 1.12 : 0.9;
      const phase =
        profile === 'canopy' ? 1.2 : profile === 'folio' ? 2.1 : profile === 'lens' ? 3.2 : 0;
      const wave =
        1 +
        (1 - progress) *
          (0.14 * Math.sin(2 * angle + phase + progress * 0.65) +
            0.055 * Math.sin(3 * angle - 0.6));
      return {
        x:
          x +
          Math.sign(c) *
            Math.abs(c) ** power *
            (0.5 + horizontal * progress ** horizontalPace) *
            wave,
        y:
          y +
          Math.sign(s) * Math.abs(s) ** power * (0.5 + vertical * progress ** verticalPace) * wave,
      };
    }),
  );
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
