import { briefMetrics } from '../src/domain/briefMetrics.js';
import { randomUUID } from 'node:crypto';
import {
  briefRequestSchema,
  eventBriefSchema,
  submittedBriefSchema,
  storedLayout,
  MAX_PHOTOS,
  type EventBrief,
} from '../src/domain/brief.js';
import { ApiError, requireOwner, type Actor } from './policy.js';
import { CHUNK_BYTES, validatePhoto } from './photos.js';
import type { Data, Store, Transaction } from './store.js';
type Request = ReturnType<typeof briefRequestSchema.parse>;
const briefPath = (id: string) => `briefs/${id}`;
const filePath = (briefId: string, id: string) => `uploads/${briefId}/files/${id}`;
const version = (record: Data | undefined) =>
  typeof record?.version === 'number' ? record.version : 0;
const briefOf = (record: Data) => eventBriefSchema.parse(record.brief);
const uploadIds = (record: Data) =>
  Array.isArray(record.uploadIds)
    ? record.uploadIds.filter((id): id is string => typeof id === 'string')
    : [];
const summary = (record: Data, brief: EventBrief) => ({
  id: brief.id,
  reference: record.reference,
  status: record.status,
  name: brief.name,
  occasion: brief.occasion,
  date: brief.date,
  guestCount: brief.guestCount,
  updatedAt: record.updatedAt,
  metrics: briefMetrics(brief),
});
async function checkPhotos(tx: Transaction, brief: EventBrief) {
  const ids = brief.inspiration.photos;
  if (new Set(ids).size !== ids.length) throw new ApiError(400, 'Use each inspiration image once.');
  for (const id of ids) {
    const photo = await tx.get(filePath(brief.id, id));
    if (photo?.status !== 'Ready')
      throw new ApiError(400, 'Finish uploading every image before saving this brief.');
  }
}
export async function briefService(
  store: Store,
  actor: Actor,
  request: Request,
  now = new Date().toISOString(),
): Promise<Data> {
  if (request.op === 'session') return { uid: actor.uid, staff: actor.staff };
  if (request.op === 'drafts.list') {
    const records = await store.list('briefs', request.cursor, actor.uid);
    return {
      briefs: records.map((record) => ({
        brief: briefOf(record.data),
        version: version(record.data),
        status: record.data.status,
        reference: record.data.reference ?? null,
      })),
      cursor: records.length === 25 ? records.at(-1)!.id : null,
    };
  }
  if (request.op === 'briefs.list') {
    if (!actor.staff) throw new ApiError(403, 'Staff sign-in is required.');
    const records = await store.list('submissions', request.cursor);
    return {
      // Older indexes contain only the event header. Read the original without rewriting it.
      briefs: await Promise.all(
        records.map(async (record) => {
          if (record.data.metrics) return record.data;
          const source = await store.get(briefPath(record.id));
          const parsed = eventBriefSchema.safeParse(source?.brief);
          if (!source || source.status === 'Draft' || !parsed.success) return record.data;
          return summary(source, parsed.data);
        }),
      ),
      cursor: records.length === 25 ? records.at(-1)!.id : null,
    };
  }
  if (request.op === 'draft.save')
    return store.transaction(async (tx) => {
      const path = briefPath(request.brief.id),
        previous = await tx.get(path);
      if (previous) requireOwner(previous, actor, true);
      if (version(previous) !== request.expectedVersion)
        throw new ApiError(
          409,
          'This draft changed in another tab. Reload the saved draft before editing it.',
        );
      await checkPhotos(tx, request.brief);
      const nextVersion = version(previous) + 1;
      const record = {
        ownerId: actor.uid,
        version: nextVersion,
        status: 'Draft',
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
        brief: request.brief,
        uploadIds: previous ? uploadIds(previous) : [],
      };
      tx.set(path, record);
      tx.set(`layouts/${request.brief.id}`, {
        ...storedLayout(request.brief),
        version: nextVersion,
        ownerId: actor.uid,
      });
      return { version: nextVersion, status: 'Draft' };
    });
  if (request.op === 'draft.get' || request.op === 'brief.get') {
    const record = await store.get(briefPath(request.id));
    if (request.op === 'draft.get' || !actor.staff) requireOwner(record, actor);
    if (!record) throw new ApiError(404, 'This brief is not available.');
    if (record.status === 'Draft' && record.ownerId !== actor.uid)
      throw new ApiError(404, 'This draft is private until submission.');
    const uploads = await Promise.all(
      uploadIds(record).map(async (id) => ({ id, ...(await store.get(filePath(request.id, id))) })),
    );
    return {
      brief: briefOf(record),
      version: version(record),
      status: record.status,
      reference: record.reference ?? null,
      uploads,
    };
  }
  if (request.op === 'brief.submit')
    return store.transaction(async (tx) => {
      const path = briefPath(request.id),
        record = await tx.get(path);
      requireOwner(record, actor);
      if (request.website) throw new ApiError(400, 'The request could not be submitted.');
      if (record!.status !== 'Draft')
        return { reference: record!.reference, status: record!.status };
      if (version(record) !== request.expectedVersion)
        throw new ApiError(409, 'The draft changed. Save the latest draft before submitting.');
      const result = submittedBriefSchema.safeParse(record!.brief);
      if (!result.success) throw new ApiError(400, result.error.issues[0].message);
      await checkPhotos(tx, result.data);
      const reference = `HND-${now.slice(2, 10).replaceAll('-', '')}-${request.id.replaceAll('-', '').slice(0, 12).toUpperCase()}`;
      const next = { ...record!, status: 'New', reference, updatedAt: now, submittedAt: now };
      tx.set(path, next);
      tx.set(`submissions/${request.id}`, summary(next, result.data));
      tx.set(`layouts/${request.id}/versions/${version(record)}`, {
        ...storedLayout(result.data),
        version: version(record),
        ownerId: actor.uid,
      });
      return { reference, status: 'New' };
    });
  if (request.op === 'brief.status') {
    if (!actor.staff) throw new ApiError(403, 'Staff sign-in is required.');
    return store.transaction(async (tx) => {
      const path = briefPath(request.id),
        record = await tx.get(path);
      if (!record || record.status === 'Draft')
        throw new ApiError(404, 'This submitted brief is not available.');
      const next = { ...record, status: request.status, updatedAt: now };
      tx.set(path, next);
      tx.set(`submissions/${request.id}`, summary(next, briefOf(record)));
      return { status: request.status };
    });
  }
  // Every upload operation checks the owning brief. Staff can only read submitted images.
  const record = await store.get(briefPath(request.briefId));
  if (!record) throw new ApiError(404, 'This brief is not available.');
  if (!(actor.staff && request.op === 'upload.read' && record?.status !== 'Draft'))
    requireOwner(record, actor, request.op !== 'upload.read');
  if (request.op === 'upload.start')
    return store.transaction(async (tx) => {
      const path = briefPath(request.briefId),
        current = await tx.get(path);
      requireOwner(current, actor, true);
      const ids = uploadIds(current!);
      if (ids.length >= MAX_PHOTOS)
        throw new ApiError(
          400,
          'Use up to eight inspiration images. Remove an image before adding another.',
        );
      const id = randomUUID(),
        chunks = Math.ceil(request.file.size / CHUNK_BYTES);
      tx.set(filePath(request.briefId, id), {
        ...request.file,
        status: 'Uploading',
        chunks,
        createdAt: now,
      });
      tx.set(path, { ...current!, uploadIds: [...ids, id] });
      return { id, chunks };
    });
  const path = filePath(request.briefId, request.id),
    file = await store.get(path);
  if (!file) throw new ApiError(404, 'This image is not available.');
  const chunks = Number(file.chunks),
    size = Number(file.size);
  if (request.op === 'upload.read') {
    if (file.status !== 'Ready' || request.index >= chunks)
      throw new ApiError(404, 'This image is not ready.');
    const chunk = await store.get(`${path}/chunks/${request.index}`);
    return { data: chunk?.data, type: file.type, name: file.name, chunks };
  }
  if (request.op === 'upload.chunk') {
    const bytes = Buffer.from(request.data, 'base64');
    const expected =
      request.index === chunks - 1 ? size - request.index * CHUNK_BYTES : CHUNK_BYTES;
    if (
      request.index >= chunks ||
      bytes.length !== expected ||
      bytes.toString('base64') !== request.data
    )
      throw new ApiError(400, 'This image part is incomplete. Retry the upload.');
    return store.transaction(async (tx) => {
      requireOwner(await tx.get(briefPath(request.briefId)), actor, true);
      const current = await tx.get(path);
      if (current?.status !== 'Uploading')
        throw new ApiError(409, 'This upload is already complete or removed.');
      tx.set(`${path}/chunks/${request.index}`, { data: request.data });
      return { saved: true };
    });
  }
  if (request.op === 'upload.complete') {
    const parts = await Promise.all(
      Array.from({ length: chunks }, (_, index) => store.get(`${path}/chunks/${index}`)),
    );
    if (parts.some((part) => typeof part?.data !== 'string'))
      throw new ApiError(400, 'Some image parts are missing. Retry the upload.');
    const bytes = Buffer.concat(parts.map((part) => Buffer.from(part!.data as string, 'base64')));
    if (bytes.length !== size)
      throw new ApiError(400, 'This image upload is incomplete. Retry the upload.');
    const dimensions = await validatePhoto(bytes, String(file.type));
    return store.transaction(async (tx) => {
      requireOwner(await tx.get(briefPath(request.briefId)), actor, true);
      const current = await tx.get(path);
      if (!current) throw new ApiError(404, 'This upload was removed.');
      tx.set(path, { ...current, ...dimensions, status: 'Ready' });
      return { id: request.id, ...dimensions };
    });
  }
  return store.transaction(async (tx) => {
    const main = briefPath(request.briefId),
      current = await tx.get(main);
    requireOwner(current, actor, true);
    const brief = briefOf(current!);
    if (brief.inspiration.photos.includes(request.id))
      throw new ApiError(409, 'Remove the image from the draft before deleting its upload.');
    tx.set(main, {
      ...current!,
      updatedAt: now,
      uploadIds: uploadIds(current!).filter((id) => id !== request.id),
    });
    for (let index = 0; index < chunks; index++) tx.delete(`${path}/chunks/${index}`);
    tx.delete(path);
    return { removed: true, version: version(current) };
  });
}
