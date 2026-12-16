import { isDiningTable, itemById, nextTableNumber } from './catalog.js';
import type { Placement, RoomZone } from './types.js';

export const normalizeAngle = (degrees: number) => ((degrees % 360) + 360) % 360;
export const snapValue = (value: number, step: number) =>
  Number((step ? Math.round(value / step) * step : value).toFixed(3));
const originalSizes: Record<string, [number, number]> = {
  'round-set': [2.4, 2.4],
  'long-set': [3.2, 1.8],
  chair: [0.5, 0.6],
  arch: [4, 1.2],
  cake: [1, 1],
  buffet: [3, 1],
};
export function modelSize(p: Placement) {
  const i = itemById(p.itemId),
    old = p.legacyFootprint ? originalSizes[p.itemId] : null;
  return { width: old?.[0] ?? i.width, height: old?.[1] ?? i.height };
}
type Body = { x: number; y: number; w: number; h: number; c: number; s: number; circle: boolean };
const epsilon = 1e-7;
function body(p: Placement): Body {
  const { width, height } = modelSize(p),
    r = (p.rotation * Math.PI) / 180;
  return {
    x: p.x,
    y: p.y,
    w: width / 2,
    h: height / 2,
    c: Math.cos(r),
    s: Math.sin(r),
    circle: itemById(p.itemId).shape === 'circle',
  };
}
function zoneBody(z: RoomZone): Body {
  return {
    x: z.x + z.width / 2,
    y: z.y + z.height / 2,
    w: z.width / 2,
    h: z.height / 2,
    c: 1,
    s: 0,
    circle: false,
  };
}
function radius(b: Body, x: number, y: number) {
  return b.circle ? b.w : Math.abs(x * b.c + y * b.s) * b.w + Math.abs(y * b.c - x * b.s) * b.h;
}
export function footprint(p: Placement) {
  const b = body(p);
  return { width: 2 * radius(b, 1, 0), height: 2 * radius(b, 0, 1) };
}
function touches(a: Body, b: Body): boolean {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  if (a.circle && b.circle) return Math.hypot(dx, dy) < a.w + b.w - epsilon;
  if (a.circle || b.circle) {
    const circle = a.circle ? a : b,
      box = a.circle ? b : a,
      x = circle.x - box.x,
      y = circle.y - box.y;
    return (
      Math.hypot(
        Math.max(0, Math.abs(x * box.c + y * box.s) - box.w),
        Math.max(0, Math.abs(y * box.c - x * box.s) - box.h),
      ) <
      circle.w - epsilon
    );
  }
  return [
    [a.c, a.s],
    [-a.s, a.c],
    [b.c, b.s],
    [-b.s, b.c],
  ].every(([x, y]) => Math.abs(dx * x + dy * y) < radius(a, x, y) + radius(b, x, y) - epsilon);
}
export function roomZones(width: number, height: number, zones: RoomZone[] = []): RoomZone[] {
  return [
    {
      id: 'entrance',
      name: 'entrance approach',
      x: width / 2 - 0.8,
      y: height - 1.6,
      width: 1.6,
      height: 1.6,
    },
    ...zones,
  ];
}
function locationIssue(
  b: Body,
  width: number,
  height: number,
  zones: { name: string; area: Body }[],
) {
  const rw = radius(b, 1, 0),
    rh = radius(b, 0, 1);
  if (
    b.x - rw < -epsilon ||
    b.y - rh < -epsilon ||
    b.x + rw > width + epsilon ||
    b.y + rh > height + epsilon
  )
    return 'is outside the venue';
  const zone = zones.find((z) => touches(b, z.area));
  return zone ? 'blocks the ' + zone.name : '';
}
export function layoutIssues(
  placements: Placement[],
  width: number,
  height: number,
  zones: RoomZone[] = [],
): string[] {
  const obstacles = roomZones(width, height, zones).map((z) => ({
    name: z.name,
    area: zoneBody(z),
  }));
  const shapes = placements.map(body),
    issues = new Set<string>();
  const numbers = new Set<number>();
  for (const placement of placements) {
    if (
      placement.chairCount !== undefined &&
      (!isDiningTable(placement.itemId) ||
        !Number.isInteger(placement.chairCount) ||
        placement.chairCount < 0 ||
        placement.chairCount > itemById(placement.itemId).seats)
    )
      issues.add('Choose a whole-number chair count within the table capacity.');
    if (placement.tableNumber !== undefined) {
      if (
        !isDiningTable(placement.itemId) ||
        !Number.isInteger(placement.tableNumber) ||
        placement.tableNumber < 1 ||
        placement.tableNumber > 9999
      )
        issues.add('Choose a table number from 1 to 9999.');
      else if (numbers.has(placement.tableNumber))
        issues.add('Each table needs a different table number.');
      numbers.add(placement.tableNumber);
    }
  }
  shapes.forEach((b, i) => {
    const name = itemById(placements[i].itemId).name,
      issue = locationIssue(b, width, height, obstacles);
    if (issue) issues.add(name + ' ' + issue + '.');
    for (let j = 0; j < i; j++)
      if (touches(b, shapes[j]))
        issues.add(name + ' overlaps ' + itemById(placements[j].itemId).name + '.');
  });
  return [...issues];
}
export function findSpace(
  placements: Placement[],
  itemId: string,
  width: number,
  height: number,
  zones: RoomZone[] = [],
  rotation = 0,
): Placement | null {
  const occupied = placements.map(body),
    obstacles = roomZones(width, height, zones).map((z) => ({ name: z.name, area: zoneBody(z) }));
  const p: Placement = {
      id: crypto.randomUUID(),
      itemId,
      rotation,
      x: 0,
      y: 0,
      ...(isDiningTable(itemId) ? { tableNumber: nextTableNumber(placements) } : {}),
    },
    candidate = body(p);
  const seating = itemById(itemId).seats > 1;
  // Leave a working gap if possible. The exact fit pass still accepts a valid compact arrangement.
  for (const gap of [seating ? 0.65 : 0.18, 0]) {
    const expanded = occupied.map((b) => ({ ...b, w: b.w + gap, h: b.h + gap }));
    for (let y = 0.25; y < height; y += 0.25)
      for (let x = 0.25; x < width; x += 0.25) {
        candidate.x = x;
        candidate.y = y;
        if (
          !locationIssue(candidate, width, height, obstacles) &&
          !expanded.some((b) => touches(b, candidate))
        )
          return { ...p, x, y };
      }
  }
  return null;
}
