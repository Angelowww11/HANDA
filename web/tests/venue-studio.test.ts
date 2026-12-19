import { briefMetrics, summarizeBriefs } from '../src/domain/briefMetrics';
import { packageTemplate } from '../src/domain/packages';
import { toEventBrief } from '../src/domain/brief';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEvent } from '../src/domain/seed';
import { composeLayout } from '../src/domain/composeLayout';
import { layoutIssues } from '../src/domain/geometry';
import { stockShortages } from '../src/domain/inventory';
import { placementsSchema } from '../src/domain/storage-schema';
import { assistantResponse, previewPayload } from '../src/services/venueAssistant';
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

test('the staff report counts distinct requests and excludes preset text and private fields', () => {
  const event = createEvent({
    notes: 'Upuan and chairs, with cake',
    contactEmail: 'client@example.com',
    packageName: 'Signature',
    designRequest: packageTemplate('Signature').request,
  });
  const metrics = briefMetrics(toEventBrief(event));
  assert.deepEqual(metrics.topics, ['chair', 'cake']);
  assert.ok(!JSON.stringify(metrics).includes('client@example.com'));
  const row = {
    id: event.id,
    reference: 'HND',
    date: event.date,
    name: event.name,
    guestCount: 40,
    status: 'New',
    occasion: 'Wedding',
    metrics,
  };
  const r = summarizeBriefs([
    row,
    row,
    {
      ...row,
      id: '2',
      metrics: { ...metrics, budget: 45000, seats: 20, items: ['chair', 'chair'] },
    },
  ]);
  assert.equal(r.median, 55000);
  assert.equal(r.guests, 80);
  assert.equal(r.short, 1);
  assert.equal(r.missing, 1);
  assert.deepEqual(r.status, [['New', 2]]);
  assert.deepEqual(r.items, [['chair', 1]]);
  assert.equal(summarizeBriefs([]).median, null);
});

test('the image connector omits identities, notes, and private references', () => {
  const event = createEvent({
    name: 'PRIVATE',
    notes: 'PRIVATE',
    remotePhotoIds: ['PRIVATE'],
    referenceNotes: 'PRIVATE',
    contactName: 'PRIVATE',
    contactEmail: 'PRIVATE',
  });
  const payload = JSON.stringify(previewPayload(event));
  assert.ok(!payload.includes('PRIVATE'));
  assert.ok(!payload.includes(event.id));
});
test('a short row still leaves an aisle to the stage', () => {
  const e = createEvent({ packageName: 'Signature', guests: 64 });
  const { plan, seats } = composeLayout(e, undefined, '', true);
  assert.equal(seats, 64);
  const tables = plan.filter((p) => p.tableNumber);
  assert.ok(tables.every((p) => Math.abs(p.x - e.width / 2) > 2));
  assert.equal(new Set(tables.map((p) => p.y)).size, 2);
});
