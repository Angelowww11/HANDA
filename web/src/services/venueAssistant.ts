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
export async function askDesigner(event: EventRecord, question: string) {
  const session = currentSession();
  if (!aiAvailable || session?.mode !== 'firebase')
    throw Error('Sign in to use the connected assistant.');
  const { readyFirebase } = await import('./firebaseClient');
  const auth = await readyFirebase();
  if (auth.currentUser?.uid !== session.uid) throw Error('Sign in again.');
  const { width, height, zones, guests, budget, motif, palette, type, packageName } = event;
  const request = await fetch('/api/venue-assistant', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + (await auth.currentUser.getIdToken()),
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
  });
  if (!request.ok) throw Error('The assistant is unavailable.');
  return assistantResponse.parse(await request.json());
}
