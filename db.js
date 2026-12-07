// FORMA — armazenamento local (IndexedDB). Tudo fica no próprio aparelho.
const DB_NAME = 'forma';
const DB_VERSION = 1;
export const STORES = ['workouts', 'sessions', 'measurements', 'meta'];

let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Banco de dados bloqueado por outra aba do FORMA.'));
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    Promise.resolve(fn(s)).then((v) => { out = v; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Operação cancelada'));
  }));
}
const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const db = {
  all: (store) => tx(store, 'readonly', (s) => reqP(s.getAll())),
  get: (store, id) => tx(store, 'readonly', (s) => reqP(s.get(id))),
  put: (store, obj) => tx(store, 'readwrite', (s) => { s.put(obj); return obj; }),
  del: (store, id) => tx(store, 'readwrite', (s) => { s.delete(id); }),
  clear: (store) => tx(store, 'readwrite', (s) => { s.clear(); }),
  async meta(key, fallback = null) {
    const r = await this.get('meta', key);
    return r ? r.value : fallback;
  },
  setMeta: (key, value) => tx('meta', 'readwrite', (s) => { s.put({ id: key, value }); }),
  // Substitui tudo de uma vez (usado na importação de backup)
  async replaceAll(data) {
    const conn = await open();
    return new Promise((resolve, reject) => {
      const t = conn.transaction(STORES, 'readwrite');
      for (const name of STORES) {
        const s = t.objectStore(name);
        s.clear();
        for (const item of data[name] || []) s.put(item);
      }
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Importação cancelada'));
    });
  },
  async dump() {
    const out = {};
    for (const s of STORES) out[s] = await this.all(s);
    return out;
  },
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Pede ao navegador para não apagar os dados automaticamente.
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      return already || (await navigator.storage.persist());
    }
  } catch (e) { /* sem suporte */ }
  return false;
}
