import { placementsSchema } from '../domain/storage-schema';
import { withTableNumbers } from '../domain/catalog';
import type { EventRecord, Placement } from '../domain/types';
import { currentSession } from './auth';
const prefix = () => {
  const session = currentSession();
  return session?.mode === 'firebase'
    ? `handa.plan-draft.v2.${session.uid}.`
    : 'handa.plan-draft.v1.';
};
const key = (id: string) => prefix() + id;
export function readPlanDraft(event: EventRecord): Placement[] {
  try {
    const current = localStorage.getItem(key(event.id));
    const legacy = localStorage.getItem(`handa.plan-draft.v1.${event.id}`);
    const draft = JSON.parse(current ?? legacy ?? 'null');
    if (draft?.version === event.designVersion) {
      const result = placementsSchema.safeParse(draft.placements);
      if (result.success) {
        if (!current && legacy) {
          try {
            localStorage.setItem(key(event.id), legacy);
          } catch {
            /* Keep the recoverable legacy copy. */
          }
        }
        return withTableNumbers(result.data);
      }
    }
  } catch {
    /* Keep the saved event when a device draft is unavailable. */
  }
  return withTableNumbers(event.placements);
}
export function writePlanDraft(event: EventRecord, placements: Placement[]) {
  localStorage.setItem(key(event.id), JSON.stringify({ version: event.designVersion, placements }));
}
export function removePlanDraft(id: string) {
  localStorage.removeItem(key(id));
  localStorage.removeItem(`handa.plan-draft.v1.${id}`);
}
export function clearPlanDrafts(ids: string[] = []) {
  Object.keys(localStorage)
    .filter((value) =>
      prefix() === 'handa.plan-draft.v1.'
        ? ids.some((id) => value === prefix() + id)
        : value.startsWith(prefix()) || ids.some((id) => value === `handa.plan-draft.v1.${id}`),
    )
    .forEach((value) => localStorage.removeItem(value));
}
