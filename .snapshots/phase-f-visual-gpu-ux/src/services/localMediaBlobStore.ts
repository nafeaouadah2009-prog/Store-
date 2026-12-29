/**
 * Stage 9: Guest Mode Local Binary Media Blob Store (IndexedDB)
 *
 * Stores user-imported binary files in IndexedDB rather than storing large base64
 * strings inside `localStorage["creatorflow_workspace_v2"]`.
 * Provides clear error handling when IndexedDB is unavailable or quota is exceeded.
 */

const DB_NAME = 'creatorflow_media_blobs_v1';
const DB_VERSION = 1;
const STORE_NAME = 'blobs';

export interface StoredLocalBlobRecord {
  blobKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storedAt: string;
  blob: Blob;
}

export interface LocalBlobSaveResult {
  ok: boolean;
  blobKey: string;
  sizeBytes: number;
  errorCode?: 'INDEXEDDB_UNAVAILABLE' | 'QUOTA_EXCEEDED' | 'WRITE_FAILED';
  errorMessage?: string;
}

export interface LocalStorageQuotaSnapshot {
  indexedDbSupported: boolean;
  indexedDbBlobCount: number;
  indexedDbTotalBytes: number;
  browserEstimateUsageBytes: number | null;
  browserEstimateQuotaBytes: number | null;
}

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openBlobDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('INDEXEDDB_UNAVAILABLE'));
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'blobKey' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
    } catch (err) {
      reject(err);
    }
  });
}

export async function saveLocalMediaBlob(
  blobKey: string,
  file: Blob,
  fileName: string,
  mimeType: string
): Promise<LocalBlobSaveResult> {
  if (!isIndexedDbAvailable()) {
    return {
      ok: false,
      blobKey,
      sizeBytes: file.size,
      errorCode: 'INDEXEDDB_UNAVAILABLE',
      errorMessage:
        'Browser IndexedDB storage is unavailable in this environment (e.g., private browsing restriction). Metadata was saved, but binary file bytes could not be persisted locally.',
    };
  }

  let db: IDBDatabase | null = null;
  try {
    db = await openBlobDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredLocalBlobRecord = {
        blobKey,
        fileName,
        mimeType,
        sizeBytes: file.size,
        storedAt: new Date().toISOString(),
        blob: file,
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed.'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted.'));
    });
    return { ok: true, blobKey, sizeBytes: file.size };
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    const errMsg = err instanceof Error ? err.message : String(err);
    if (
      errName === 'QuotaExceededError' ||
      /quota/i.test(errMsg) ||
      /space/i.test(errMsg)
    ) {
      return {
        ok: false,
        blobKey,
        sizeBytes: file.size,
        errorCode: 'QUOTA_EXCEEDED',
        errorMessage:
          'Browser storage quota reached. Delete large unused local files or sign in to upload files to private Appwrite Cloud Storage.',
      };
    }
    return {
      ok: false,
      blobKey,
      sizeBytes: file.size,
      errorCode: 'WRITE_FAILED',
      errorMessage: `Local browser file storage failed: ${errMsg}`,
    };
  } finally {
    db?.close();
  }
}

export async function getLocalMediaBlob(blobKey: string): Promise<Blob | null> {
  if (!blobKey || !isIndexedDbAvailable()) return null;
  let db: IDBDatabase | null = null;
  try {
    db = await openBlobDatabase();
    const record = await new Promise<StoredLocalBlobRecord | undefined>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(blobKey);
      req.onsuccess = () => resolve(req.result as StoredLocalBlobRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    return record?.blob ?? null;
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

export async function deleteLocalMediaBlob(blobKey: string): Promise<boolean> {
  if (!blobKey || !isIndexedDbAvailable()) return false;
  let db: IDBDatabase | null = null;
  try {
    db = await openBlobDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(blobKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  } finally {
    db?.close();
  }
}

export async function getLocalStorageQuotaSnapshot(): Promise<LocalStorageQuotaSnapshot> {
  let browserEstimateUsageBytes: number | null = null;
  let browserEstimateQuotaBytes: number | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number' && Number.isFinite(est.usage)) {
        browserEstimateUsageBytes = est.usage;
      }
      if (typeof est.quota === 'number' && Number.isFinite(est.quota)) {
        browserEstimateQuotaBytes = est.quota;
      }
    } catch {
      // Some browser privacy modes block navigator.storage.estimate()
    }
  }

  if (!isIndexedDbAvailable()) {
    return {
      indexedDbSupported: false,
      indexedDbBlobCount: 0,
      indexedDbTotalBytes: 0,
      browserEstimateUsageBytes,
      browserEstimateQuotaBytes,
    };
  }

  let db: IDBDatabase | null = null;
  try {
    db = await openBlobDatabase();
    const records = await new Promise<StoredLocalBlobRecord[]>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredLocalBlobRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    const indexedDbTotalBytes = records.reduce(
      (sum, r) => sum + (Number.isFinite(r.sizeBytes) ? r.sizeBytes : r.blob?.size || 0),
      0
    );
    return {
      indexedDbSupported: true,
      indexedDbBlobCount: records.length,
      indexedDbTotalBytes,
      browserEstimateUsageBytes,
      browserEstimateQuotaBytes,
    };
  } catch {
    return {
      indexedDbSupported: true,
      indexedDbBlobCount: 0,
      indexedDbTotalBytes: 0,
      browserEstimateUsageBytes,
      browserEstimateQuotaBytes,
    };
  } finally {
    db?.close();
  }
}

/**
 * Helper to safely convert a small local image Blob into a base64 payload
 * for explicit user-approved Gemini multimodal analysis (capped at 4 MB).
 */
export async function readSmallImageBlobAsBase64(
  blob: Blob,
  maxBytes = 4 * 1024 * 1024
): Promise<{ mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'; base64Data: string } | null> {
  const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
  const mime = (blob.type || '').toLowerCase();
  if (!allowed.has(mime) || blob.size <= 0 || blob.size > maxBytes) {
    return null;
  }
  return await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        resolve(null);
        return;
      }
      resolve({
        mimeType: mime as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif',
        base64Data: result.slice(commaIdx + 1),
      });
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}
