import { initialState } from '../domain/seed';
import type { AppState } from '../domain/types';
import { workspaceSchema } from '../domain/storage-schema';
import { clearPlanDrafts } from './planDraft';
const KEY = 'handa.prototype.v1';
export interface WorkspaceRepository {
  load(): AppState;
  save(state: AppState): boolean;
  reset(): AppState;
}
export const localRepository: WorkspaceRepository = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = workspaceSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          const state = parsed.data;
          if (!state.measuredCatalog) {
            for (const e of state.events) {
              const lists = [
                e.placements,
                e.baseline?.design.placements,
                e.agreement?.design.placements,
                ...e.amendments.map((a) => a.placements),
              ];
              for (const list of lists) for (const p of list ?? []) p.legacyFootprint = true;
            }
            state.measuredCatalog = true;
          }
          return state;
        }
      }
    } catch {
      /* Corrupt or unavailable storage falls back to safe demo fixtures. */
    }
    return initialState();
  },
  save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },
  reset() {
    try {
      localStorage.removeItem(KEY);
      clearPlanDrafts();
    } catch {
      /* Reset still restores the in-memory workspace if browser storage is unavailable. */
    }
    return initialState();
  },
};
