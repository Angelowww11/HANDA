import { initialState } from '../domain/seed';
import type { AppState } from '../domain/types';
import { workspaceSchema } from '../domain/storage-schema';
import { clearPlanDrafts } from './planDraft';
import { currentSession } from './auth';
import { clearFormDrafts } from './formDraft';
const KEY = 'handa.prototype.v1';
const storageKey = () => {
  const session = currentSession();
  return session?.mode === 'firebase' ? `handa.workspace.v1.${session.uid}` : KEY;
};
const startingState = (): AppState =>
  currentSession()?.mode === 'firebase'
    ? { schema: 1, measuredCatalog: true, role: 'customer', events: [], selectedId: '' }
    : initialState();
export interface WorkspaceRepository {
  load(): AppState;
  save(state: AppState): boolean;
  reset(): AppState;
}
export const localRepository: WorkspaceRepository = {
  load() {
    try {
      const raw = localStorage.getItem(storageKey());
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
    return startingState();
  },
  save(state) {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },
  reset() {
    try {
      const ids = this.load().events.map((event) => event.id);
      localStorage.removeItem(storageKey());
      clearPlanDrafts(ids);
      clearFormDrafts();
    } catch {
      /* Reset still restores the in-memory workspace if browser storage is unavailable. */
    }
    return startingState();
  },
};
