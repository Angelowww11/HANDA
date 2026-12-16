import type { VercelRequest, VercelResponse } from '@vercel/node';
import { briefRequestSchema } from '../src/domain/brief.js';
import { firebaseServices } from '../server/firebase.js';
import { firestoreStore } from '../server/store.js';
import { ApiError, rateLimit, staffAccess } from '../server/policy.js';
import { briefService } from '../server/briefService.js';

export default async function handler(request: VercelRequest, response: VercelResponse) {
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Vary', 'Authorization');
  try {
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      throw new ApiError(405, 'Use a POST request.');
    }
    if (request.headers.origin) {
      let host = '';
      try {
        host = new URL(request.headers.origin).host;
      } catch {
        throw new ApiError(403, 'This website cannot use the private brief service.');
      }
      if (host !== request.headers.host)
        throw new ApiError(403, 'This website cannot use the private brief service.');
    }
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer '))
      throw new ApiError(401, 'Sign in to save or submit your brief.');
    if (!request.headers['content-type']?.startsWith('application/json'))
      throw new ApiError(415, 'Send the request as JSON.');
    const body = typeof request.body === 'string' ? JSON.parse(request.body) : request.body;
    if (Buffer.byteLength(JSON.stringify(body) ?? '') > 1_100_000)
      throw new ApiError(413, 'This request is too large. Upload images in parts.');
    const parsed = briefRequestSchema.safeParse(body);
    if (!parsed.success) {
      response
        .status(400)
        .json({
          error: parsed.error.issues[0].message,
          field: parsed.error.issues[0].path.join('.'),
        });
      return;
    }
    const { auth, db } = firebaseServices();
    let token;
    try {
      token = await auth.verifyIdToken(authorization.slice(7), true);
    } catch {
      throw new ApiError(401, 'Your sign-in expired. Sign in again to continue.');
    }
    const actor = { uid: token.uid, staff: staffAccess(token, process.env.STAFF_EMAILS ?? '') };
    const store = firestoreStore(db),
      secret = process.env.RATE_LIMIT_SECRET;
    if (!secret || secret.length < 32) throw Error('The request limiter is not configured.');
    const address = String(
      request.headers['x-vercel-forwarded-for'] ??
        request.headers['x-forwarded-for'] ??
        request.socket.remoteAddress ??
        'unknown',
    )
      .split(',')[0]
      .trim();
    await rateLimit(store, `user:${actor.uid}`, secret, 600, 600_000);
    await rateLimit(store, `address:${address}`, secret, 1800, 600_000);
    if (parsed.data.op === 'brief.submit') {
      await rateLimit(store, `submit-user:${actor.uid}`, secret, 6, 3600_000);
      await rateLimit(store, `submit-address:${address}`, secret, 30, 3600_000);
    }
    const result = await briefService(store, actor, parsed.data);
    response.status(200).json(result);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 429) response.setHeader('Retry-After', '600');
      response.status(error.status).json({ error: error.message });
      return;
    }
    if (error instanceof SyntaxError) {
      response.status(400).json({ error: 'This request contains invalid JSON.' });
      return;
    }
    console.error('HANDA private request failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    response
      .status(503)
      .json({
        error:
          'The private brief service cannot connect. Keep this draft on your device and try again.',
      });
  }
}
