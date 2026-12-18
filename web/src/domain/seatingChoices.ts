import { isDiningTable, itemById, placementSeats } from './catalog';
import { seatCount } from './engine';
import { footprint, layoutIssues } from './geometry';
import { stockShortages } from './inventory';
import { addToPlan } from './planning';
import type { EventRecord, Placement } from './types';

export type SeatingChoice = { label: string; detail: string; plan: Placement[] };

// Each option starts with the same draft. Never move, relabel or replace an existing item.
export function seatingChoices(event: EventRecord, base: Placement[]): SeatingChoice[] {
  const missing = event.guests - seatCount(base);
  if (
    !Number.isInteger(missing) ||
    missing <= 0 ||
    layoutIssues(base, event.width, event.height, event.zones).length
  )
    return [];

  const choices: SeatingChoice[] = [];
  const tables = base.filter((p) => !p.locked && isDiningTable(p.itemId));
  const spare = tables.reduce((sum, p) => sum + itemById(p.itemId).seats - placementSeats(p), 0);
  if (spare >= missing) {
    let left = missing;
    const plan = base.map((p) => ({ ...p }));
    // Spread extra chairs evenly across editable tables.
    while (left) {
      for (const p of plan) {
        if (!left) break;
        if (p.locked || !isDiningTable(p.itemId) || placementSeats(p) >= itemById(p.itemId).seats)
          continue;
        p.chairCount = placementSeats(p) + 1;
        left--;
      }
    }
    if (!stockShortages(plan).length)
      choices.push({ label: 'Existing tables', detail: 'Add chairs without adding tables.', plan });
  }

  for (const id of ['round-set', 'long-set']) {
    const count = Math.ceil(missing / itemById(id).seats);
    const low = Math.floor(missing / count);
    const remainder = missing % count;
    const style = base.find((p) => p.itemId === id) ?? tables[0];
    let plan = base;
    for (let i = 0; i < count; i++) {
      const appearance = {
        chairCount: low + Number(i < remainder),
        chairColor: style?.chairColor,
        cushionColor: style?.cushionColor ?? event.palette?.[1],
        customColor: style?.customColor ?? event.palette?.[0],
      };
      const previous = plan;
      for (const angle of id === 'long-set' ? [0, 90] : [0]) {
        try {
          plan = addToPlan(event, previous, [id], style?.finish, angle, appearance);
          break;
        } catch {
          // The catalog rejects unavailable stock and obstructed locations.
        }
      }
      if (plan === previous) break;
    }
    if (seatCount(plan) !== event.guests) continue;
    // Prefer a balanced row behind the current dining area. Keep the catalog
    // positions if the row would enter an aisle, a wall or another item.
    const added = plan.slice(base.length);
    const size = footprint(added[0]);
    const rowY =
      Math.max(
        0,
        ...base.filter((p) => isDiningTable(p.itemId)).map((p) => p.y + footprint(p).height / 2),
      ) +
      0.65 +
      size.height / 2;
    const spacing = event.width / count;
    if (spacing >= size.width + 0.65 && added.every((p) => p.rotation === added[0].rotation)) {
      const row = added.map((p, i) => ({ ...p, x: spacing * (i + 0.5), y: rowY }));
      const aligned = [...base, ...row];
      if (!layoutIssues(aligned, event.width, event.height, event.zones).length) plan = aligned;
    }
    choices.push({
      label: id === 'round-set' ? 'Round tables' : 'Banquet tables',
      detail:
        count +
        (count === 1 ? ' new table' : ' new tables') +
        ' · ' +
        (remainder ? low + '–' + (low + 1) : low) +
        (low === 1 && !remainder ? ' seat' : ' seats') +
        ' per table',
      plan,
    });
  }
  return choices;
}
