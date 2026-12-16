import { createHmac } from 'node:crypto';
import type { Store } from './store.js';
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export type Actor = { uid: string; staff: boolean };
export function staffAccess(
  token: { email?: string; email_verified?: boolean; staff?: unknown },
  emails: string,
) {
  return (
    token.staff === true ||
    (token.email_verified === true &&
      !!token.email &&
      emails
        .split(',')
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean)
        .includes(token.email.toLowerCase()))
  );
}
export function requireOwner(
  record: Record<string, unknown> | undefined,
  actor: Actor,
  editable = false,
) {
  if (!record || record.ownerId !== actor.uid)
    throw new ApiError(404, 'This draft is not available for your account.');
  if (editable && record.status !== 'Draft')
    throw new ApiError(409, 'This brief is submitted. Start a new draft to request another event.');
}
export async function rateLimit(
  store: Store,
  identity: string,
  secret: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
) {
  const id = createHmac('sha256', secret).update(identity).digest('hex');
  return store.transaction(async (tx) => {
    const path = `rateLimits/${id}`,
      previous = await tx.get(path);
    const start = typeof previous?.start === 'number' ? previous.start : 0;
    const count =
      now - start < windowMs && typeof previous?.count === 'number' ? previous.count : 0;
    if (count >= limit)
      throw new ApiError(429, 'Too many requests. Wait a few minutes, then try again.');
    tx.set(path, { start: now - start < windowMs ? start : now, count: count + 1 });
  });
}
