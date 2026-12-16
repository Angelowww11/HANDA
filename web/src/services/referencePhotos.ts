export type ReferencePhoto = {
  id: string;
  eventId: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  blob: Blob;
  remoteId?: string;
  uploadingId?: string;
  order?: number;
};

const DATABASE = 'handa-reference-photos';
const STORE = 'photos';

type StoredPhoto = Omit<ReferencePhoto, 'blob'> & { bytes?: ArrayBuffer; blob?: Blob };

async function storedPhoto({ blob, ...metadata }: ReferencePhoto): Promise<StoredPhoto> {
  // Array buffers also work in browsers that cannot write Blob/File values to IndexedDB.
  return { ...metadata, bytes: await blob.arrayBuffer() };
}

function restoredPhoto({ bytes, blob, ...metadata }: StoredPhoto): ReferencePhoto {
  if (!blob && !bytes) throw new Error('The saved picture has no image data.');
  // Existing Blob records remain readable without a database migration.
  return { ...metadata, blob: blob ?? new Blob([bytes!], { type: metadata.type }) };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('This browser cannot save reference pictures.'));
      return;
    }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: 'id' }).createIndex('eventId', 'eventId');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('The browser could not open picture storage.'));
  });
}

export async function listReferencePhotos(eventId: string): Promise<ReferencePhoto[]> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readonly');
      const request = transaction.objectStore(STORE).index('eventId').getAll(eventId);
      request.onsuccess = () => {
        try {
          resolve(
            (request.result as StoredPhoto[])
              .map(restoredPhoto)
              .sort(
                (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.createdAt.localeCompare(b.createdAt),
              ),
          );
        } catch (error) {
          reject(error);
        }
      };
      request.onerror = () =>
        reject(request.error ?? new Error('The browser could not read the pictures.'));
    });
  } finally {
    database.close();
  }
}

export async function addReferencePhotos(
  eventId: string,
  files: File[],
): Promise<ReferencePhoto[]> {
  if (!files.length) return [];
  const pictures = files.map(
    (file) =>
      ({
        id: crypto.randomUUID(),
        eventId,
        name: file.name,
        type: file.type,
        size: file.size,
        createdAt: new Date().toISOString(),
        blob: file,
      }) satisfies ReferencePhoto,
  );
  const stored = await Promise.all(pictures.map(storedPhoto));
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      for (const picture of stored) store.add(picture);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('The browser could not save the pictures.'));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('The browser could not save the pictures.'));
    });
  } finally {
    database.close();
  }
  return pictures;
}

export async function putReferencePhoto(picture: ReferencePhoto): Promise<void> {
  const stored = await storedPhoto(picture);
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put(stored);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function removeReferencePhoto(id: string): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('The browser could not remove the picture.'));
    });
  } finally {
    database.close();
  }
}

export async function clearReferencePhotos(eventIds?: string[]): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      if (!eventIds) store.clear();
      else
        for (const eventId of eventIds) {
          const request = store.index('eventId').getAllKeys(eventId);
          request.onsuccess = () => request.result.forEach((id) => store.delete(id));
        }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('The browser could not clear the pictures.'));
    });
  } finally {
    database.close();
  }
}
