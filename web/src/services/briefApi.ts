import type { EventBrief } from '../domain/brief';
export class BriefApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}
export type CloudBrief = {
  brief: EventBrief;
  version: number;
  status: 'Draft' | 'New' | 'Contacted' | 'Confirmed';
  reference?: string | null;
};
export async function briefApi<T>(body: unknown): Promise<T> {
  const { readyFirebase } = await import('./firebaseClient');
  const auth = await readyFirebase();
  if (!auth.currentUser)
    throw new BriefApiError(
      401,
      'Sign in to save this brief. Your device keeps the current draft.',
    );
  const token = await auth.currentUser.getIdToken();
  const response = await fetch('/api/handa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new BriefApiError(
      503,
      'The brief service cannot connect. Your device keeps the draft. Try again.',
    );
  const result = await response.json();
  if (!response.ok)
    throw new BriefApiError(
      response.status,
      result.error || 'The brief service cannot finish this request. Try again.',
      result.field,
    );
  return result as T;
}
