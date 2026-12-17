import { z } from 'zod';
import { eventDraftRecordSchema } from '../domain/storage-schema';
import { currentSession } from './auth';
import type { EventRecord } from '../domain/types';
const schema = z.object({
  draft: eventDraftRecordSchema,
  step: z.number().int().min(0).max(5),
  furthestStep: z.number().int().min(0).max(5),
  picturePermission: z.boolean(),
  base: eventDraftRecordSchema.optional(),
});
export type FormDraft = z.infer<typeof schema>;
const fields: (keyof EventRecord)[] = [
  'name',
  'date',
  'type',
  'guests',
  'budget',
  'venue',
  'width',
  'height',
  'zones',
  'branch',
  'externalVenue',
  'packageName',
  'designRequest',
  'referenceTags',
  'referenceNotes',
  'contactName',
  'contactEmail',
  'contactPhone',
  'contactConsent',
  'venueUse',
  'inspirationLinks',
  'preferredContact',
  'remotePhotoIds',
  'motif',
  'palette',
  'notes',
];
export function restoreCachedForm(event: EventRecord | undefined, cached: FormDraft | null) {
  if (!cached) return event ? structuredClone(event) : null;
  if (!event) return cached.draft;
  // Restore changed form answers while retaining newer layout and business documents.
  const base = cached.base ?? cached.draft;
  const changed = Object.fromEntries(
    fields
      .filter((field) => JSON.stringify(cached.draft[field]) !== JSON.stringify(base[field]))
      .map((field) => [field, cached.draft[field]]),
  );
  return { ...structuredClone(event), ...changed };
}
const key = (id?: string) => {
  const session = currentSession();
  return `handa.brief-form.v2.${session?.mode === 'firebase' ? session.uid : 'demo'}.${id ?? 'new'}`;
};
export function readFormDraft(id?: string): FormDraft | null {
  try {
    const result = schema.safeParse(JSON.parse(localStorage.getItem(key(id)) ?? 'null'));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
export function saveFormDraft(value: FormDraft, id?: string) {
  localStorage.setItem(key(id), JSON.stringify(value));
}
export function removeFormDraft(id?: string) {
  localStorage.removeItem(key(id));
}
/** Capture ownership before an asynchronous submission can change the active account. */
export function prepareDraftCleanup(draftId: string, slotId?: string) {
  const newKey = key();
  const prefix = newKey.slice(0, -3);
  const keys = new Set([prefix + (slotId ?? 'new'), prefix + draftId, newKey]);
  return () => {
    for (const storageKey of keys) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        if (saved?.draft?.id === draftId) localStorage.removeItem(storageKey);
      } catch {
        // A device storage failure must not hide a successful server submission.
      }
    }
  };
}
export function clearFormDrafts() {
  const prefix = key().slice(0, -3);
  Object.keys(localStorage)
    .filter((value) => value.startsWith(prefix))
    .forEach((value) => localStorage.removeItem(value));
}
