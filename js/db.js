/* Bildirim Geçmişi v0.4.0 — IndexedDB katmanı, bellek yedeği, şifreli kayıt dönüşümü ve kalıcı depolama */

import { DB_NAME, DB_VERSION, STORE_NOTIFS, STORE_META } from './config.js';
import { encryptRecordForStorage, decryptRecordFromStorage } from './crypto.js';

export const memoryFallback = { notifs: new Map(), meta: new Map() };

export function openDb() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') { resolve(null); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = ev.target.result;
      if (!db.objectStoreNames.contains(STORE_NOTIFS)) {
        const store = db.createObjectStore(STORE_NOTIFS, { keyPath: 'id' });
        store.createIndex('ts', 'ts', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function dbGetAllRawNotifs(db) {
  if (!db) return Array.from(memoryFallback.notifs.values());
  return new Promise((resolve) => {
    const req = db.transaction(STORE_NOTIFS, 'readonly').objectStore(STORE_NOTIFS).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}

export async function dbPutRawNotifs(db, storedRecords) {
  if (!storedRecords.length) return;
  if (!db) { storedRecords.forEach((r) => memoryFallback.notifs.set(r.id, r)); return; }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    for (const rec of storedRecords) store.put(rec);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbPutNotifs(db, plainRecords, cryptoKey = null) {
  if (!plainRecords.length) return;
  const serialized = cryptoKey
    ? await Promise.all(plainRecords.map((r) => encryptRecordForStorage(cryptoKey, r)))
    : plainRecords;
  return dbPutRawNotifs(db, serialized);
}

export async function dbGetAllNotifs(db, cryptoKey = null) {
  const raw = await dbGetAllRawNotifs(db);
  if (!cryptoKey) {
    return raw.filter((r) => r && !r.enc);
  }
  const out = [];
  for (const item of raw) {
    try {
      const dec = await decryptRecordFromStorage(cryptoKey, item);
      if (dec) out.push(dec);
    } catch (_) {
      // Bozuk veya farklı anahtarlı kayıt atlanır
    }
  }
  return out;
}

export async function dbReencryptAll(db, plainRecords, nextCryptoKey = null) {
  const serialized = nextCryptoKey
    ? await Promise.all(plainRecords.map((r) => encryptRecordForStorage(nextCryptoKey, r)))
    : plainRecords;

  if (!db) {
    memoryFallback.notifs.clear();
    serialized.forEach((r) => memoryFallback.notifs.set(r.id, r));
    return;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    store.clear();
    for (const rec of serialized) store.put(rec);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDeleteNotifs(db, ids) {
  if (!ids.length) return;
  if (!db) { ids.forEach((id) => memoryFallback.notifs.delete(id)); return; }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    for (const id of ids) store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbClearNotifs(db) {
  if (!db) { memoryFallback.notifs.clear(); return; }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    tx.objectStore(STORE_NOTIFS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbGetMeta(db, key, fallback) {
  if (!db) return memoryFallback.meta.has(key) ? memoryFallback.meta.get(key) : fallback;
  return new Promise((resolve) => {
    const req = db.transaction(STORE_META, 'readonly').objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
    req.onerror = () => resolve(fallback);
  });
}

export async function dbSetMeta(db, key, value) {
  if (!db) { memoryFallback.meta.set(key, value); return; }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

// iOS Safari 7 günlük depolama silme (ITP) riskine karşı kalıcı depolama isteği
export async function requestPersistentStorage() {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return { supported: false, persisted: false };
  }
  try {
    let persisted = typeof navigator.storage.persisted === 'function'
      ? await navigator.storage.persisted()
      : false;
    if (!persisted && typeof navigator.storage.persist === 'function') {
      persisted = await navigator.storage.persist();
    }
    return { supported: true, persisted: Boolean(persisted) };
  } catch (_) {
    return { supported: false, persisted: false };
  }
}
