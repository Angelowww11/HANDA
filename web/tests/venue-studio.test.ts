import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEvent } from '../src/domain/seed';
import { composeLayout } from '../src/domain/composeLayout';
import { layoutIssues } from '../src/domain/geometry';
import { stockShortages } from '../src/domain/inventory';
import { placementsSchema } from '../src/domain/storage-schema';
import { assistantResponse } from '../src/services/venueAssistant';
for (const [name, ids] of Object.entries({
  Signature: ['arch', 'stage', 'drape', 'round-set'],
  Celebration: ['cake', 'screen', 'round-set'],
  'Venue styling': ['drape', 'screen', 'arch'],
})) {
  test(name + ' is a measured, editable package', () => {
    const e = createEvent({
      packageName: name,
      guests: 93,
      zones: [{ id: 'pillar', name: 'Pillar', x: 9, y: 8, width: 1, height: 1 }],
    });
    const result = composeLayout(e, undefined, '', true);
    assert.deepEqual(result.reason, []);
    assert.equal(result.seats, name === 'Venue styling' ? 0 : 93);
    assert.ok(result.price <= e.budget);
    for (const id of ids) assert.ok(result.items.includes(id));
    assert.ok(placementsSchema.safeParse(result.plan).success);
    assert.deepEqual(layoutIssues(result.plan, e.width, e.height, e.zones), []);
    assert.deepEqual(stockShortages(result.plan), []);
    assert.equal(e.placements.length, 0);
  });
}
test('unsuitable layouts never exceed budget or cross boundaries', () => {
  for (const event of [
    createEvent({ budget: 400 }),
    createEvent({ width: 3, height: 3 }),
    createEvent({ guests: 500 }),
  ]) {
    const r = composeLayout(event, 'Banquet rows', 'Stage with curtains');
    assert.ok(r.reason.length);
    assert.ok(r.price <= event.budget);
    assert.deepEqual(layoutIssues(r.plan, event.width, event.height, event.zones), []);
  }
});
test('an assistant cannot supply prices or unlisted furniture', () => {
  const proposal = { answer: 'Backdrop', arrangement: 'Central aisle', items: ['screen'] };
  assert.equal(assistantResponse.safeParse(proposal).success, true);
  assert.equal(assistantResponse.safeParse({ ...proposal, price: 0 }).success, false);
  assert.equal(assistantResponse.safeParse({ ...proposal, items: ['helicopter'] }).success, false);
});
