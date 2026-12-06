import { itemById, materialList } from './catalog';
import type { Placement } from './types';
export const demoStock: Record<string, number> = {
  'round-set': 48,
  'long-set': 40,
  chair: 240,
  arch: 4,
  cake: 6,
  buffet: 12,
  drape: 18,
  screen: 8,
  stage: 4,
  lectern: 4,
};
const sharedStock: Record<string, number> = {
  'Gold Chiavari chair': 320,
  '96 × 30 in banquet table': 40,
  '72-inch round table': 48,
  '2 × 1 m stage deck kit': 16,
};
export function stockShortages(placements: Placement[]) {
  const counts = new Map<string, number>();
  for (const p of placements) counts.set(p.itemId, (counts.get(p.itemId) ?? 0) + 1);
  const items = [...counts]
    .filter(([id, count]) => count > demoStock[id])
    .map(
      ([id, count]) =>
        itemById(id).name + ' (' + count + ' requested, ' + demoStock[id] + ' available)',
    );
  // Color preferences do not create additional physical chair inventory.
  const shared = materialList(
    placements.map((p) => ({ ...p, chairColor: undefined, cushionColor: undefined })),
  )
    .filter(([name, n]) => sharedStock[name] !== undefined && n > sharedStock[name])
    .map(
      ([name, n]) =>
        (name === 'Gold Chiavari chair' ? 'Chiavari chairs (all colors)' : name) +
        ' (' +
        n +
        ' needed, ' +
        sharedStock[name] +
        ' available)',
    );
  return [...items, ...shared];
}
