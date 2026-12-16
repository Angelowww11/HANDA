export type ReferencePhoto = {
  id: string;
  eventId: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  blob: Blob;
};

const DATABASE = 'handa-reference-photos';
const STORE = 'photos';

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
      request.onsuccess = () =>
        resolve(
          (request.result as ReferencePhoto[]).sort((a, b) =>
            a.createdAt.localeCompare(b.createdAt),
          ),
        );
      request.onerror = () =>
        reject(request.error ?? new Error('The browser could not read the pictures.'));
    });
  } finally {
    database.close();
  }
}

export async function addReferencePhotos(eventId: string, files: File[]): Promise<void> {
  if (!files.length) return;
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      for (const file of files) {
        store.add({
          id: crypto.randomUUID(),
          eventId,
          name: file.name,
          type: file.type,
          size: file.size,
          createdAt: new Date().toISOString(),
          blob: file,
        } satisfies ReferencePhoto);
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('The browser could not save the pictures.'));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('The browser could not save the pictures.'));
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
