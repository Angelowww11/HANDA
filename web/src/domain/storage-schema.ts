import { z } from 'zod';
import { catalog } from './catalog.js';
import { finishes, isDiningTable, itemById } from './catalog.js';
const finishNames = Object.keys(finishes) as [keyof typeof finishes, ...(keyof typeof finishes)[]];
const positive = z.number().finite().nonnegative();
export const placementSchema = z
  .object({
    id: z.string().min(1),
    itemId: z.string().refine((id) => catalog.some((i) => i.id === id)),
    x: z.number().finite(),
    y: z.number().finite(),
    rotation: z.number().finite(),
    customColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    chairColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    cushionColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    chairCount: z.number().int().min(0).max(10).optional(),
    tableNumber: z.number().int().min(1).max(9999).optional(),
    locked: z.boolean().optional(),
    finish: z.enum(finishNames).optional(),
    legacyFootprint: z.boolean().optional(),
  })
  .refine(
    (p) =>
      p.chairCount === undefined ||
      (isDiningTable(p.itemId) && p.chairCount <= itemById(p.itemId).seats),
    { message: 'The chair count exceeds the table capacity.' },
  )
  .refine((p) => p.tableNumber === undefined || isDiningTable(p.itemId), {
    message: 'Only dining tables have table numbers.',
  });
export const placementsSchema = z.array(placementSchema).refine(
  (items) => {
    const numbers = items.flatMap((item) =>
      item.tableNumber === undefined ? [] : [item.tableNumber],
    );
    return new Set(numbers).size === numbers.length;
  },
  { message: 'Each table needs a different table number.' },
);
const placements = placementsSchema;
const zones = z
  .array(
    z.object({
      id: z.string(),
      name: z.string(),
      x: positive,
      y: positive,
      width: z.number().positive(),
      height: z.number().positive(),
    }),
  )
  .optional();
const snapshot = z.object({
  version: z.number().int().positive(),
  width: z.number().positive(),
  height: z.number().positive(),
  placements: placements,
  zones,
});
const costs = z.object({ materials: positive, labor: positive, transport: positive });
const quote = z.object({
  brief: z
    .object({
      name: z.string(),
      date: z.iso.date(),
      guests: z.number().int().positive(),
      venue: z.string(),
      type: z.string(),
      motif: z.string(),
    })
    .optional(),
  snapshot: snapshot.optional(),
  reply: z.enum(['Revision requested', 'Declined']).optional(),
  comment: z.string().optional(),
  understood: z.boolean().optional(),
  version: z.number().int().positive(),
  designVersion: z.number().int().positive(),
  lines: z.array(
    z
      .object({
        itemId: z.string(),
        label: z.string(),
        quantity: z.number().int().positive(),
        unitPrice: z.number().finite(),
      })
      .refine((l) =>
        l.itemId === 'option-discount' ? l.unitPrice <= 0 && l.quantity === 1 : l.unitPrice >= 0,
      ),
  ),
  total: positive,
  ownerApproved: z.boolean(),
  customerAccepted: z.boolean(),
  createdAt: z.string(),
});
const agreement = z.object({
  version: z.number().int().positive(),
  quote,
  design: z.object({
    version: z.number().int().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
    placements: placements,
    zones,
  }),
  ownerSigned: z.boolean(),
  customerSigned: z.boolean(),
  signedAt: z.string().optional(),
});
const event = z.object({
  palette: z
    .array(z.string().regex(/^#[0-9a-f]{6}$/i))
    .max(6)
    .optional(),
  options: z
    .array(
      z.object({
        id: z.string(),
        baseVersion: z.number().int().positive(),
        itemId: z.string().refine((id) => catalog.some((i) => i.id === id)),
        quantity: z.number().int().positive(),
        placements: placements,
        price: positive,
        discount: positive,
        labor: positive,
        transport: positive,
        status: z.enum(['Offered', 'Applied', 'Dismissed', 'Superseded']),
        at: z.string(),
      }),
    )
    .optional(),
  id: z.string(),
  name: z.string().min(1),
  type: z.string(),
  date: z.iso.date(),
  guests: z.number().int().positive(),
  budget: positive,
  venue: z.string(),
  width: z.number().min(6).max(50),
  height: z.number().min(6).max(50),
  zones,
  branch: z.string().optional(),
  externalVenue: z.string().optional(),
  packageName: z.string().optional(),
  designRequest: z.string().optional(),
  requestReviewed: z.string().optional(),
  referenceTags: z.string().optional(),
  referenceNotes: z.string().optional(),
  contactName: z.string().optional(),
  contactEmail: z.string().optional(),
  contactPhone: z.string().optional(),
  contactConsent: z.boolean().optional(),
  venueUse: z.string().max(500).optional(),
  inspirationLinks: z.array(z.string().max(2048)).max(8).optional(),
  preferredContact: z.enum(['Email', 'Phone', 'Either']).optional(),
  remotePhotoIds: z.array(z.uuid()).max(8).optional(),
  remoteVersion: z.number().int().nonnegative().optional(),
  syncDirty:z.boolean().optional(),
  submissionReference: z.string().max(80).optional(),
  reservation: z
    .object({
      date: z.iso.date(),
      venue: z.string(),
      branch: z.string(),
      status: z.enum(['Held', 'Confirmed', 'Released']),
      note: z.string(),
      at: z.string(),
    })
    .optional(),
  motif: z.string(),
  notes: z.string(),
  briefConfirmed: z.boolean(),
  inquiryDate: z.iso.date().optional(),
  closeout: z
    .object({
      date: z.iso.date(),
      status: z.enum(['Verified', 'Disputed', 'Pending']),
      actual: placements,
      evidence: z.string(),
      cause: z.string(),
      extraCost: z.number().finite().optional(),
      costs: costs.optional(),
    })
    .optional(),
  guidanceLog: z
    .array(
      z.object({
        id: z.string(),
        version: z.number(),
        action: z.enum(['Previewed', 'Applied', 'Dismissed']),
        at: z.string(),
        items: z.array(z.string()),
      }),
    )
    .optional(),
  placements: placements,
  designVersion: z.number().int().positive(),
  quote: quote.optional(),
  agreement: agreement.optional(),
  baseline: agreement.optional(),
  amendments: z.array(
    z.object({
      id: z.string(),
      baseVersion: z.number().int().positive(),
      itemId: z.string().refine((id) => catalog.some((i) => i.id === id)),
      quantity: z.number().int().positive(),
      placements: placements,
      reason: z.string(),
      initiator: z.enum(['customer', 'owner']),
      reviewedReason: z.string(),
      status: z.enum(['pending', 'approved', 'accepted', 'declined']),
      delta: z.number().finite(),
      requestedOn: z.iso.date().optional(),
      changedPlacements: placements.optional(),
      exception: z.string().optional(),
      action: z.enum(['Add', 'Remove']).optional(),
      createdAt: z.string(),
    }),
  ),
  payments: z.array(
    z.object({
      id: z.string(),
      amount: z.number().positive(),
      type: z.enum(['Reservation fee', 'Installment', 'Balance']),
      reference: z.string(),
      verified: z.boolean(),
      date: z.iso.date(),
    }),
  ),
  activity: z.array(z.object({ text: z.string(), at: z.string() })),
});
export const eventDraftRecordSchema = event.extend({
  name: z.string().max(80),
  date: z.union([z.literal(''), z.iso.date()]),
  guests: z.number().finite(),
  budget: z.number().finite(),
  width: z.number().finite(),
  height: z.number().finite(),
});
const guidanceSchema = z.object({
  id: z.string(),
  title: z.string(),
  items: z.array(z.string().refine((id) => catalog.some((i) => i.id === id))),
  count: positive,
  population: positive,
  period: z.string(),
  publishedAt: z.string(),
  version: z.number().optional(),
  state: z.enum(['Published', 'Rejected', 'Withdrawn']).optional(),
  sources: z.array(z.string()).optional(),
  basis: z.string().optional(),
  finish: z.enum(finishNames).optional(),
});
export const workspaceSchema = z.object({
  schema: z.literal(1),
  measuredCatalog: z.boolean().optional(),
  events: z
    .array(z.union([event, eventDraftRecordSchema.refine((value) => !value.briefConfirmed)]))
    .min(1),
  guidance: z.array(guidanceSchema).optional(),
  guidanceHistory: z.array(guidanceSchema).optional(),
  selectedId: z.string(),
  role: z.enum(['customer', 'owner']),
});
