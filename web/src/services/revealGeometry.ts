const n = (value: number) => Math.round(value * 100) / 100;

/** An arched invitation window resolves into the photograph's full rectangle. */
export function windowPath(width: number, height: number, progress: number) {
  const l = (width * (1 - progress)) / 2,
    r = width - l;
  const t = (height * (1 - progress)) / 2,
    b = height - t;
  const arch = Math.sin(progress * Math.PI) * height * 0.32;
  return `M${n(l)},${n(b)}V${n(t + arch)}C${n(l)},${n(t)} ${n(r)},${n(t)} ${n(r)},${n(t + arch)}V${n(b)}Z`;
}
