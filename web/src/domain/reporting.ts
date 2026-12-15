import { venueName, venueCategory } from './venue';
import { completedEvents } from './seed';
import { itemById, placementSeats } from './catalog';
import type { EventRecord, Placement } from './types';
export const all = 'All';
export type Segment = {
  branch: string;
  venue: string;
  venueKind: string;
  type: string;
  package: string;
};
export type Filters = Segment & { period: string };
export const initialFilters: Filters = {
  period: all,
  branch: all,
  venue: all,
  venueKind: all,
  type: all,
  package: all,
};
export type DeliveryStatus = 'Verified' | 'Pending' | 'Disputed';
export type Delivery = {
  status: DeliveryStatus;
  actual: Placement[];
  cause: string;
  evidence: string;
  extraCost: number | null;
};
export type Receipt = { date: string; amount: number; verified: boolean };
export type ChangeRecord = {
  stage: string;
  initiator: string;
  outcome: string;
  amount: number;
  reason: string;
};
export type Ledger = Segment & {
  requests: ChangeRecord[];
  id: string;
  name: string;
  date: string;
  sales: number;
  cost: number | null;
  breakdown: { materials: number; labor: number; transport: number } | null;
  baselineSales: number;
  addenda: number;
  discount: number;
  refund: number;
  baseline: Placement[];
  order: Placement[];
  delivery: Delivery;
  receipts: Receipt[];
  fixed: boolean;
  source: string;
  guideOffered: boolean;
  guideUsed: boolean;
  targetItems: string[];
};
export type Inquiry = Segment & {
  id: string;
  date: string;
  brief: boolean;
  offer: 'Accepted' | 'Declined' | 'Pending' | 'No offer';
  signed: boolean;
  reason: string;
  reviewed: boolean;
  alternatives: string[];
};
const tags = (i: number): Segment => ({
  branch: i % 4 === 0 ? 'Second branch' : 'Main branch',
  venue: i % 3 === 2 ? 'Riverside Gardens (sample)' : 'Alberto’s Main Hall',
  venueKind: i % 3 === 2 ? 'External venue' : 'Business hall',
  type: ['Wedding', 'Debut', 'Corporate'][i % 3],
  package: ['Celebration', 'Signature', 'Venue styling'][i % 3],
});
export const sampleLedger: Ledger[] = completedEvents.map((r, i) => {
  const order: Placement[] = r.basket.flatMap((itemId, j) =>
    Array.from({ length: j === 0 ? 6 + (i % 4) : 1 }, (_, k) => ({
      id: itemId + '-' + k,
      itemId,
      x: 2 + j * 4 + (k % 3) * 3,
      y: 2 + Math.floor(k / 3) * 3,
      rotation: 0,
      finish: 'Ivory' as const,
    })),
  );
  const baseline = structuredClone(order),
    changed = i % 3 !== 1;
  if (changed) baseline.pop();
  const actual = structuredClone(order),
    cause = [
      'Material substitution',
      'Customer preference',
      'Placement change',
      'Unclear inclusion',
    ][i % 4];
  if (i % 4 === 0) actual[0].finish = 'Sage';
  else if (i % 4 === 1 && i % 3 === 0) actual.pop();
  else if (i % 4 === 2) actual[0].x += 0.8;
  const status: DeliveryStatus =
    i === 4 || i === 15 ? 'Pending' : i === 8 ? 'Disputed' : 'Verified';
  const addenda = changed ? itemById(order[order.length - 1].itemId).price : 0,
    discount = i % 4 === 0 ? 1000 : 0,
    refund = i % 7 === 0 ? 450 : 0;
  const deposit = 5000;
  const paid = i % 5 === 0 ? r.sales - 2500 : r.sales;
  const labor = r.cost === null ? 0 : Math.round(r.cost * 0.31),
    transport = r.cost === null ? 0 : Math.round(r.cost * 0.1);
  const requests: ChangeRecord[] = changed
    ? [
        {
          stage: i % 5 === 0 ? 'Event day' : 'Before event',
          initiator: i % 2 ? 'Owner' : 'Customer',
          outcome: 'Accepted',
          amount: addenda,
          reason: r.reason,
        },
      ]
    : [];
  if (i % 4 === 1)
    requests.push({
      stage: 'Before event',
      initiator: 'Customer',
      outcome: 'Declined',
      amount: 0,
      reason: 'Stock unavailable',
    });
  return {
    ...tags(i),
    requests,
    id: r.id,
    name: r.name,
    date: r.date,
    sales: r.sales,
    cost: r.cost,
    breakdown: r.cost === null ? null : { labor, transport, materials: r.cost - labor - transport },
    baselineSales: r.sales - addenda + discount + refund,
    addenda,
    discount,
    refund,
    baseline,
    order,
    delivery: {
      status,
      actual,
      cause,
      evidence:
        status === 'Verified'
          ? 'Sample signed setup checklist ' + (100 + i)
          : status === 'Disputed'
            ? 'Sample notes disagree on the finish.'
            : 'The setup checklist awaits review.',
      extraCost: status === 'Verified' ? (i % 4 === 0 ? 400 : i % 4 === 2 ? 150 : 0) : null,
    },
    receipts: [
      { date: r.date.slice(0, 7) + '-01', amount: deposit, verified: true },
      { date: r.date, amount: paid - deposit, verified: true },
      ...(paid < r.sales ? [{ date: r.date, amount: r.sales - paid, verified: false }] : []),
    ],
    fixed: i === 1 || i === 7,
    source: 'Sample archive',
    guideOffered: i >= 8,
    guideUsed: i >= 8 && i % 3 !== 0,
    targetItems: [order[0].itemId],
  };
});
export const sampleInquiries: Inquiry[] = Array.from({ length: 30 }, (_, i) => {
  const offer: Inquiry['offer'] =
    i < 18 ? 'Accepted' : i < 22 ? 'Declined' : i < 26 ? 'Pending' : 'No offer';
  return {
    ...tags(i),
    id: i < 18 ? completedEvents[i].id : 'inquiry-' + i,
    date: i < 18 ? completedEvents[i].date : '2026-' + String(8 + (i % 4)).padStart(2, '0') + '-04',
    brief: i < 27,
    offer,
    signed: i < 18,
    alternatives:
      i % 4 === 0 && i < 26 ? [i < 18 ? 'Applied' : i < 22 ? 'Dismissed' : 'Offered'] : [],
    reviewed: offer === 'Accepted' || (offer === 'Declined' && i % 2 === 0),
    reason:
      offer === 'Declined'
        ? ['Budget', 'Venue unavailable', 'Scope unclear', 'Budget'][i - 18]
        : '',
  };
});
export function matches(r: Segment, f: Filters) {
  return (['branch', 'venue', 'venueKind', 'type', 'package'] as const).every(
    (k) => f[k] === all || r[k] === f[k],
  );
}
export function inPeriod(date: string, period: string) {
  return period === all || date.startsWith(period);
}
export function compareSetups(accepted: Placement[], actual: Placement[]) {
  const differences: { item: string; kind: string; detail: string }[] = [];
  for (const p of accepted) {
    const q = actual.find((x) => x.id === p.id);
    if (!q) {
      differences.push({
        item: p.itemId,
        kind: 'Missing',
        detail: 'One accepted item is missing.',
      });
      continue;
    }
    if (q.itemId !== p.itemId)
      differences.push({
        item: p.itemId,
        kind: 'Substitution',
        detail: 'Replaced with ' + itemById(q.itemId).name + '.',
      });
    if (placementSeats(p) !== placementSeats(q))
      differences.push({
        item: p.itemId,
        kind: 'Chair count',
        detail: `${placementSeats(p)} accepted seats → ${placementSeats(q)} observed seats.`,
      });
    if (p.tableNumber !== q.tableNumber)
      differences.push({
        item: p.itemId,
        kind: 'Table number',
        detail: `${p.tableNumber ?? 'Unnumbered'} → ${q.tableNumber ?? 'Unnumbered'}`,
      });
    if ((p.customColor ?? p.finish ?? 'Ivory') !== (q.customColor ?? q.finish ?? 'Ivory'))
      differences.push({
        item: p.itemId,
        kind: 'Finish',
        detail:
          (p.customColor ?? p.finish ?? 'Ivory') + ' → ' + (q.customColor ?? q.finish ?? 'Ivory'),
      });
    if (
      (p.chairColor ?? '#bd9856') !== (q.chairColor ?? '#bd9856') ||
      (p.cushionColor ?? '#f4e9ce') !== (q.cushionColor ?? '#f4e9ce')
    )
      differences.push({
        item: p.itemId,
        kind: 'Chair color',
        detail: `Frame ${p.chairColor ?? '#bd9856'} → ${q.chairColor ?? '#bd9856'}; cushion ${p.cushionColor ?? '#f4e9ce'} → ${q.cushionColor ?? '#f4e9ce'}`,
      });
    if (
      Math.hypot(q.x - p.x, q.y - p.y) > 0.009 ||
      Math.abs(((((q.rotation - p.rotation) % 360) + 540) % 360) - 180) > 0.01
    )
      differences.push({
        item: p.itemId,
        kind: 'Position',
        detail: 'Position or direction differs.',
      });
  }
  for (const p of actual)
    if (!accepted.some((q) => q.id === p.id))
      differences.push({
        item: p.itemId,
        kind: 'Extra',
        detail: 'One additional item was observed.',
      });
  return differences;
}
export function ledgerFor(events: EventRecord[]): Ledger[] {
  const local: Ledger[] = events.flatMap((e) => {
    const c = e.closeout,
      a = e.agreement;
    if (!c || !a || !e.baseline) return [];
    const b = e.baseline;
    const discount = -(b.quote.lines.find((l) => l.itemId === 'option-discount')?.unitPrice ?? 0);
    const use = (e.guidanceLog ?? []).filter((l) => l.action === 'Applied');
    return [
      {
        requests: e.amendments.map((a) => ({
          stage: a.requestedOn === e.date ? 'Event day' : 'Before event',
          initiator: a.initiator,
          outcome: a.status.charAt(0).toUpperCase() + a.status.slice(1),
          amount: a.status === 'accepted' ? a.delta : 0,
          reason: a.reviewedReason || a.reason,
        })),
        id: e.id,
        name: e.name,
        date: c.date,
        source: 'This browser',
        branch: e.branch || 'Main branch',
        venue: venueName(e),
        venueKind: venueCategory(e.venue),
        type: e.type,
        package: e.packageName ?? 'Custom',
        sales: a.quote.total,
        baselineSales: b.quote.total + discount,
        addenda: a.quote.total - b.quote.total,
        discount,
        refund: 0,
        cost: c.costs ? c.costs.materials + c.costs.labor + c.costs.transport : null,
        breakdown: c.costs ?? null,
        baseline: b.design.placements,
        order: a.design.placements,
        delivery: {
          status: c.status,
          actual: c.actual,
          evidence: c.evidence,
          cause: c.cause,
          extraCost: c.extraCost ?? null,
        },
        receipts: e.payments,
        fixed: false,
        guideOffered: !!e.guidanceLog?.length,
        guideUsed: !!use.length,
        targetItems: [...new Set(use.flatMap((l) => l.items))],
      },
    ];
  });
  return [...sampleLedger, ...local];
}
export function inquireFor(events: EventRecord[]): Inquiry[] {
  return [
    ...sampleInquiries,
    ...events.map((e) => ({
      id: e.id,
      date: e.inquiryDate ?? '2026-11-17',
      branch: e.branch || 'Main branch',
      venue: venueName(e),
      venueKind: venueCategory(e.venue),
      type: e.type,
      package: e.packageName ?? 'Custom',
      brief: e.briefConfirmed,
      offer: (e.quote?.customerAccepted
        ? 'Accepted'
        : e.quote?.reply === 'Declined'
          ? 'Declined'
          : e.quote?.ownerApproved
            ? 'Pending'
            : 'No offer') as Inquiry['offer'],
      signed: !!(e.agreement?.ownerSigned && e.agreement?.customerSigned),
      reason: e.quote?.comment ?? '',
      reviewed: !!e.quote?.understood,
      alternatives: (e.options ?? []).map((o) => o.status),
    })),
  ];
}
// Illustrative reconciled monthly overhead. November is still open.
const overhead: Record<string, number> = { '2026-08': 42000, '2026-09': 44500, '2026-10': 47000 };
export function operatingPeriods(rows: Ledger[], filters: Filters) {
  if (
    (['branch', 'venue', 'venueKind', 'type', 'package'] as const).some((k) => filters[k] !== all)
  )
    return [];
  return [...new Set(rows.map((r) => r.date.slice(0, 7)))].sort().map((period) => {
    const group = rows.filter((r) => r.date.startsWith(period)),
      costs = group.every((r) => r.cost !== null),
      expense = overhead[period] ?? null;
    const amount =
      costs && expense !== null ? sum(group.map((r) => r.sales - r.cost!)) - expense : null;
    return {
      period,
      overhead: expense,
      value: amount,
      reason: !costs
        ? 'Missing event costs'
        : expense === null
          ? 'Overhead ledger open'
          : 'Direct costs and overhead complete',
    };
  });
}
export const ratio = (a: number, b: number) => (b ? a / b : null);
export const pct = (n: number | null) =>
  n === null ? '—' : (100 * n).toLocaleString('en', { maximumFractionDigits: 1 }) + '%';
export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export function groups<T>(list: T[], label: (row: T) => string) {
  const counts = new Map<string, number>();
  for (const r of list) {
    const k = label(r);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}
export function operationalReport(rows: Ledger[]) {
  const sales = sum(rows.map((r) => r.sales)),
    known = rows.filter((r) => r.cost !== null);
  const coveredSales = sum(known.map((r) => r.sales)),
    cost = sum(known.map((r) => r.cost!));
  const verified = rows
    .filter((r) => r.delivery.status === 'Verified')
    .map((r) => ({ r, diffs: compareSetups(r.order, r.delivery.actual) }));
  const changed = verified.filter((x) => x.diffs.length > 0);
  return {
    sales,
    cost,
    known,
    coveredSales,
    margin: ratio(coveredSales - cost, coveredSales),
    verified,
    changed,
    match: ratio(verified.length - changed.length, verified.length),
    causes: groups(changed, (x) => x.r.delivery.cause),
  };
}
