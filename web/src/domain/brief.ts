import { z } from 'zod';
import { itemById } from './catalog.js';
import { layoutIssues } from './geometry.js';
import { placementsSchema } from './storage-schema.js';
import type { EventRecord } from './types.js';

export const MAX_PHOTO_BYTES = 5_000_000;
export const MAX_PHOTOS = 8;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;
export const photoMetadataSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    type: z.enum(PHOTO_TYPES),
    size: z.number().int().positive().max(MAX_PHOTO_BYTES),
  })
  .strict();
const text = (maximum: number) => z.string().trim().max(maximum);
const colour = z.string().regex(/^#[0-9a-f]{6}$/i);
const link = z
  .url()
  .max(2048)
  .refine(
    (value) => ['https:', 'http:'].includes(new URL(value).protocol),
    'Use an http or https link.',
  );
const zone = z
  .object({
    id: z.string().min(1).max(80),
    name: text(100).min(1),
    x: z.number().finite().nonnegative(),
    y: z.number().finite().nonnegative(),
    width: z.number().positive().max(100),
    height: z.number().positive().max(100),
  })
  .strict();

/** Incomplete drafts use the same bounded fields as submitted briefs. */
export const eventBriefSchema = z
  .object({
    id: z.uuid(),
    occasion: z.enum(['Wedding', 'Debut', 'Birthday', 'Corporate', 'Family gathering', 'Other']),
    name: text(80),
    date: z.union([z.literal(''), z.iso.date()]),
    guestCount: z.number().int().min(1).max(5000),
    budget: z.number().finite().min(0).max(100_000_000),
    package: z.enum(['Custom', 'Celebration', 'Signature', 'Venue styling']),
    theme: text(120),
    colours: z.array(colour).max(8),
    venue: text(120),
    externalVenue: text(120),
    branch: text(120),
    venueUse: text(500),
    designRequest: text(4000),
    notes: text(4000),
    inspiration: z
      .object({
        links: z.array(link).max(8),
        notes: text(4000),
        tags: text(500),
        photos: z.array(z.uuid()).max(MAX_PHOTOS),
      })
      .strict(),
    contact: z
      .object({
        name: text(100),
        email: text(254),
        phone: text(40),
        preferred: z.enum(['Email', 'Phone', 'Either']),
        consent: z.boolean(),
      })
      .strict(),
    layout: z
      .object({
        version: z.number().int().min(1).max(1_000_000),
        width: z.number().positive().max(100),
        height: z.number().positive().max(100),
        zones: z.array(zone).max(50),
        // A submitted layout uses the full current footprint. Historical snapshots stay unchanged.
        items: placementsSchema
          .refine((items) => items.length <= 300, 'Use up to 300 floor items.')
          .refine(
            (items) =>
              items.every(
                (item) =>
                  item.id.length <= 80 &&
                  Math.abs(item.x) <= 1000 &&
                  Math.abs(item.y) <= 1000 &&
                  item.rotation >= 0 &&
                  item.rotation < 360,
              ),
            'Use valid item IDs, positions, and rotations.',
          )
          .transform((items) => items.map(({ legacyFootprint: _legacy, ...item }) => item)),
      })
      .strict(),
  })
  .strict()
  .superRefine((brief, ctx) => {
    const { width, height, zones, items } = brief.layout;
    const ids = items.map((item) => item.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({
        code: 'custom',
        path: ['layout', 'items'],
        message: 'Each floor item needs a different ID.',
      });
    zones.forEach((area, index) => {
      if (area.x + area.width > width || area.y + area.height > height)
        ctx.addIssue({
          code: 'custom',
          path: ['layout', 'zones', index],
          message: 'Place the marked area inside the room.',
        });
    });
  });
export type EventBrief = z.infer<typeof eventBriefSchema>;
export const submittedBriefSchema = eventBriefSchema.superRefine((brief, ctx) => {
  const issue = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: 'custom', path, message });
  if (brief.name.length < 2) issue(['name'], 'Enter an event name with at least two characters.');
  if (!brief.date) issue(['date'], 'Choose the event date.');
  if (!brief.theme) issue(['theme'], 'Choose a theme or enter your colours.');
  if (!brief.venue) issue(['venue'], 'Choose the venue.');
  if (brief.venue === 'External venue' && !brief.externalVenue)
    issue(['externalVenue'], 'Enter the external venue name.');
  if (!brief.contact.name) issue(['contact', 'name'], 'Enter your contact name.');
  if (!brief.contact.email && !brief.contact.phone)
    issue(['contact', 'email'], 'Enter an email address or phone number.');
  if (brief.contact.email && !z.email().safeParse(brief.contact.email).success)
    issue(['contact', 'email'], 'Enter a valid email address.');
  if (brief.contact.preferred === 'Email' && !brief.contact.email)
    issue(['contact', 'email'], 'Enter an email address for your preferred contact method.');
  if (brief.contact.preferred === 'Phone' && !brief.contact.phone)
    issue(['contact', 'phone'], 'Enter a phone number for your preferred contact method.');
  if (!brief.contact.consent)
    issue(
      ['contact', 'consent'],
      'Allow the venue team to use these details for this event request.',
    );
  for (const message of layoutIssues(
    brief.layout.items,
    brief.layout.width,
    brief.layout.height,
    brief.layout.zones,
  ))
    issue(['layout', 'items'], message);
});
export const briefRequestSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('session') }).strict(),
  z.object({ op: z.literal('drafts.list'), cursor: z.uuid().optional() }).strict(),
  z.object({ op: z.literal('draft.get'), id: z.uuid() }).strict(),
  z
    .object({
      op: z.literal('draft.save'),
      brief: eventBriefSchema,
      expectedVersion: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      op: z.literal('brief.submit'),
      id: z.uuid(),
      expectedVersion: z.number().int().positive(),
      website: z.string().max(200).default(''),
    })
    .strict(),
  z.object({ op: z.literal('briefs.list'), cursor: z.uuid().optional() }).strict(),
  z.object({ op: z.literal('brief.get'), id: z.uuid() }).strict(),
  z
    .object({
      op: z.literal('brief.status'),
      id: z.uuid(),
      status: z.enum(['New', 'Contacted', 'Confirmed']),
    })
    .strict(),
  z
    .object({ op: z.literal('upload.start'), briefId: z.uuid(), file: photoMetadataSchema })
    .strict(),
  z
    .object({
      op: z.literal('upload.chunk'),
      briefId: z.uuid(),
      id: z.uuid(),
      index: z.number().int().min(0).max(8),
      data: z
        .string()
        .min(4)
        .max(800_000)
        .regex(/^[A-Za-z0-9+/]*={0,2}$/),
    })
    .strict(),
  z.object({ op: z.literal('upload.complete'), briefId: z.uuid(), id: z.uuid() }).strict(),
  z
    .object({
      op: z.literal('upload.read'),
      briefId: z.uuid(),
      id: z.uuid(),
      index: z.number().int().min(0).max(8),
    })
    .strict(),
  z.object({ op: z.literal('upload.delete'), briefId: z.uuid(), id: z.uuid() }).strict(),
]);
/** Keep prototype business documents outside the production brief API. */
export function toEventBrief(event: EventRecord): EventBrief {
  return eventBriefSchema.parse({
    id: event.id,
    occasion: event.type,
    name: event.name,
    date: event.date,
    guestCount: event.guests,
    budget: event.budget,
    package: event.packageName ?? 'Custom',
    theme: event.motif,
    colours: event.palette ?? [],
    venue: event.venue,
    externalVenue: event.externalVenue ?? '',
    branch: event.branch ?? '',
    venueUse: event.venueUse ?? '',
    designRequest: event.designRequest ?? '',
    notes: event.notes,
    inspiration: {
      links: event.inspirationLinks ?? [],
      notes: event.referenceNotes ?? '',
      tags: event.referenceTags ?? '',
      photos: event.remotePhotoIds ?? [],
    },
    contact: {
      name: event.contactName ?? '',
      email: event.contactEmail ?? '',
      phone: event.contactPhone ?? '',
      preferred: event.preferredContact ?? 'Either',
      consent: !!event.contactConsent,
    },
    layout: {
      version: event.designVersion,
      width: event.width,
      height: event.height,
      zones: event.zones ?? [],
      items: event.placements,
    },
  });
}
export function storedLayout(brief: EventBrief) {
  return {
    ...brief.layout,
    briefId: brief.id,
    items: brief.layout.items.map((item) => ({
      ...item,
      type: item.itemId,
      width: itemById(item.itemId).width,
      height: itemById(item.itemId).height,
      locked: !!item.locked,
    })),
  };
}
export function fromEventBrief(
  brief: EventBrief,
  metadata: { version: number; status: string; reference?: string | null },
): EventRecord {
  return {
    id: brief.id,
    name: brief.name,
    type: brief.occasion,
    date: brief.date,
    guests: brief.guestCount,
    budget: brief.budget,
    packageName: brief.package,
    motif: brief.theme,
    palette: brief.colours,
    venue: brief.venue,
    externalVenue: brief.externalVenue,
    branch: brief.branch,
    venueUse: brief.venueUse,
    designRequest: brief.designRequest,
    notes: brief.notes,
    inspirationLinks: brief.inspiration.links,
    referenceNotes: brief.inspiration.notes,
    referenceTags: brief.inspiration.tags,
    remotePhotoIds: brief.inspiration.photos,
    contactName: brief.contact.name,
    contactEmail: brief.contact.email,
    contactPhone: brief.contact.phone,
    preferredContact: brief.contact.preferred,
    contactConsent: brief.contact.consent,
    width: brief.layout.width,
    height: brief.layout.height,
    zones: brief.layout.zones,
    placements: brief.layout.items,
    designVersion: brief.layout.version,
    briefConfirmed: metadata.status !== 'Draft',
    remoteVersion: metadata.version,
    submissionReference: metadata.reference ?? undefined,
    amendments: [],
    payments: [],
    activity: [],
  };
}
