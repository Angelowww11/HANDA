import test from 'node:test';
import assert from 'node:assert/strict';
import { DraftSync } from '../src/services/DraftSync';
import { BriefApiError } from '../src/services/briefApi';
import { createEvent } from '../src/domain/seed';
import { toEventBrief, fromEventBrief } from '../src/domain/brief';
import { workspaceSchema } from '../src/domain/storage-schema';
import { restoreCachedForm } from '../src/services/formDraft';

test('refreshing an acknowledged draft adopts the remote version before the next offline edit', async () => {
  const event = createEvent(), versions: number[] = [];
  const sync = new DraftSync({ online: () => true, status() {}, acknowledged() {},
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
