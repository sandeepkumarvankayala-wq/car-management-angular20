import { Injectable } from '@angular/core';

type ProfileMediaKind = 'image' | 'video';

interface StoredProfileMedia {
  id: string;
  blob: Blob;
}

const DATABASE_NAME = 'carflow-profile-media-v1';
const DATABASE_VERSION = 1;
const STORE_NAME = 'media';

@Injectable({ providedIn: 'root' })
export class ProfileMediaService {
  private database?: Promise<IDBDatabase>;

  get(accountId: string, kind: ProfileMediaKind): Promise<Blob | null> {
    return this.withStore('readonly', async store => {
      const request = store.get(this.key(accountId, kind)) as IDBRequest<StoredProfileMedia | undefined>;
      const result = await this.requestResult(request);
      return result?.blob ?? null;
    });
  }

  save(accountId: string, kind: ProfileMediaKind, blob: Blob): Promise<void> {
    return this.withStore('readwrite', async store => {
      const saved = store.put({ id: this.key(accountId, kind), blob } satisfies StoredProfileMedia);
      const previousKind: ProfileMediaKind = kind === 'image' ? 'video' : 'image';
      const removed = store.delete(this.key(accountId, previousKind));
      await Promise.all([this.requestResult(saved), this.requestResult(removed)]);
    });
  }

  remove(accountId: string, kind: ProfileMediaKind): Promise<void> {
    return this.withStore('readwrite', async store => {
      await this.requestResult(store.delete(this.key(accountId, kind)));
    });
  }

  private key(accountId: string, kind: ProfileMediaKind): string {
    return `${accountId}:${kind}`;
  }

  private async withStore<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => Promise<T>
  ): Promise<T> {
    const database = await this.openDatabase();
    const transaction = database.transaction(STORE_NAME, mode);
    const completion = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Profile media storage failed.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Profile media storage was interrupted.'));
    });

    try {
      const [result] = await Promise.all([
        operation(transaction.objectStore(STORE_NAME)),
        completion
      ]);
      return result;
    } catch (error) {
      try {
        transaction.abort();
      } catch {
        // The transaction may already have completed.
      }
      throw error;
    }
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (this.database) return this.database;
    if (!globalThis.indexedDB) {
      return Promise.reject(new Error('Profile media storage is unavailable in this browser.'));
    }

    this.database = new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        this.database = undefined;
        reject(request.error ?? new Error('Could not open profile media storage.'));
      };
      request.onblocked = () => {
        this.database = undefined;
        reject(new Error('Profile media storage is busy in another tab. Close other app tabs and retry.'));
      };
    });
    return this.database;
  }

  private requestResult<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Profile media request failed.'));
    });
  }
}
