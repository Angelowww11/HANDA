import type { Firestore, Query } from '@google-cloud/firestore';
export type Data = Record<string, unknown>;
export interface Transaction {
  get(path: string): Promise<Data | undefined>;
  set(path: string, data: Data): void;
  delete(path: string): void;
}
export interface Store {
  get(path: string): Promise<Data | undefined>;
  transaction<T>(run: (transaction: Transaction) => Promise<T>): Promise<T>;
  list(
    collection: string,
    cursor?: string,
    ownerId?: string,
  ): Promise<{ id: string; data: Data }[]>;
}
export function firestoreStore(db: Firestore): Store {
  return {
    async get(path) {
      const doc = await db.doc(path).get();
      return doc.exists ? doc.data() : undefined;
    },
    transaction(run) {
      return db.runTransaction(async (tx) => {
        // Buffer writes so all Firestore reads precede every write.
        const writes: (() => void)[] = [];
        const result = await run({
          async get(path) {
            const doc = await tx.get(db.doc(path));
            return doc.exists ? doc.data() : undefined;
          },
          set(path, data) {
            writes.push(() => tx.set(db.doc(path), data));
          },
          delete(path) {
            writes.push(() => tx.delete(db.doc(path)));
          },
        });
        writes.forEach((write) => write());
        return result;
      });
    },
    async list(collection, cursor, ownerId) {
      let query: Query = db.collection(collection);
      if (ownerId) query = query.where('ownerId', '==', ownerId);
      query = query.orderBy('updatedAt', 'desc').orderBy('__name__', 'desc').limit(25);
      if (cursor) {
        const doc = await db.collection(collection).doc(cursor).get();
        if (ownerId && doc.exists && doc.data()?.ownerId !== ownerId)
          throw Error('The draft cursor does not belong to this account.');
        if (doc.exists) query = query.startAfter(doc);
      }
      const result = await query.get();
      return result.docs.map((doc) => ({ id: doc.id, data: doc.data() }));
    },
  };
}
