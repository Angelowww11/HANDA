import { addToPlan } from './planning';
import { seatCount } from './engine';
import type { EventRecord, Placement } from './types';
export type StarterLayout = 'Wedding' | 'Debut' | 'Dinner';
/** Suggestions use the real catalog and stop before exceeding space or sample stock. */
export function starterLayout(event: EventRecord, kind: StarterLayout) {
  let plan: Placement[] = [];
  const ids = kind === 'Wedding' ? ['arch', 'long-set'] : kind === 'Debut' ? ['stage'] : [];
  for (const id of ids) {
    try {
      plan = addToPlan(event, plan, [id]);
    } catch {
      break;
    }
  }
  const table = kind === 'Dinner' ? 'long-set' : 'round-set';
  while (seatCount(plan) < event.guests && plan.length < 60) {
    try {
      plan = addToPlan(event, plan, [table]);
    } catch {
      break;
    }
  }
  return plan;
}
