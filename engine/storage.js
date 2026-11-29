/* A · 图鉴与偏好存档（localStorage） */
'use strict';

const Store = {
  GALLERY_KEY: 'cqu_gallery_v1',
  PREFS_KEY: 'cqu_prefs_v1',

  _read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },
  _write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 隐私模式等场景静默降级 */ }
  },

  loadGallery() { return Store._read(Store.GALLERY_KEY, {}); },

  saveUnlock(id) {
    const g = Store.loadGallery();
    const rec = g[id] || { count: 0, firstAt: new Date().toISOString() };
    rec.count += 1;
    rec.lastAt = new Date().toISOString();
    g[id] = rec;
    Store._write(Store.GALLERY_KEY, g);
    return rec;
  },

  loadPrefs() { return Store._read(Store.PREFS_KEY, { muted: false, runs: 0 }); },
  savePrefs(p) { Store._write(Store.PREFS_KEY, p); }
};

if (typeof module !== 'undefined' && module.exports) module.exports = Store;