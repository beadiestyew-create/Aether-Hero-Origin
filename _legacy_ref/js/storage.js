/* ==========================================================================
   AETHER HERO V6.5 — JS/STORAGE.JS
   Dual Storage (localStorage + IndexedDB), Auto-Migrasi V5->V6 (non-destruktif),
   Profil Stickman V6, Arsip Leaderboard DC V7, Isolasi BGM V6 (bgm_v6)
   ========================================================================== */

(function () {
  'use strict';
  const AH = (window.AH = window.AH || {});

  const SCHEMA_VERSION = 6;
  const LS_KEY = 'aether_hero_v6_data';
  const LS_V5_KEY = 'aether_hero_v5_data';
  const LEGACY_KEYS = [
    'aether_hero_v5_data',
    'aether_prime_v4',
    'aether_prime_v4_data',
    'aether_prime_v4a',
    'aether_prime_v3',
    'aether_prime_data',
    'aether_prime_state',
    'ap_v4_data'
  ];

  // Memakai database IDB yang sama dengan V5, tetapi key state & BGM dipisah
  // ('state_v6' & 'bgm_v6') agar data dan MP3 BGM V5.1 tetap 100% aman.
  const IDB_NAME = 'AetherHeroDB';
  const IDB_VERSION = 1;
  const STORE_KV = 'kv';
  const STORE_MEDIA = 'media';
  const IDB_STATE_KEY = 'state_v6';
  const IDB_V5_KEY = 'state';
  const IDB_BGM_KEY = 'bgm_v6';
  const IDB_BGM_V5_KEY = 'bgm';

  const VALID_MOBILITY = ['grounded', 'hybrid', 'flight'];
  const VALID_WEAPONS = [
    'none', 'hammer', 'shield', 'sword', 'dual_sword', 'double_blade',
    'dagger', 'claws', 'spear', 'star_staff', 'rings', 'batarang', 'scythe', 'web'
  ];
  const VALID_HEADS = [
    'plain', 'visor', 'eyes', 'horns', 'ears', 'tiara',
    'helmet', 'headband', 'hood', 'flower', 'ultron', 'vision'
  ];
  const VALID_BEAM_ORIGINS = ['auto', 'hand', 'hands', 'chest', 'eyes', 'forehead', 'weapon'];
  const VALID_ELEMENTS = ['fire', 'water', 'ice', 'lightning', 'light', 'shadow', 'energy', 'wave', 'void', 'cosmic', 'telekinesis'];
  const VALID_GADGETS = ['tech', 'webbing'];

  function defaultSettings() {
    return {
      orientation: 'landscape', // landscape-only lock
      quality: 'normal', // low | normal | epic
      reduceFlash: false,
      brutalFx: false, // toggle percikan merah gelap + noda lantai ala animasi
      hitstop: true, // freeze-frame singkat saat hantaman berat
      cameraZoom: true, // kamera dinamis mengikuti jarak & bantingan
      anyWallClimb: false, // opsional: izinkan semua hero hybrid/grounded menempel tembok
      sfx: true,
      bgm: true,
      bgmVolume: 0.5,
      arenaTheme: 'galaxy',
      interactiveArena: true,
      equalized: false,
      equalNoPassives: false,
      lastMode: 'calc',
      lastP1: 'iron_man',
      lastP2: 'hulk',
      lastP1Var: 0,
      lastP2Var: 0
    };
  }

  function defaultData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: 0,
      bgmV6Initialized: false,
      settings: defaultSettings(),
      customChars: [],
      overrides: {},
      leaderboard: {}, // menyimpan semua ID termasuk 10 hero DC arsip untuk V7
      tourney: null,
      queue: []
    };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  const VALID_BODY_BUILDS = ['slim', 'athletic', 'muscular', 'heavy'];
  const VALID_BODY_TYPES = ['male', 'female'];
  const VALID_OUTFIT_TOPS = ['none', 'compression', 'tactical', 'armor', 'coat', 'robe', 'hoodie', 'halter'];
  const VALID_OUTFIT_BOTTOMS = ['none', 'tights', 'joggers', 'cargo', 'greaves', 'skirt', 'sarong', 'shorts', 'v_cut'];
  const VALID_FACE_STYLES = ['auto', 'expressive', 'visor', 'mask', 'none'];
  const VALID_EXPRESSIONS = ['auto', 'calm', 'focused', 'grimace', 'shout', 'hurt', 'ko'];
  const VALID_HAIR_STYLES = ['none', 'short_spiky', 'short_swept', 'male_middle_part', 'male_wolfcut', 'long_ponytail', 'long_straight', 'female_twintails', 'female_bob'];
  const VALID_SHOE_STYLES = ['none', 'armor', 'boot', 'casual', 'thigh_boot'];
  const VALID_VISUALS = [
    'arc_reactor', 'bat_cape', 'stoic_glow', 'helm_secondary', 'shoe_glow',
    'rune_eldritch', 'rune_chaos', 'plain_shorts', 'robot_head', 'floral_win',
    'radiant_aura', 'demon_horns', 'living_flame'
  ];

  function normalizeHex6(v) {
    const s = String(v || '').trim();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) {
      return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    }
    if (/^#[0-9a-fA-F]{6}$/.test(s)) {
      return s.toLowerCase();
    }
    return null;
  }

  function sanitizeHex(v) {
    const n6 = normalizeHex6(v);
    if (n6) return n6;
    const s = String(v || '').trim();
    return /^#[0-9a-fA-F]{8}$/.test(s) ? s.toLowerCase() : null;
  }

  function sanitizeChar(raw, isCustom) {
    if (!raw || typeof raw !== 'object') return null;
    const customFlag = Boolean(isCustom || raw.isCustom);
    const id = String(raw.id || (customFlag ? 'custom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6) : '')).trim();
    if (!id) return null;

    const rawElems = Array.isArray(raw.elements)
      ? raw.elements.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean)
      : (raw.element ? [String(raw.element).trim().toLowerCase()] : ['energy']);
    const migratedGadgets = [];
    const elems = [];
    const seenEl = new Set();
    for (let i = 0; i < rawElems.length; i++) {
      let id = rawElems[i];
      if (id === 'tech' || id === 'webbing') {
        if (!migratedGadgets.includes(id)) migratedGadgets.push(id);
        continue;
      }
      if (id === 'magic') id = 'energy';
      if (id === 'slash') continue;
      if (VALID_ELEMENTS.includes(id) && !seenEl.has(id)) {
        seenEl.add(id);
        elems.push(id);
        if (elems.length >= 4) break;
      }
    }
    const explicitGadgets = Array.isArray(raw.gadgets);
    const gadgetsList = explicitGadgets
      ? Array.from(new Set(raw.gadgets.map((x) => String(x || '').trim().toLowerCase()).filter((g) => VALID_GADGETS.includes(g))))
      : (migratedGadgets.length ? migratedGadgets : (customFlag ? [] : null));

    const traits = Array.isArray(raw.traits)
      ? Array.from(new Set(raw.traits.map(String).filter(Boolean)))
      : [];

    const attrs = Array.isArray(raw.attributes || raw.attrs)
      ? Array.from(new Set((raw.attributes || raw.attrs).map(String).filter(Boolean))).slice(0, 2)
      : [];

    let skillNames = [];
    if (Array.isArray(raw.skillNames)) {
      skillNames = raw.skillNames.map((s) => String(s).trim()).filter(Boolean).slice(0, 6);
    } else if (typeof raw.skillNames === 'string') {
      skillNames = raw.skillNames.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6);
    }

    const catRaw = String(raw.category || 'Custom');
    const category = ['Marvel', 'DC', 'Custom'].includes(catRaw) ? catRaw : 'Custom';

    const archRaw = String(raw.archetype || raw.aiStyle || 'brawler').toLowerCase();
    const archetype = ['brawler', 'zoner', 'assassin'].includes(archRaw) ? archRaw : 'brawler';

    const aura = normalizeHex6(raw.aura || raw.color) || '#7c5cff';
    const skinRaw = normalizeHex6(raw.skinColor || raw.skinTone);
    const bodyBuild = VALID_BODY_BUILDS.includes(String(raw.bodyBuild || '').toLowerCase())
      ? String(raw.bodyBuild).toLowerCase() : null;
    const bodyType = VALID_BODY_TYPES.includes(String(raw.bodyType || '').toLowerCase())
      ? String(raw.bodyType).toLowerCase() : null;
    const outfitTop = VALID_OUTFIT_TOPS.includes(String(raw.outfitTop || '').toLowerCase())
      ? String(raw.outfitTop).toLowerCase() : null;
    const outfitBottom = VALID_OUTFIT_BOTTOMS.includes(String(raw.outfitBottom || '').toLowerCase())
      ? String(raw.outfitBottom).toLowerCase() : null;
    const faceStyle = VALID_FACE_STYLES.includes(String(raw.faceStyle || '').toLowerCase())
      ? String(raw.faceStyle).toLowerCase() : null;
    const expression = VALID_EXPRESSIONS.includes(String(raw.expression || '').toLowerCase())
      ? String(raw.expression).toLowerCase() : null;
    const hairStyle = VALID_HAIR_STYLES.includes(String(raw.hairStyle || '').toLowerCase())
      ? String(raw.hairStyle).toLowerCase() : null;
    const hairRaw = normalizeHex6(raw.hairColor);
    const shoeStyle = VALID_SHOE_STYLES.includes(String(raw.shoeStyle || '').toLowerCase())
      ? String(raw.shoeStyle).toLowerCase() : null;
    const shoeRaw = normalizeHex6(raw.shoeColor);
    const eyeRaw = normalizeHex6(raw.eyeColor);
    const visualsRaw = Array.isArray(raw.visuals)
      ? Array.from(new Set(raw.visuals.map((x) => String(x || '').trim().toLowerCase()).filter((x) => VALID_VISUALS.includes(x))))
      : null;

    const out = {
      id,
      name: String(raw.name || 'Unnamed Hero').trim().slice(0, 28) || 'Unnamed Hero',
      category,
      tier: Math.round(clampNum(raw.tier, 0, 5, 3)),
      // Hanya disimpan bila ada: simpanan lama memakai default hero, bukan 0
      ...(raw.mastery !== undefined && raw.mastery !== null && raw.mastery !== '' && Number.isFinite(Number(raw.mastery))
        ? { mastery: Math.round(clampNum(raw.mastery, 0, 4, 1)) } : {}),
      // Hanya disimpan bila ada: simpanan lama memakai default hero
      ...(raw.sorcery !== undefined && raw.sorcery !== null && raw.sorcery !== '' && Number.isFinite(Number(raw.sorcery))
        ? { sorcery: Math.round(clampNum(raw.sorcery, 1, 5, 1)) } : {}),
      ...(gadgetsList !== null ? { gadgets: gadgetsList } : {}),
      // Hanya disimpan bila ada: simpanan lama memakai default hero
      ...(raw.weaponLv !== undefined && raw.weaponLv !== null && raw.weaponLv !== '' && Number.isFinite(Number(raw.weaponLv))
        ? { weaponLv: Math.round(clampNum(raw.weaponLv, 1, 3, 1)) } : {}),
      ...(typeof raw.weaponAll === 'boolean' ? { weaponAll: raw.weaponAll } : {}),
      power: Math.round(clampNum(raw.power, 1, 100, 70)),
      speed: Math.round(clampNum(raw.speed, 1, 100, 70)),
      energy: Math.round(clampNum(raw.energy, 1, 100, 70)),
      skill: Math.round(clampNum(raw.skill, 1, 100, 70)),
      aura,
      archetype,
      elements: elems.length ? elems : ['energy'],
      traits,
      attributes: attrs,
      skillNames,
      icon: raw.icon ? String(raw.icon) : null,
      photo: typeof raw.photo === 'string' && /^data:image\/(png|jpe?g|webp);base64,/i.test(raw.photo) ? raw.photo : null,
      isCustom: customFlag
    };

    const setOpt = (key, val, fallback) => {
      if (val !== undefined && val !== null) out[key] = val;
      else if (customFlag) out[key] = fallback;
    };

    const bodyCol = normalizeHex6(raw.color);
    const secCol = normalizeHex6(raw.secondary);
    const accCol = normalizeHex6(raw.accent);
    const mob = VALID_MOBILITY.includes(String(raw.mobility || '').toLowerCase())
      ? String(raw.mobility).toLowerCase() : null;
    const weap = VALID_WEAPONS.includes(String(raw.weapon || '').toLowerCase())
      ? String(raw.weapon).toLowerCase() : null;
    const head = VALID_HEADS.includes(String(raw.headStyle || '').toLowerCase())
      ? String(raw.headStyle).toLowerCase() : null;
    const beamOrg = VALID_BEAM_ORIGINS.includes(String(raw.beamOrigin || '').toLowerCase())
      ? String(raw.beamOrigin).toLowerCase() : null;

    setOpt('color', bodyCol, aura);
    setOpt('secondary', secCol, '#1e1b4b');
    setOpt('accent', accCol, '#ffffff');
    setOpt('scale', raw.scale !== undefined && raw.scale !== null ? round2(clampNum(raw.scale, 0.8, 1.45, 1.0)) : null, 1.0);
    setOpt('thick', raw.thick !== undefined && raw.thick !== null ? round2(clampNum(raw.thick, 0.7, 1.7, 1.0)) : null, 1.0);
    setOpt('mobility', mob, attrs.includes('wings') ? 'flight' : (archetype === 'assassin' ? 'hybrid' : 'grounded'));
    setOpt('wallClimb', typeof raw.wallClimb === 'boolean' ? raw.wallClimb : null, false);
    setOpt('jumpPower', raw.jumpPower !== undefined && raw.jumpPower !== null ? round2(clampNum(raw.jumpPower, 0.75, 1.8, 1.0)) : null, 1.0);
    setOpt('weapon', weap, attrs.includes('shield') ? 'shield' : (attrs.includes('orbit_weapon') ? 'sword' : 'none'));
    setOpt('headStyle', head, raw.icon === 'flower' ? 'flower' : 'plain');
    setOpt('beamOrigin', beamOrg, 'auto');
    setOpt('skinColor', skinRaw, null);
    setOpt('bodyBuild', bodyBuild, null);
    setOpt('bodyType', bodyType, null);
    setOpt('outfitTop', outfitTop, null);
    setOpt('outfitBottom', outfitBottom, null);
    setOpt('faceStyle', faceStyle, 'auto');
    setOpt('expression', expression, 'auto');
    setOpt('hairStyle', hairStyle, null);
    setOpt('hairColor', hairRaw, null);
    setOpt('shoeStyle', shoeStyle, null);
    setOpt('shoeColor', shoeRaw, null);
    setOpt('eyeColor', eyeRaw, null);
    const validArtModes = ['canvas', 'gallery', 'upload'];
    const rawArtMode = typeof raw.artMode === 'string' ? raw.artMode.trim().toLowerCase() : '';
    const artMode = validArtModes.includes(rawArtMode) ? rawArtMode : null;
    const rawArtPreset = typeof raw.artPresetId === 'string' ? raw.artPresetId.trim().slice(0, 64) : '';
    const artPresetId = rawArtPreset || null;
    const fullArt = typeof raw.fullArt === 'string' && /^data:image\/(png|jpe?g|webp);base64,/i.test(raw.fullArt)
      ? raw.fullArt : null;
    setOpt('artMode', artMode, null);
    setOpt('artPresetId', artPresetId, null);
    setOpt('fullArt', fullArt, null);
    if (visualsRaw !== null && (visualsRaw.length > 0 || !customFlag)) {
      out.visuals = visualsRaw;
    }

    return out;
  }

  function migrate(raw) {
    const out = defaultData();
    if (!raw || typeof raw !== 'object') return out;

    out.updatedAt = Number(raw.updatedAt || raw.timestamp || Date.now());
    out.bgmV6Initialized = Boolean(raw.bgmV6Initialized);

    const srcSet = raw.settings || raw.prefs || raw.config || {};
    if (srcSet && typeof srcSet === 'object') {
      const s = out.settings;
      s.orientation = 'landscape';
      if (['low', 'normal', 'epic'].includes(srcSet.quality)) s.quality = srcSet.quality;
      if (typeof srcSet.reduceFlash === 'boolean') s.reduceFlash = srcSet.reduceFlash;
      if (typeof srcSet.brutalFx === 'boolean') s.brutalFx = srcSet.brutalFx;
      if (typeof srcSet.hitstop === 'boolean') s.hitstop = srcSet.hitstop;
      if (typeof srcSet.cameraZoom === 'boolean') s.cameraZoom = srcSet.cameraZoom;
      if (typeof srcSet.anyWallClimb === 'boolean') s.anyWallClimb = srcSet.anyWallClimb;
      if (typeof srcSet.sfx === 'boolean') s.sfx = srcSet.sfx;
      if (typeof srcSet.bgm === 'boolean') s.bgm = srcSet.bgm;
      if (srcSet.bgmVolume !== undefined) s.bgmVolume = clampNum(srcSet.bgmVolume, 0, 1, 0.5);
      if (['galaxy', 'crimson', 'void', 'golden', 'city'].includes(srcSet.arenaTheme)) {
        s.arenaTheme = srcSet.arenaTheme;
      }
      if (typeof srcSet.interactiveArena === 'boolean') s.interactiveArena = srcSet.interactiveArena;
      if (typeof srcSet.equalized === 'boolean') s.equalized = srcSet.equalized;
      if (typeof srcSet.equalNoPassives === 'boolean') s.equalNoPassives = srcSet.equalNoPassives;
      if (['calc', 'tactical', 'action'].includes(srcSet.lastMode)) s.lastMode = srcSet.lastMode;
      if (typeof srcSet.lastP1 === 'string') s.lastP1 = srcSet.lastP1;
      if (typeof srcSet.lastP2 === 'string') s.lastP2 = srcSet.lastP2;
      s.lastP1Var = Math.max(0, Math.round(Number(srcSet.lastP1Var) || 0));
      s.lastP2Var = Math.max(0, Math.round(Number(srcSet.lastP2Var) || 0));
    }

    const rawCustoms = Array.isArray(raw.customChars)
      ? raw.customChars
      : (Array.isArray(raw.custom) ? raw.custom : []);
    const seenIds = new Set();
    for (const c of rawCustoms) {
      const clean = sanitizeChar(c, true);
      if (clean && !seenIds.has(clean.id)) {
        seenIds.add(clean.id);
        out.customChars.push(clean);
      }
    }

    if (Array.isArray(raw.chars || raw.roster)) {
      const list = raw.chars || raw.roster;
      for (const c of list) {
        if (!c || typeof c !== 'object') continue;
        if (c.isCustom && !seenIds.has(c.id)) {
          const clean = sanitizeChar(c, true);
          if (clean) {
            seenIds.add(clean.id);
            out.customChars.push(clean);
          }
        }
      }
    }

    const rawOv = raw.overrides || raw.edits || {};
    if (rawOv && typeof rawOv === 'object' && !Array.isArray(rawOv)) {
      for (const [id, val] of Object.entries(rawOv)) {
        const clean = sanitizeChar(Object.assign({}, val, { id, isCustom: false }), false);
        if (clean) {
          clean.isCustom = false;
          out.overrides[id] = clean;
        }
      }
    }

    const rawLb = raw.leaderboard || raw.records || raw.stats || {};
    if (rawLb && typeof rawLb === 'object' && !Array.isArray(rawLb)) {
      for (const [id, rec] of Object.entries(rawLb)) {
        if (!rec || typeof rec !== 'object') continue;
        out.leaderboard[id] = {
          wins: Math.max(0, Math.round(Number(rec.wins || rec.w || 0))),
          losses: Math.max(0, Math.round(Number(rec.losses || rec.l || 0))),
          streak: Math.max(0, Math.round(Number(rec.streak || 0))),
          bestStreak: Math.max(0, Math.round(Number(rec.bestStreak || rec.streak || 0))),
          dmgTotal: Math.max(0, Math.round(Number(rec.dmgTotal || 0)))
        };
      }
    }

    if (raw.tourney && typeof raw.tourney === 'object' && Array.isArray(raw.tourney.rounds)) {
      out.tourney = raw.tourney;
    }

    if (Array.isArray(raw.queue)) {
      out.queue = raw.queue
        .filter((q) => typeof q === 'string' || (q && typeof q.id === 'string'))
        .slice(0, 64);
    }

    return out;
  }

  let db = null;
  let lsOk = false;
  let idbOk = false;
  let cache = defaultData();
  let saveTimer = null;
  const statusListeners = [];
  let statusState = { code: 'checking', text: 'Memeriksa...' };
  let migratedFrom = null;

  function emitStatus(code, text) {
    statusState = { code, text };
    for (const fn of statusListeners) {
      try { fn(statusState); } catch (_) {}
    }
  }

  function updateStatusLabel(extraWarn) {
    if (extraWarn) {
      emitStatus('warn', extraWarn);
      return;
    }
    if (idbOk && lsOk) emitStatus('ok', 'Tersimpan ✓');
    else if (idbOk) emitStatus('ok', 'Tersimpan (IDB) ✓');
    else if (lsOk) emitStatus('ok', 'Tersimpan (LS) ✓');
    else emitStatus('warn', 'Mode Sementara ⚠️');
  }

  function testLocalStorage() {
    try {
      const k = '__ah_v6_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (_) {
      return false;
    }
  }

  function openIDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; resolve(null); }
      }, 2200);
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = (ev) => {
          const d = ev.target.result;
          if (!d.objectStoreNames.contains(STORE_KV)) d.createObjectStore(STORE_KV);
          if (!d.objectStoreNames.contains(STORE_MEDIA)) d.createObjectStore(STORE_MEDIA);
        };
        req.onsuccess = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(req.result);
          }
        };
        req.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(null);
          }
        };
      } catch (_) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      }
    });
  }

  function idbGet(store, key) {
    return new Promise((resolve) => {
      if (!db) return resolve(null);
      try {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function idbPut(store, key, val) {
    return new Promise((resolve) => {
      if (!db) return resolve(false);
      try {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function idbDel(store, key) {
    return new Promise((resolve) => {
      if (!db) return resolve(false);
      try {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function readLS(key) {
    if (!lsOk) return null;
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeLS(data) {
    if (!lsOk) return false;
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(data));
      return true;
    } catch (_) {
      try {
        const slim = deepClone(data);
        slim.customChars.forEach((c) => { if (c.photo) c.photo = null; if (c.fullArt) c.fullArt = null; });
        Object.values(slim.overrides).forEach((c) => { if (c.photo) c.photo = null; if (c.fullArt) c.fullArt = null; });
        window.localStorage.setItem(LS_KEY, JSON.stringify(slim));
        return 'slim';
      } catch (__) {
        return false;
      }
    }
  }

  function pickNewer(a, b) {
    if (a && b) return (Number(b.updatedAt) || 0) >= (Number(a.updatedAt) || 0) ? b : a;
    return b || a || null;
  }

  const Storage = {
    SCHEMA_VERSION,
    VALID_MOBILITY,
    VALID_WEAPONS,
    VALID_HEADS,
    VALID_BEAM_ORIGINS,

    onStatusChange(fn) {
      statusListeners.push(fn);
      fn(statusState);
    },

    getStatus() {
      return statusState;
    },

    getMigratedFrom() {
      return migratedFrom;
    },

    async init() {
      lsOk = testLocalStorage();
      db = await openIDB();
      idbOk = Boolean(db);
      migratedFrom = null;

      // 1. Cek data V6 terlebih dulu
      const v6Ls = readLS(LS_KEY);
      const v6Idb = idbOk ? await idbGet(STORE_KV, IDB_STATE_KEY) : null;
      let chosen = pickNewer(v6Ls, v6Idb);

      // 2. Jika belum ada data V6, auto-migrasi dari V5/V5.1 (non-destruktif)
      if (!chosen) {
        const v5Ls = readLS(LS_V5_KEY);
        const v5Idb = idbOk ? await idbGet(STORE_KV, IDB_V5_KEY) : null;
        const v5 = pickNewer(v5Ls, v5Idb);
        if (v5) {
          chosen = v5;
          migratedFrom = 'V5';
        }
      }

      // 3. Jika belum ada juga, cek format V3/V4 lama
      if (!chosen && lsOk) {
        for (const lk of LEGACY_KEYS) {
          if (lk === LS_V5_KEY) continue;
          const legacy = readLS(lk);
          if (legacy) {
            chosen = legacy;
            migratedFrom = 'V4';
            break;
          }
        }
      }

      cache = migrate(chosen);
      let needSave = Boolean(chosen && (!v6Ls || !v6Idb || migratedFrom));

      // 4. Salin BGM V5 -> bgm_v6 sekali saja agar hapus/reset V6 tidak menyentuh V5.1
      if (idbOk && !cache.bgmV6Initialized) {
        const existingV6Bgm = await idbGet(STORE_MEDIA, IDB_BGM_KEY);
        if (!existingV6Bgm) {
          const legacyBgm = await idbGet(STORE_MEDIA, IDB_BGM_V5_KEY);
          if (legacyBgm && legacyBgm.blob) {
            await idbPut(STORE_MEDIA, IDB_BGM_KEY, legacyBgm);
          }
        }
        cache.bgmV6Initialized = true;
        needSave = true;
      }

      updateStatusLabel();

      if (needSave) {
        await this.saveNow();
      }
      return cache;
    },

    getData() {
      return cache;
    },

    getSettings() {
      return cache.settings;
    },

    updateSettings(patch) {
      Object.assign(cache.settings, patch);
      cache.settings.orientation = 'landscape';
      this.saveSoon();
    },

    saveSoon() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { this.saveNow(); }, 180);
    },

    async saveNow() {
      clearTimeout(saveTimer);
      cache.schemaVersion = SCHEMA_VERSION;
      cache.updatedAt = Date.now();

      const lsRes = writeLS(cache);
      const idbRes = idbOk ? await idbPut(STORE_KV, IDB_STATE_KEY, cache) : false;

      if (!lsRes && !idbRes) {
        emitStatus('warn', 'Gagal / Sementara ⚠️');
        return false;
      }
      if (lsRes === 'slim' && !idbRes) {
        emitStatus('warn', 'Kuota LS Penuh ⚠️');
        return true;
      }
      updateStatusLabel();
      return true;
    },

    recordMatch(winnerId, loserId, winnerDmg, loserDmg) {
      if (!winnerId || !loserId) return;
      const lb = cache.leaderboard;
      if (!lb[winnerId]) lb[winnerId] = { wins: 0, losses: 0, streak: 0, bestStreak: 0, dmgTotal: 0 };
      if (!lb[loserId]) lb[loserId] = { wins: 0, losses: 0, streak: 0, bestStreak: 0, dmgTotal: 0 };

      // Mirror match: tidak dihitung menang/kalah
      if (winnerId === loserId) {
        lb[winnerId].dmgTotal += Math.round((winnerDmg || 0) + (loserDmg || 0));
        this.saveSoon();
        return;
      }

      lb[winnerId].wins += 1;
      lb[winnerId].streak += 1;
      lb[winnerId].bestStreak = Math.max(lb[winnerId].bestStreak, lb[winnerId].streak);
      lb[winnerId].dmgTotal += Math.round(winnerDmg || 0);

      lb[loserId].losses += 1;
      lb[loserId].streak = 0;
      lb[loserId].dmgTotal += Math.round(loserDmg || 0);

      this.saveSoon();
    },

    resetLeaderboard() {
      cache.leaderboard = {};
      return this.saveNow();
    },

    saveTourney(state) {
      cache.tourney = state ? deepClone(state) : null;
      this.saveSoon();
    },

    loadTourney() {
      return cache.tourney ? deepClone(cache.tourney) : null;
    },

    clearTourney() {
      cache.tourney = null;
      this.saveSoon();
    },

    normalizeHex6,
    sanitizeChar,

    exportBackupString(pretty) {
      const payload = {
        app: 'AetherHero',
        edition: 'MarvelEdition',
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        settings: cache.settings,
        customChars: cache.customChars,
        overrides: cache.overrides,
        leaderboard: cache.leaderboard,
        tourney: cache.tourney,
        queue: cache.queue
      };
      return pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload);
    },

    async importBackup(input) {
      try {
        const parsed = typeof input === 'string' ? JSON.parse(input.trim()) : input;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Format data tidak dikenali.' };
        }
        const dikenal = parsed.app === 'AetherHero' ||
          ['customChars', 'custom', 'overrides', 'chars', 'roster', 'leaderboard']
            .some((k) => Object.prototype.hasOwnProperty.call(parsed, k));
        if (!dikenal) return { ok: false, error: 'Ini bukan file backup Aether Hero.' };
        const migrated = migrate(parsed);
        migrated.bgmV6Initialized = true;
        migrated.settings.orientation = 'landscape';
        cache = migrated;
        await this.saveNow();
        return {
          ok: true,
          summary: `${cache.customChars.length} karakter custom, ${Object.keys(cache.overrides).length} editan, ${Object.keys(cache.leaderboard).length} rekor.`
        };
      } catch (_) {
        return { ok: false, error: 'Teks JSON tidak valid atau terpotong.' };
      }
    },

    downloadJson(filename) {
      try {
        const blob = new Blob([this.exportBackupString(true)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || `aether_hero_v6_backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return true;
      } catch (_) {
        return false;
      }
    },

    async copyToClipboard(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (_) {}
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (_) {
        return false;
      }
    },

    async saveBgm(file) {
      if (!file) return { ok: false, error: 'File kosong.' };
      if (!idbOk) return { ok: false, error: 'Browser memblokir IndexedDB untuk menyimpan BGM.' };
      if (file.size > 25 * 1024 * 1024) {
        return { ok: false, error: 'Ukuran file BGM terlalu besar (maks. 25 MB).' };
      }
      cache.bgmV6Initialized = true;
      const ok = await idbPut(STORE_MEDIA, IDB_BGM_KEY, {
        blob: file,
        name: file.name || 'bgm_custom.mp3',
        type: file.type || 'audio/mpeg',
        size: file.size,
        updatedAt: Date.now()
      });
      return ok ? { ok: true, name: file.name } : { ok: false, error: 'Gagal menyimpan BGM.' };
    },

    async loadBgm() {
      if (!idbOk) return null;
      return await idbGet(STORE_MEDIA, IDB_BGM_KEY);
    },

    async deleteBgm() {
      if (!idbOk) return false;
      cache.bgmV6Initialized = true;
      return await idbDel(STORE_MEDIA, IDB_BGM_KEY);
    },

    compressImage(file, maxSize = 160, quality = 0.78) {
      return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
          return reject(new Error('File harus berupa gambar.'));
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca gambar.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
          img.onload = () => {
            const side = Math.min(img.width, img.height);
            const sx = (img.width - side) / 2;
            const sy = (img.height - side) / 2;
            const c = document.createElement('canvas');
            c.width = maxSize;
            c.height = maxSize;
            const ctx = c.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
            let dataUrl = c.toDataURL('image/webp', quality);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = c.toDataURL('image/jpeg', quality);
            }
            resolve(dataUrl);
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    },

    compressFullArt(file, maxHeight = 960, quality = 0.85) {
      return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
          return reject(new Error('File harus berupa gambar.'));
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca gambar.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
          img.onload = () => {
            const scale = img.height > maxHeight ? (maxHeight / img.height) : 1;
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, w, h);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, w, h);
            let dataUrl = c.toDataURL('image/webp', quality);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = c.toDataURL('image/png');
            }
            resolve(dataUrl);
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    },

    async factoryReset() {
      clearTimeout(saveTimer);
      const fresh = defaultData();
      fresh.bgmV6Initialized = true; // cegah copy ulang BGM V5 setelah reset V6
      fresh.updatedAt = Date.now();
      cache = fresh;

      // Simpan state kosong V6 agar data V5.1 tidak termigrasi ulang saat refresh,
      // sementara key V5 ('aether_hero_v5_data', 'state', 'bgm') tetap 100% aman.
      writeLS(cache);
      if (idbOk) {
        await idbPut(STORE_KV, IDB_STATE_KEY, cache);
        await idbDel(STORE_MEDIA, IDB_BGM_KEY);
      }
      updateStatusLabel();
      return cache;
    }
  };

  AH.Storage = Storage;
})();
