import { randomUUID } from 'node:crypto';
import { firebaseServices } from '../server/firebase.ts';
import { firestoreStore } from '../server/store.ts';
import { briefService } from '../server/briefService.ts';
import { toEventBrief } from '../src/domain/brief.ts';
import { createEvent } from '../src/domain/seed.ts';
const tokens: string[] = [];
const id = randomUUID();
let stage = 'identity',
  written = false;
const url = `https://identitytoolkit.googleapis.com/v1/accounts:`;
const key = process.env.VITE_FIREBASE_API_KEY;
let db: ReturnType<typeof firebaseServices>['db'] | undefined;
async function account() {
  const response = await fetch(url + 'signUp?key=' + key, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ returnSecureToken: true }),
  });
  const result = await response.json();
  if (!response.ok) throw Error('Anonymous sign-in failed: ' + result.error?.message);
  tokens.push(result.idToken);
  return result;
}
try {
  const services = firebaseServices();
  db = services.db;
  const claims = JSON.parse(
    Buffer.from(process.env.VERCEL_OIDC_TOKEN!.split('.')[1], 'base64url').toString(),
  );
  console.log(
    JSON.stringify({
      issuer: claims.iss,
      project: claims.project,
      environment: claims.environment,
    }),
  );
  const first = await account();
  await services.auth.verifyIdToken(first.idToken, true);
  console.log('Firebase anonymous sign-in and server token verification pass.');
  stage = 'private-storage';
  const store = firestoreStore(db);
  const brief = toEventBrief(
    createEvent({
      id,
      name: 'HANDA automated cloud check',
      date: '2027-02-10',
      contactName: 'Automated check',
      contactEmail: 'qa@example.com',
      contactConsent: true,
    }),
  );
  const actor = { uid: first.localId, staff: false };
  await briefService(store, actor, { op: 'draft.save', brief, expectedVersion: 0 });
  written = true;
  const saved = await briefService(store, actor, { op: 'draft.get', id });
  if (saved.version !== 1) throw Error('The cloud version does not match.');
  const second = await account();
  let rejected = false;
  try {
    await briefService(store, { uid: second.localId, staff: false }, { op: 'draft.get', id });
  } catch {
    rejected = true;
  }
  if (!rejected) throw Error('Another visitor can read the private draft.');
  const ownList = await briefService(store, actor, { op: 'drafts.list' });
  const otherList = await briefService(
    store,
    { uid: second.localId, staff: false },
    { op: 'drafts.list' },
  );
  if (
    !(ownList.briefs as { brief: { id: string } }[]).some((record) => record.brief.id === id) ||
    (otherList.briefs as unknown[]).length !== 0
  )
    throw Error('The cloud list does not enforce draft ownership.');
  const direct = await fetch(
    `https://firestore.googleapis.com/v1/projects/handa-bd618/databases/(default)/documents/briefs/${id}`,
    { headers: { Authorization: 'Bearer ' + first.idToken } },
  );
  if (direct.status !== 403) throw Error('The browser can bypass the private API.');
  console.log('Keyless Firestore write, read, ownership, version, and closed browser rules pass.');
  stage = 'submission';
  const submitted = await briefService(store, actor, {
    op: 'brief.submit',
    id,
    expectedVersion: 1,
    website: '',
  });
  if (submitted.status !== 'New') throw Error('The cloud submission did not complete.');
  console.log('The real Firestore submission and version snapshot pass.');
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(
    JSON.stringify({
      stage,
      error: message.replace(
        /[A-Za-z0-9_\-]{80,}\.[A-Za-z0-9_\-]{80,}\.[A-Za-z0-9_\-]+/g,
        '[redacted]',
      ),
    }),
  );
  process.exitCode = 1;
} finally {
  for (const token of tokens) {
    const removed = await fetch(url + 'delete?key=' + key, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    });
    if (!removed.ok) {
      console.error('The cloud test account needs cleanup.');
      process.exitCode = 1;
    }
  }
  if (db && written) {
    for (const path of [`briefs/${id}`, `layouts/${id}`, `submissions/${id}`, `uploads/${id}`]) {
      try {
        await db.recursiveDelete(db.doc(path));
      } catch {
        console.error('Cloud test cleanup needs another attempt: ' + path);
        process.exitCode = 1;
      }
    }
  }
}
