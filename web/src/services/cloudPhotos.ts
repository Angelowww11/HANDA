import { briefApi } from './briefApi';
import { putReferencePhoto, type ReferencePhoto } from './referencePhotos';

export async function uploadPhoto(photo: ReferencePhoto): Promise<ReferencePhoto> {
  let pending = photo;
  if (pending.uploadingId) {
    const record = await briefApi<{ uploads: { id: string; status: string }[] }>({
      op: 'draft.get',
      id: photo.eventId,
    });
    if (
      record.uploads.some(
        (upload) => upload.id === pending.uploadingId && upload.status === 'Ready',
      )
    ) {
      const complete = { ...pending, remoteId: pending.uploadingId, uploadingId: undefined };
      await putReferencePhoto(complete);
      return complete;
    }
  }
  if (!pending.uploadingId) {
    const started = await briefApi<{ id: string }>({
      op: 'upload.start',
      briefId: photo.eventId,
      file: { name: photo.name, type: photo.type, size: photo.size },
    });
    pending = { ...photo, uploadingId: started.id };
    await putReferencePhoto(pending);
  }
  const bytes = new Uint8Array(await photo.blob.arrayBuffer());
  for (let offset = 0, index = 0; offset < bytes.length; offset += 600_000, index++) {
    const part = bytes.subarray(offset, offset + 600_000);
    let binary = '';
    for (let start = 0; start < part.length; start += 16_384)
      binary += String.fromCharCode(...part.subarray(start, start + 16_384));
    await briefApi({
      op: 'upload.chunk',
      briefId: photo.eventId,
      id: pending.uploadingId,
      index,
      data: btoa(binary),
    });
  }
  await briefApi({ op: 'upload.complete', briefId: photo.eventId, id: pending.uploadingId });
  const complete = { ...pending, remoteId: pending.uploadingId, uploadingId: undefined };
  await putReferencePhoto(complete);
  return complete;
}

export async function downloadPhoto(eventId: string, id: string): Promise<ReferencePhoto> {
  const first = await briefApi<{ data: string; type: string; name: string; chunks: number }>({
    op: 'upload.read',
    briefId: eventId,
    id,
    index: 0,
  });
  const parts = [first.data];
  for (let index = 1; index < first.chunks; index++) {
    const next = await briefApi<{ data: string }>({
      op: 'upload.read',
      briefId: eventId,
      id,
      index,
    });
    parts.push(next.data);
  }
  const blob = new Blob(
    parts.map((data) => Uint8Array.from(atob(data), (char) => char.charCodeAt(0))),
    { type: first.type },
  );
  return {
    id,
    remoteId: id,
    eventId,
    name: first.name,
    type: first.type,
    size: blob.size,
    createdAt: new Date().toISOString(),
    blob,
  };
}
