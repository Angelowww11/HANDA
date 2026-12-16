import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  onIdTokenChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  linkWithCredential,
  EmailAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { storeFirebaseSession, useFirebaseSession } from './auth';

const app =
  getApps()[0] ??
  initializeApp({
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  });
const auth = getAuth(app);
onIdTokenChanged(auth, (user) => {
  storeFirebaseSession(
    user
      ? {
          mode: 'firebase',
          uid: user.uid,
          name: user.displayName || 'Guest planner',
          anonymous: user.isAnonymous,
          expiresAt: Date.now() + 24 * 3600_000,
        }
      : null,
  );
});
export async function readyFirebase() {
  await auth.authStateReady();
  return auth;
}
async function finish(name: string) {
  const user = auth.currentUser;
  if (user && name.trim() && user.displayName !== name.trim())
    await updateProfile(user, { displayName: name.trim().slice(0, 60) });
  if (user)
    storeFirebaseSession({
      mode: 'firebase',
      uid: user.uid,
      name: user.displayName || 'Guest planner',
      anonymous: user.isAnonymous,
      expiresAt: Date.now() + 24 * 3600_000,
    });
  useFirebaseSession();
}
export async function signInFirebase(email: string, password: string) {
  await readyFirebase();
  await signInWithEmailAndPassword(auth, email.trim(), password);
  await finish('');
}
export async function signUpFirebase(name: string, email: string, password: string) {
  await readyFirebase();
  if (auth.currentUser?.isAnonymous)
    await linkWithCredential(
      auth.currentUser,
      EmailAuthProvider.credential(email.trim(), password),
    );
  else await createUserWithEmailAndPassword(auth, email.trim(), password);
  await finish(name);
}
export async function guestFirebase(name: string) {
  await readyFirebase();
  if (!auth.currentUser) await signInAnonymously(auth);
  await finish(name);
}
export async function verifyFirebaseEmail() {
  await readyFirebase();
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}
export async function resetFirebasePassword(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}
export async function signOutFirebase() {
  await signOut(auth);
  storeFirebaseSession(null);
}
export { authMessage } from './auth';
