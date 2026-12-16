import {
  banquetTop,
  chairGap,
  chairSize,
  finishes,
  itemById,
  placementSeats,
  roundTop,
} from '../domain/catalog';
import { modelSize } from '../domain/geometry';
import type { Placement } from '../domain/types';

// Draw in metres. The canvas and the catalog use the same model and physical units.
type Brush = CanvasRenderingContext2D;
const ink = '#615b47',
  metal = '#9b7939',
  light = '#fcfaf4';
function box(
  g: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  edge = ink,
  r = 0.012,
) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = edge;
  g.lineWidth = 0.013;
  g.stroke();
}
function disc(g: Brush, x: number, y: number, r: number, color: string, edge = ink) {
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = edge;
  g.lineWidth = 0.012;
  g.stroke();
}
function line(g: Brush, points: number[], color = ink, thick = 0.013) {
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let j = 2; j < points.length; j += 2) g.lineTo(points[j], points[j + 1]);
  g.strokeStyle = color;
  g.lineWidth = thick;
  g.stroke();
}
function chair(g: Brush, frame = '#bd9856', cushion = '#f4e9ce') {
  const w = chairSize.width,
    h = chairSize.depth;
  const edge = frame === '#bd9856' ? metal : '#596052';
  box(g, -w / 2, -h / 2, w, h, frame, edge, 0.045);
  box(g, -w * 0.41, -h * 0.4, w * 0.82, h * 0.69, cushion, edge, 0.045);
  for (const x of [-0.14, -0.07, 0, 0.07, 0.14]) line(g, [x, h * 0.29, x, h * 0.45], edge, 0.018);
  line(g, [-w * 0.47, h * 0.44, 0, h * 0.48, w * 0.47, h * 0.44], edge, 0.035);
}
function setting(g: Brush) {
  disc(g, 0, 0, 0.127, '#e2d0a9', '#aa946c');
  disc(g, 0, 0, 0.108, light, '#aeaa96');
  disc(g, 0, 0, 0.077, '#faf7ec', '#d9d0b8');
  box(g, -0.038, -0.062, 0.076, 0.125, '#cbccb0', '#abab90', 0.006);
  line(g, [-0.158, -0.087, -0.158, 0.09], ink, 0.012);
  line(g, [0.155, -0.075, 0.155, 0.091], ink, 0.015);
  disc(g, 0.119, -0.129, 0.038, '#f4f5eb', '#a8b0a6');
}
function flowers(g: Brush, x: number, y: number, size = 1) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.8976;
    disc(
      g,
      Math.cos(a) * 0.11,
      Math.sin(a) * 0.09,
      0.077,
      i % 2 ? '#8d9d78' : '#a9b998',
      '#81906e',
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    disc(
      g,
      Math.cos(a) * 0.069,
      Math.sin(a) * 0.056,
      0.056,
      i % 2 ? '#f4e7d5' : '#eed8ca',
      '#b5a68a',
    );
  }
  disc(g, 0, 0, 0.047, '#e4c785', '#b9a774');
  g.restore();
}
function at(g: Brush, x: number, y: number, angle: number, fn: (g: Brush) => void) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  fn(g);
  g.restore();
}
export type ChairPose = { x: number; y: number; angle: number; opacity: number };
export function diningChairPoses(p: Placement): ChairPose[] {
  const seats = placementSeats(p);
  if (p.itemId === 'round-set') {
    const radius = roundTop / 2 + chairGap + chairSize.depth / 2;
    return Array.from({ length: seats }, (_, i) => {
      const angle = i * 2 * Math.PI / seats;
      return { x: -Math.sin(angle) * radius, y: Math.cos(angle) * radius, angle, opacity: 1 };
    });
  }
  if (p.itemId !== 'long-set') return [];
  return Array.from({ length: seats }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const count = side === -1 ? Math.ceil(seats / 2) : Math.floor(seats / 2);
    return {
      x: ((Math.floor(i / 2) + 0.5) / count - 0.5) * banquetTop.width,
      y: side * (banquetTop.depth / 2 + chairGap + chairSize.depth / 2),
      angle: side === 1 ? 0 : Math.PI,
      opacity: 1,
    };
  });
}
export function blendChairs(from: ChairPose[], to: ChairPose[], progress: number): ChairPose[] {
  return Array.from({ length: Math.max(from.length, to.length) }, (_, i) => {
    const a = from[i] ?? { ...to[i], y: to[i].y - 0.16, opacity: 0 };
    const b = to[i] ?? { ...from[i], opacity: 0 };
    const angle = Math.atan2(Math.sin(b.angle - a.angle), Math.cos(b.angle - a.angle));
    return { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress,
      angle: a.angle + angle * progress, opacity: a.opacity + (b.opacity - a.opacity) * progress };
  });
}
export function paintFurniture(g: Brush, p: Placement, drawLabel = true, chairFrame = diningChairPoses(p)) {
  const item = itemById(p.itemId),
    size = modelSize(p),
    linen = p.customColor ?? finishes[p.finish ?? 'Ivory'];
  const drawChair = (context: Brush) => chair(context, p.chairColor, p.cushionColor);
  g.save();
  g.scale(size.width / item.width, size.height / item.height);
  const w = item.width,
    h = item.height;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const pose of chairFrame) {
    g.save();
    g.globalAlpha *= pose.opacity;
    at(g, pose.x, pose.y, pose.angle, drawChair);
    g.restore();
  }
  switch (p.itemId) {
    case 'round-set': {
      const radius = roundTop / 2;
      const seats = placementSeats(p);
      disc(g, 0, 0, radius, linen);
      disc(g, 0, 0, radius - 0.052, linen, '#cabfa6');
      for (let i = 0; i < seats; i++) {
        const a = (i * 2 * Math.PI) / seats;
        at(g, -Math.sin(a) * (radius - 0.18), Math.cos(a) * (radius - 0.18), a, setting);
      }
      flowers(g, 0, 0, 1.4);
      break;
    }
    case 'long-set': {
      const tw = banquetTop.width,
        th = banquetTop.depth;
      const seats = placementSeats(p);
      box(g, -tw / 2, -th / 2, tw, th, linen);
      box(g, -tw / 2 + 0.04, -0.078, tw - 0.08, 0.156, '#c4c3a3', '#b2b494');
      for (let i = 0; i < seats; i++) {
        const side = i % 2 ? 1 : -1;
        const count = side === -1 ? Math.ceil(seats / 2) : Math.floor(seats / 2);
        const x = ((Math.floor(i / 2) + 0.5) / count - 0.5) * tw;
        at(g, x, side * (th / 2 - 0.15), side === 1 ? 0 : Math.PI, setting);
      }
      flowers(g, 0, 0, 0.68);
      break;
    }
    case 'chair':
      drawChair(g);
      break;
    case 'arch':
      box(g, -w / 2 + 0.03, -h * 0.28, 0.29, h * 0.56, '#a69e87');
      box(g, w / 2 - 0.32, -h * 0.28, 0.29, h * 0.56, '#a69e87');
      box(g, -w / 2, -0.07, w, 0.14, '#b4a57e');
      for (let i = 0; i < 13; i++)
        flowers(g, -w * 0.46 + (i * w * 0.92) / 12, 0.075 * Math.sin(i), 1.04);
      break;
    case 'drape':
    case 'screen':
      for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) box(g, x - 0.11, -h / 2, 0.22, h, '#a7997f');
      box(g, -w / 2, -h * 0.22, w, h * 0.42, linen);
      for (let i = 0; i < Math.round(w / 0.13); i++) {
        const x = -w / 2 + i * 0.13;
        line(g, [x, -h * 0.2, x + 0.045, h * 0.18, x + 0.1, -h * 0.17], '#a4957e', 0.014);
      }
      break;
    case 'stage':
      box(g, -w / 2, -h / 2, w, h, '#c6ad89');
      for (let i = 1; i < 16; i++)
        line(g, [-w / 2 + (i * w) / 16, -h / 2, -w / 2 + (i * w) / 16, h / 2], '#aa906f', 0.014);
      line(g, [0, -h / 2, 0, h / 2], ink, 0.026);
      line(g, [-w / 2, 0, w / 2, 0], ink, 0.026);
      for (const x of [-w / 2 + 0.1, w / 2 - 0.1])
        for (const y of [-h / 2 + 0.1, h / 2 - 0.1]) disc(g, x, y, 0.035, '#8b775c');
      break;
    case 'cake':
      disc(g, 0, 0, w / 2, linen);
      disc(g, 0, 0, w * 0.31, '#ceb58f');
      disc(g, 0, 0, w * 0.26, '#f1e4ce');
      flowers(g, 0.095, -0.048, 0.42);
      break;
    case 'buffet':
      box(g, -w / 2, -h / 2, w, h, linen);
      for (const x of [-0.68, 0, 0.68]) {
        box(g, x - 0.238, -0.2, 0.476, 0.4, '#c0c7bc');
        box(g, x - 0.2, -0.158, 0.4, 0.316, '#e3e5da');
        line(g, [x - 0.08, 0, x + 0.08, 0], '#97866a', 0.032);
      }
      break;
    default:
      box(g, -w / 2, -h / 2, w, h, '#b39471');
      box(g, -w * 0.43, -h * 0.35, w * 0.86, h * 0.61, '#d6bb92');
      box(g, -0.12, -0.09, 0.24, 0.18, light);
      break;
  }
  if (drawLabel && p.tableNumber !== undefined) {
    box(g, -0.34, -0.19, 0.68, 0.38, '#fcfaf4', '#737c68', 0.045);
    g.fillStyle = '#344537';
    g.font = '600 0.25px Georgia';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(p.tableNumber), 0, 0.015);
  }
  g.restore();
}
