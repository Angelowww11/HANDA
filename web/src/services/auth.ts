export type DemoSession = { name: string; expiresAt: number; mode: 'demo' };
export type FirebaseSession = {
  name: string;
  uid: string;
  anonymous: boolean;
  expiresAt: number;
  mode: 'firebase';
};
export type PlanningSession = DemoSession | FirebaseSession;
export const firebaseConfigured = !!import.meta.env?.VITE_FIREBASE_API_KEY;
const firebaseKey = 'handa.firebase-session.v1';
export function firebaseSession(): FirebaseSession | null {
  try {
    const session = JSON.parse(localStorage.getItem(firebaseKey) ?? 'null');
    return session?.mode === 'firebase' &&
      typeof session.uid === 'string' &&
      typeof session.name === 'string'
      ? session
      : null;
  } catch {
    return null;
  }
}
export function storeFirebaseSession(session: FirebaseSession | null) {
  if (session) localStorage.setItem(firebaseKey, JSON.stringify(session));
  else localStorage.removeItem(firebaseKey);
  window.dispatchEvent(new Event(changed));
}
export function useFirebaseSession() {
  sessionStorage.removeItem(key);
  window.dispatchEvent(new Event(changed));
}
const firebaseSnapshot = () => {
  const session = firebaseSession();
  return session ? JSON.stringify(session) : null;
};

/** The demo session remains separate from Firebase identity and staff access. */
export interface AuthGateway {
  signIn(name: string): Promise<void>;
  signOut(): Promise<void>;
}

const key = 'handa.demo-session.v1';
const changed = 'handa-session-change';
export function sessionSnapshot(): string | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return firebaseSnapshot();
    const value = JSON.parse(raw) as DemoSession;
    return value.mode === 'demo' && typeof value.name === 'string' && value.expiresAt > Date.now()
      ? raw
      : firebaseSnapshot();
  } catch {
    return null;
  }
}
export function subscribeSession(callback: () => void) {
  window.addEventListener(changed, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(changed, callback);
    window.removeEventListener('storage', callback);
  };
}
export const demoAuth: AuthGateway = {
  async signIn(name) {
    const session: DemoSession = {
      name: name.trim().slice(0, 60) || 'Guest planner',
      mode: 'demo',
      expiresAt: Date.now() + 12 * 60 * 60 * 1000,
    };
    sessionStorage.setItem(key, JSON.stringify(session));
    window.dispatchEvent(new Event(changed));
  },
  async signOut() {
    sessionStorage.removeItem(key);
    if (firebaseSession()) await (await import('./firebaseClient')).signOutFirebase();
    window.dispatchEvent(new Event(changed));
  },
};
export function currentSession(): PlanningSession | null {
  try {
    return JSON.parse(sessionSnapshot() ?? 'null');
  } catch {
    return null;
  }
}
export function restoreFirebaseSession() {
  if (firebaseConfigured && firebaseSession())
    void import('./firebaseClient').then((module) => module.readyFirebase()).catch(() => undefined);
}

export const workspaceRoutes = new Set([
  'overview',
  'events',
  'create',
  'studio',
  'quotes',
  'agreements',
  'payments',
  'analytics',
  'staff',
]);
export function workspaceDestination(hash: string) {
  const [route, ...query] = hash.replace(/^#/, '').split('?');
  const parameters = new URLSearchParams(query.join('?'));
  const target = workspaceRoutes.has(route) ? `${route}?${parameters}` : parameters.get('next') ?? 'overview';
  const [destination, ...details] = target.split('?');
  if (!workspaceRoutes.has(destination)) return 'overview';
  const draft = new URLSearchParams(details.join('?')).get('draft') ?? parameters.get('draft');
  return destination === 'create' && draft && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(draft)
    ? `create?draft=${encodeURIComponent(draft)}`
    : destination;
}

export function authMessage(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  const messages: Record<string, string> = {
    'auth/invalid-credential':
      'The email or password does not match. Check both fields, then try again.',
    'auth/email-already-in-use':
      'This email has an account. Use Sign in to open your saved briefs.',
    'auth/weak-password': 'Use a password with at least eight characters.',
    'auth/network-request-failed':
      'The connection stopped. Your device keeps the draft. Try again when you are online.',
    'auth/too-many-requests': 'Too many sign-in attempts. Wait a few minutes, then try again.',
    'auth/invalid-email': 'Enter a valid email address.',
  };
  return messages[code] ?? 'Sign-in could not finish. Check your connection, then try again.';
}
