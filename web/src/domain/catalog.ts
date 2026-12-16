import type { CatalogItem, Placement } from './types.js';
import { tableLimits } from './tableLimits.js';

export const inch = 0.0254;
export const chairSize = { width: 15.5 * inch, depth: 15.75 * inch };
export const roundTop = 72 * inch;
export const banquetTop = { width: 96 * inch, depth: 30 * inch };
export const chairGap = 0.04;
const roundRadius = Math.hypot(roundTop / 2 + chairGap + chairSize.depth, chairSize.width / 2);
export const finishes = {
  Ivory: '#f3e9d8',
  Sage: '#a4b69d',
  Blush: '#d7b1a6',
  Champagne: '#d2ba8a',
  Terracotta: '#b8755b',
  'Dusty Rose': '#c88791',
  'Dusty Blue': '#8298ad',
  Forest: '#557362',
  Bordeaux: '#844e5d',
  Midnight: '#47566e',
} as const;
export type Finish = keyof typeof finishes;
export const chairPresets = [
  { name: 'Gold', frame: '#bd9856', cushion: '#f4e9ce' },
  { name: 'Ivory', frame: '#e9e5d9', cushion: '#f7f3e9' },
  { name: 'Black', frame: '#343936', cushion: '#e3e1d7' },
  { name: 'Walnut', frame: '#73543d', cushion: '#e6d4b6' },
] as const;
export const hasChairs = (id: string) => ['round-set', 'long-set', 'chair'].includes(id);
export const isDiningTable = (id: string) => ['round-set', 'long-set'].includes(id);
export function placementSeats(p: Pick<Placement, 'itemId' | 'chairCount'>) {
  const maximum = catalog.find((item) => item.id === p.itemId)?.seats ?? 0;
  return isDiningTable(p.itemId) && p.chairCount !== undefined
    ? Math.max(0, Math.min(maximum, Number.isFinite(p.chairCount) ? Math.floor(p.chairCount) : 0))
    : maximum;
}
/** Give legacy tables stable display numbers without altering their saved snapshots. */
export function withTableNumbers(placements: Placement[]): Placement[] {
  const used = new Set(
    placements
      .filter((p) => isDiningTable(p.itemId) && p.tableNumber !== undefined)
      .map((p) => p.tableNumber!),
  );
  let next = 1;
  return placements.map((p) => {
    if (!isDiningTable(p.itemId) || p.tableNumber !== undefined) return p;
    while (used.has(next)) next++;
    used.add(next);
    return { ...p, tableNumber: next++ };
  });
}
export function nextTableNumber(placements: Placement[]) {
  const used = new Set(withTableNumbers(placements).map((p) => p.tableNumber));
  let next = 1;
  while (used.has(next)) next++;
  return next;
}
export function chairDescription(p: Pick<Placement, 'chairColor' | 'cushionColor'>) {
  const preset = chairPresets.find((c) => c.frame === (p.chairColor ?? chairPresets[0].frame));
  const name = preset?.name ?? `Custom ${p.chairColor}`;
  const cushion =
    p.cushionColor && p.cushionColor !== chairPresets[0].cushion
      ? ` · cushion ${p.cushionColor}`
      : '';
  return `${name} Chiavari chair${cushion}`;
}
export const sources = {
  round: {
    name: 'Lifetime · 72-inch round table',
    url: 'https://www.lifetime.com/image/getfile?name=72-inch-Round-Table.pdf',
  },
  long: {
    name: 'Lifetime · 8-foot banquet table',
    url: 'https://www.lifetime.com/library/pdf/8-foot_folding_table.pdf',
  },
  chair: {
    name: 'Chivari · gold resin chair',
    url: 'https://chivari.com/products/classic-gold-resin-steel-skeleton-chiavari-chair',
  },
  linen: {
    name: 'Premier Table Linens · sizing guide',
    url: 'https://magento.premiertablelinens.com/default/table-linen-sizing-guide',
  },
  curtain: {
    name: 'Drape Kings · fabric fullness',
    url: 'https://www.drapekings.com/pages/what-is-pipe-and-drape',
  },
};
type Product = CatalogItem & { tags: string[]; specs: string; refs: (keyof typeof sources)[] };
export const catalog: Product[] = [
  {
    id: 'round-set',
    name: 'Round dining set',
    category: 'Dining',
    price: 1800,
    cost: 850,
    width: 2 * roundRadius,
    height: 2 * roundRadius,
    seats: tableLimits['round-set'].maximum,
    shape: 'circle',
    color: '#e1ceb1',
    description:
      'One round table and one full-length linen. Start with eight chairs; adjust up to ten. Choose the chair colors below.',
    specs: '1.83 m tabletop · 3.35 m round linen',
    tags: [
      'round',
      'dining',
      'wedding',
      'seats',
      'chairs',
      'linen',
      'tablecloth',
      'fabric',
      'ivory',
      'reception',
    ],
    refs: ['round', 'chair', 'linen'],
  },
  {
    id: 'long-set',
    name: 'Banquet dining set',
    category: 'Dining',
    price: 1600,
    cost: 750,
    width: banquetTop.width,
    height: banquetTop.depth + 2 * (chairGap + chairSize.depth),
    seats: tableLimits['long-set'].maximum,
    shape: 'rect',
    color: '#d2d5be',
    description: 'One long table and one full-length linen. Start with six chairs; adjust up to eight.',
    specs: '2.44 × 0.76 m tabletop · 2.29 × 3.96 m linen',
    tags: [
      'long',
      'banquet',
      'rectangular',
      'family',
      'dining',
      'tablecloth',
      'fabric',
      'seats',
      'chairs',
    ],
    refs: ['long', 'chair', 'linen'],
  },
  {
    id: 'chair',
    name: 'Chiavari chair',
    category: 'Dining',
    price: 120,
    cost: 55,
    width: chairSize.width,
    height: chairSize.depth,
    seats: 1,
    shape: 'rect',
    color: '#bfa260',
    description:
      'One additional Chiavari chair with your choice of frame and cushion colors. Dining sets already include their chairs.',
    specs: '0.394 × 0.400 m · 0.914 m tall',
    tags: ['chiavari', 'additional', 'chair', 'gold', 'ceremony', 'seat'],
    refs: ['chair'],
  },
  {
    id: 'arch',
    name: 'Floral backdrop',
    category: 'Backdrops',
    price: 8500,
    cost: 4100,
    width: 4,
    height: 1.2,
    seats: 0,
    shape: 'rect',
    color: '#aabb9e',
    description: 'A freestanding floral frame with two weighted bases and ivory flower clusters.',
    specs: '4.00 × 1.20 m base · sample frame',
    tags: ['floral', 'backdrop', 'flowers', 'arch', 'garden', 'ceremony', 'ivory'],
    refs: [],
  },
  {
    id: 'cake',
    name: 'Cake display table',
    category: 'Displays',
    price: 1200,
    cost: 500,
    width: 1,
    height: 1,
    seats: 0,
    shape: 'circle',
    color: '#d6b6af',
    description: 'A circular display table with a linen cover. Supply the cake separately.',
    specs: '1.00 m diameter · sample size',
    tags: ['cake', 'dessert', 'display', 'round', 'birthday', 'debut'],
    refs: [],
  },
  {
    id: 'buffet',
    name: 'Service table',
    category: 'Displays',
    price: 2000,
    cost: 900,
    width: banquetTop.width,
    height: banquetTop.depth,
    seats: 0,
    shape: 'rect',
    color: '#c0cbd0',
    description:
      'A linen-covered service table. Catering and serving equipment require a separate review.',
    specs: '2.44 × 0.76 m tabletop',
    tags: ['service', 'buffet', 'food', 'registration', 'catering'],
    refs: ['long'],
  },
  {
    id: 'drape',
    name: 'Gathered curtain',
    category: 'Textiles',
    price: 2200,
    cost: 950,
    width: 3,
    height: 0.55,
    seats: 0,
    shape: 'rect',
    color: '#c9baa5',
    description:
      'One 3 m drape bay with two uprights, two bases and 6 m of flat fabric at double fullness.',
    specs: '3.00 × 0.55 m base · 2.40 m drop',
    tags: ['fabric', 'curtain', 'drape', 'backdrop', 'pipe', 'chiffon', 'soft', 'textile', 'ivory'],
    refs: ['curtain'],
  },
  {
    id: 'screen',
    name: 'Fabric backdrop',
    category: 'Textiles',
    price: 2600,
    cost: 1150,
    width: 2.4,
    height: 0.6,
    seats: 0,
    shape: 'rect',
    color: '#ceb2a5',
    description: 'A 2.4 m fabric panel with a fitted cover and two weighted feet.',
    specs: '2.40 × 0.60 m base · 2.20 m tall',
    tags: ['fabric', 'backdrop', 'panel', 'stretch', 'blush', 'curtain', 'photo'],
    refs: [],
  },
  {
    id: 'stage',
    name: 'Modular stage',
    category: 'Stage',
    price: 4800,
    cost: 2500,
    width: 4,
    height: 2,
    seats: 0,
    shape: 'rect',
    color: '#c0a17e',
    description:
      'Four 2 × 1 m deck modules form one 4 × 2 m platform. The owner reviews access and installation.',
    specs: '4.00 × 2.00 m · 4 deck modules',
    tags: ['stage', 'platform', 'deck', 'band', 'performance', 'program', 'modular'],
    refs: [],
  },
  {
    id: 'lectern',
    name: 'Program lectern',
    category: 'Stage',
    price: 650,
    cost: 290,
    width: 0.65,
    height: 0.55,
    seats: 0,
    shape: 'rect',
    color: '#bca381',
    description: 'One freestanding lectern for speeches and the program host.',
    specs: '0.65 × 0.55 m · sample size',
    tags: ['lectern', 'podium', 'host', 'speeches', 'program', 'stage'],
    refs: [],
  },
];
export const itemById = (id: string) => catalog.find((i) => i.id === id)!;
export const VENUE_FEE = 15000;
export const SETUP_FEE = 4000;
export const hasFabric = (id: string) =>
  ['round-set', 'long-set', 'drape', 'screen', 'cake', 'buffet'].includes(id);
export function itemMaterials(p: Placement): [string, number][] {
  const finish = p.customColor ? `Custom ${p.customColor}` : (p.finish ?? 'Ivory');
  switch (p.itemId) {
    case 'round-set':
      return [
        ['72-inch round table', 1],
        [chairDescription(p), placementSeats(p)],
        [finish + ' round linen · 132 in', 1],
      ];
    case 'long-set':
      return [
        ['96 × 30 in banquet table', 1],
        [chairDescription(p), placementSeats(p)],
        [finish + ' linen · 90 × 156 in', 1],
      ];
    case 'chair':
      return [[chairDescription(p), 1]];
    case 'drape':
      return [
        ['3 m crossbar', 1],
        ['Drape upright with base', 2],
        [finish + ' curtain panel · 1.5 × 2.4 m', 4],
      ];
    case 'screen':
      return [
        ['Fabric panel frame', 1],
        ['Weighted screen foot', 2],
        [finish + ' fitted fabric cover', 1],
      ];
    case 'arch':
      return [
        ['Floral frame with weighted bases', 1],
        ['Ivory floral cluster', 4],
      ];
    case 'stage':
      return [['2 × 1 m stage deck kit', 4]];
    case 'buffet':
      return [
        ['96 × 30 in banquet table', 1],
        [finish + ' linen · 90 × 156 in', 1],
      ];
    case 'cake':
      return [
        ['1 m display table', 1],
        [finish + ' display cloth', 1],
      ];
    default:
      return [[itemById(p.itemId).name, 1]];
  }
}
export function materialList(placements: Placement[]) {
  const totals = new Map<string, number>();
  for (const p of placements)
    for (const [name, n] of itemMaterials(p)) totals.set(name, (totals.get(name) ?? 0) + n);
  return [...totals].filter(([, n]) => n > 0).sort(([a], [b]) => a.localeCompare(b));
}
export const materialGuides = [
  {
    id: 'LINEN-01',
    title: 'Table linen sizes',
    text: 'The 72-inch round table uses one 132-inch round linen. The 8-foot banquet table uses one 90 × 156 inch linen.',
    tags: ['linen', 'cloth', 'fabric', 'round', 'tablecloth'],
    items: ['round-set', 'long-set'],
  },
  {
    id: 'DRAPE-01',
    title: 'Curtain fullness',
    text: 'Each 3 m curtain bay uses four 1.5 m panels. The 6 m of fabric gives the 3 m span double fullness.',
    tags: ['curtain', 'fabric', 'drape', 'gathered', 'textile'],
    items: ['drape'],
  },
  {
    id: 'SET-01',
    title: 'Included chairs',
    text: 'Each round set includes ten gold chairs. Each banquet set includes eight. Add individual chairs only for extra seating.',
    tags: ['chair', 'chairs', 'seats', 'guest', 'budget'],
    items: ['round-set', 'long-set', 'chair'],
  },
];
