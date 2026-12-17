import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvent } from '../src/domain/seed';
import { prepareDraftCleanup, readFormDraft, saveFormDraft } from '../src/services/formDraft';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key(index) {
      return [...values.keys()][index] ?? null;
    },
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
    clear() {
      values.clear();
    },
  };
}
function withStorage(run: () => void) {
  const names = ['localStorage', 'sessionStorage'] as const;
  const original = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name));
  try {
    for (const name of names)
      Object.defineProperty(globalThis, name, { value: memoryStorage(), configurable: true });
    run();
  } finally {
    names.forEach((name, index) => {
      if (original[index]) Object.defineProperty(globalThis, name, original[index]!);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
}
const account = (uid: string) =>
  localStorage.setItem(
    'handa.firebase-session.v1',
    JSON.stringify({ mode: 'firebase', uid, name: 'QA', anonymous: false }),
  );
const form = (name: string) => ({
  draft: createEvent({ name }),
  step: 0,
  furthestStep: 0,
  picturePermission: false,
});

test('one captured account owns every cleanup slot', () =>
  withStorage(() => {
    account('account-a');
    const first = form('First account');
    saveFormDraft(first);
    saveFormDraft(first, first.draft.id);
    account('account-b');
    const second = form('Second account');
    saveFormDraft(second);
    const getItem = localStorage.getItem.bind(localStorage);
    let reads = 0;
    localStorage.getItem = (key) =>
      key === 'handa.firebase-session.v1'
        ? JSON.stringify({
            mode: 'firebase',
            uid: ++reads === 1 ? 'account-a' : 'account-b',
            name: 'QA',
            anonymous: false,
          })
        : getItem(key);
    const cleanup = prepareDraftCleanup(first.draft.id);
    localStorage.getItem = getItem;
    cleanup();
    assert.equal(readFormDraft()?.draft.id, second.draft.id);
    account('account-a');
    assert.equal(readFormDraft(), null);
    assert.equal(readFormDraft(first.draft.id), null);
  }));

test('submission cleanup stays with its original account after sign-in changes', () =>
  withStorage(() => {
    account('account-a');
    const first = form('First account');
    saveFormDraft(first);
    saveFormDraft(first, first.draft.id);
    const cleanup = prepareDraftCleanup(first.draft.id);
    account('account-b');
    const second = form('Second account');
    saveFormDraft(second);
    saveFormDraft(second, second.draft.id);
    cleanup();
    assert.equal(readFormDraft()?.draft.id, second.draft.id);
    assert.equal(readFormDraft(second.draft.id)?.draft.name, 'Second account');
    account('account-a');
    assert.equal(readFormDraft(), null);
    assert.equal(readFormDraft(first.draft.id), null);
  }));

test('submission cleanup preserves a newer draft in the same account', () =>
  withStorage(() => {
    account('account-a');
    const first = form('Submitted event'),
      next = form('A newer unfinished event');
    saveFormDraft(first);
    saveFormDraft(first, first.draft.id);
    const cleanup = prepareDraftCleanup(first.draft.id, first.draft.id);
    saveFormDraft(next);
    cleanup();
    assert.equal(readFormDraft()?.draft.id, next.draft.id);
    assert.equal(readFormDraft(first.draft.id), null);
  }));

test('device cleanup failure does not turn an accepted submission into a failure', () =>
  withStorage(() => {
    account('account-a');
    const value = form('Accepted event');
    saveFormDraft(value);
    const cleanup = prepareDraftCleanup(value.draft.id);
    localStorage.removeItem = () => {
      throw new Error('Device storage is unavailable.');
    };
    assert.doesNotThrow(cleanup);
    assert.equal(readFormDraft()?.draft.id, value.draft.id);
  }));
