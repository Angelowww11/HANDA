import { catalog, hasChairs, hasFabric, itemById, isDiningTable } from './catalog';
import { layoutIssues, findSpace } from './geometry';
import { stockShortages } from './inventory';
import { seatCount, quoteLines, totalLines } from './engine';
import { packageTemplate } from './packages';
import { suggestedFinish } from './requests';
import type { EventRecord, Placement } from './types';

export const preferences = ['Central aisle', 'Banquet rows', 'Round tables'] as const;
export type Arrangement = (typeof preferences)[number];
const themes: Record<string, RegExp> = {
  arch: /\b(arches?|arch|floral|flowers?|bulaklak)\b/i,
  cake: /\b(cake|desserts?)\b/i,
  buffet: /\b(buffet|service table)\b/i,
  stage: /\b(stage|entablado)\b/i,
  lectern: /\b(podium|lectern|speeches)\b/i,
  drape: /\b(curtains?|drapes?|kurtina)\b/i,
  screen: /\b(screen|fabric backdrop)\b/i,
};
export function catalogTopics(text: string) {
  return Object.keys(themes).filter((id) => themes[id].test(text));
}
export function proposedArrangement(event: EventRecord): Arrangement {
  const text = [event.designRequest, event.referenceTags, event.venueUse].join(' ');
  return /banquet table|long table|rows/i.test(text)
    ? 'Banquet rows'
    : /round table/i.test(text)
      ? 'Round tables'
      : 'Central aisle';
}
// A proposal contains only measured catalogue items. Customer text cannot supply a price or footprint.
export function composeLayout(
  event: EventRecord,
  arrangement = proposedArrangement(event),
  prompt = '',
  packageOnly = false,
  extraIds: string[] = [],
) {
  const { width: w, height: h, guests, budget, palette = [] } = event;
  const pkg = packageTemplate(event.packageName);
  const text = [
    event.designRequest === pkg.request ? '' : event.designRequest,
    event.referenceTags,
    event.venueUse,
    event.referenceNotes,
    prompt,
  ].join(' ');
  const themes = packageOnly ? [] : catalogTopics(text);
  const decor = [...new Set([...pkg.items, ...themes, ...extraIds])].filter((id) =>
    catalog.some((i) => i.id === id && i.seats === 0),
  );
  if (!packageOnly && !decor.length && event.packageName !== 'Venue styling') {
    if (event.type === 'Wedding') decor.push('arch');
    if (event.type === 'Debut' || event.type === 'Birthday') decor.push('cake');
    if (event.type === 'Corporate') decor.push('lectern');
  }
  const table = arrangement === 'Banquet rows' ? 'long-set' : 'round-set';
  const seats = packageOnly && pkg.name === 'Venue styling' ? 0 : guests;
  const places = itemById(table).seats;
  const tables = Math.ceil(seats / places);
  const reason: string[] = [];
  const plan: Placement[] = [];
  const wanted = suggestedFinish(prompt);
  const finish = wanted || (!palette.length ? suggestedFinish(event.motif) : undefined);
  const cost = () => totalLines(quoteLines(plan));
  const result = () => ({
    plan,
    reason,
    price: plan.length ? cost() : 0,
    seats: seatCount(plan),
    items: [...new Set(plan.map((p) => p.itemId))],
  });
  if (!(
    w > 0 &&
    h > 0 &&
    w <= 100 &&
    h <= 100 &&
    guests > 0 &&
    Number.isInteger(guests) &&
    guests <= 320
  )) {
    reason.push('Check the room dimensions and guest count. The sample catalog has 320 chairs.');
    return result();
  }
  const reserve = tables * itemById(table).price;
  if (reserve + cost() > budget) {
    reason.push('Venue, setup and seating exceed your budget. Revise the budget or guest count.');
    return result();
  }
  const centre = w / 2;
  const targets: Record<string, number[][]> = {
    arch: [[centre, 0.78]],
    stage: [
      [centre, 2.7],
      [centre, 1.2],
    ],
    screen: [
      [centre, 0.48],
      [centre + 3.6, 0.55],
    ],
    cake: [
      [centre - 3, 1.6],
      [centre + 3, 1.6],
    ],
    drape: [
      [centre - 3.65, 0.45],
      [centre + 3.65, 0.45],
    ],
    lectern: [[centre + 2.65, 2.5]],
    buffet: [[1.5, 0.6]],
  };
  if (pkg.name === 'Signature' || pkg.name === 'Venue styling') decor.push('drape');
  const fabric =
    palette[0] ??
    (pkg.name === 'Signature' ? '#d7b1a6' : pkg.name === 'Venue styling' ? '#a4b69d' : '#f3e9d8');
  function place(itemId: string, locations: number[][], chairCount?: number) {
    const p: Placement = {
      itemId,
      id: crypto.randomUUID(),
      rotation: 0,
      x: 0,
      y: 0,
      ...(hasFabric(itemId) ? (finish ? { finish } : { customColor: fabric }) : {}),
      ...(hasChairs(itemId)
        ? { chairColor: palette[2] ?? '#bd9856', cushionColor: palette[1] ?? '#faf2df' }
        : {}),
      ...(isDiningTable(itemId)
        ? { chairCount, tableNumber: plan.filter((p) => isDiningTable(p.itemId)).length + 1 }
        : {}),
    };
    const pos = locations.find(
      ([x, y]) => !layoutIssues([...plan, { ...p, x, y }], w, h, event.zones).length,
    );
    if (pos) {
      p.x = pos[0];
      p.y = pos[1];
    } else {
      const fallback = findSpace(plan, itemId, w, h, event.zones);
      if (!fallback) return false;
      p.x = fallback.x;
      p.y = fallback.y;
    }
    if (stockShortages([...plan, p]).length) return false;
    plan.push(p);
    return true;
  }
  for (const id of decor) {
    const name = itemById(id).name;
    if (cost() + itemById(id).price + reserve > budget)
      reason.push(name + ' exceeds the remaining budget.');
    else if (!place(id, targets[id] ?? [])) reason.push(name + ' needs more space or stock.');
  }
  const gap = table === 'long-set' ? 2.18 : 3.12;
  const columns = Math.max(1, Math.floor(w / 3.13));
  const across = arrangement === 'Central aisle' ? Math.max(2, columns - (columns % 2)) : columns;
  const points: number[][] = [];
  const rows = Math.ceil(tables / across);
  const front = plan.some((p) => p.itemId === 'stage') ? 5.4 : plan.length ? 3.65 : 1.8;
  const y0 = Math.max(front, (h - (rows - 1) * gap) / 2);
  for (let row = 0; row < rows; row++) {
    const n = Math.min(across, tables - row * across);
    for (let i = 0; i < n; i++) {
      const dx = i - (n - 1) / 2;
      const offset = arrangement === 'Central aisle' && n % 2 === 0 ? Math.sign(dx) * 0.72 : 0;
      points.push([centre + dx * 3.14 + offset, y0 + row * gap]);
    }
  }
  for (let i = 0; i < tables; i++) {
    const count = Math.floor(seats / tables) + (i < seats % tables ? 1 : 0);
    if (!place(table, [points[i]], count)) {
      reason.push('The room or stock cannot fit all requested seats. Try another arrangement.');
      break;
    }
  }
  return result();
}
