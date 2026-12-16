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

/** A bowed fabric edge has an intermediate pose, rather than a straight wipe. */
export function drapePath(width: number, height: number, progress: number, reverse = false) {
  const edge = progress * (width + 4),
    bow = Math.sin(progress * Math.PI) * width * 0.2;
  const x = (value: number) => n(reverse ? width - value : value);
  const origin = reverse ? width : 0;
  return `M${origin},0H${x(edge)}C${x(edge + bow)},${n(height * 0.18)} ${x(edge - bow)},${n(height * 0.38)} ${x(edge)},${n(height * 0.55)}S${x(edge + bow)},${n(height * 0.85)} ${x(edge)},${height}H${origin}Z`;
}

