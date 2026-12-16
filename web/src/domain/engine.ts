import { stockShortages } from './inventory';
import { venueName } from './venue';
import { z } from 'zod';
import { layoutIssues, findSpace } from './geometry';
export { footprint, layoutIssues } from './geometry';
import { catalog, itemById, placementSeats, SETUP_FEE, VENUE_FEE } from './catalog';
import type { Agreement, EventRecord, Placement, Quote, QuoteLine } from './types';
export const briefSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter an event name.')
    .max(80, 'Keep the event name within 80 characters.'),
  date: z.iso.date(),
  guests: z.number().int().min(1).max(500),
  budget: z.number().min(1000).max(100000000),
  width: z.number().min(6).max(50),
  height: z.number().min(6).max(50),
});
export const money = (n: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(n);
export const dateLabel = (date: string) =>
  !date
    ? 'Choose a date'
    : new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }).format(
        new Date(date + 'T12:00:00'),
      );
export const totalLines = (lines: QuoteLine[]) =>
  lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
export function quoteLines(placements: Placement[]): QuoteLine[] {
  const counts = new Map<string, number>();
  placements.forEach((p) => counts.set(p.itemId, (counts.get(p.itemId) || 0) + 1));
  return [
    { itemId: 'venue', label: 'Venue use · sample rate', quantity: 1, unitPrice: VENUE_FEE },
    { itemId: 'setup', label: 'Setup & styling labor', quantity: 1, unitPrice: SETUP_FEE },
    ...Array.from(counts, ([id, quantity]) => ({
      itemId: id,
      label: itemById(id).name,
      quantity,
      unitPrice: itemById(id).price,
    })),
  ];
}
export function eventLines(event: EventRecord, ps = event.placements): QuoteLine[] {
  const lines = quoteLines(ps);
  const sign = event.agreement;
  const saved =
    sign?.ownerSigned && sign.customerSigned && sign.design.version === event.designVersion
      ? sign.quote.lines.find((l) => l.itemId === 'option-discount')
      : undefined;
  const option = event.options?.find(
    (o) =>
      o.status === 'Applied' &&
      o.baseVersion + 1 === event.designVersion &&
      JSON.stringify(o.placements) === JSON.stringify(ps),
  );
  const discount = saved ? -saved.unitPrice : (option?.discount ?? 0);
  if (discount > 0)
    lines.push({
      itemId: 'option-discount',
      label: 'Owner design option discount',
      quantity: 1,
      unitPrice: -discount,
    });
  return lines;
}
export function makeQuote(event: EventRecord): Quote {
  if (!event.briefConfirmed) throw Error('Confirm the event brief first.');
  const issues = layoutIssues(event.placements, event.width, event.height, event.zones);
  if (issues.length) throw Error('Resolve the layout warnings before generating a quotation.');
  if (!event.placements.length) throw Error('Add your design selections first.');
  if (seatCount(event.placements) < event.guests)
    throw Error('Add enough seats for your guests before quoting.');
  const lines = eventLines(event);
  return {
    version: (event.quote?.version || 0) + 1,
    designVersion: event.designVersion,
    brief: {
      name: event.name,
      date: event.date,
      guests: event.guests,
      venue: venueName(event),
      type: event.type,
      motif: event.motif,
    },
    snapshot: {
      version: event.designVersion,
      width: event.width,
      height: event.height,
      zones: structuredClone(event.zones),
      placements: structuredClone(event.placements),
    },
    lines,
    total: totalLines(lines),
    ownerApproved: false,
    customerAccepted: false,
    createdAt: new Date().toISOString(),
  };
}
export function seatCount(placements: Placement[]) {
  return placements.reduce((s, p) => s + placementSeats(p), 0);
}
export function quoteCurrent(event: EventRecord) {
  const q = event.quote;
  if (!q || q.designVersion !== event.designVersion) return false;
  if (q.snapshot) {
    const s = q.snapshot;
    if (
      s.version !== event.designVersion ||
      s.width !== event.width ||
      s.height !== event.height ||
      JSON.stringify(s.zones ?? []) !== JSON.stringify(event.zones ?? []) ||
      JSON.stringify(s.placements) !== JSON.stringify(event.placements)
    )
      return false;
  }
  const expected = eventLines(event);
  return (
    q.total === totalLines(q.lines) &&
    q.lines.length === expected.length &&
    expected.every(
      (line) =>
        q.lines.filter(
          (l) =>
            l.itemId === line.itemId &&
            l.quantity === line.quantity &&
            l.unitPrice === line.unitPrice,
        ).length === 1,
    )
  );
}
export function agreementReady(event: EventRecord) {
  const a = event.agreement,
    q = event.quote;
  if (
    a &&
    q &&
    (a.quote.version !== q.version ||
      a.design.version !== q.designVersion ||
      a.quote.total !== q.total ||
      JSON.stringify(a.quote.lines) !== JSON.stringify(q.lines) ||
      JSON.stringify(a.design.placements) !== JSON.stringify(event.placements) ||
      a.design.width !== event.width ||
      a.design.height !== event.height ||
      JSON.stringify(a.design.zones ?? []) !== JSON.stringify(event.zones ?? []))
  )
    return false;
  return (
    quoteCurrent(event) &&
    !event.quote!.reply &&
    event.quote!.ownerApproved &&
    event.quote!.customerAccepted
  );
}
export function statusLabel(e: EventRecord) {
  return e.agreement?.customerSigned && e.agreement.ownerSigned
    ? 'Agreement confirmed'
    : e.quote && !quoteCurrent(e)
      ? 'Quotation needs refresh'
      : e.quote?.customerAccepted
        ? 'Ready for agreement'
        : e.quote
          ? 'Quotation review'
          : e.briefConfirmed
            ? 'Design in progress'
            : 'Brief in progress';
}
export function acceptedTotal(e: EventRecord) {
  return e.agreement?.quote.total ?? e.quote?.total ?? totalLines(eventLines(e));
}
export function verifiedPayments(e: EventRecord) {
  return e.payments.filter((p) => p.verified).reduce((sum, p) => sum + p.amount, 0);
}
export function proposeAddition(e: EventRecord, itemId: string, quantity: number): Placement[] {
  if (
    !catalog.some((i) => i.id === itemId) ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 50
  )
    throw Error('Choose a valid item and a whole-number quantity from 1 to 50.');
  if (layoutIssues(e.placements, e.width, e.height, e.zones).length)
    throw Error('Resolve the current layout warnings first.');
  const placements = structuredClone(e.placements);
  for (let n = 0; n < quantity; n++) {
    const found = findSpace(placements, itemId, e.width, e.height, e.zones);
    if (!found)
      throw Error(
        'These additions do not fit in the current layout. Request fewer items or discuss a revised layout with the owner.',
      );
    placements.push(found);
  }
  const shortage = stockShortages(placements);
  if (shortage.length) throw Error('Sample inventory needs review. ' + shortage.join(', '));
  return placements;
}
export const DEMO_DATE = '2026-11-17';
export function needsException(eventDate: string, requestedOn: string) {
  return (
    (Date.parse(eventDate + 'T00:00:00Z') - Date.parse(requestedOn + 'T00:00:00Z')) / 86400000 < 3
  );
}
export function proposeRemoval(e: EventRecord, itemId: string, quantity: number) {
  const selected = e.placements.filter((p) => p.itemId === itemId).slice(-quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50 || selected.length !== quantity)
    throw Error('Choose a quantity that exists in the signed layout.');
  const remaining = e.placements.filter((p) => !selected.some((q) => q.id === p.id));
  if (seatCount(remaining) < e.guests)
    throw Error('Keep enough seats for the confirmed guest count.');
  return remaining;
}
export function applyAmendment(e: EventRecord, id: string): EventRecord {
  const a = e.amendments.find((x) => x.id === id);
  if (!a || a.status !== 'approved' || !e.agreement?.ownerSigned || !e.agreement.customerSigned)
    throw Error('Both parties must confirm the agreement, and the owner must approve this change.');
  if (e.closeout) throw Error('The delivery record closes changes to this order.');
  if (a.requestedOn && needsException(e.date, a.requestedOn) && !a.exception?.trim())
    throw Error('Record an owner exception for a late change.');
  if (a.baseVersion !== e.agreement.version)
    throw Error('This request is based on an older agreement. Submit a new request.');
  if (!Number.isInteger(a.quantity) || a.quantity < 1 || a.quantity > 50)
    throw Error('Choose a whole-number addition from 1 to 50.');
  if (!a.placements || layoutIssues(a.placements, e.width, e.height, e.zones).length)
    throw Error('The proposed layout must pass placement checks.');
  if (stockShortages(a.placements).length)
    throw Error('Stock changed. Request a new owner review.');
  const removal = a.action === 'Remove';
  if (removal) {
    const expected = proposeRemoval(e, a.itemId, a.quantity);
    if (JSON.stringify(expected) !== JSON.stringify(a.placements))
      throw Error('The proposed reduction must match the approved items.');
  } else if (
    a.placements.length !== e.placements.length + a.quantity ||
    e.placements.some((p) => !a.placements.some((q) => JSON.stringify(q) === JSON.stringify(p)))
  )
    throw Error('The addition must preserve all existing placements.');
  const additions = a.placements.filter((p) => !e.placements.some((q) => q.id === p.id));
  if (
    additions.some((p) => p.itemId !== a.itemId) ||
    new Set(a.placements.map((p) => p.id)).size !== a.placements.length
  )
    throw Error('The proposed items do not match the requested addition.');
  const lines = e.agreement.quote.lines.map((l) => ({ ...l }));
  const item = itemById(a.itemId);
  const line = lines.find((l) => l.itemId === a.itemId);
  if (line) line.quantity += removal ? -a.quantity : a.quantity;
  else
    lines.push({ itemId: a.itemId, label: item.name, quantity: a.quantity, unitPrice: item.price });
  const remainingLines = lines.filter((l) => l.quantity > 0);
  if (totalLines(lines) - e.agreement.quote.total !== a.delta)
    throw Error('The approved amount has changed. Request a fresh owner review.');
  const designVersion = e.designVersion + 1;
  const current: Agreement = {
    ...e.agreement,
    version: e.agreement.version + 1,
    design: {
      version: designVersion,
      width: e.width,
      height: e.height,
      zones: structuredClone(e.zones),
      placements: structuredClone(a.placements),
    },
    quote: {
      ...e.agreement.quote,
      version: e.agreement.quote.version + 1,
      designVersion,
      lines: remainingLines,
      snapshot: {
        version: designVersion,
        width: e.width,
        height: e.height,
        zones: structuredClone(e.zones),
        placements: structuredClone(a.placements),
      },
      total: totalLines(remainingLines),
    },
    signedAt: new Date().toISOString(),
  };
  return {
    ...e,
    placements: structuredClone(a.placements),
    designVersion,
    baseline: e.baseline ?? structuredClone(e.agreement),
    agreement: current,
    quote: structuredClone(current.quote),
    amendments: e.amendments.map((x) => (x.id === id ? { ...x, status: 'accepted' } : x)),
  };
}
