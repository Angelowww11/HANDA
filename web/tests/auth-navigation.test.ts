import test from 'node:test';
import assert from 'node:assert/strict';
import { workspaceDestination } from '../src/services/auth';

const id = 'b539cf81-a704-4696-b53f-168bf385a621';
test('sign-in preserves a specific saved brief and rejects external destinations', () => {
  assert.equal(workspaceDestination(`#create?draft=${id}`), `create?draft=${id}`);
  assert.equal(workspaceDestination(`#signin?next=${encodeURIComponent(`create?draft=${id}`)}`), `create?draft=${id}`);
  assert.equal(workspaceDestination(`#signin?next=create&draft=${id}`), `create?draft=${id}`);
  assert.equal(workspaceDestination('#signin?next=staff'), 'staff');
  assert.equal(workspaceDestination('#signin?next=https%3A%2F%2Fexample.com'), 'overview');
  assert.equal(workspaceDestination('#signin?next=create&draft=invalid'), 'create');
  assert.equal(workspaceDestination('#studio'), 'studio');
});
