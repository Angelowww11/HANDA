import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, completedEvents } from '../src/domain/seed';
import {
  agreementReady,
  applyAmendment,
  layoutIssues,
  makeQuote,
  proposeAddition,
  quoteCurrent,
  quoteLines,
  seatCount,
  totalLines,
  verifiedPayments,
} from '../src/domain/engine';
import { summarizeEvents } from '../src/domain/analytics';
import type { EventRecord, Amendment } from '../src/domain/types';
import { workspaceSchema } from '../src/domain/storage-schema';
test('matching version numbers do not hide missing or altered quote lines', () => {
  const e = ready();
  e.quote!.lines[2].quantity = 9;
  e.quote!.total = totalLines(e.quote!.lines);
  assert.equal(quoteCurrent(e), false);
  assert.equal(agreementReady(e), false);
});
test('invalid saved workspaces are rejected before rendering', () => {
  const state = initialState();
  assert.equal(workspaceSchema.safeParse(state).success, true);
  state.events[0].placements[0].itemId = 'missing-item';
  assert.equal(workspaceSchema.safeParse(state).success, false);
});

test('custom event palettes and fabric colors survive storage validation and reject invalid colors', () => {
  const state = initialState();
  state.events[0].palette = ['#789083', '#F0E6D2'];
  state.events[0].placements[0].customColor = '#789083';
  const saved = workspaceSchema.parse(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(saved.events[0].palette, ['#789083', '#F0E6D2']);
  assert.equal(saved.events[0].placements[0].customColor, '#789083');
  state.events[0].placements[0].customColor = 'invalid-color';
  assert.equal(workspaceSchema.safeParse(state).success, false);
  state.events[0].placements[0].customColor = '#789083';
  state.events[0].palette = Array(7).fill('#789083');
  assert.equal(workspaceSchema.safeParse(state).success, false);
});
function ready(): EventRecord {
  const e = initialState().events[0];
  e.placements = proposeAddition(e, 'round-set', 2);
  e.quote = { ...makeQuote(e), ownerApproved: true, customerAccepted: true };
  e.agreement = {
    version: 1,
    quote: structuredClone(e.quote),
    design: {
      version: e.designVersion,
      width: e.width,
      height: e.height,
      placements: structuredClone(e.placements),
    },
    ownerSigned: true,
    customerSigned: true,
  };
  e.baseline = structuredClone(e.agreement);
  return e;
}
function amendment(e: EventRecord, overrides: Partial<Amendment> = {}): Amendment {
  return {
    id: 'addition',
    baseVersion: e.agreement!.version,
    itemId: 'cake',
    quantity: 1,
    placements: proposeAddition(e, 'cake', 1),
    reason: 'A separate dessert display',
    initiator: 'customer',
    reviewedReason: 'Customer preference',
    status: 'approved',
    delta: 1200,
    createdAt: '2026-11-17T04:00:00Z',
    ...overrides,
  };
}
test('seeded layout is valid, but under-capacity cannot produce a quotation', () => {
  const e = initialState().events[0];
  assert.deepEqual(layoutIssues(e.placements, e.width, e.height), []);
  assert.equal(seatCount(e.placements), 80);
  assert.throws(() => makeQuote(e), /enough seats/);
});
test('catalog additions increase seats and quote exactly once per set', () => {
  const e = ready();
  assert.equal(seatCount(e.placements), 100);
  assert.equal(e.quote!.total, 45500);
  assert.equal(e.quote!.lines.find((l) => l.itemId === 'round-set')?.quantity, 10);
  assert.equal(
    e.quote!.lines.some((l) => l.itemId === 'chair'),
    false,
  );
});
test('overlaps, outside boundaries, rotated footprints and blocked entrance are rejected', () => {
  assert.match(
    layoutIssues([{ id: 'a', itemId: 'arch', x: 0.4, y: 4, rotation: 0 }], 16, 12).join(),
    /outside/,
  );
  assert.match(
    layoutIssues([{ id: 'a', itemId: 'arch', x: 8, y: 11, rotation: 90 }], 16, 12).join(),
    /outside|entrance/,
  );
  assert.match(
    layoutIssues([{ id: 'a', itemId: 'chair', x: 8, y: 11, rotation: 0 }], 16, 12).join(),
    /entrance/,
  );
  assert.match(
    layoutIssues(
      [
        { id: 'a', itemId: 'round-set', x: 3, y: 4, rotation: 0 },
        { id: 'b', itemId: 'chair', x: 3, y: 4, rotation: 0 },
      ],
      16,
      12,
    ).join(),
    /overlaps/,
  );
});
test('editing a design makes the old quote stale and fresh quotes need both approvals', () => {
  const e = ready();
  e.designVersion++;
  assert.equal(quoteCurrent(e), false);
  assert.equal(agreementReady(e), false);
  e.quote = makeQuote(e);
  assert.equal(e.quote.version, 2);
  assert.equal(e.quote.ownerApproved, false);
  assert.equal(e.quote.customerAccepted, false);
});
test('accepted additions update design, quote and agreement together while retaining baseline', () => {
  const e = ready();
  const baseline = structuredClone(e.baseline);
  e.amendments = [amendment(e)];
  const changed = applyAmendment(e, 'addition');
  assert.equal(changed.agreement!.version, 2);
  assert.equal(changed.quote!.total, 46700);
  assert.equal(changed.designVersion, 2);
  assert.equal(changed.placements.length, e.placements.length + 1);
  assert.deepEqual(changed.baseline, baseline);
  assert.equal(totalLines(quoteLines(changed.placements)), changed.quote!.total);
  assert.equal(changed.amendments[0].status, 'accepted');
  assert.equal(e.placements.length, 11);
});
test('unapproved, stale, invalid and price-tampered amendments cannot be accepted', () => {
  const e = ready();
  for (const overrides of [
    { status: 'pending' as const },
    { baseVersion: 0 },
    { quantity: -1 },
    { delta: 1 },
    { placements: [] },
  ]) {
    e.amendments = [amendment(e, overrides)];
    assert.throws(() => applyAmendment(e, 'addition'));
  }
  e.amendments = [amendment(e)];
  e.agreement!.ownerSigned = false;
  assert.throws(() => applyAmendment(e, 'addition'));
});
test('additions that do not fit never return an invalid plan', () => {
  const e = ready();
  assert.throws(() => proposeAddition(e, 'arch', 50), /do not fit/);
});
test('unverified payments do not reduce balance', () => {
  const e = ready();
  e.payments = [
    {
      id: 'p1',
      amount: 5000,
      type: 'Reservation fee',
      verified: false,
      reference: 'demo',
      date: '2026-11-17',
    },
  ];
  assert.equal(verifiedPayments(e), 0);
  e.payments[0].verified = true;
  assert.equal(verifiedPayments(e), 5000);
});
test('sales use all event records but margin excludes missing actual costs from both sides', () => {
  const s = summarizeEvents(completedEvents);
  assert.equal(s.count, 18);
  assert.equal(s.known, 17);
  assert.equal(s.sales, 970500);
  assert.equal(s.knownSales, 922000);
  assert.equal(s.costs, 488000);
  assert.equal(s.margin, (922000 - 488000) / 922000);
  assert.equal(
    s.months.reduce((n, m) => n + m.sales, 0),
    s.sales,
  );
  assert.equal(s.pairs[0].count, 12);
  assert.equal(s.pairs[0].support, 12 / 18);
});
test('period filters recalculate KPI denominators', () => {
  const s = summarizeEvents(completedEvents.filter((e) => e.date.startsWith('2026-11')));
  assert.equal(s.count, 3);
  assert.equal(s.known, 2);
  assert.equal(s.sales, 145500);
  assert.equal(
    s.reasons.reduce((n, r) => n + r.count, 0),
    3,
  );
});
