import { z } from 'zod';
import { catalog } from '../domain/catalog';
import { preferences } from '../domain/composeLayout';
import type { EventRecord } from '../domain/types';
import { currentSession } from './auth';

// Only an authenticated same-origin server may call an external provider.
// No contact fields, prices, photographs, event IDs or credentials enter the prompt.
export const aiAvailable = import.meta.env?.VITE_VENUE_ASSISTANT === 'true';
export const assistantResponse = z
  .object({
    answer: z.string().max(800),
    arrangement: z.enum(preferences),
    items: z.array(z.string().refine((id) => catalog.some((item) => item.id === id))).max(10),
  })
  .strict();
async function firebaseIdentity() {
  const session = currentSession();
  if (session?.mode !== 'firebase') throw Error('Sign in to use the connected assistant.');
  const { readyFirebase } = await import('./firebaseClient');
  const auth = await readyFirebase();
  if (auth.currentUser?.uid !== session.uid) throw Error('Sign in again.');
  return auth.currentUser;
}
export async function askDesigner(event: EventRecord, question: string) {
  if (!aiAvailable) throw Error('The assistant is unavailable.');
  const identity = await firebaseIdentity();
  const { width, height, zones, guests, budget, motif, palette, type, packageName } = event;
  const request = await fetch('/api/venue-assistant', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + (await identity.getIdToken()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      question,
      width,
      height,
      zones: zones?.map(({ x, y, width, height }) => ({ x, y, width, height })),
      guests,
      budget,
      motif,
      palette,
      type,
      packageName,
    }),
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!request.ok || !sameAccount(identity.uid)) throw Error('The assistant is unavailable.');
  return assistantResponse.parse(await request.json());
}

function sameAccount(uid: string) {
  const session = currentSession();
  return session?.mode === 'firebase' && session.uid === uid;
}
export const previewAvailable = import.meta.env?.VITE_VENUE_PREVIEW === 'true';
export function previewPayload(event: EventRecord) {
  const { type, width, height, guests, designRequest, motif, palette, placements, zones } = event;
  return {
    type,
    width,
    height,
    guests,
    designRequest,
    motif,
    palette,
    zones: zones?.map(({ x, y, width, height }) => ({ x, y, width, height })),
    items: placements.map(
      ({ itemId, x, y, rotation, chairCount, customColor, chairColor, cushionColor, finish }) => ({
        itemId,
        x,
        y,
        rotation,
        chairCount,
        customColor,
        chairColor,
        cushionColor,
        finish,
      }),
    ),
  };
}

export async function generatePreview(event: EventRecord) {
  if (!previewAvailable) throw Error('The preview service is unavailable.');
  const identity = await firebaseIdentity();
  const response = await fetch('/api/venue-preview', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + (await identity.getIdToken()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(previewPayload(event)),
    signal: AbortSignal.timeout(60000),
    redirect: 'error',
    cache: 'no-store',
  });
  if (!response.ok || !sameAccount(identity.uid)) throw Error('The preview is unavailable.');
  const image = await response.blob();
  if (
    !['image/jpeg', 'image/webp', 'image/png'].includes(image.type) ||
    !image.size ||
    image.size > 8000000
  )
    throw Error('Invalid image.');
  return image;
}
