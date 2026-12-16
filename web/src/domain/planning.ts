import { catalog, isDiningTable, itemById } from './catalog';
import { findSpace, layoutIssues } from './geometry';
import { quoteLines, totalLines, seatCount } from './engine';
import type { EventRecord, Placement } from './types';
import { demoStock, stockShortages } from './inventory';
import { tableLimit } from './tableLimits';
export { demoStock } from './inventory';
export function costScenario(
  placements: Placement[],
  netPrice = totalLines(quoteLines(placements)),
  labor = 2400,
  transport = 900,
) {
  const items = placements.reduce((n, p) => n + itemById(p.itemId).cost, 0),
    cost = items + labor + transport;
  return {
    price: netPrice,
    cost,
    items,
    labor,
    transport,
    contribution: netPrice - cost,
    margin: netPrice > 0 ? (netPrice - cost) / netPrice : null,
  };
}
export function planChecks(e: EventRecord, ps: Placement[], scenario = costScenario(ps)) {
  const over = stockShortages(ps);
  const physical = layoutIssues(ps, e.width, e.height, e.zones);
  return [
    { label: 'Confirmed event brief', pass: e.briefConfirmed },
    { label: 'Room, entrance and marked areas', pass: !physical.length },
    { label: 'Seats for ' + e.guests + ' guests', pass: seatCount(ps) >= e.guests },
    { label: 'Customer budget', pass: scenario.price <= e.budget },
    { label: 'Sample stock by item', pass: !over.length },
    {
      label: 'Sample minimum margin of 25%',
      pass: scenario.margin !== null && scenario.margin >= 0.25,
    },
  ];
}
export function addToPlan(
  e: EventRecord,
  base: Placement[],
  items: string[],
  finish?: Placement['finish'],
  rotation = 0,
  appearance: Pick<Placement, 'chairCount' | 'chairColor' | 'cushionColor' | 'customColor'> = {},
) {
  const next = [...base];
  for (const id of items) {
    if (!catalog.some((i) => i.id === id)) throw Error('Choose an item from the catalog.');
    if (
      appearance.chairCount !== undefined &&
      (!isDiningTable(id) ||
        !Number.isInteger(appearance.chairCount) ||
        appearance.chairCount < 0 ||
        appearance.chairCount > itemById(id).seats)
    )
      throw Error('Choose a whole-number chair count within the table capacity.');
    if (next.filter((p) => p.itemId === id).length >= demoStock[id])
      throw Error('The requested quantity exceeds the sample stock.');
    const p = findSpace(next, id, e.width, e.height, e.zones, rotation);
    if (!p)
      throw Error(
        'There is no clear floor space for ' +
          itemById(id).name.toLowerCase() +
          '. Move items or reduce the quantity.',
      );
    const limit = tableLimit(id);
    next.push({ ...p, ...(limit ? { chairCount: limit.default } : {}), ...(finish ? { finish } : {}), ...appearance });
  }
  const shortages = stockShortages(next);
  if (shortages.length) throw Error('Sample inventory needs review. ' + shortages.join(', '));
  return next;
}
