import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createEvent } from '../src/domain/seed';
import {
  briefRequestSchema,
  eventBriefSchema,
  submittedBriefSchema,
  toEventBrief,
  MAX_PHOTO_BYTES,
  photoMetadataSchema,
} from '../src/domain/brief';
import { briefService } from '../server/briefService';
import { rateLimit, staffAccess } from '../server/policy';
import type { Data, Store, Transaction } from '../server/store';
import handler from '../api/handa';
import type { VercelRequest, VercelResponse } from '@vercel/node';

function memory() {
  const records = new Map<string, Data>();
  let queue = Promise.resolve();
  const store: Store = {
    async get(path) {
      return structuredClone(records.get(path));
    },
    transaction<T>(run: (tx: Transaction) => Promise<T>) {
      const result = queue.then(async () => {
        const copy = structuredClone(records);
        const value = await run({
          async get(path) {
            return structuredClone(copy.get(path));
          },
          set(path, data) {
            copy.set(path, structuredClone(data));
          },
          delete(path) {
            copy.delete(path);
          },
        });
        records.clear();
        copy.forEach((data, path) => records.set(path, data));
        return value;
      });
      queue = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    },
    async list(collection, cursor, ownerId) {
      return [...records]
        .filter(([path]) => path.startsWith(collection + '/') && path.split('/').length === 2)
        .map(([path, data]) => ({ id: path.split('/')[1], data }))
        .filter((doc) => doc.id !== cursor)
        .filter((doc) => !ownerId || doc.data.ownerId === ownerId)
        .slice(0, 25);
    },
  };
  return { store, records };
}
const owner = { uid: 'visitor-one', staff: false },
  other = { uid: 'visitor-two', staff: false },
  staff = { uid: 'staff-one', staff: true };
const valid = () =>
  toEventBrief(
    createEvent({
      name: 'A family celebration',
      date: '2027-02-10',
      contactName: 'Test planner',
      contactEmail: 'planner@example.com',
      contactConsent: true,
    }),
  );
const call = (store: Store, actor: typeof owner, request: unknown) =>
  briefService(store, actor, briefRequestSchema.parse(request));

test('the shared brief schema rejects extra privileges, duplicate IDs and table numbers, and chair capacity tampering', () => {
  const brief = valid();
  assert.ok(submittedBriefSchema.safeParse(brief).success);
  assert.equal(eventBriefSchema.safeParse({ ...brief, ownerId: other.uid }).success, false);
  assert.equal(
    briefRequestSchema.safeParse({ op: 'brief.status', id: brief.id, status: 'Owner' }).success,
    false,
  );
  const table = {
    id: 'one',
    itemId: 'round-set',
    x: 3,
    y: 5,
    rotation: 0,
    tableNumber: 1,
    chairCount: 8,
  };
  assert.equal(
    eventBriefSchema.safeParse({
      ...brief,
      layout: { ...brief.layout, items: [table, { ...table, id: 'two' }] },
    }).success,
    false,
  );
  assert.equal(
    eventBriefSchema.safeParse({
      ...brief,
      layout: { ...brief.layout, items: [table, { ...table, tableNumber: 2 }] },
    }).success,
    false,
  );
  assert.equal(
    eventBriefSchema.safeParse({
      ...brief,
      layout: { ...brief.layout, items: [{ ...table, chairCount: 11 }] },
    }).success,
    false,
  );
  const parsed = eventBriefSchema.parse({
    ...brief,
    layout: { ...brief.layout, items: [{ ...table, legacyFootprint: true }] },
  });
  assert.equal('legacyFootprint' in parsed.layout.items[0], false);
});
test('draft ownership and version checks reject another account and stale writes without changing the draft', async () => {
  const { store } = memory(),
    brief = valid();
  assert.deepEqual(await call(store, owner, { op: 'draft.save', brief, expectedVersion: 0 }), {
    version: 1,
    status: 'Draft',
  });
  await assert.rejects(call(store, other, { op: 'draft.get', id: brief.id }), /not available/);
  await assert.rejects(
    call(store, other, { op: 'draft.save', brief, expectedVersion: 1 }),
    /not available/,
  );
  await assert.rejects(
    call(store, owner, {
      op: 'draft.save',
      brief: { ...brief, name: 'Stale replacement' },
      expectedVersion: 0,
    }),
    /another tab/,
  );
  const saved = await call(store, owner, { op: 'draft.get', id: brief.id });
  assert.equal((saved.brief as typeof brief).name, brief.name);
  assert.equal(saved.version, 1);
  await assert.rejects(
    call(store, staff, { op: 'brief.get', id: brief.id }),
    /private until submission/,
  );
});
test('submission validates contact and consent, rejects the honeypot, and is idempotent', async () => {
  const { store, records } = memory(),
    brief = valid();
  brief.contact.consent = false;
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 0 });
  await assert.rejects(
    call(store, owner, { op: 'brief.submit', id: brief.id, expectedVersion: 1, website: '' }),
    /Allow the venue team/,
  );
  brief.contact.consent = true;
  brief.contact.email = 'not an email';
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 1 });
  await assert.rejects(
    call(store, owner, { op: 'brief.submit', id: brief.id, expectedVersion: 2, website: '' }),
    /valid email/,
  );
  brief.contact.email = 'planner@example.com';
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 2 });
  await assert.rejects(
    call(store, owner, {
      op: 'brief.submit',
      id: brief.id,
      expectedVersion: 3,
      website: 'spam.example',
    }),
    /could not be submitted/,
  );
  const first = await call(store, owner, {
    op: 'brief.submit',
    id: brief.id,
    expectedVersion: 3,
    website: '',
  });
  const retry = await call(store, owner, {
    op: 'brief.submit',
    id: brief.id,
    expectedVersion: 3,
    website: '',
  });
  assert.deepEqual(retry, first);
  assert.match(String(first.reference), /^HND-\d{6}-[A-F0-9]{12}$/);
  assert.equal([...records.keys()].filter((key) => key.startsWith('submissions/')).length, 1);
  await assert.rejects(
    call(store, owner, { op: 'draft.save', brief, expectedVersion: 3 }),
    /submitted/,
  );
});
test('only staff can list submitted briefs and set their review status', async () => {
  const { store, records } = memory(),
    brief = valid();
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 0 });
  await call(store, owner, { op: 'brief.submit', id: brief.id, expectedVersion: 1, website: '' });
  await assert.rejects(call(store, other, { op: 'briefs.list' }), /Staff sign-in/);
  await assert.rejects(
    call(store, owner, { op: 'brief.status', id: brief.id, status: 'Confirmed' }),
    /Staff sign-in/,
  );
  const list = (await call(store, staff, { op: 'briefs.list' })).briefs;
  assert.ok(Array.isArray(list));
  assert.equal(list[0].metrics.customer, brief.contact.name);
  assert.equal(list[0].metrics.budget, brief.budget);
  assert.equal(list[0].metrics.email, undefined);
  const oldIndex = structuredClone(records.get('submissions/' + brief.id)!);
  delete oldIndex.metrics;
  records.set('submissions/' + brief.id, oldIndex);
  const oldList = (await call(store, staff, { op: 'briefs.list' })).briefs;
  assert.ok(Array.isArray(oldList));
  assert.deepEqual(oldList[0].metrics, list[0].metrics);
  assert.equal(oldIndex.metrics, undefined);
  assert.equal((await call(store, staff, { op: 'brief.get', id: brief.id })).status, 'New');
  await call(store, staff, { op: 'brief.status', id: brief.id, status: 'Contacted' });
  assert.equal((await call(store, staff, { op: 'brief.get', id: brief.id })).status, 'Contacted');
});
test('staff access requires a signed staff claim or a verified allowlisted email', () => {
  assert.equal(
    staffAccess({ email: 'owner@example.com', email_verified: false }, 'owner@example.com'),
    false,
  );
  assert.equal(
    staffAccess({ email: 'stranger@example.com', email_verified: true }, 'owner@example.com'),
    false,
  );
  assert.equal(
    staffAccess({ email: 'Owner@example.com', email_verified: true }, 'owner@example.com'),
    true,
  );
  assert.equal(staffAccess({ staff: 'true' }, ''), false);
  assert.equal(staffAccess({ staff: true }, ''), true);
});
test('a visitor lists only briefs owned by the verified account', async () => {
  const { store } = memory(),
    first = valid(),
    second = valid();
  await call(store, owner, { op: 'draft.save', brief: first, expectedVersion: 0 });
  await call(store, other, { op: 'draft.save', brief: second, expectedVersion: 0 });
  const response = await call(store, owner, { op: 'drafts.list' });
  const briefs = response.briefs as { brief: { id: string } }[];
  assert.deepEqual(
    briefs.map((record) => record.brief.id),
    [first.id],
  );
  assert.equal(
    briefRequestSchema.safeParse({ op: 'drafts.list', ownerId: other.uid }).success,
    false,
  );
});
test('chunked uploads verify actual image bytes and ownership; completed images attach to a submitted brief', async () => {
  const { store } = memory(),
    brief = valid();
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 0 });
  const bytes = await sharp({
    create: { width: 24, height: 16, channels: 3, background: '#dce2d9' },
  })
    .png()
    .toBuffer();
  const file = { name: 'reference.png', type: 'image/png', size: bytes.length };
  const upload = await call(store, owner, { op: 'upload.start', briefId: brief.id, file });
  await assert.rejects(
    call(store, other, {
      op: 'upload.chunk',
      briefId: brief.id,
      id: upload.id,
      index: 0,
      data: bytes.toString('base64'),
    }),
    /not available/,
  );
  await assert.rejects(
    call(store, owner, { op: 'upload.complete', briefId: brief.id, id: upload.id }),
    /missing/,
  );
  await call(store, owner, {
    op: 'upload.chunk',
    briefId: brief.id,
    id: upload.id,
    index: 0,
    data: bytes.toString('base64'),
  });
  const completed = await call(store, owner, {
    op: 'upload.complete',
    briefId: brief.id,
    id: upload.id,
  });
  assert.equal(completed.width, 24);
  brief.inspiration.photos = [String(upload.id)];
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 1 });
  await assert.rejects(
    call(store, owner, { op: 'upload.delete', briefId: brief.id, id: upload.id }),
    /Remove the image from the draft/,
  );
  await call(store, owner, { op: 'brief.submit', id: brief.id, expectedVersion: 2, website: '' });
  const read = await call(store, staff, {
    op: 'upload.read',
    briefId: brief.id,
    id: upload.id,
    index: 0,
  });
  assert.equal(read.data, bytes.toString('base64'));
  await assert.rejects(
    call(store, owner, { op: 'upload.delete', briefId: brief.id, id: upload.id }),
    /submitted/,
  );
});
test('uploads reject oversized files, MIME forgery, incomplete parts, and more than eight images', async () => {
  const { store } = memory(),
    brief = valid();
  await call(store, owner, { op: 'draft.save', brief, expectedVersion: 0 });
  assert.equal(
    photoMetadataSchema.safeParse({
      name: 'large.png',
      type: 'image/png',
      size: MAX_PHOTO_BYTES + 1,
    }).success,
    false,
  );
  assert.equal(
    photoMetadataSchema.safeParse({ name: 'limit.png', type: 'image/png', size: MAX_PHOTO_BYTES })
      .success,
    true,
  );
  const bytes = Buffer.from('This is not a PNG image.');
  const upload = await call(store, owner, {
    op: 'upload.start',
    briefId: brief.id,
    file: { name: 'fake.png', type: 'image/png', size: bytes.length },
  });
  await assert.rejects(
    call(store, owner, {
      op: 'upload.chunk',
      briefId: brief.id,
      id: upload.id,
      index: 1,
      data: bytes.toString('base64'),
    }),
    /incomplete/,
  );
  await call(store, owner, {
    op: 'upload.chunk',
    briefId: brief.id,
    id: upload.id,
    index: 0,
    data: bytes.toString('base64'),
  });
  await assert.rejects(
    call(store, owner, { op: 'upload.complete', briefId: brief.id, id: upload.id }),
    /contents do not match/,
  );
  for (let i = 1; i < 8; i++)
    await call(store, owner, {
      op: 'upload.start',
      briefId: brief.id,
      file: { name: 'test.png', type: 'image/png', size: 100 },
    });
  await assert.rejects(
    call(store, owner, {
      op: 'upload.start',
      briefId: brief.id,
      file: { name: 'extra.png', type: 'image/png', size: 100 },
    }),
    /eight inspiration/,
  );
  await call(store, owner, { op: 'upload.delete', briefId: brief.id, id: upload.id });
  const unchanged = await call(store, owner, { op: 'draft.get', id: brief.id });
  assert.equal(
    unchanged.version,
    1,
    'Deleting a detached upload must not invalidate a draft save.',
  );
  const next = await call(store, owner, {
    op: 'upload.start',
    briefId: brief.id,
    file: { name: 'replacement.png', type: 'image/png', size: 100 },
  });
  assert.ok(next.id);
});
test('the transaction rate limiter rejects concurrent excess requests and does not store the IP address', async () => {
  const { store, records } = memory();
  const results = await Promise.allSettled(
    Array.from({ length: 6 }, () =>
      rateLimit(
        store,
        'address:192.0.2.1',
        'test-secret-32-characters-or-more',
        5,
        600000,
        1000000,
      ),
    ),
  );
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 5);
  assert.equal(JSON.stringify([...records]).includes('192.0.2.1'), false);
  await rateLimit(
    store,
    'address:192.0.2.1',
    'test-secret-32-characters-or-more',
    5,
    600000,
    1600001,
  );
});
test('the HTTP handler rejects anonymous, cross-origin and non-POST requests before opening Firebase', async () => {
  for (const [request, expected] of [
    [
      {
        method: 'POST',
        headers: { host: 'handa.example', 'content-type': 'application/json' },
        body: { op: 'session' },
      },
      401,
    ],
    [
      {
        method: 'POST',
        headers: { host: 'handa.example', origin: 'https://other.example' },
        body: {},
      },
      403,
    ],
    [{ method: 'GET', headers: {} }, 405],
  ] as const) {
    let status = 0;
    const headers: Record<string, unknown> = {};
    const response = {
      setHeader(key: string, value: unknown) {
        headers[key] = value;
      },
      status(code: number) {
        status = code;
        return this;
      },
      json() {},
    };
    await handler(request as unknown as VercelRequest, response as unknown as VercelResponse);
    assert.equal(status, expected);
    assert.equal(headers['Cache-Control'], 'private, no-store');
  }
});
