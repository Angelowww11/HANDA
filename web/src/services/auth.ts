export type DemoSession = { name: string; expiresAt: number; mode: 'demo' };

/** Replace this adapter with server sessions when production authentication is added. */
export interface AuthGateway {
  signIn(name: string): Promise<void>;
  signOut(): Promise<void>;
}

const key = 'handa.demo-session.v1';
const changed = 'handa-session-change';
export function sessionSnapshot(): string | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as DemoSession;
    return value.mode === 'demo' && typeof value.name === 'string' && value.expiresAt > Date.now()
      ? raw
      : null;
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
    window.dispatchEvent(new Event(changed));
  },
};

export const workspaceRoutes = new Set([
  'overview',
  'events',
  'create',
  'studio',
  'quotes',
  'agreements',
  'payments',
  'analytics',
]);
export function workspaceDestination(hash: string) {
  const route = hash.replace(/^#/, '').split('?')[0];
  if (workspaceRoutes.has(route)) return route;
  const next = new URLSearchParams(hash.split('?')[1]).get('next') ?? 'overview';
  return workspaceRoutes.has(next) ? next : 'overview';
}
