import { placementsSchema } from '../domain/storage-schema';
import { withTableNumbers } from '../domain/catalog';
import type { EventRecord, Placement } from '../domain/types';
const key = (id: string) => `handa.plan-draft.v1.${id}`;
export function readPlanDraft(event: EventRecord): Placement[] {
  try {
    const draft = JSON.parse(localStorage.getItem(key(event.id)) ?? 'null');
    if (draft?.version === event.designVersion) {
      const result = placementsSchema.safeParse(draft.placements);
      if (result.success) return withTableNumbers(result.data);
    }
  } catch {
    /* Keep the saved event when a device draft is unavailable. */
  }
  return withTableNumbers(event.placements);
}
export function writePlanDraft(event: EventRecord, placements: Placement[]) {
  localStorage.setItem(key(event.id), JSON.stringify({ version: event.designVersion, placements }));
}
export function clearPlanDrafts() {
  Object.keys(localStorage)
    .filter((value) => value.startsWith('handa.plan-draft.v1.'))
    .forEach((value) => localStorage.removeItem(value));
}
