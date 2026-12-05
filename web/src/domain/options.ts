import type { DesignOption, EventRecord, Placement } from './types';
import { planChecks, costScenario } from './planning';
import { quoteLines, totalLines } from './engine';
function assertEligible(e: EventRecord, o: DesignOption) {
  if (
    e.closeout ||
    (e.agreement?.customerSigned && e.agreement.ownerSigned) ||
    e.designVersion !== o.baseVersion
  )
    throw Error('The saved plan or agreement changed. Request a fresh option.');
  if (
    totalLines(quoteLines(o.placements)) - o.discount !== o.price ||
    o.price <= 0 ||
    o.discount < 0
  )
    throw Error('The item prices changed. Request another review.');
  const checks = planChecks(
    e,
    o.placements,
    costScenario(o.placements, o.price, o.labor, o.transport),
  );
  const failed = checks.find((c) => !c.pass);
  if (failed) throw Error('This option needs a new owner review.');
}
export function offerDesign(
  e: EventRecord,
  plan: Placement[],
  itemId: string,
  quantity: number,
  discount: number,
  labor: number,
  transport: number,
): EventRecord {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !Number.isInteger(discount) ||
    discount < 0 ||
    ![labor, transport].every((n) => Number.isFinite(n) && n >= 0)
  )
    throw Error('Check the quantity, discount and estimated costs.');
  const baseIds = new Set(e.placements.map((p) => p.id)),
    added = plan.filter((p) => !baseIds.has(p.id));
  if (
    plan.length !== e.placements.length + quantity ||
    added.length !== quantity ||
    added.some((p) => p.itemId !== itemId) ||
    new Set(plan.map((p) => p.id)).size !== plan.length ||
    e.placements.some(
      (p) => !plan.some((x) => x.id === p.id && JSON.stringify(x) === JSON.stringify(p)),
    )
  )
    throw Error('The proposed setup must keep the saved items and add the selected quantity.');
  const option: DesignOption = {
    id: crypto.randomUUID(),
    baseVersion: e.designVersion,
    itemId,
    quantity,
    price: totalLines(quoteLines(plan)) - discount,
    discount,
    labor,
    transport,
    placements: structuredClone(plan),
    status: 'Offered',
    at: new Date().toISOString(),
  };
  assertEligible(e, option);
  return {
    ...e,
    options: [
      ...(e.options ?? []).map((o) =>
        o.status === 'Offered' ? { ...o, status: 'Superseded' as const } : o,
      ),
      option,
    ],
  };
}
export function decideOption(e: EventRecord, id: string, apply: boolean): EventRecord {
  const option = e.options?.find((o) => o.id === id);
  if (!option || option.status !== 'Offered') throw Error('This option already has a decision.');
  if (apply) assertEligible(e, option);
  return {
    ...e,
    ...(apply
      ? {
          placements: structuredClone(option.placements),
          designVersion: e.designVersion + 1,
          agreement: undefined,
        }
      : {}),
    options: e.options!.map((o) =>
      o.id === id ? { ...o, status: apply ? 'Applied' : 'Dismissed' } : o,
    ),
  };
}
