import { seatingChoices } from '../src/domain/seatingChoices';
import test from 'node:test';
import assert from 'node:assert/strict';
import { currentReservation, reservationConflict } from '../src/domain/reservations';
import { stockShortages } from '../src/domain/inventory';
import { suggestedFinish } from '../src/domain/requests';
import { operatingPeriods } from '../src/domain/reporting';
import { offerDesign, decideOption } from '../src/domain/options';
import { apriori } from '../src/domain/associations';
import {
  roundTop,
  chairSize,
  banquetTop,
  itemMaterials,
  materialList,
  placementSeats,
  withTableNumbers,
} from '../src/domain/catalog';
import { footprint, layoutIssues, snapValue } from '../src/domain/geometry';
import { addToPlan, planChecks } from '../src/domain/planning';
import { renumberTables, swapTableNumbers } from '../src/domain/tableNumbers';
import { starterLayout } from '../src/domain/starterLayouts';
import { blendChairs, diningChairPoses } from '../src/components/furniture-art';
import { createEvent, initialState } from '../src/domain/seed';
import {
  makeQuote,
  quoteCurrent,
  applyAmendment,
  needsException,
  proposeRemoval,
  seatCount,
  quoteLines,
  totalLines,
} from '../src/domain/engine';
import { retrieveRequest } from '../src/services/assistant';
import {
  compareSetups,
  ledgerFor,
  operationalReport,
  sampleInquiries,
  sampleLedger,
  inPeriod,
  initialFilters,
  matches,
  sum,
} from '../src/domain/reporting';
import { workspaceSchema } from '../src/domain/storage-schema';
import type { Amendment, Guidance, Placement } from '../src/domain/types';

test('chair frames and cushions survive storage and appear in all chair material lists', () => {
  const state = initialState();
  const colors = { chairColor: '#456789', cushionColor: '#efcdb2' };
  Object.assign(state.events[0].placements[0], colors);
  const saved = workspaceSchema.parse(JSON.parse(JSON.stringify(state)));
  assert.equal(saved.events[0].placements[0].chairColor, colors.chairColor);
  assert.equal(saved.events[0].placements[0].cushionColor, colors.cushionColor);
  for (const [itemId, count] of [
    ['chair', 1],
    ['round-set', 10],
    ['long-set', 8],
  ] as const) {
    const materials = itemMaterials({ id: 'colored', itemId, x: 0, y: 0, rotation: 0, ...colors });
    assert.ok(
      materials.some(
        ([name, n]) =>
          name.includes(colors.chairColor) && name.includes(colors.cushionColor) && n === count,
      ),
    );
  }
  state.events[0].placements[0].chairColor = 'invalid';
  assert.equal(workspaceSchema.safeParse(state).success, false);
  state.events[0].placements[0].chairColor = '#456789';
  state.events[0].placements[0].cushionColor = '#123';
  assert.equal(workspaceSchema.safeParse(state).success, false);
});

test('chair colors cannot bypass shared inventory limits', () => {
  const plan: Placement[] = Array.from({ length: 32 }, (_, i) => ({
    id: String(i),
    itemId: 'round-set',
    x: 0,
    y: 0,
    rotation: 0,
    chairColor: i % 2 ? '#343936' : '#e9e5d9',
  }));
  assert.deepEqual(stockShortages(plan), []);
  plan.push({ id: 'extra', itemId: 'chair', x: 0, y: 0, rotation: 0, chairColor: '#456789' });
  assert.ok(stockShortages(plan).some((message) => message.includes('321 needed, 320 available')));
});

test('chair-only changes invalidate a quote and remain visible in delivery comparisons', () => {
  const event = initialState().events[0];
  event.placements = addToPlan(event, event.placements, ['round-set', 'round-set'], undefined, 0, {
    chairCount: 10,
  });
  event.quote = makeQuote(event);
  assert.equal(quoteCurrent(event), true);
  const before = structuredClone(event.placements);
  event.placements[0].chairColor = '#456789';
  event.placements[0].cushionColor = '#efcdb2';
  assert.equal(quoteCurrent(event), false);
  const difference = compareSetups(before, event.placements).find((d) => d.kind === 'Chair color');
  assert.ok(difference?.detail.includes('#456789'));
  assert.ok(difference?.detail.includes('#efcdb2'));
});
test('reservations keep the exact venue and date across branches, independent of receipts', () => {
  const e = createEvent({
    id: 'hall',
    venue: 'External venue',
    externalVenue: 'Garden',
    branch: 'Main branch',
    date: '2027-01-03',
  });
  e.reservation = {
    date: e.date,
    venue: 'Garden',
    branch: 'Main branch',
    note: 'Crew confirmed',
    status: 'Held',
    at: '2026-11-10',
  };
  const other = createEvent({
    id: 'other',
    venue: 'External venue',
    externalVenue: 'Garden',
    branch: 'Second branch',
    date: e.date,
  });
  assert.equal(reservationConflict(other, [e, other]), true);
  assert.equal(currentReservation({ ...e, date: '2027-01-04' }), undefined);
  assert.equal(reservationConflict({ ...other, externalVenue: 'Hall B' }, [e]), false);
  assert.equal(
    reservationConflict(other, [{ ...e, reservation: { ...e.reservation, status: 'Released' } }]),
    false,
  );
});
test('shared chair stock includes chairs in dining sets and checks individual chairs', () => {
  const p = (itemId: string, id: number) => ({
    id: id.toString(),
    itemId,
    x: 0,
    y: 0,
    rotation: 0,
  });
  const sets = Array.from({ length: 32 }, (_, i) => p('round-set', i));
  assert.deepEqual(stockShortages(sets), []);
  assert.match(stockShortages([...sets, p('chair', 40)])[0], /321 needed, 320 available/);
});
test('room colors stay editable and ambiguous requests leave the finish open', () => {
  assert.equal(suggestedFinish('round tables with SAGE fabric'), 'Sage');
  assert.equal(suggestedFinish('ivory drapes and blush linen'), undefined);
});
test('monthly operating contribution requires full cost coverage and unfiltered overhead', () => {
  const months = operatingPeriods(sampleLedger, initialFilters);
  assert.equal(months[0].value, 275000 - (24000 + 27200 + 30400 + 33600 + 24000) - 42000);
  assert.equal(months.at(-1)?.value, null);
  assert.deepEqual(operatingPeriods(sampleLedger, { ...initialFilters, type: 'Wedding' }), []);
});
test('a priced alternative records a decision, freezes its discount and expires after a layout edit', () => {
  const e = initialState().events[0],
    proposed = addToPlan(e, e.placements, ['round-set', 'round-set'], undefined, 0, {
      chairCount: 10,
    });
  const withOption = offerDesign(e, proposed, 'round-set', 2, 500, 2400, 900),
    option = withOption.options![0];
  assert.equal(withOption.placements.length, e.placements.length);
  assert.equal(option.price, 45000);
  assert.throws(
    () => decideOption({ ...withOption, designVersion: 2 }, option.id, true),
    /fresh option/,
  );
  assert.equal(decideOption(withOption, option.id, false).placements.length, e.placements.length);
  const applied = decideOption(withOption, option.id, true),
    quote = makeQuote(applied);
  assert.equal(quote.total, 45000);
  assert.equal(quote.lines.at(-1)!.unitPrice, -500);
  assert.equal(quoteCurrent({ ...applied, quote }), true);
  assert.equal(
    workspaceSchema.safeParse({ ...initialState(), events: [{ ...applied, quote }] }).success,
    true,
  );
  assert.throws(() => decideOption(applied, option.id, true));
  assert.throws(() => offerDesign(e, proposed, 'chair', 2, 500, 2400, 900));
  assert.equal(makeQuote({ ...applied, designVersion: applied.designVersion + 1 }).total, 45500);
});
const place = (id: string, x = 5, y = 5, rotation = 0): Placement => ({
  id,
  itemId: id,
  x,
  y,
  rotation,
});
test('manufacturer dimensions, included chairs and linen quantities use the same material catalog', () => {
  assert.equal(roundTop, 72 * 0.0254);
  assert.equal(chairSize.width, 15.5 * 0.0254);
  assert.equal(banquetTop.depth, 30 * 0.0254);
  const round = place('round-set'),
    long = place('long-set');
  const materials = materialList([round, round, long]);
  assert.equal(
    materials.filter(([k]) => /chair/i.test(k)).reduce((n, [, q]) => n + q, 0),
    28,
  );
  assert.ok(
    itemMaterials({ ...round, finish: 'Sage' }).some(([k, n]) => k.includes('Sage') && n === 1),
  );
  assert.ok(itemMaterials(place('drape')).some(([k, n]) => /panel/i.test(k) && n === 4));
});
test('circle rotation preserves its footprint, arbitrary rectangle angles and protected zones are checked', () => {
  const round = place('round-set');
  assert.deepEqual(footprint(round), footprint({ ...round, rotation: 73 }));
  const a = place('long-set', 5, 5, 27);
  assert.ok(footprint(a).height > footprint({ ...a, rotation: 0 }).height);
  assert.ok(
    layoutIssues([a], 22, 15, [
      { id: 'stage-wire', name: 'Cable area', x: 4.8, y: 4.8, width: 0.4, height: 0.4 },
    ]).length,
  );
  assert.ok(layoutIssues([a, { ...a, id: 'other', x: 5.1 }], 22, 15).length);
  assert.equal(snapValue(2.37, 0.25), 2.25);
});
test('batch placement is atomic; a duplicate keeps its finish and rotation and can pass all checks', () => {
  const e = initialState().events[0];
  const next = addToPlan(e, e.placements, ['round-set', 'round-set'], 'Sage', 25, {
    chairCount: 10,
  });
  assert.equal(next.length, e.placements.length + 2);
  assert.equal(next.at(-1)!.rotation, 25);
  assert.equal(next.at(-1)!.finish, 'Sage');
  assert.ok(planChecks(e, next).every((c) => c.pass));
  const empty = createEvent({ width: 6, height: 6 });
  assert.throws(() => addToPlan(empty, [], Array(8).fill('stage')));
  assert.equal(empty.placements.length, 0);
});
test('Apriori joins triples, handles both directions and deduplicates basket IDs and repeated items', () => {
  const data = [['a', 'b', 'c', 'a'], ['a', 'b', 'c'], ['a', 'b'], ['a'], ['c']].map(
    (items, i) => ({ id: String(i), items }),
  );
  const result = apriori(
    [...data, data[0], { id: 'fixed', items: ['a', 'b'], fixed: true }],
    0.2,
    0.4,
    2,
  );
  assert.equal(result.population, 5);
  assert.equal(result.excluded, 1);
  const ab = result.rules.find((r) => r.from.join() === 'a' && r.to.join() === 'b')!;
  assert.equal(ab.count, 3);
  assert.equal(ab.support, 3 / 5);
  assert.equal(ab.confidence, 3 / 4);
  assert.equal(ab.lift, 1.25);
  assert.ok(result.rules.some((r) => r.from.join() === 'a,b' && r.to.join() === 'c'));
  assert.ok(result.rules.some((r) => r.from.join() === 'b' && r.to.join() === 'a'));
  assert.equal(apriori(data, 1, 0.4, 2).rules.length, 0);
  assert.equal(apriori([], 0, 0, 1).population, 0);
});
test('report coverage reconciles signed sales, costs, receipt dates, segments and final baskets', () => {
  const stats = operationalReport(sampleLedger);
  assert.equal(stats.sales, 970500);
  assert.equal(stats.coveredSales, 922000);
  assert.equal(stats.cost, 488000);
  assert.equal(stats.known.length, 17);
  assert.equal(stats.verified.length, 15);
  assert.equal(
    sum(sampleLedger.map((r) => r.baselineSales + r.addenda - r.discount - r.refund)),
    stats.sales,
  );
  assert.ok(
    sampleLedger.every(
      (r) => r.cost === null || Object.values(r.breakdown!).reduce((a, b) => a + b, 0) === r.cost,
    ),
  );
  assert.ok(sampleLedger.some((r) => r.receipts.some((p) => !p.verified)));
  assert.equal(sampleInquiries.filter((r) => r.signed).length, 18);
  assert.equal(sampleInquiries.filter((r) => r.offer === 'Declined').length, 4);
  assert.equal(operationalReport([]).margin, null);
  assert.ok(
    sampleLedger
      .filter(
        (r) => matches(r, { ...initialFilters, type: 'Corporate' }) && inPeriod(r.date, '2026-08'),
      )
      .every((r) => r.type === 'Corporate'),
  );
});
test('a versioned quote stores physical selections and detects a finish-only mismatch', () => {
  const e = initialState().events[0];
  e.placements = addToPlan(e, e.placements, ['round-set', 'round-set'], undefined, 0, {
    chairCount: 10,
  });
  e.quote = makeQuote(e);
  assert.equal(quoteCurrent(e), true);
  e.placements[0].finish = 'Blush';
  assert.equal(quoteCurrent(e), false);
  assert.equal(e.quote.snapshot!.placements[0].finish, undefined);
});
test('late credits retain the baseline, require an owner exception and apply once', () => {
  const e = initialState().events[0];
  e.placements = addToPlan(e, e.placements, ['round-set', 'round-set'], undefined, 0, {
    chairCount: 10,
  });
  e.placements = addToPlan(e, e.placements, ['cake']);
  e.quote = { ...makeQuote(e), ownerApproved: true, customerAccepted: true };
  e.agreement = {
    version: 1,
    ownerSigned: true,
    customerSigned: true,
    design: e.quote.snapshot!,
    quote: e.quote,
  };
  e.baseline = structuredClone(e.agreement);
  const change: Amendment = {
    id: 'credit',
    action: 'Remove',
    requestedOn: e.date,
    itemId: 'cake',
    quantity: 1,
    placements: proposeRemoval(e, 'cake', 1),
    delta: -1200,
    reason: 'Remove dessert display',
    initiator: 'customer',
    reviewedReason: 'Customer preference',
    createdAt: e.date,
    status: 'approved',
    baseVersion: 1,
  };
  e.amendments = [change];
  assert.equal(needsException('2026-12-12', '2026-12-09'), false);
  assert.equal(needsException(e.date, e.date), true);
  assert.throws(() => applyAmendment(e, 'credit'), /exception/);
  change.exception = 'Staff and inventory checked';
  const after = applyAmendment(e, 'credit');
  assert.equal(after.agreement!.quote.total, e.quote.total - 1200);
  assert.deepEqual(after.baseline, e.baseline);
  assert.equal(
    after.agreement!.quote.lines.some((l) => l.itemId === 'cake'),
    false,
  );
  assert.throws(() => applyAmendment(after, 'credit'));
  after.closeout = {
    date: after.date,
    status: 'Verified',
    actual: after.placements,
    evidence: 'Sample checklist',
    cause: 'Setup as ordered',
    costs: { materials: 2000, labor: 900, transport: 500 },
  };
  const report = ledgerFor([after]).at(-1)!;
  assert.equal(report.addenda, -1200);
  assert.equal(report.cost, 3400);
  assert.equal(compareSetups(report.order, report.delivery.actual).length, 0);
  assert.equal(workspaceSchema.safeParse({ ...initialState(), events: [after] }).success, true);
});
test('a finish or position difference remains visible even when quantities match', () => {
  const p = place('round-set');
  const changed = compareSetups([p], [{ ...p, rotation: 360, finish: 'Sage', x: 5.2 }]);
  assert.deepEqual(
    changed.map((r) => r.kind),
    ['Finish', 'Position'],
  );
  assert.deepEqual(compareSetups([p], [{ ...p, rotation: 360 }]), []);
});
test('manual retrieval supports Filipino terms and includes only published catalog guidance', () => {
  const guide: Guidance = {
    id: 'public',
    title: 'Curtain finishes',
    items: ['drape'],
    count: 3,
    population: 8,
    period: 'August',
    publishedAt: '2026-11-01',
  };
  const r = retrieveRequest('kurtina', [guide, { ...guide, id: 'withdrawn', state: 'Withdrawn' }]);
  assert.ok(r.items.some((i) => i.id === 'drape'));
  assert.deepEqual(
    r.approved.map((g) => g.id),
    ['public'],
  );
  assert.ok(r.guides.some((g) => g.id === 'DRAPE-01'));
});

test('editable table chairs share seat, material and stock counts without changing the set price', () => {
  const p: Placement = {
    id: 'round',
    itemId: 'round-set',
    x: 3,
    y: 5,
    rotation: 0,
    chairCount: 6,
    tableNumber: 12,
    chairColor: '#456789',
  };
  const q: Placement = { ...p, id: 'long', itemId: 'long-set', chairCount: 3, tableNumber: 13 };
  assert.equal(seatCount([p, q]), 9);
  assert.equal(materialList([p, q]).find(([name]) => name.startsWith('Custom #456789'))?.[1], 9);
  assert.equal(
    totalLines(quoteLines([p, q])),
    totalLines(
      quoteLines([
        { ...p, chairCount: undefined },
        { ...q, chairCount: undefined },
      ]),
    ),
  );
  assert.ok(!materialList([{ ...p, chairCount: 0 }]).some(([name]) => name.includes('Chiavari')));
  const tables = Array.from({ length: 33 }, (_, i) => ({
    ...p,
    id: 'table-' + i,
    tableNumber: i + 1,
  }));
  assert.deepEqual(stockShortages(tables), []);
  assert.ok(
    stockShortages(tables.map((table) => ({ ...table, chairCount: 10 }))).some((message) =>
      message.includes('330 needed'),
    ),
  );
  assert.equal(placementSeats({ itemId: 'chair', chairCount: undefined }), 1);
});

test('chair capacity and unique table numbers survive storage validation and reject tampering', () => {
  const state = initialState();
  const table = state.events[0].placements[0];
  Object.assign(table, { chairCount: 0, tableNumber: 42 });
  let saved = workspaceSchema.parse(JSON.parse(JSON.stringify(state)));
  assert.equal(saved.events[0].placements[0].chairCount, 0);
  assert.equal(saved.events[0].placements[0].tableNumber, 42);
  for (const invalid of [-1, 2.5, 11]) {
    table.chairCount = invalid;
    assert.equal(workspaceSchema.safeParse(state).success, false);
    assert.match(layoutIssues(state.events[0].placements, 22, 15).join(' '), /chair count/);
  }
  table.itemId = 'long-set';
  table.chairCount = 9;
  assert.equal(workspaceSchema.safeParse(state).success, false);
  table.chairCount = 8;
  assert.equal(workspaceSchema.safeParse(state).success, true);
  table.tableNumber = state.events[0].placements[1].tableNumber;
  assert.equal(workspaceSchema.safeParse(state).success, false);
  assert.match(
    layoutIssues(state.events[0].placements, 22, 15).join(' '),
    /different table number/,
  );
});

test('new and legacy tables receive unique numbers without rewriting saved source placements', () => {
  const event = initialState().events[0];
  delete event.placements[0].tableNumber;
  const before = JSON.stringify(event.placements);
  const numbered = withTableNumbers(event.placements);
  assert.equal(numbered[0].tableNumber, 1);
  assert.equal(JSON.stringify(event.placements), before);
  const plan = addToPlan(event, numbered, ['round-set', 'long-set']);
  const numbers = plan.filter((p) => p.tableNumber !== undefined).map((p) => p.tableNumber);
  assert.equal(new Set(numbers).size, numbers.length);
  assert.deepEqual(
    plan.slice(-2).map((p) => p.tableNumber),
    [9, 10],
  );
  assert.deepEqual(
    plan.slice(-2).map((p) => p.chairCount),
    [8, 6],
  );
  assert.equal(placementSeats(numbered[0]), 10);
});

test('number swaps and spatial renumbering remain atomic and preserve item order', () => {
  const original = withTableNumbers(initialState().events[0].placements);
  const swapped = swapTableNumbers(original, original[0].id, 2);
  assert.equal(swapped[0].tableNumber, 2);
  assert.equal(swapped[1].tableNumber, 1);
  assert.equal(original[0].tableNumber, 1);
  const renumbered = renumberTables(swapped);
  assert.deepEqual(
    renumbered.map((p) => p.id),
    original.map((p) => p.id),
  );
  const ordered = renumbered
    .filter((p) => p.tableNumber !== undefined)
    .sort((a, b) => a.x - b.x || a.y - b.y);
  assert.deepEqual(
    ordered.map((p) => p.tableNumber),
    ordered.map((_, i) => i + 1),
  );
  const locked = original.map((p, i) => (i === 0 ? { ...p, locked: true, tableNumber: 42 } : p));
  assert.equal(swapTableNumbers(locked, locked[1].id, 42), locked);
  const kept = renumberTables(locked);
  assert.equal(kept[0].tableNumber, 42);
  assert.equal(
    new Set(kept.filter((p) => p.tableNumber !== undefined).map((p) => p.tableNumber)).size,
    8,
  );
});

test('chairs move evenly and removed chairs fade without changing the physical footprint', () => {
  const p = initialState().events[0].placements[0];
  const from = diningChairPoses({ ...p, chairCount: 8 });
  const to = diningChairPoses({ ...p, chairCount: 6 });
  const middle = blendChairs(from, to, 0.5);
  assert.equal(middle.length, 8);
  assert.equal(middle[7].opacity, 0.5);
  assert.notEqual(middle[1].angle, from[1].angle);
  assert.deepEqual(footprint({ ...p, chairCount: 0 }), footprint({ ...p, chairCount: 10 }));
});
test('starter layouts use catalog seats and stop before a room or stock violation', () => {
  const event = initialState().events[0];
  for (const kind of ['Wedding', 'Debut', 'Dinner'] as const) {
    const plan = starterLayout(event, kind);
    assert.deepEqual(layoutIssues(plan, event.width, event.height, event.zones), []);
    assert.deepEqual(stockShortages(plan), []);
    assert.ok(seatCount(plan) >= event.guests);
  }
  const smaller = { ...event, width: 6, height: 6, guests: 300 };
  const limited = starterLayout(smaller, 'Wedding');
  assert.deepEqual(layoutIssues(limited, 6, 6), []);
  assert.ok(seatCount(limited) < smaller.guests);
});

test('saved quote sheets freeze table numbers and chair counts and identify later setup differences', () => {
  const state = initialState();
  const event = state.events[0];
  event.guests = 70;
  Object.assign(event.placements[0], { chairCount: 6, tableNumber: 42 });
  event.quote = makeQuote(event);
  const saved = workspaceSchema.parse(JSON.parse(JSON.stringify(state)));
  assert.equal(saved.events[0].quote?.snapshot?.placements[0].chairCount, 6);
  assert.equal(saved.events[0].quote?.snapshot?.placements[0].tableNumber, 42);
  assert.equal(quoteCurrent(event), true);
  const accepted = structuredClone(event.placements);
  Object.assign(event.placements[0], { chairCount: 5, tableNumber: 43 });
  assert.equal(quoteCurrent(event), false);
  assert.deepEqual(
    compareSetups(accepted, event.placements).map((difference) => difference.kind),
    ['Chair count', 'Table number'],
  );
});

test('duplicating a reduced-chair table checks its actual chair count before shared stock', () => {
  const base: Placement[] = Array.from({ length: 32 }, (_, i) => ({
    id: 'full-' + i,
    itemId: 'round-set',
    x: 3 + (i % 8) * 5,
    y: 3 + Math.floor(i / 8) * 5,
    rotation: 0,
    tableNumber: i + 1,
  }));
  const event = createEvent({ width: 50, height: 50, placements: base });
  const next = addToPlan(event, base, ['round-set'], 'Ivory', 0, {
    chairCount: 0,
    chairColor: '#73543d',
  });
  assert.equal(next.at(-1)?.chairCount, 0);
  assert.equal(next.at(-1)?.chairColor, '#73543d');
  assert.equal(seatCount(next), 320);
  assert.deepEqual(stockShortages(next), []);
  assert.throws(() => addToPlan(event, base, ['round-set']), /inventory/);
});

test('seating previews fill the exact deficit without altering the original plan', () => {
  const event = initialState().events[0];
  event.guests = 97;
  event.placements[0].locked = true;
  const original = structuredClone(event.placements);
  const choices = seatingChoices(event, event.placements);
  assert.deepEqual(
    choices.map((c) => c.label),
    ['Round tables', 'Banquet tables'],
  );
  for (const { plan } of choices) {
    assert.equal(seatCount(plan), 97);
    assert.deepEqual(plan.slice(0, original.length), original);
    assert.deepEqual(layoutIssues(plan, event.width, event.height, event.zones), []);
    assert.deepEqual(stockShortages(plan), []);
    assert.equal(
      new Set(plan.filter((p) => p.tableNumber).map((p) => p.tableNumber)).size,
      plan.length - 1,
    );
  }
  assert.deepEqual(event.placements, original);
});

test('existing tables keep their position and locked chairs when seats are added', () => {
  const event = initialState().events[0];
  event.guests = 71;
  event.placements[0].chairCount = 5;
  event.placements[0].locked = true;
  event.placements[1].chairCount = 5;
  const [choice] = seatingChoices(event, event.placements);
  assert.equal(choice.label, 'Existing tables');
  assert.equal(choice.plan[0].chairCount, 5);
  assert.equal(choice.plan[1].chairCount, 6);
  assert.equal(choice.plan.length, event.placements.length);
  assert.equal(event.placements[1].chairCount, 5);
});

test('seating previews reject blocked space, insufficient stock and complete plans', () => {
  const event = createEvent();
  assert.deepEqual(
    seatingChoices(
      { ...event, zones: [{ id: 'stage', name: 'Stage', x: 0, y: 0, width: 22, height: 15 }] },
      [],
    ),
    [],
  );
  assert.deepEqual(seatingChoices({ ...event, width: 50, height: 50, guests: 321 }, []), []);
  const sample = initialState().events[0];
  assert.deepEqual(seatingChoices({ ...sample, guests: 80 }, sample.placements), []);
});
