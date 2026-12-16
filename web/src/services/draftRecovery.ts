import type { EventRecord } from '../domain/types';
import { MAX_PHOTOS } from '../domain/brief';
import { downloadPhoto } from './cloudPhotos';
import { listReferencePhotos, putReferencePhoto, clearReferencePhotos } from './referencePhotos';

/** Preserve device answers without carrying approvals or another brief's uploads. */
export function deviceDraftCopy(source: EventRecord, id: string): EventRecord {
  const copy = structuredClone(source);
  for (const key of [
    'options',
    'requestReviewed',
    'remotePhotoIds',
    'remoteVersion',
    'submissionReference',
    'reservation',
    'closeout',
    'quote',
    'agreement',
    'baseline',
    'guidanceLog',
    'inquiryDate',
  ] as const)
    delete copy[key];
  return {
    ...copy,
    id,
    briefConfirmed: false,
    syncDirty: true,
    amendments: [],
    payments: [],
    activity: [],
  };
}

/** Give every copied picture independent storage and upload identities. */
export async function copyDraftPictures(source: EventRecord, id: string) {
  const pictures = await listReferencePhotos(source.id);
  for (const remoteId of source.remotePhotoIds ?? []) {
    if (!pictures.some((photo) => photo.remoteId === remoteId))
      pictures.push(await downloadPhoto(source.id, remoteId));
  }
  if (pictures.length > MAX_PHOTOS)
    throw Error('Keep up to eight pictures before copying this draft.');
  try {
    for (const [order, photo] of pictures.entries()) {
      await putReferencePhoto({
        id: crypto.randomUUID(),
        eventId: id,
        name: photo.name,
        type: photo.type,
        size: photo.size,
        createdAt: photo.createdAt,
        blob: photo.blob,
        order,
      });
    }
  } catch (error) {
    await clearReferencePhotos([id]).catch(() => undefined);
    throw error;
  }
}
