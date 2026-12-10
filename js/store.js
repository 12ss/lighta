// IndexedDB history (sessions + image blobs) and localStorage settings.

const DB = 'lighta', VER = 1;
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('sessions', { keyPath: 'id' }); d.createObjectStore('blobs'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store);
    let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  });
}
export const Store = {
  list: async () => ((await tx('sessions', 'readonly', (s) => s.getAll())) || []).sort((a, b) => b.updated - a.updated),
  get: (id) => tx('sessions', 'readonly', (s) => s.get(id)),
  put: (sess) => tx('sessions', 'readwrite', (s) => s.put(sess)),
  del: async (id) => {
    const sess = await Store.get(id);
    await tx('sessions', 'readwrite', (s) => s.delete(id));
    if (sess) for (const k of sess.blobs || []) await tx('blobs', 'readwrite', (s) => s.delete(k));
  },
  putBlob: (key, blob) => tx('blobs', 'readwrite', (s) => s.put(blob, key)),
  getBlob: (key) => tx('blobs', 'readonly', (s) => s.get(key)),
};

const DEF = {
  theme: 'system', language: 'system', apiKey: '', apiBase: 'https://api.magnific.com', proxy: '',
  exportFormat: 'png', jpegQuality: 95, exportSize: 0, previewSize: 1600, autoSave: true, historyLimit: 60,
  holdToCompare: true, haptics: true, proPrompts: true, myPrompts: [], copied: null, lastParams: null,
};
export const Settings = {
  data: { ...DEF, ...JSON.parse(localStorage.getItem('lighta.settings') || '{}') },
  get(k) { return this.data[k]; },
  set(k, v) { this.data[k] = v; localStorage.setItem('lighta.settings', JSON.stringify(this.data)); document.dispatchEvent(new CustomEvent('settings', { detail: k })); },
};
