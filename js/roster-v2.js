/**
 * js/roster-v2.js — Aether Hero: Origin (Tahap 4A)
 * Sistem Tier (T0-T5), Mastery (D-S), Sorcery (I-V), Weapon Level (1-3),
 * rumus statistik tempur V1, dan data 6 Hero (2 Base + 4 preset visual).
 *
 * Tanpa karakter Marvel/DC maupun varian (God of All / Tiaranoir).
 * Global namespace: window.AHO.RosterV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const TIERS = Object.freeze([
    Object.freeze({ tier: 0, label: 'T0', name: 'Absolut / Omnipotent', mult: 4.80 }),
    Object.freeze({ tier: 1, label: 'T1', name: 'Transenden / Multiversal', mult: 3.45 }),
    Object.freeze({ tier: 2, label: 'T2', name: 'Kosmik / Realitas', mult: 2.95 }),
    Object.freeze({ tier: 3, label: 'T3', name: 'Planet / Apex', mult: 2.50 }),
    Object.freeze({ tier: 4, label: 'T4', name: 'Nasional / Strategis', mult: 2.10 }),
    Object.freeze({ tier: 5, label: 'T5', name: 'Garda Depan / Elit', mult: 1.75 })
  ]);

  const MASTERY_LABELS = Object.freeze(['D', 'C', 'B', 'A', 'S']);
  const MASTERY_NAMES = Object.freeze([
    'Tanpa Bela Diri',
    'Pemula',
    'Ahli',
    'Master',
    'Grandmaster'
  ]);
  const MASTERY_PARRY_BASE = Object.freeze([0, 0.14, 0.22, 0.28, 0.34]);
  const MASTERY_PARRY_ARMED_MUL = 1.15;
  const MASTERY_PARRY_HEAVY_MUL = 0.35;
  const MASTERY_ATK_BASE = 1.08;
  const MASTERY_GUARD_BASE = 0.94;

  const MASTERY = Object.freeze([0, 1, 2, 3, 4].map((lv) => Object.freeze({
    level: lv,
    grade: MASTERY_LABELS[lv],
    label: MASTERY_NAMES[lv],
    parryChance: MASTERY_PARRY_BASE[lv]
  })));

  // Index 1..5 dipakai langsung sesuai docs/LEGACY_SYSTEMS.md (index 0 cadangan)
  const SORCERY_ROMAN = Object.freeze(['', 'I', 'II', 'III', 'IV', 'V']);
  const SORCERY_NAMES = Object.freeze([
    '',
    'Tanpa Sihir',
    'Pemula',
    'Ahli',
    'Master',
    'Grandmaster'
  ]);
  const SORCERY_MAX_ELEMS = Object.freeze([0, 0, 2, 3, 4, 4]);
  const SORCERY_LV_MUL = Object.freeze([1.00, 1.00, 1.03, 1.06, 1.09, 1.12]);
  const SORCERY_DIFF_BASE = 1.06;
  const SORCERY_PATTERNS = Object.freeze([
    Object.freeze([]),
    Object.freeze([]),
    Object.freeze(['B1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1', 'G2', 'L1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1', 'G2', 'L1', 'L2'])
  ]);

  const SORCERY = Object.freeze([1, 2, 3, 4, 5].map((lv) => Object.freeze({
    level: lv,
    roman: SORCERY_ROMAN[lv],
    label: SORCERY_NAMES[lv],
    maxElems: SORCERY_MAX_ELEMS[lv],
    mult: SORCERY_LV_MUL[lv],
    patterns: SORCERY_PATTERNS[lv]
  })));

  const ELEMENTS = Object.freeze([
    Object.freeze({ id: 'fire', name: 'Api', color: '#ff6b2b', sec: '#ffd166', status: 'burn' }),
    Object.freeze({ id: 'water', name: 'Air', color: '#0ea5e9', sec: '#bae6fd', status: 'push' }),
    Object.freeze({ id: 'ice', name: 'Es', color: '#8be9fd', sec: '#dbeafe', status: 'slow' }),
    Object.freeze({ id: 'lightning', name: 'Petir', color: '#5ce1ff', sec: '#ffffff', status: 'shock' }),
    Object.freeze({ id: 'light', name: 'Cahaya', color: '#ffe58f', sec: '#ffffff', status: 'blind' }),
    Object.freeze({ id: 'shadow', name: 'Bayangan', color: '#e11d48', sec: '#4c1d95', status: 'slow' }),
    Object.freeze({ id: 'energy', name: 'Energi', color: '#ff4da6', sec: '#fff0f7', status: 'none' }),
    Object.freeze({ id: 'wave', name: 'Gelombang', color: '#34d399', sec: '#a7f3d0', status: 'push' }),
    Object.freeze({ id: 'void', name: 'Void', color: '#9d4edd', sec: '#e0aaff', status: 'pull' }),
    Object.freeze({ id: 'cosmic', name: 'Kosmik', color: '#f5b841', sec: '#a855f7', status: 'none' }),
    Object.freeze({ id: 'telekinesis', name: 'Telekinesis', color: '#f472b6', sec: '#fbcfe8', status: 'pull' })
  ]);
  const ELEMENT_MAP = Object.create(null);
  for (let i = 0; i < ELEMENTS.length; i++) ELEMENT_MAP[ELEMENTS[i].id] = ELEMENTS[i];

  function getElement(id) {
    const k = String(id || 'energy').toLowerCase();
    return ELEMENT_MAP[k === 'magic' ? 'energy' : k] || ELEMENT_MAP.energy;
  }

  const GADGETS = Object.freeze([
    Object.freeze({ id: 'tech', name: 'Tech', color: '#38bdf8', sec: '#fef08a', status: 'none' }),
    Object.freeze({ id: 'webbing', name: 'Webbing', color: '#f8fafc', sec: '#cbd5e1', status: 'none' })
  ]);

  const ATTRIBUTES = Object.freeze([
    Object.freeze({ id: 'shield', name: 'Perisai', desc: 'Tahan lebih kuat (28%/34%) & pantul proyektil basic.' }),
    Object.freeze({ id: 'wings', name: 'Sayap', desc: 'Gerak +12%, dash CD 1,25x, & hembusan dorong musuh dekat.' }),
    Object.freeze({ id: 'orbit_weapon', name: 'Senjata Orbit', desc: 'Mengorbit tubuh, sabet dekat & hapus proyektil basic.' }),
    Object.freeze({ id: 'cape', name: 'Jubah', desc: 'Kurangi knockback 32% & regen energi pasif +15%.' }),
    Object.freeze({ id: 'tech_frame', name: 'Bingkai Tech', desc: 'Regen energi +2,1/dtk & sedikit homing proyektil.' }),
    Object.freeze({ id: 'crown', name: 'Mahkota', desc: 'Perlambat musuh dekat (0,78x) & hapus proyektil basic tier bawah.' })
  ]);

  function hasGadget(heroOrFighter, id) {
    if (!heroOrFighter || !id) return false;
    const g = heroOrFighter.gadgets || (heroOrFighter.hero && heroOrFighter.hero.gadgets);
    return Array.isArray(g) && g.indexOf(id) !== -1;
  }

  const WEAPON_LV_LABELS = Object.freeze(['Pemula', 'Ahli', 'Master']);
  const WEAPON_LV_MUL = Object.freeze([1.00, 1.00, 1.05, 1.10]);
  const WEAPON_LV = Object.freeze([1, 2, 3].map((lv) => Object.freeze({
    level: lv,
    label: WEAPON_LV_LABELS[lv - 1],
    mult: WEAPON_LV_MUL[lv],
    hasMasterMoves: lv >= 3
  })));

  /**
   * 6 Hero: 2 Base (Andre, Yaya Killer) + 4 preset visual
   * (Aryasena, Yukishiro Akane, Emperor, Genderuwo).
   */
  const HEROES = Object.freeze([
    Object.freeze({
      id: 'andre',
      preset: 'andre',
      name: 'Andre',
      category: 'Custom',
      icon: 'crown',
      tier: 2,
      power: 92,
      speed: 92,
      energy: 94,
      skill: 94,
      mastery: 4,
      sorcery: 5,
      weapon: 'star_staff',
      weaponLv: 3,
      archetype: 'zoner',
      mobility: 'flight',
      beamOrigin: 'weapon',
      ultBeamOrigin: 'hands',
      elements: Object.freeze(['cosmic', 'void', 'light', 'telekinesis']),
      traits: Object.freeze(['adapt', 'ui', 'regen', 'crit']),
      attributes: Object.freeze(['crown', 'cape']),
      visuals: Object.freeze(['stoic_glow']),
      skillNames: Object.freeze(['TITAH AETHER', 'GERHANA MUTLAK', 'SINGULARITAS NOL']),
      aura: '#f5b841',
      color: '#0f0a1f',
      secondary: '#f5b841',
      accent: '#ffe58f',
      skinColor: '#f7e6d8',
      eyeColor: '#141126',
      bodyType: 'male',
      bodyBuild: 'athletic',
      faceStyle: 'expressive',
      outfitTop: 'coat',
      outfitBottom: 'greaves',
      hairStyle: 'short_spiky',
      hairColor: '#18181b',
      shoeStyle: 'armor',
      shoeColor: '#0f0a1f',
      headStyle: 'plain',
      scale: 1.04,
      thick: 1.04,
      art: Object.freeze({
        portrait: './assets/art/andre_portrait.webp',
        full: './assets/art/andre_full.webp'
      })
    }),
    Object.freeze({
      id: 'yaya_killer',
      preset: 'yaya',
      name: 'Yaya Killer',
      category: 'Custom',
      icon: 'flower',
      tier: 3,
      power: 84,
      speed: 90,
      energy: 86,
      skill: 88,
      mastery: 2,
      sorcery: 3,
      weapon: 'scythe',
      weaponLv: 2,
      archetype: 'assassin',
      mobility: 'hybrid',
      jumpPower: 1.28,
      beamOrigin: 'weapon',
      elements: Object.freeze(['energy', 'light', 'void']),
      traits: Object.freeze(['lifesteal', 'crit', 'ui']),
      attributes: Object.freeze(['wings']),
      visuals: Object.freeze(['floral_win']),
      skillNames: Object.freeze(['KELOPAK MAUT', 'BADAI SAKURA', 'MEKARSARI VOID']),
      aura: '#ff4da6',
      color: '#ec4899',
      secondary: '#831843',
      accent: '#ffe4f2',
      skinColor: '#f3d2b8',
      eyeColor: '#ff4da6',
      bodyType: 'female',
      bodyBuild: 'slim',
      faceStyle: 'expressive',
      outfitTop: 'robe',
      outfitBottom: 'skirt',
      hairStyle: 'long_ponytail',
      hairColor: '#431278',
      shoeStyle: 'boot',
      shoeColor: '#9d174d',
      headStyle: 'flower',
      scale: 0.98,
      thick: 0.94,
      art: Object.freeze({
        portrait: './assets/art/yaya_killer_portrait.webp',
        full: './assets/art/yaya_killer_full.webp'
      })
    }),
    Object.freeze({
      id: 'aryasena',
      preset: 'aryasena',
      name: 'Aryasena',
      category: 'Custom',
      icon: 'snowflake',
      tier: 3,
      power: 88,
      speed: 89,
      energy: 82,
      skill: 92,
      mastery: 3,
      sorcery: 4,
      weapon: 'cyan_sword',
      weaponLv: 3,
      archetype: 'duelist',
      mobility: 'grounded',
      beamOrigin: 'weapon',
      ultBeamOrigin: 'hands',
      elements: Object.freeze(['lightning']),
      traits: Object.freeze(['adapt', 'crit']),
      attributes: Object.freeze(['cloak']),
      visuals: Object.freeze(['frost_aura']),
      skillNames: Object.freeze(['TEBASAN FROST', 'LANGIT MEMBEKU', 'MUSIM DINGIN ABADI']),
      aura: '#4FD7FF',
      color: '#12283c',
      secondary: '#4FD7FF',
      accent: '#F5F7FF',
      skinColor: '#e8eef7',
      eyeColor: '#4FD7FF',
      bodyType: 'male',
      bodyBuild: 'athletic',
      faceStyle: 'stoic',
      outfitTop: 'vest',
      outfitBottom: 'greaves',
      hairStyle: 'long',
      hairColor: '#dbeafe',
      shoeStyle: 'boot',
      shoeColor: '#0e8aa7',
      headStyle: 'plain',
      scale: 1.04,
      thick: 1.02,
      art: Object.freeze({
        portrait: null,
        full: null,
        initial: 'AR',
        tint: '#4FD7FF'
      })
    }),
    Object.freeze({
      id: 'akane',
      preset: 'akane',
      name: 'Yukishiro Akane',
      category: 'Custom',
      icon: 'snowflake',
      tier: 4,
      power: 82,
      speed: 91,
      energy: 80,
      skill: 90,
      mastery: 3,
      sorcery: 5,
      weapon: 'crescent_staff',
      weaponLv: 2,
      archetype: 'assassin',
      mobility: 'hybrid',
      jumpPower: 1.24,
      beamOrigin: 'weapon',
      ultBeamOrigin: 'hands',
      elements: Object.freeze(['ice']),
      traits: Object.freeze(['crit', 'adapt', 'ui']),
      attributes: Object.freeze(['ribbon']),
      visuals: Object.freeze(['winter_petal']),
      skillNames: Object.freeze(['KELOPAK MUSIM DINGIN', 'TARI SALJU', 'BULAN SABIT AKANE']),
      aura: '#DF465F',
      color: '#1E1722',
      secondary: '#9E1228',
      accent: '#F0D9D2',
      skinColor: '#f4e3dc',
      eyeColor: '#df465f',
      bodyType: 'female',
      bodyBuild: 'slim',
      faceStyle: 'expressive',
      outfitTop: 'dress',
      outfitBottom: 'skirt',
      hairStyle: 'long_ponytail',
      hairColor: '#1e1722',
      shoeStyle: 'boot',
      shoeColor: '#9e1228',
      headStyle: 'ears',
      scale: 0.98,
      thick: 0.94,
      art: Object.freeze({
        portrait: null,
        full: null,
        initial: 'AK',
        tint: '#DF465F'
      })
    }),
    Object.freeze({
      id: 'emperor',
      preset: 'emperor',
      name: 'Emperor',
      category: 'Custom',
      icon: 'crown',
      // Profil tempur disamakan dengan Iron Man AH1 (visual & skala tetap Emperor).
      tier: 4,
      power: 76,
      speed: 78,
      energy: 86,
      skill: 84,
      mastery: 1,
      sorcery: 1,
      weapon: 'none',
      weaponLv: 1,
      archetype: 'zoner',
      mobility: 'flight',
      beamOrigin: 'hand',
      ultBeamOrigin: 'chest',
      elements: Object.freeze([]),
      gadgets: Object.freeze(['tech']),
      traits: Object.freeze(['armor']),
      attributes: Object.freeze(['tech_frame']),
      visuals: Object.freeze(['cyan_sovereign']),
      skillNames: Object.freeze(['REPULSOR', 'UNIBEAM', 'PROTON CANNON']),
      aura: '#58D8F8',
      color: '#171C2A',
      secondary: '#168BB9',
      accent: '#58D8F8',
      skinColor: '#e6e9f2',
      eyeColor: '#58d8f8',
      bodyType: 'male',
      bodyBuild: 'athletic',
      faceStyle: 'stoic',
      outfitTop: 'armor',
      outfitBottom: 'greaves',
      hairStyle: 'slick',
      hairColor: '#DCE4EE',
      shoeStyle: 'armor',
      shoeColor: '#171c2a',
      headStyle: 'earpiece',
      scale: 1.06,
      thick: 1.06,
      art: Object.freeze({
        portrait: null,
        full: null,
        initial: 'EM',
        tint: '#58D8F8'
      })
    }),
    Object.freeze({
      id: 'genderuwo',
      preset: 'genderuwo',
      name: 'Genderuwo',
      category: 'Custom',
      icon: 'claw',
      tier: 3,
      power: 95,
      speed: 78,
      energy: 70,
      skill: 74,
      mastery: 2,
      sorcery: 1,
      weapon: 'none',
      weaponLv: 1,
      archetype: 'brawler',
      mobility: 'grounded',
      jumpPower: 1.55,
      beamOrigin: 'hands',
      ultBeamOrigin: 'hands',
      // Hitbox mengikuti skala visual rig beast (RIGS.beast.worldScale = 1.24).
      hitScale: 1.24,
      elements: Object.freeze([]),
      gadgets: Object.freeze([]),
      traits: Object.freeze(['berserk', 'armor', 'regen']),
      attributes: Object.freeze(['fur']),
      visuals: Object.freeze(['beast_aura']),
      skillNames: Object.freeze(['CENGKERAMAN JAGAD', 'AUM GENDERUWO', 'MALAM MERAH']),
      aura: '#F44336',
      color: '#1E1524',
      secondary: '#46384B',
      accent: '#F44336',
      skinColor: '#87685E',
      eyeColor: '#f44336',
      bodyType: 'male',
      bodyBuild: 'heavy',
      faceStyle: 'feral',
      outfitTop: 'fur',
      outfitBottom: 'none',
      hairStyle: 'wild',
      hairColor: '#1e1524',
      shoeStyle: 'claw',
      shoeColor: '#1e1524',
      headStyle: 'plain',
      scale: 1.04,
      thick: 1.1,
      art: Object.freeze({
        portrait: null,
        full: null,
        initial: 'GD',
        tint: '#F44336'
      })
    })
  ]);

  const HERO_MAP = Object.create(null);
  const PRESET_ALIASES = Object.freeze({ yaya: 'yaya_killer' });
  for (let i = 0; i < HEROES.length; i++) {
    HERO_MAP[HEROES[i].id] = HEROES[i];
    if (HEROES[i].preset) HERO_MAP[HEROES[i].preset] = HEROES[i];
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return n < min ? min : n > max ? max : n;
  }

  function normalizeTier(tier) {
    if (tier === null || tier === undefined || tier === '') return 3;
    const n = Math.round(Number(tier));
    if (!Number.isFinite(n) || n < 0 || n > 5) return 3;
    return n;
  }

  function getTierInfo(tier) {
    const idx = normalizeTier(tier);
    return TIERS[idx];
  }

  function getMastery(heroOrLevel) {
    const raw = (heroOrLevel && typeof heroOrLevel === 'object') ? heroOrLevel.mastery : heroOrLevel;
    if (raw === null || raw === undefined || raw === '') return MASTERY[1];
    const n = Math.round(Number(raw));
    const idx = Number.isFinite(n) ? Math.max(0, Math.min(4, n)) : 1;
    return MASTERY[idx];
  }

  function getSorcery(heroOrLevel) {
    const raw = (heroOrLevel && typeof heroOrLevel === 'object') ? heroOrLevel.sorcery : heroOrLevel;
    if (raw === null || raw === undefined || raw === '') return SORCERY[0];
    const n = Math.round(Number(raw));
    const lv = Number.isFinite(n) ? Math.max(1, Math.min(5, n)) : 1;
    return SORCERY[lv - 1];
  }

  function getWeaponLv(heroOrLevel) {
    const raw = (heroOrLevel && typeof heroOrLevel === 'object') ? heroOrLevel.weaponLv : heroOrLevel;
    if (raw === null || raw === undefined || raw === '') return WEAPON_LV[0];
    const n = Math.round(Number(raw));
    const lv = Number.isFinite(n) ? Math.max(1, Math.min(3, n)) : 1;
    return WEAPON_LV[lv - 1];
  }

  function getMaxElements(heroOrLevel) {
    const s = getSorcery(heroOrLevel);
    return SORCERY_MAX_ELEMS[s.level];
  }

  function getHero(id) {
    if (!id) return null;
    return HERO_MAP[String(id)] || null;
  }

  function listHeroes() {
    return HEROES.slice();
  }

  function getHeroByPreset(preset) {
    const key = String(preset || '');
    if (!key) return null;
    for (let i = 0; i < HEROES.length; i++) {
      if (HEROES[i].preset === key) return HEROES[i];
    }
    return HERO_MAP[key] || null;
  }

  /**
   * URL potret HUD: pakai .webp bila tersedia, kalau belum -> inisial + warna
   * (SVG data-URI, tanpa broken image dan tanpa request jaringan).
   */
  function portraitUrl(hero) {
    const h = (typeof hero === 'string') ? getHero(hero) : hero;
    const art = (h && h.art) || {};
    if (art.portrait) return art.portrait;
    const initials = art.initial || String((h && h.name) || '?').trim().slice(0, 2).toUpperCase();
    const tint = art.tint || (h && h.accent) || '#f5c442';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' +
      '<rect width="128" height="128" fill="#0d162c"/>' +
      '<circle cx="64" cy="64" r="46" fill="' + tint + '" fill-opacity="0.18"/>' +
      '<text x="64" y="81" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"' +
      ' font-size="46" font-weight="900" fill="' + tint + '">' + initials + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function formatNum(val) {
    const n = Math.round(Number(val) || 0);
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  /**
   * Menghitung statistik tempur sesuai rumus V1 (docs/LEGACY_SYSTEMS.md Bagian 1.2).
   * - opts.equalized: paksa tier 3 (mult 2.50) & seluruh stat 80.
   * - opts.equalNoPassives: (aktif bila equalized) kosongkan traits & attributes.
   */
  function computeCombatStats(hero, opts) {
    const src = hero || {};
    const eq = Boolean(opts && opts.equalized);
    const noPass = Boolean(eq && opts && opts.equalNoPassives);

    const tier = eq ? 3 : normalizeTier(src.tier);
    const tierInfo = TIERS[tier];
    const mult = tierInfo.mult;

    const power = eq ? 80 : clampNum(src.power, 1, 100, 70);
    const speed = eq ? 80 : clampNum(src.speed, 1, 100, 70);
    const energy = eq ? 80 : clampNum(src.energy, 1, 100, 70);
    const skill = eq ? 80 : clampNum(src.skill, 1, 100, 70);

    const maxHp = Math.max(1200, Math.round((3200 + power * 28 + energy * 10) * Math.pow(mult, 0.85)));
    const atk = Math.max(8, (14 + power * 0.36) * Math.pow(mult, 0.80) * 5);
    const maxEn = Math.max(80, 100 + Math.round((energy - 50) * 0.6));
    const enRegen = 3.4 + energy * 0.05;
    const speedRating = (25 + speed * 0.95) * (eq ? 1 : (1 + (5 - tier) * 0.05));

    const masteryInfo = getMastery(src);
    const sorceryInfo = getSorcery(src);
    const weaponLvInfo = getWeaponLv(src);

    return {
      tier,
      tierLabel: tierInfo.label,
      tierMult: mult,
      power,
      speed,
      energy,
      skill,
      maxHp,
      atk,
      maxEn,
      enRegen,
      speedRating,
      mastery: masteryInfo.level,
      masteryGrade: masteryInfo.grade,
      sorcery: sorceryInfo.level,
      sorceryRoman: sorceryInfo.roman,
      sorceryMul: sorceryInfo.mult,
      weaponLv: weaponLvInfo.level,
      weaponMul: weaponLvInfo.mult,
      traits: noPass ? [] : (Array.isArray(src.traits) ? src.traits.slice() : []),
      attributes: noPass ? [] : (Array.isArray(src.attributes) ? src.attributes.slice() : []),
      gadgets: Array.isArray(src.gadgets) ? src.gadgets.slice() : [],
      equalized: eq,
      equalNoPassives: noPass
    };
  }

  AHO.RosterV2 = {
    TIERS,
    MASTERY,
    MASTERY_LABELS,
    MASTERY_PARRY_BASE,
    MASTERY_PARRY_ARMED_MUL,
    MASTERY_PARRY_HEAVY_MUL,
    MASTERY_ATK_BASE,
    MASTERY_GUARD_BASE,
    SORCERY,
    SORCERY_ROMAN,
    SORCERY_MAX_ELEMS,
    SORCERY_LV_MUL,
    SORCERY_PATTERNS,
    SORCERY_DIFF_BASE,
    ELEMENTS,
    GADGETS,
    ATTRIBUTES,
    getElement,
    hasGadget,
    WEAPON_LV,
    WEAPON_LV_LABELS,
    WEAPON_LV_MUL,
    HEROES,
    PRESET_ALIASES,
    getHero,
    getHeroByPreset,
    portraitUrl,
    listHeroes,
    normalizeTier,
    getTierInfo,
    getMastery,
    getSorcery,
    getWeaponLv,
    getMaxElements,
    computeCombatStats,
    formatNum
  };
})(window);
