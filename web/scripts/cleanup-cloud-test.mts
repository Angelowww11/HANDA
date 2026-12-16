import { firebaseServices } from '../server/firebase.ts';
const uid = process.argv[2];
if (!uid || !/^[A-Za-z0-9_-]{10,128}$/.test(uid))
  throw Error('Provide the temporary QA account ID.');
const { auth, db } = firebaseServices();
const user = await auth.getUser(uid);
if (!user.email?.startsWith('handa-qa-') || !user.email.endsWith('@example.com'))
  throw Error('Cleanup is restricted to temporary HANDA QA accounts.');
const records = await db.collection('briefs').where('ownerId', '==', uid).get();
for (const record of records.docs) {
  for (const collection of ['briefs', 'layouts', 'submissions', 'uploads'])
    await db.recursiveDelete(db.doc(`${collection}/${record.id}`));
}
console.log(`Removed ${records.size} temporary QA briefs.`);
