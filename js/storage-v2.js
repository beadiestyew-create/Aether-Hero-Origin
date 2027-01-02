/**
 * js/storage-v2.js — Aether Hero: Origin (Tahap 4A)
 * Penyimpanan pengaturan & riwayat duel dengan prefix baru `aether_origin_v1_`
 * agar 100% terpisah dari V1 (`aether_hero_v6_data`).
 *
 * Aman dipakai di browser maupun lingkungan tanpa `localStorage` (Node VM / private mode).
 * Global namespace: window.AHO.StorageV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const PREFIX = 'aether_origin_v1_';
  const SETTINGS_KEY = PREFIX + 'settings';
  const HISTORY_KEY = PREFIX + 'history';
  const MAX_HISTORY = 30;
  const VALID_HERO_IDS = Object.freeze(['andre', 'yaya_killer', 'aryasena', 'akane', 'emperor', 'genderuwo']);

  function defaultSettings() {
    return {
      equalized: false,
      equalNoPassives: false,
      sfxVol: 0.8,
      bgmVol: 0.5,
      showSmear: true,
      showSpring: true,
      lastP1: 'andre',
      lastP2: 'yaya_killer'
    };
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return n < min ? min : n > max ? max : n;
  }

  function isValidHeroId(id) {
    return typeof id === 'string' && VALID_HERO_IDS.indexOf(id) !== -1;
  }

  function getStore() {
    try {
      const ls = global.localStorage;
      if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') {
        return ls;
      }
    } catch (_) {
      // Ignore SecurityError in sandboxed contexts
    }
    return null;
  }

  function safeReadJson(key, fallback) {
    const store = getStore();
    if (!store) return fallback;
    try {
      const raw = store.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function safeWriteJson(key, value) {
    const store = getStore();
    if (!store) return false;
    try {
      store.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function sanitizeSettings(raw) {
    const def = defaultSettings();
    const src = raw && typeof raw === 'object' ? raw : {};
    const lastP1 = isValidHeroId(src.lastP1) ? src.lastP1 : def.lastP1;
    const lastP2 = isValidHeroId(src.lastP2) ? src.lastP2 : def.lastP2;
    const equalized = typeof src.equalized === 'boolean' ? src.equalized : def.equalized;
    const equalNoPassives = equalized && typeof src.equalNoPassives === 'boolean'
      ? src.equalNoPassives
      : false;

    return {
      equalized,
      equalNoPassives,
      sfxVol: clampNum(src.sfxVol, 0, 1, def.sfxVol),
      bgmVol: clampNum(src.bgmVol, 0, 1, def.bgmVol),
      showSmear: typeof src.showSmear === 'boolean' ? src.showSmear : def.showSmear,
      showSpring: typeof src.showSpring === 'boolean' ? src.showSpring : def.showSpring,
      lastP1,
      lastP2
    };
  }

  function loadSettings() {
    const raw = safeReadJson(SETTINGS_KEY, null);
    return sanitizeSettings(raw);
  }

  function saveSettings(partialOrFull) {
    const current = loadSettings();
    const merged = Object.assign({}, current, partialOrFull && typeof partialOrFull === 'object' ? partialOrFull : {});
    const clean = sanitizeSettings(merged);
    safeWriteJson(SETTINGS_KEY, clean);
    return clean;
  }

  function sanitizeHistoryEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const p1 = isValidHeroId(entry.p1) ? entry.p1 : null;
    const p2 = isValidHeroId(entry.p2) ? entry.p2 : null;
    if (!p1 || !p2) return null;
    const winner = (entry.winner === 'p1' || entry.winner === 'p2' || entry.winner === 'draw')
      ? entry.winner
      : 'draw';
    return {
      ts: Number.isFinite(Number(entry.ts)) ? Math.round(Number(entry.ts)) : Date.now(),
      p1,
      p2,
      winner,
      duration: clampNum(entry.duration, 0, 600, 0),
      equalized: Boolean(entry.equalized),
      p1Dmg: Math.max(0, Math.round(Number(entry.p1Dmg) || 0)),
      p2Dmg: Math.max(0, Math.round(Number(entry.p2Dmg) || 0))
    };
  }

  function loadHistory() {
    const raw = safeReadJson(HISTORY_KEY, []);
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (let i = 0; i < raw.length && out.length < MAX_HISTORY; i++) {
      const clean = sanitizeHistoryEntry(raw[i]);
      if (clean) out.push(clean);
    }
    return out;
  }

  function addHistory(entry) {
    const clean = sanitizeHistoryEntry(entry);
    if (!clean) return loadHistory();
    const list = loadHistory();
    list.unshift(clean);
    if (list.length > MAX_HISTORY) list.length = MAX_HISTORY;
    safeWriteJson(HISTORY_KEY, list);
    return list;
  }

  function resetAll() {
    const store = getStore();
    if (!store) return false;
    try {
      store.removeItem(SETTINGS_KEY);
      store.removeItem(HISTORY_KEY);
      // Bersihkan juga key lain yang mungkin memakai prefix sama di masa depan
      if (typeof store.length === 'number' && typeof store.key === 'function') {
        const toRemove = [];
        for (let i = 0; i < store.length; i++) {
          const k = store.key(i);
          if (k && k.indexOf(PREFIX) === 0) toRemove.push(k);
        }
        for (let i = 0; i < toRemove.length; i++) {
          store.removeItem(toRemove[i]);
        }
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  AHO.StorageV2 = {
    PREFIX,
    SETTINGS_KEY,
    HISTORY_KEY,
    MAX_HISTORY,
    VALID_HERO_IDS,
    defaultSettings,
    sanitizeSettings,
    loadSettings,
    saveSettings,
    loadHistory,
    addHistory,
    resetAll
  };
})(window);
