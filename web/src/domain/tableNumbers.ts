import { isDiningTable, withTableNumbers } from './catalog';
import type { Placement } from './types';

export function swapTableNumbers(placements: Placement[], id: string, number: number) {
  const numbered = withTableNumbers(placements);
  const source = numbered.find((p) => p.id === id && isDiningTable(p.itemId));
  const other = numbered.find((p) => p.id !== id && p.tableNumber === number);
  if (!source || !other || source.locked || other.locked) return placements;
  return numbered.map((p) =>
    p.id === id
      ? { ...p, tableNumber: number }
      : p.id === other.id
        ? { ...p, tableNumber: source.tableNumber }
        : p,
  );
}
export function renumberTables(placements: Placement[]) {
  const tables = placements
    .filter((p) => isDiningTable(p.itemId) && !p.locked)
    .sort((a, b) => a.x - b.x || a.y - b.y || a.id.localeCompare(b.id));
  const used = new Set(placements.filter((p) => p.locked).map((p) => p.tableNumber));
  let next = 1;
  const numbers = new Map(
    tables.map((p) => {
      while (used.has(next)) next++;
      return [p.id, next++];
    }),
  );
  return placements.map((p) => (numbers.has(p.id) ? { ...p, tableNumber: numbers.get(p.id) } : p));
}
