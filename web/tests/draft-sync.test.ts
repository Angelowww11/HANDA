import test from 'node:test';
import assert from 'node:assert/strict';
import { DraftSync } from '../src/services/DraftSync';
import { BriefApiError } from '../src/services/briefApi';
import { createEvent } from '../src/domain/seed';
import { toEventBrief, fromEventBrief } from '../src/domain/brief';
import { workspaceSchema } from '../src/domain/storage-schema';
import { restoreCachedForm } from '../src/services/formDraft';
import { deviceDraftCopy } from '../src/services/draftRecovery';

test('refreshing an acknowledged draft adopts the remote version before the next offline edit', async () => {
  const event = createEvent(),
    versions: number[] = [];
  const sync = new DraftSync({
    online: () => true,
    status() {},
    acknowledged() {},
    async send(body) {
      const request = body as { expectedVersion: number };
      versions.push(request.expectedVersion);
      return { version: request.expectedVersion + 1 };
    },
  });
  await sync.save(event);
  const remote = { ...event, name: 'Saved on another device', remoteVersion: 5 };
  sync.seed(remote);
  await sync.save({ ...remote, notes: 'A later device edit' });
  assert.deepEqual(versions, [0, 5]);
  sync.dispose();
});

test('draft writes serialize and include edits made while the first request is active', async () => {
  const event = createEvent(),
    requests: Record<string, unknown>[] = [],
    acks: number[] = [];
  let release = () => {};
  const first = new Promise<void>((resolve) => (release = resolve));
  const sync = new DraftSync({
    online: () => true,
    status() {},
    acknowledged(_id, version) {
      acks.push(version);
    },
    async send(body) {
      const request = body as Record<string, unknown>;
      requests.push(request);
      if (requests.length === 1) await first;
      return { version: requests.length, status: 'Draft' };
    },
  });
  const saving = sync.save(event);
  await new Promise((resolve) => setTimeout(resolve, 0));
  sync.queue({ ...event, name: 'The latest answer' }, -1);
  release();
  await saving;
  assert.equal(requests.length, 2);
  assert.equal(requests[0].expectedVersion, 0);
  assert.equal(requests[1].expectedVersion, 1);
  assert.equal((requests[1].brief as { name: string }).name, 'The latest answer');
  assert.deepEqual(acks, [1, 2]);
  sync.dispose();
});
test('an offline draft waits and synchronizes when the connection returns', async () => {
  const event = createEvent(),
    states: string[] = [];
  let online = false,
    calls = 0;
  const sync = new DraftSync({
    online: () => online,
    status(_id, value) {
      states.push(value);
    },
    acknowledged() {},
    async send() {
      calls++;
      return { version: 1 };
    },
  });
  sync.queue(event);
  assert.equal(calls, 0);
  assert.equal(states.at(-1), 'Offline, kept on this device');
  online = true;
  await sync.retry();
  assert.equal(calls, 1);
  assert.equal(states.at(-1), 'Saved');
  sync.dispose();
});
test('an identical remote draft recovers a lost acknowledgement without overwriting another version', async () => {
  const event = createEvent();
  let saves = 0,
    version = 0;
  const sync = new DraftSync({
    online: () => true,
    status() {},
    acknowledged(_id, value) {
      version = value;
    },
    async send(body) {
      if ((body as { op: string }).op === 'draft.save') {
        saves++;
        throw new BriefApiError(409, 'Version changed.');
      }
      return { brief: toEventBrief(event), version: 2 };
    },
  });
  await sync.save(event);
  assert.equal(saves, 1);
  assert.equal(version, 2);
  sync.dispose();
});
test('a conflicting remote answer stays intact and the device draft remains available', async () => {
  const event = createEvent(),
    states: string[] = [];
  let saves = 0;
  const sync = new DraftSync({
    online: () => true,
    status(_id, value) {
      states.push(value);
    },
    acknowledged() {
      assert.fail('A conflict cannot acknowledge this device draft.');
    },
    async send(body) {
      if ((body as { op: string }).op === 'draft.save') {
        saves++;
        throw new BriefApiError(409, 'Version changed.');
      }
      return { brief: toEventBrief({ ...event, name: 'Another device answer' }), version: 2 };
    },
  });
  await assert.rejects(sync.save(event), /Version changed/);
  assert.equal(saves, 1);
  assert.match(states.at(-1)!, /Your device keeps/);
  sync.dispose();
});
test('submission saves the latest draft and stops later writes to the submitted brief', async () => {
  const event = createEvent(),
    requests: string[] = [];
  const sync = new DraftSync({
    online: () => true,
    status() {},
    acknowledged() {},
    async send(body) {
      const op = (body as { op: string }).op;
      requests.push(op);
      return op === 'draft.save' ? { version: 1 } : { reference: 'HND-TEST', status: 'New' };
    },
  });
  const submitted = await sync.submit(event, '');
  assert.equal(submitted.reference, 'HND-TEST');
  assert.deepEqual(requests, ['draft.save', 'brief.submit']);
  sync.queue({ ...event, name: 'A later edit' }, -1);
  await sync.flush(event.id);
  assert.equal(requests.length, 2);
  sync.dispose();
});
test('incomplete answers remain valid device drafts while confirmed records retain their constraints', () => {
  const event = createEvent({ name: '', date: '', guests: 0, width: 0, briefConfirmed: false });
  const state = { schema: 1, events: [event], selectedId: event.id, role: 'customer' };
  assert.equal(workspaceSchema.safeParse(state).success, true);
  assert.equal(
    workspaceSchema.safeParse({ ...state, events: [{ ...event, briefConfirmed: true }] }).success,
    false,
  );
  const brief = toEventBrief(createEvent());
  const restored = fromEventBrief(brief, { version: 3, status: 'Draft' });
  assert.equal(restored.id, brief.id);
  assert.equal(restored.remoteVersion, 3);
  assert.equal(restored.briefConfirmed, false);
  assert.deepEqual(restored.placements, brief.layout.items);
});
test('restoring changed brief answers retains newer layout and document records', () => {
  const base = createEvent({ name: 'Original', contactEmail: 'original@example.com' });
  const cached = {
    base,
    draft: { ...base, name: 'The unfinished answer' },
    step: 2,
    furthestStep: 2,
    picturePermission: false,
  };
  const current = {
    ...base,
    designVersion: 2,
    contactEmail: 'new@example.com',
    placements: [{ id: 'new-chair', itemId: 'chair', x: 3, y: 5, rotation: 0 }],
  };
  const restored = restoreCachedForm(current, cached)!;
  assert.equal(restored.name, 'The unfinished answer');
  assert.equal(restored.contactEmail, 'new@example.com');
  assert.equal(restored.designVersion, 2);
  assert.deepEqual(restored.placements, current.placements);
});

test('retry saves the newest answers after a temporary service failure', async () => {
  const event = createEvent({ remoteVersion: 4 }),
    requests: { expectedVersion: number; brief: { name: string } }[] = [];
  const sync = new DraftSync({
    online: () => true,
    status() {},
    acknowledged() {},
    async send(body) {
      requests.push(body as (typeof requests)[number]);
      if (requests.length === 1) throw new BriefApiError(503, 'The service cannot connect.');
      return { version: 5 };
    },
  });
  await assert.rejects(sync.save(event), /cannot connect/);
  await sync.save({ ...event, name: 'The latest device answers' });
  assert.deepEqual(
    requests.map((request) => request.expectedVersion),
    [4, 4],
  );
  assert.equal(requests[1].brief.name, 'The latest device answers');
  sync.dispose();
});

test('a conflict stops repeated writes until both versions have been preserved', async () => {
  const event = createEvent({ remoteVersion: 1 }),
    remote = {
      brief: toEventBrief({ ...event, name: 'Cloud answers' }),
      version: 3,
      status: 'Draft' as const,
    };
  let saves = 0;
  const sync = new DraftSync({
    online: () => true,
    status() {},
    acknowledged() {},
    async send(body) {
      if ((body as { op: string }).op === 'draft.get') return remote;
      saves++;
      if (saves === 1) throw new BriefApiError(409, 'Version changed.');
      assert.equal((body as { expectedVersion: number }).expectedVersion, 3);
      return { version: 4 };
    },
  });
  await assert.rejects(sync.save(event), /Version changed/);
  sync.queue({ ...event, name: 'More device answers' }, 0);
  await sync.retry();
  assert.equal(saves, 1);
  assert.equal(sync.conflict(event.id)?.brief.name, 'Cloud answers');
  const exposed = sync.conflict(event.id)!;
  exposed.brief.name = 'Changed outside the coordinator';
  assert.equal(sync.conflict(event.id)?.brief.name, 'Cloud answers');
  sync.acceptSaved(fromEventBrief(remote.brief, remote));
  assert.equal(sync.conflict(event.id), null);
  await sync.save({ ...fromEventBrief(remote.brief, remote), notes: 'A later edit' });
  assert.equal(saves, 2);
  sync.dispose();
});

test('a recovery copy keeps answers and the exact layout without copying approvals', () => {
  const source = createEvent({
    name: '',
    guests: 0,
    contactConsent: true,
    remoteVersion: 8,
    submissionReference: 'HND-EXISTING',
    briefConfirmed: true,
    remotePhotoIds: [crypto.randomUUID()],
    requestReviewed: 'Approved',
    amendments: [],
    payments: [],
    activity: [{ text: 'Confirmed', at: '2026-12-17' }],
  });
  source.placements = [
    {
      id: 'table-a',
      itemId: 'round-set',
      x: 3,
      y: 4,
      rotation: 15,
      tableNumber: 7,
      chairCount: 5,
      customColor: '#355744',
      cushionColor: '#bb934e',
    },
  ];
  source.quote = { approved: true } as never;
  const before = structuredClone(source),
    id = crypto.randomUUID(),
    copy = deviceDraftCopy(source, id);
  assert.deepEqual(source, before);
  assert.equal(copy.id, id);
  assert.equal(copy.guests, 0);
  assert.equal(copy.contactConsent, true);
  assert.deepEqual(copy.placements, source.placements);
  assert.notEqual(copy.placements, source.placements);
  assert.equal(copy.submissionReference, undefined);
  assert.equal(copy.remoteVersion, undefined);
  assert.equal(copy.remotePhotoIds, undefined);
  assert.equal(copy.quote, undefined);
  assert.equal(copy.requestReviewed, undefined);
  assert.equal(copy.briefConfirmed, false);
  assert.equal(copy.syncDirty, true);
  assert.deepEqual(copy.activity, []);
});

test('reconnection keeps incomplete answers local without sending an older queued draft', async () => {
  const event = createEvent(),
    states: string[] = [];
  let online = false,
    calls = 0;
  const sync = new DraftSync({
    online: () => online,
    acknowledged() {},
    status(_id, message) {
      states.push(message);
    },
    async send() {
      calls++;
      return { version: 1 };
    },
  });
  try {
    sync.queue(event);
    sync.queue({ ...event, guests: 0 });
    online = true;
    await sync.retry();
    assert.equal(calls, 0, 'An incomplete latest draft cannot send its older valid answers.');
    assert.equal(states.at(-1), 'Saved on this device');
    await sync.save({ ...event, guests: 88 });
    assert.equal(calls, 1);
    assert.equal(states.at(-1), 'Saved');
  } finally {
    sync.dispose();
  }
});

test('a pending acknowledgement cannot mark newer incomplete answers as saved online', async () => {
  const event = createEvent(),
    states: string[] = [],
    requests: { expectedVersion: number; brief: { guestCount: number } }[] = [];
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const sync = new DraftSync({
    online: () => true,
    acknowledged() {},
    status(_id, message) {
      states.push(message);
    },
    async send(body) {
      requests.push(body as (typeof requests)[number]);
      if (requests.length === 1) await pending;
      return { version: requests.length };
    },
  });
  try {
    const saving = sync.save(event);
    await new Promise((resolve) => setTimeout(resolve, 0));
    sync.queue({ ...event, guests: 0 });
    release();
    await saving;
    assert.equal(states.at(-1), 'Saved on this device');
    await sync.retry();
    assert.equal(requests.length, 1);
    assert.equal(states.at(-1), 'Saved on this device');
    await sync.save({ ...event, guests: 88 });
    assert.deepEqual(
      requests.map((request) => request.expectedVersion),
      [0, 1],
    );
    assert.equal(requests[1].brief.guestCount, 88);
    assert.equal(states.at(-1), 'Saved');
  } finally {
    release();
    sync.dispose();
  }
});
