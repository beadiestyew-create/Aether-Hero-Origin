/**
 * js/sorcery-v2.js — Aether Hero: Origin (Fase 1: Mesin Sihir 7 Pola + 11 Elemen + TK)
 * 100% headless — tanpa DOM, Canvas, maupun AudioContext (aman di Node VM).
 * Diadaptasi dari Aether Hero 1 (js/sorcery.js).
 *
 * Fitur:
 *   - 11 elemen (fire, water, ice, lightning, light, shadow, energy, wave, void, cosmic, telekinesis)
 *   - 7 pola nyata (B1, B2 konus 5-tick, B3 rentetan, G1 pilar tanah, G2 gelombang rambat,
 *     L1 raksasa langit/sky-beam/petir, L2 hujan langit) + Dual Source Lv V (45%, 56%/44%)
 *   - Zona 3 fase (telegraph -> active -> residue) + revalidatePattern() + aiDecision (siap Fase 2)
 *   - 6 mekanik Telekinesis (TK_PUSH, TK_PULL, TK_LIFT, TK_DEBRIS, TK_SLAB, TK_DEFLECT)
 *   - Ultimate unik per elemen + Beam Struggle (kompatibel penuh dengan smoke-headless.js)
 *   - Semua origin melalui RigAdapter.getBeamOrigin + kompensasi f.hoverY
 *
 * Global namespace: window.AHO.SorceryV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const SIG_COST = 25;
  const ULT_COST = 65;
  const SIG_CD = 2.65;
  const ULT_CD = 8.6;
  const GUARD_BEAM_MUL = 0.58;
  const BEAM_STRUGGLE_DUR = 1.35;
  const SIG_EN_GAIN = 5.5;
  const ULT_EN_GAIN = 11.0;
  const CC_IMMUNE_DUR = 3.0;
  const MAX_PROJECTILES = 72;

  const ELEMENT_PALETTES = Object.freeze({
    fire:        Object.freeze({ id: 'fire',        name: 'Api',         color: '#ff6b2b', sec: '#ffd166', core: '#fffbeb', mid: '#ff6b2b', edge: '#991b1b', status: 'burn' }),
    water:       Object.freeze({ id: 'water',       name: 'Air',         color: '#0ea5e9', sec: '#bae6fd', core: '#f0f9ff', mid: '#0ea5e9', edge: '#0369a1', status: 'push' }),
    ice:         Object.freeze({ id: 'ice',         name: 'Es',          color: '#8be9fd', sec: '#dbeafe', core: '#ffffff', mid: '#38bdf8', edge: '#0284c7', status: 'slow' }),
    lightning:   Object.freeze({ id: 'lightning',   name: 'Petir',       color: '#5ce1ff', sec: '#ffffff', core: '#ffffff', mid: '#5ce1ff', edge: '#0284c7', status: 'shock' }),
    light:       Object.freeze({ id: 'light',       name: 'Cahaya',      color: '#ffe58f', sec: '#ffffff', core: '#ffffff', mid: '#fde047', edge: '#f59e0b', status: 'blind' }),
    shadow:      Object.freeze({ id: 'shadow',      name: 'Bayangan',    color: '#e11d48', sec: '#4c1d95', core: '#ffe4e6', mid: '#e11d48', edge: '#4c1d95', status: 'slow' }),
    energy:      Object.freeze({ id: 'energy',      name: 'Energi',      color: '#ff4da6', sec: '#fff0f7', core: '#fff0f7', mid: '#ff4da6', edge: '#9d174d', status: 'none' }),
    wave:        Object.freeze({ id: 'wave',        name: 'Gelombang',   color: '#34d399', sec: '#a7f3d0', core: '#ecfdf5', mid: '#34d399', edge: '#047857', status: 'push' }),
    void:        Object.freeze({ id: 'void',        name: 'Void',        color: '#9d4edd', sec: '#e0aaff', core: '#f5e1ff', mid: '#9333ea', edge: '#1e1b4b', status: 'pull' }),
    cosmic:      Object.freeze({ id: 'cosmic',      name: 'Kosmik',      color: '#f5b841', sec: '#a855f7', core: '#fff7d6', mid: '#f5b841', edge: '#6d28d9', status: 'none' }),
    telekinesis: Object.freeze({ id: 'telekinesis', name: 'Telekinesis', color: '#f472b6', sec: '#fbcfe8', core: '#fdf2f8', mid: '#f472b6', edge: '#be185d', status: 'pull' }),
    tech:        Object.freeze({ id: 'tech',        name: 'Tech',        color: '#38bdf8', sec: '#fef08a', core: '#e0f2fe', mid: '#38bdf8', edge: '#0284c7', status: 'none' })
  });

  const BEAM_ELEMENTS = Object.freeze({ light: true, lightning: true, energy: true, cosmic: true, tech: true });

  const TELEGRAPH_DUR = Object.freeze({ 1: 0.72, 2: 0.72, 3: 0.60, 4: 0.48, 5: 0.36 });
  const COUNT_RANGE = Object.freeze({
    2: [1, 1],
    3: [2, 3],
    4: [4, 5],
    5: [5, 7]
  });

  const RUNE_SIDES = Object.freeze({
    fire: 3, water: 0, ice: 6, lightning: 4, light: 8,
    shadow: 3, energy: 6, wave: 0, void: 5, cosmic: 5, telekinesis: 6, tech: 4
  });

  const SPELL_NAMES = Object.freeze({
    fire:      { B1: 'BOLA API', B2: 'SEMBURAN API', B3: 'BOLA-BOLA API', G1: 'PILAR API', G2: 'GELOMBANG API', L1: 'METEOR BESAR', L2: 'HUJAN METEOR' },
    water:     { B1: 'BOLA AIR', B2: 'SEMBURAN AIR', B3: 'PELURU AIR', G1: 'GEISER', G2: 'OMBAK RAMBAT', L1: 'BAH RAKSASA', L2: 'HUJAN DERAS' },
    ice:       { B1: 'BONGKAH ES', B2: 'NAPAS BEKU', B3: 'SERPIHAN ES', G1: 'DURI ES', G2: 'LANTAI BEKU', L1: 'GUNUNG ES', L2: 'HUJAN ES' },
    lightning: { B1: 'BOLA LISTRIK', B2: 'CAMBUK PETIR', B3: 'PERCIKAN PETIR', G1: 'TIANG LISTRIK', G2: 'ARUS MENJALAR', L1: 'SAMBARAN RAKSASA', L2: 'BADAI PETIR' },
    light:     { B1: 'TOMBAK CAHAYA', B2: 'LASER FAJAR', B3: 'KUNANG CAHAYA', G1: 'PILAR CAHAYA', G2: 'GELOMBANG FAJAR', L1: 'SINAR SURGA', L2: 'HUJAN PEDANG' },
    shadow:    { B1: 'BOLA GELAP', B2: 'CAKAR BAYANGAN', B3: 'KELELAWAR', G1: 'TANGAN BAYANGAN', G2: 'GENANGAN GELAP', L1: 'RAHANG BAYANGAN', L2: 'HUJAN TARING' },
    energy:    { B1: 'BOLA PLASMA', B2: 'SINAR ENERGI', B3: 'PELURU PLASMA', G1: 'LETUSAN ENERGI', G2: 'GARIS LEDAK', L1: 'NOVA ENERGI', L2: 'HUJAN PLASMA' },
    wave:      { B1: 'BOLA KEJUT', B2: 'RAUNGAN', B3: 'CINCIN KEJUT', G1: 'LEDAKAN LANTAI', G2: 'GEMPA', L1: 'PALU UDARA', L2: 'DENTUM LANGIT' },
    void:      { B1: 'BOLA HAMPA', B2: 'SINAR VOID', B3: 'ORB HAMPA', G1: 'LUBANG HISAP', G2: 'RETAKAN VOID', L1: 'LUBANG HITAM', L2: 'ROBEKAN RUANG' },
    cosmic:    { B1: 'BINTANG', B2: 'NEBULA', B3: 'GUGUS BINTANG', G1: 'RETAKAN BINTANG', G2: 'CINCIN KOSMIK', L1: 'PLANET', L2: 'HUJAN KOMET' },
    tech:      { B1: 'PLASMA', B2: 'REPULSOR', B3: 'MISIL MINI', G1: 'RANJAU', G2: 'EMP', L1: 'LASER ORBIT', L2: 'HUJAN RUDAL' }
  });

  const FALLBACK_PATTERNS = Object.freeze([
    Object.freeze([]),
    Object.freeze([]),
    Object.freeze(['B1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1', 'G2', 'L1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1', 'G2', 'L1', 'L2'])
  ]);

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(a, b, t) {
    return a + normAngle(b - a) * clamp(t, 0, 1);
  }

  function randInt(rng, a, b) {
    return a + Math.floor(rng() * (b - a + 1));
  }

  function sourceGroup(pat) {
    return pat ? pat.charAt(0) : 'B';
  }

  function getElementPalette(elemId) {
    const k = String(elemId || 'energy').toLowerCase();
    return ELEMENT_PALETTES[k] || ELEMENT_PALETTES.energy;
  }

  function getSpellName(elemId, pat) {
    const tbl = SPELL_NAMES[elemId];
    return (tbl && tbl[pat]) || (String(elemId || 'ENERGI').toUpperCase() + ' ' + (pat || '')).trim();
  }

  function createState() {
    return {
      projectiles: [],
      beams: [],
      beamStruggle: null,
      zones: [],
      channels: [],
      tethers: [],
      seq: 0,
      time: 0
    };
  }

  function mashBeamStruggle(state, side) {
    const bs = state && state.beamStruggle;
    if (!bs) return false;
    if (side === 'p2') bs.p2Mash = (bs.p2Mash || 0) + 1;
    else bs.p1Mash = (bs.p1Mash || 0) + 1;
    return true;
  }

  function clearState(state) {
    if (!state) return;
    state.projectiles.length = 0;
    state.beams.length = 0;
    state.beamStruggle = null;
    if (state.zones) state.zones.length = 0;
    if (state.channels) state.channels.length = 0;
    if (state.tethers) state.tethers.length = 0;
  }

  function hasGadget(f, id) {
    if (!f || !id) return false;
    const g = f.gadgets || (f.hero && f.hero.gadgets);
    return Array.isArray(g) && g.indexOf(id) !== -1;
  }

  function isPhysicalLv1(f) {
    if (!f) return false;
    return f.id === 'genderuwo' || f.id === 'hulk';
  }

  function isTechEffectiveLv(elemId, f) {
    if (elemId === 'tech') return 5;
    return clamp(Math.round(Number(f && f.sorcery) || 1), 1, 5);
  }

  function pickElement(fighter, seq) {
    const lv = clamp(Math.round(Number(fighter && fighter.sorcery) || 1), 1, 5);
    if (lv <= 1 && hasGadget(fighter, 'tech')) return 'tech';
    const base = fighter && fighter.hero && Array.isArray(fighter.hero.elements) && fighter.hero.elements.length
      ? fighter.hero.elements
      : null;
    if (hasGadget(fighter, 'tech')) {
      const merged = base ? ['tech'].concat(base) : ['tech'];
      return merged[Math.abs(seq | 0) % merged.length];
    }
    if (base) return base[Math.abs(seq | 0) % base.length];
    return isPhysicalLv1(fighter) ? 'wave' : 'energy';
  }

  function hoverOf(fighter) {
    return (fighter && Number.isFinite(fighter.hoverY)) ? fighter.hoverY : 0;
  }

  function centerOf(f) {
    const Rig = AHO.RigAdapter;
    if (Rig && f) return Rig.getAnchor(f, 'center');
    return { x: (f && f.x) || 0, y: ((f && f.y) || 900) - 60 - hoverOf(f) };
  }

  function radiusOf(f) {
    const Rig = AHO.RigAdapter;
    if (Rig && f) return Rig.getBounds(f).radius;
    return 32;
  }

  function resolveOrigin(f, origType) {
    const Rig = AHO.RigAdapter;
    if (!Rig || !f) return { x: (f && f.x) || 0, y: ((f && f.y) || 900) - 60, angle: 0 };
    if (origType === 'chest') {
      // RigAdapter.getAnchor sudah menggeser y sebesar f.hoverY.
      const ch = Rig.getAnchor(f, 'chest');
      return { x: ch.x, y: ch.y, angle: f.facing === -1 ? Math.PI : 0 };
    }
    const pt = Rig.getBeamOrigin(f, origType);
    pt.y -= hoverOf(f);
    return pt;
  }

  function resolveUltOriginType(attacker) {
    const heroOrig = attacker && attacker.hero && (attacker.hero.ultBeamOrigin || attacker.hero.beamOrigin);
    if (heroOrig === 'eyes' || heroOrig === 'hands' || heroOrig === 'hand' || heroOrig === 'chest') return heroOrig;
    if (heroOrig === 'weapon' && attacker.weapon && attacker.weapon !== 'none' && !attacker.weaponThrown) {
      return 'weapon';
    }
    return 'hands';
  }

  function leadAngle(f, opp, org, projSpeed) {
    if (!opp || opp.dead) return f && f.facing === -1 ? Math.PI : 0;
    const oc = centerOf(opp);
    const dx = oc.x - org.x;
    const dy = oc.y - org.y;
    const dist = Math.hypot(dx, dy);
    const t = clamp(dist / Math.max(240, projSpeed || 700), 0.03, 0.52);
    const lead = clamp(0.45 + ((f && f.skill) || 70) * 0.0045, 0.45, 0.88);
    let tx = oc.x + (opp.vx || 0) * t * lead;
    let ty = oc.y + (opp.vy || 0) * t * lead;
    if (!opp.grounded) {
      const g = (opp.vy || 0) > 0 ? 3350 : 2100;
      ty += 0.5 * g * t * t * lead * 0.30;
      const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
      ty = Math.min(ty, floorY - 26);
    }
    let ang = Math.atan2(ty - org.y, tx - org.x);
    if (f && (f.blindTimer || 0) > 0) {
      ang += (Math.random() - 0.5) * 0.38;
    }
    return ang;
  }

  function leadX(opp, delaySec, worldW, pad) {
    if (!opp) return worldW * 0.5;
    const t = clamp(delaySec * 0.52, 0.08, 0.42);
    return clamp(opp.x + (opp.vx || 0) * t, pad, worldW - pad);
  }

  function getUnlockedPatterns(lv) {
    const Roster = AHO.RosterV2;
    const table = (Roster && Roster.SORCERY_PATTERNS) || FALLBACK_PATTERNS;
    return table[clamp(Math.round(Number(lv) || 1), 1, 5)] || [];
  }

  function chooseSigPattern(fighter, rng, opp, excludeGroup, floorY, lvOverride) {
    const rawLv = lvOverride != null ? lvOverride : (hasGadget(fighter, 'tech') ? 5 : Number(fighter && fighter.sorcery));
    const lv = clamp(Math.round(rawLv || 1), 1, 5);
    const unlocked = getUnlockedPatterns(lv);
    if (!unlocked.length) return null;
    const rFn = typeof rng === 'function' ? rng : Math.random;

    const fy = floorY || (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const fc = centerOf(fighter);
    const oc = opp ? centerOf(opp) : { x: fc.x + ((fighter && fighter.facing) || 1) * 260, y: fc.y };
    const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
    const oppAlt = opp ? Math.max(0, fy - (opp.y || fy) + hoverOf(opp)) : 0;
    const oppLow = oppAlt <= 110;
    const lastPat = fighter && fighter.lastSorceryPattern;

    const weighted = [];
    let sum = 0;
    for (let i = 0; i < unlocked.length; i++) {
      const pat = unlocked[i];
      if (excludeGroup && sourceGroup(pat) === excludeGroup) continue;
      let w = 0;
      if (!opp) {
        w = pat === 'B1' ? 1.2 : 1.5;
      } else if (pat === 'B1') {
        w = dist < 240 ? 2.2 : 1.8;
      } else if (pat === 'B2') {
        w = dist < 290 ? 4.4 : 0;
      } else if (pat === 'B3') {
        w = dist > 140 && dist < 860 ? 3.5 : 1.5;
      } else if (pat === 'G1') {
        w = oppLow && dist > 85 && dist < 820 ? 3.8 : 0;
      } else if (pat === 'G2') {
        w = oppLow && dist > 130 && dist < 860 ? 3.6 : 0;
      } else if (pat === 'L1') {
        w = dist > 150 && dist < 960 ? (oppLow ? 3.7 : 2.2) : 0;
      } else if (pat === 'L2') {
        w = dist > 180 && dist < 1000 ? 3.6 : 0;
      }
      if (w > 0) {
        if (pat === lastPat && unlocked.length > 1) w *= 0.25;
        weighted.push({ pat, w });
        sum += w;
      }
    }
    if (!weighted.length) {
      if (excludeGroup) {
        for (let i = 0; i < unlocked.length; i++) {
          if (sourceGroup(unlocked[i]) !== excludeGroup) return unlocked[i];
        }
      }
      return unlocked[0];
    }
    let roll = rFn() * sum;
    for (let i = 0; i < weighted.length; i++) {
      roll -= weighted[i].w;
      if (roll <= 0) return weighted[i].pat;
    }
    return weighted[weighted.length - 1].pat;
  }

  function revalidatePattern(pat, f, opp, lv, floorY, rng) {
    if (!opp || !pat) return pat;
    const fc = centerOf(f);
    const oc = centerOf(opp);
    const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
    const fy = floorY || (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const oppAlt = Math.max(0, fy - (opp.y || fy) + hoverOf(opp));
    if (pat === 'B2' && dist > 320) return chooseSigPattern(f, rng, opp, null, fy) || 'B1';
    if ((pat === 'G1' || pat === 'G2') && oppAlt > 130) return chooseSigPattern(f, rng, opp, 'G', fy) || 'B1';
    return pat;
  }

  function calcSorceryDamage(attacker, target, baseMult, Roster) {
    const atk = Math.max(10, Number(attacker && attacker.baseAtk) || 400);
    const lvMulArr = (Roster && Roster.SORCERY_LV_MUL) || [1.0, 1.0, 1.03, 1.06, 1.09, 1.12];
    const aLv = clamp(Number(attacker && attacker.sorcery) || 1, 1, 5);
    const tLv = clamp(Number(target && target.sorcery) || 1, 1, 5);
    let dmg = atk * baseMult * (lvMulArr[aLv] || 1.0);
    const ds = aLv - tLv;
    if (ds > 0) {
      const diffBase = (Roster && Roster.SORCERY_DIFF_BASE) || 1.06;
      dmg *= Math.pow(diffBase, ds);
    }
    return dmg;
  }

  function elemDmgMul(elem) {
    return String(elem || '').toLowerCase() === 'energy' ? 1.08 : 1.0;
  }

  function elemKbBase(elem, isHeavy) {
    const e = String(elem || '').toLowerCase();
    const base = isHeavy ? 470 : 250;
    if (e === 'light') return base * 1.2;
    if (e === 'water' || e === 'wave') return base * 1.32;
    return 0;
  }

  function applyElemHitEffect(attacker, target, elem) {
    if (!elem || !attacker || !target) return;
    const e = String(elem).toLowerCase();
    if (e === 'cosmic') {
      const maxEn = Number.isFinite(attacker.maxEn) ? attacker.maxEn : 100;
      attacker.en = clamp((Number.isFinite(attacker.en) ? attacker.en : 0) + 6, 0, maxEn);
    } else if (e === 'void') {
      target.en = Math.max(0, (Number.isFinite(target.en) ? target.en : 0) - 10);
    } else if (e === 'telekinesis' && !target.dead) {
      const pullDir = (attacker.x || 0) >= (target.x || 0) ? 1 : -1;
      target.vx = (Number.isFinite(target.vx) ? target.vx : 0) + pullDir * 120;
      if (target.state === 'hitstun' && Number.isFinite(target.hitstunTimer)) {
        target.hitstunTimer = Math.max(0, target.hitstunTimer + 0.06);
      }
    }
  }

  function emit(engine, type, payload) {
    if (engine && typeof engine._emit === 'function') engine._emit(type, payload);
  }

  function canApplyCC(target) {
    if (!target || target.dead) return false;
    if ((target.invulnTimer || 0) > 0) return false;
    if ((target.ccImmuneTimer || 0) > 0) return false;
    if (target.state === 'held' || target.tkHeld) return false;
    return true;
  }

  function releaseHeld(victim, grantImmune) {
    if (!victim) return;
    if (victim.tkHeld || victim.state === 'held') {
      victim.tkHeld = false;
      victim.tkHeldTtl = 0;
      if (!victim.dead && victim.state === 'held') {
        victim.state = 'neutral';
      }
    }
    if (grantImmune) {
      victim.ccImmuneTimer = Math.max(victim.ccImmuneTimer || 0, CC_IMMUNE_DUR);
    }
  }

  function pushZone(state, z) {
    state.seq += 1;
    z.uid = state.seq;
    z.aiDecision = Object.create(null);
    if (!state.zones) state.zones = [];
    state.zones.push(z);
    return z;
  }

  function pushProj(state, p) {
    if (state.projectiles.length >= MAX_PROJECTILES) state.projectiles.shift();
    if (!p.trail) p.trail = [];
    state.projectiles.push(p);
    return p;
  }

  function spawnTether(state, x1, y1, x2, y2, color, sec, dur, lw) {
    if (!state.tethers) state.tethers = [];
    state.tethers.push({ x1, y1, x2, y2, color, sec: sec || '#ffffff', timer: dur || 0.24, maxTimer: dur || 0.24, lw: lw || 3 });
    if (state.tethers.length > 16) state.tethers.shift();
  }

  function cancelByOwner(state, side) {
    if (!state) return;
    const chs = state.channels || [];
    for (let i = chs.length - 1; i >= 0; i--) {
      const ch = chs[i];
      if (ch && ch.ownerSide === side) {
        if (ch.victim) releaseHeld(ch.victim, true);
        if (ch.zone && ch.zone.phase === 'active') ch.zone.timer = 0;
        chs.splice(i, 1);
      }
    }
    const zs = state.zones || [];
    for (let i = zs.length - 1; i >= 0; i--) {
      const z = zs[i];
      if (z && z.ownerSide === side && z.phase === 'telegraph' && z.cancelable) {
        zs.splice(i, 1);
      }
    }
  }

  // ==================== TELEKINESIS (6 MEKANIK, LV II-V) ====================
  function findIncomingEnemyProj(state, f, radius) {
    const list = state.projectiles;
    if (!Array.isArray(list)) return null;
    const fc = centerOf(f);
    let best = null;
    let bestD = radius;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p || p.owner === f.side || p.delay > 0) continue;
      const dx = fc.x - p.x;
      const dy = fc.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < bestD && (dx * p.vx + dy * p.vy) > 0) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function chooseTkMove(state, f, opp, lv, exclude, rng) {
    const fc = centerOf(f);
    const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
    const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
    const canLift = lv >= 3 && canApplyCC(opp) && dist < 560;
    if (lv >= 4 && exclude !== 'TK_DEFLECT' && findIncomingEnemyProj(state, f, 290) && rng() < 0.78) {
      return 'TK_DEFLECT';
    }
    const pool = [];
    let sum = 0;
    const add = (id, w) => {
      if (id === exclude || w <= 0) return;
      if (id === f.lastTkMove) w *= 0.28;
      pool.push({ id, w });
      sum += w;
    };
    add('TK_PUSH', dist < 340 ? 4.0 : 1.4);
    add('TK_PULL', dist > 200 && dist < 720 ? 3.2 : 0.8);
    if (canLift) add('TK_LIFT', 4.4);
    if (lv >= 3) add('TK_DEBRIS', dist > 140 ? 3.8 : 1.8);
    if (lv >= 4 && dist > 180) add('TK_SLAB', 4.0);
    if (lv >= 4 && dist < 240) add('TK_DEFLECT', 1.2);
    if (!pool.length) return 'TK_PUSH';
    let r = rng() * sum;
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].w;
      if (r <= 0) return pool[i].id;
    }
    return pool[pool.length - 1].id;
  }

  function execTkMove(state, f, opp, move, lv, dmg, isUlt, engine) {
    const pal = ELEMENT_PALETTES.telekinesis;
    const col = pal.mid;
    const sec = pal.sec;
    const fc = centerOf(f);
    const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
    const dir = oc.x >= fc.x ? 1 : -1;
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const worldW = (AHO.EngineV2 && AHO.EngineV2.WORLD_W) || 2200;
    const tier = isUlt ? 'ult' : 'sig';

    if (move === 'TK_PUSH') {
      const reach = isUlt ? 460 : 350;
      emit(engine, 'sorcExplosion', { x: fc.x + dir * 56, y: fc.y, r: isUlt ? 155 : 112, color: col, sec, elem: 'telekinesis', shake: isUlt ? 11 : 7 });
      emit(engine, 'sorcRing', { x: fc.x + dir * 24, y: fc.y, r0: 14, r1: reach * 0.72, color: col, sec, lw: 5.5, life: 0.32 });
      if (engine && opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= reach + radiusOf(opp) && (oc.x - fc.x) * dir >= -40) {
        engine.applyDamage(f, opp, dmg, {
          tier, isHeavy: isUlt, isMelee: false, elem: 'telekinesis',
          kbBase: isUlt ? 860 : 660, guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: fc.x
        });
      }
      return 'DORONGAN PSIKIS';
    }

    if (move === 'TK_PULL') {
      if (engine && opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= 740 + radiusOf(opp)) {
        spawnTether(state, fc.x, fc.y, oc.x, oc.y, col, sec, 0.34, 4.5);
        const dx = fc.x - oc.x;
        const d = Math.max(1, Math.abs(dx));
        const res = engine.applyDamage(f, opp, dmg, {
          tier, isHeavy: false, isMelee: false, elem: 'telekinesis',
          kbBase: 10, guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: oc.x + dir * 10
        });
        if (res && res.hit) {
          opp.vx = (dx / d) * clamp(d * 2.2, 460, 760);
          opp.vy = Math.min(opp.vy, -160);
          opp.grounded = false;
          emit(engine, 'sorcExplosion', { x: oc.x, y: oc.y, r: 74, color: col, sec, elem: 'telekinesis', shake: 4 });
        }
      }
      return 'TARIKAN PSIKIS';
    }

    if (move === 'TK_LIFT') {
      if (!opp || opp.dead || !canApplyCC(opp)) {
        return execTkMove(state, f, opp, 'TK_PUSH', lv, dmg, isUlt, engine);
      }
      const tele = TELEGRAPH_DUR[lv] || 0.45;
      pushZone(state, {
        kind: 'TK_LIFT_TELE', ownerSide: f.side, owner: f, victim: opp,
        elem: 'telekinesis', color: col, sec, tier, isUlt,
        x: opp.x, y: floorY, r: 64,
        phase: 'telegraph', timer: tele, maxTimer: tele,
        dmg, cancelable: true
      });
      return 'ANGKAT BANTING';
    }

    if (move === 'TK_DEBRIS') {
      const count = isUlt ? 6 : (lv >= 5 ? 5 : (lv >= 4 ? 4 : 3));
      const rocks = [];
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * Math.PI * 0.7;
        rocks.push({
          ox: Math.cos(a) * (46 + (i % 2) * 18) * dir,
          oy: -56 - hoverOf(f) + Math.sin(a) * 34 - (i % 2) * 14,
          r: 10 + (i % 3) * 2.5,
          fired: false
        });
      }
      state.channels.push({
        kind: 'TK_DEBRIS', ownerSide: f.side, owner: f, color: col, sec, tier,
        rocks, dmgEach: dmg / count,
        phase: 'hover', timer: 0.34, fireInterval: 0.08, tickTimer: 0.02, speed: 820
      });
      return 'LEMPAR PUING';
    }

    if (move === 'TK_SLAB') {
      const sx = clamp(f.x + dir * 72, 60, worldW - 60);
      emit(engine, 'sorcCrater', { x: sx, y: floorY, r: 64, glowColor: col, debris: 8, dust: 1.0 });
      state.channels.push({
        kind: 'TK_SLAB', ownerSide: f.side, owner: f, color: col, sec, tier,
        x: sx, y: floorY - 12, targetY: floorY - 118, dir,
        dmg, timer: 0.36, maxTimer: 0.36, speed: isUlt ? 920 : 790
      });
      return 'CABUT LANTAI';
    }

    // TK_DEFLECT
    const domeR = 250;
    let deflected = 0;
    for (let i = 0; i < state.projectiles.length; i++) {
      const p = state.projectiles[i];
      if (!p || p.owner === f.side) continue;
      if (Math.hypot(p.x - fc.x, p.y - fc.y) <= domeR + (p.radius || 10)) {
        p.owner = f.side;
        const aim = opp && !opp.dead ? Math.atan2(oc.y - p.y, oc.x - p.x) : Math.atan2(-p.vy, -p.vx);
        const nSpd = Math.max(640, Math.hypot(p.vx, p.vy) * 1.45);
        p.vx = Math.cos(aim) * nSpd;
        p.vy = Math.sin(aim) * nSpd;
        p.angle = aim;
        p.dmg *= 1.2;
        p.pal = pal;
        p.color = col;
        p.sec = sec;
        p.life = Math.max(p.life, 2.0);
        deflected += 1;
        emit(engine, 'sorcExplosion', { x: p.x, y: p.y, r: 46, color: col, sec, elem: 'telekinesis' });
      }
    }
    pushZone(state, {
      kind: 'TK_DOME', ownerSide: f.side, owner: f, elem: 'telekinesis',
      color: col, sec, x: fc.x, y: fc.y, r: domeR * 0.72,
      phase: 'active', timer: 0.32, maxTimer: 0.32, activeDur: 0.32, residueDur: 0
    });
    if (deflected > 0) {
      emit(engine, 'sorcText', { x: fc.x, y: fc.y - 68, text: 'BALIK x' + deflected + '!', color: sec, size: 15 });
      return 'BALIKKAN!';
    }
    if (engine && opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= domeR + radiusOf(opp)) {
      engine.applyDamage(f, opp, dmg * 0.72, {
        tier, isHeavy: false, isMelee: false, elem: 'telekinesis',
        kbBase: 520, guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: fc.x
      });
    }
    return 'PERISAI PSIKIS';
  }

  // ==================== SPAWN PATTERN (7 POLA NYATA) ====================
  function spawnPattern(state, f, opp, elemId, pat, lv, totalDmg, rng, engine) {
    const pal = getElementPalette(elemId);
    const col = pal.mid;
    const sec = pal.sec;
    const teleDur = TELEGRAPH_DUR[lv] || 0.55;
    const range = COUNT_RANGE[lv] || [2, 3];
    const origType = (f.hero && f.hero.beamOrigin) || 'weapon';
    const org = resolveOrigin(f, origType);
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const worldW = (AHO.EngineV2 && AHO.EngineV2.WORLD_W) || 2200;
    const wallPad = 38;
    const spawned = [];

    if (pat === 'B1') {
      const fast = elemId === 'lightning' || elemId === 'light';
      const spd = fast ? 840 : (elemId === 'ice' || elemId === 'energy' ? 760 : 700);
      const aimA = leadAngle(f, opp, org, spd);
      const kind = (elemId === 'ice' || elemId === 'light') ? 'shard'
        : ((elemId === 'water' || elemId === 'wave') ? 'wave'
          : (elemId === 'void' ? 'vortex' : null));
      state.seq += 1;
      spawned.push(pushProj(state, {
        id: state.seq + '_b1', owner: f.side, elem: elemId, pattern: 'B1', kind, pal,
        color: col, sec, x: org.x, y: org.y, vx: Math.cos(aimA) * spd, vy: Math.sin(aimA) * spd,
        angle: aimA, speed: spd, radius: 17, r: 17, power: 2.6,
        homing: (elemId === 'tech' ? 2.4 : ((elemId === 'void' || elemId === 'cosmic') ? 1.6 : 0)) +
          ((f.attributes && f.attributes.indexOf('tech_frame') !== -1) ? 1.5 : 0),
        pull: elemId === 'void' ? 240 : 0,
        life: 2.3, maxLife: 2.3, dmg: totalDmg, hasHit: false, tier: 'sig'
      }));
      emit(engine, 'sorcRing', { x: org.x, y: org.y, r0: 6, r1: 42, color: col, sec, lw: 3, life: 0.24 });
      return { hold: 0.22, projectiles: spawned, origin: org };
    }

    if (pat === 'B2') {
      const dur = 0.60;
      const ticks = 5;
      const oc = opp ? centerOf(opp) : { x: org.x + (f.facing || 1) * 200, y: org.y };
      const aimA = Math.atan2(oc.y - org.y, oc.x - org.x);
      const zone = pushZone(state, {
        kind: 'B2', ownerSide: f.side, owner: f, elem: elemId, color: col, sec,
        x: org.x, y: org.y, angle: aimA, range: 325, halfAngle: 0.38,
        phase: 'active', timer: dur, maxTimer: dur, activeDur: dur, residueDur: 0,
        tickInterval: dur / ticks, tickTimer: 0.02, dmgPerTick: totalDmg / ticks, cancelable: true
      });
      state.channels.push({ kind: 'B2', ownerSide: f.side, owner: f, zone, timer: dur });
      return { hold: dur, projectiles: spawned, origin: org };
    }

    if (pat === 'B3') {
      const count = randInt(rng, range[0], range[1]);
      const interval = 0.075;
      const dur = count * interval + 0.08;
      const fast = elemId === 'lightning' || elemId === 'light';
      state.channels.push({
        kind: 'B3', ownerSide: f.side, owner: f, elem: elemId, color: col, sec, pal,
        left: count, total: count, interval, tickTimer: 0.01,
        dmgEach: totalDmg / count,
        speed: fast ? 800 : 700,
        homing: elemId === 'tech' ? 3.2 : ((elemId === 'cosmic' || elemId === 'light') ? 1.8 : 0.9),
        timer: dur
      });
      return { hold: dur, projectiles: spawned, origin: org };
    }

    if (pat === 'G1') {
      const count = clamp(randInt(rng, range[0], range[1]), 1, 6);
      const dmgEach = totalDmg / count;
      const baseX = opp ? leadX(opp, teleDur, worldW, wallPad + 36) : (f.x + (f.facing || 1) * 240);
      const offsets = [0];
      for (let stepIdx = 1; offsets.length < count; stepIdx++) {
        const sign = stepIdx % 2 === 1 ? 1 : -1;
        offsets.push(sign * Math.ceil(stepIdx / 2) * 70);
      }
      for (let i = 0; i < offsets.length; i++) {
        const zx = clamp(baseX + offsets[i], wallPad + 32, worldW - wallPad - 32);
        pushZone(state, {
          kind: 'G1', ownerSide: f.side, owner: f, elem: elemId, color: col, sec,
          x: zx, y: floorY, r: 38, h: 230, pull: elemId === 'void' ? 220 : 0,
          phase: 'telegraph', timer: teleDur + i * 0.055, maxTimer: teleDur + i * 0.055,
          activeDur: 0.26, residueDur: 0.62, dmg: dmgEach, hitDone: false, cancelable: i === 0 && teleDur >= 0.42
        });
      }
      return { hold: 0.30, projectiles: spawned, origin: org };
    }

    if (pat === 'G2') {
      const dir = opp ? (opp.x >= f.x ? 1 : -1) : (f.facing || 1);
      const startX = clamp(f.x + dir * 46, wallPad + 24, worldW - wallPad - 24);
      const speed = (elemId === 'lightning' || elemId === 'light') ? 590 : 500;
      const pre = 0.20;
      pushZone(state, {
        kind: 'G2', ownerSide: f.side, owner: f, elem: elemId, color: col, sec,
        x: startX, y: floorY, dir, speed, r: 44, h: 80,
        phase: 'telegraph', timer: pre, maxTimer: pre,
        activeDur: 1.4, residueDur: 0.45, trailTimer: 0, dmg: totalDmg, hitDone: false, cancelable: true
      });
      return { hold: 0.26, projectiles: spawned, origin: org };
    }

    if (pat === 'L1') {
      const totalDelay = teleDur + 0.10 + 0.19;
      const tx = opp ? leadX(opp, totalDelay, worldW, wallPad + 68) : (f.x + (f.facing || 1) * 280);
      const isBolt = elemId === 'lightning';
      const isSkyBeam = elemId === 'light' || elemId === 'tech';
      pushZone(state, {
        kind: 'L1', ownerSide: f.side, owner: f, elem: elemId, color: col, sec,
        x: tx, y: floorY, r: (isBolt || isSkyBeam) ? 76 : 94, objR: 42,
        startY: floorY - 700, objY: floorY - 700,
        isBolt, isSkyBeam, pull: elemId === 'void' ? 280 : 0,
        phase: 'telegraph', timer: teleDur + 0.08, maxTimer: teleDur + 0.08,
        activeDur: (isBolt || isSkyBeam) ? 0.30 : 0.20,
        residueDur: 0.80, dmg: totalDmg, hitDone: false, impactDone: false, cancelable: false
      });
      return { hold: 0.34, projectiles: spawned, origin: org };
    }

    if (pat === 'L2') {
      const count = clamp(randInt(rng, range[0], range[1]), 5, 7);
      const dmgEach = totalDmg / count;
      const centerX = opp ? leadX(opp, teleDur + 0.18, worldW, wallPad + 140) : (f.x + (f.facing || 1) * 300);
      const span = 380;
      const gapIdx = Math.floor(rng() * count);
      for (let i = 0; i < count; i++) {
        const u = count > 1 ? i / (count - 1) : 0.5;
        let off = (u - 0.5) * span + (rng() - 0.5) * 22;
        if (i >= gapIdx) off += 38;
        const tx = clamp(centerX + off, wallPad + 36, worldW - wallPad - 36);
        const isBolt = elemId === 'lightning';
        pushZone(state, {
          kind: 'L2', ownerSide: f.side, owner: f, elem: elemId, color: col, sec,
          x: tx, y: floorY, r: 40, objR: 15,
          startY: floorY - 660, objY: floorY - 660,
          isBolt, isSkyBeam: false,
          phase: 'telegraph', timer: teleDur + i * 0.075, maxTimer: teleDur + i * 0.075,
          activeDur: isBolt ? 0.18 : 0.19, residueDur: 0.44,
          dmg: dmgEach, hitDone: false, impactDone: false, cancelable: false
        });
      }
      return { hold: 0.38, projectiles: spawned, origin: org };
    }

    return { hold: 0.2, projectiles: spawned, origin: org };
  }

  function spawnPhysicalQuake(state, f, opp, isUlt, baseDmg, engine) {
    const fc = centerOf(f);
    const oc = opp ? centerOf(opp) : fc;
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const r = isUlt ? 330 : 215;
    const col = f.aura || '#22c55e';
    const label = isUlt ? 'WORLD BREAKER' : 'HANTAMAN TANAH';
    emit(engine, 'sorcGroundSlam', { x: f.x, y: floorY, scale: isUlt ? 1.85 : 1.35, color: col });
    emit(engine, 'sorcCrater', { x: f.x, y: floorY, r: isUlt ? 135 : 78, glowColor: col, debris: isUlt ? 16 : 9, dust: isUlt ? 1.6 : 1.1 });
    emit(engine, 'sorcRing', { x: fc.x, y: fc.y, r0: 18, r1: r, color: col, sec: '#ffffff', lw: isUlt ? 7 : 4.5, life: 0.38 });
    if (isUlt) {
      emit(engine, 'sorcRing', { x: fc.x, y: fc.y, r0: 10, r1: r * 0.72, color: '#ffffff', lw: 3.5, life: 0.30 });
    }
    emit(engine, 'sorcSpellName', { side: f.side, x: f.x, y: f.y - 156 - hoverOf(f), text: label, color: col, isUlt });

    if (engine && !engine.finished && opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= r + radiusOf(opp)) {
      const dir = oc.x >= fc.x ? 1 : -1;
      engine.applyDamage(f, opp, baseDmg * (isUlt ? 0.80 : 0.95), {
        tier: isUlt ? 'ult' : 'sig',
        elem: 'wave',
        isMelee: true,
        isHeavy: isUlt,
        kbX: dir * (isUlt ? 860 : 560),
        kbY: isUlt ? -480 : -260,
        hitstop: isUlt ? 0.085 : 0.05,
        breakFlight: isUlt ? 1.5 : 0.9,
        guardMulOverride: GUARD_BEAM_MUL,
        unparryable: true,
        fromX: fc.x
      });
    }

    // Lempar serpihan batu anti-air agar tetap mengenai lawan yang meloncat/jauh
    const rocks = isUlt ? 5 : 2;
    const each = (baseDmg * (isUlt ? 0.35 : 0.25)) / rocks;
    const dir = opp ? (opp.x >= f.x ? 1 : -1) : (f.facing || 1);
    const spd = isUlt ? 720 : 620;
    const spawned = [];
    for (let i = 0; i < rocks; i++) {
      const a = opp && !opp.dead
        ? Math.atan2(oc.y - (floorY - 30), oc.x - f.x) + (i - (rocks - 1) * 0.5) * 0.18
        : (dir === 1 ? -0.45 : Math.PI + 0.45) + (i - (rocks - 1) * 0.5) * 0.20;
      state.seq += 1;
      spawned.push(pushProj(state, {
        id: state.seq + '_qr', owner: f.side, elem: 'wave', pattern: 'B1', weaponType: 'rock',
        pal: ELEMENT_PALETTES.wave, color: '#64748b', sec: '#cbd5e1',
        x: f.x + dir * 24, y: floorY - 26,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, angle: a, speed: spd,
        radius: isUlt ? 16 : 12, r: isUlt ? 16 : 12, power: isUlt ? 3 : 2,
        gravity: 520, life: 2.0, maxLife: 2.0, dmg: each, hasHit: false,
        tier: isUlt ? 'ult' : 'sig', kbBase: isUlt ? 380 : 240, breakFlight: isUlt ? 0.8 : 0.4
      }));
    }
    return { elem: 'wave', pal: ELEMENT_PALETTES.wave, pattern: isUlt ? 'WORLD_BREAKER' : 'QUAKE', origin: fc, label, hold: isUlt ? 0.48 : 0.32, isBeam: false, projectiles: spawned };
  }

  function spawnRockThrow(state, attacker, target, opts, engine) {
    if (!state || !attacker) return null;
    const o = opts || {};
    const org = resolveOrigin(attacker, 'hands');
    const spd = 680;
    const aim = Number.isFinite(o.aimAngle) ? o.aimAngle : leadAngle(attacker, target, org, spd);
    const s = attacker.scale || 1;
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    if (attacker.grounded) {
      emit(engine, 'sorcCrater', { x: attacker.x + attacker.facing * 26, y: floorY, r: 28, debris: 5, dust: 0.65 });
    }
    emit(engine, 'sorcRing', { x: org.x, y: org.y, r0: 4, r1: 28, color: '#cbd5e1', lw: 2, life: 0.16 });
    state.seq += 1;
    const p = pushProj(state, {
      id: state.seq + '_rock', owner: attacker.side, ownerTier: attacker.tier, elem: 'wave', pattern: 'B1', weaponType: 'rock',
      pal: ELEMENT_PALETTES.wave, color: '#64748b', sec: '#cbd5e1',
      x: org.x, y: org.y, vx: Math.cos(aim) * spd, vy: Math.sin(aim) * spd, angle: aim, speed: spd,
      radius: 14 * s, r: 14 * s, power: 1.6, gravity: 560, life: 2.1, maxLife: 2.1,
      dmg: (attacker.baseAtk || 450) * 0.78, hasHit: false, tier: 'basic', kbBase: 280, breakFlight: 0.5
    });
    return { elem: 'wave', origin: org, projectile: p };
  }

  function spawnBasicRanged(state, attacker, target, opts, engine) {
    if (!state || !attacker) return null;
    const o = opts || {};
    state.seq += 1;
    const elem = o.elem || pickElement(attacker, state.seq);
    const pal = getElementPalette(elem);
    const isTech = elem === 'tech';
    const origType = (attacker.hero && attacker.hero.beamOrigin) || (isTech ? 'hand' : 'weapon');
    const org = resolveOrigin(attacker, origType);
    const spd = isTech ? 820 : 740;
    let aim = Number.isFinite(o.aimAngle) ? o.aimAngle : leadAngle(attacker, target, org, spd);
    if ((attacker.blindTimer || 0) > 0) aim += (Math.random() - 0.5) * 0.48;
    const col = isTech ? '#38bdf8' : pal.mid;
    const sec = isTech ? '#fef08a' : pal.sec;
    emit(engine, 'sorcRing', { x: org.x, y: org.y, r0: 4, r1: 24, color: col, sec, lw: 2, life: 0.14 });
    const tfHom = (attacker.attributes && attacker.attributes.indexOf('tech_frame') !== -1) ? 1.5 : 0;
    const p = pushProj(state, {
      id: state.seq + '_br', owner: attacker.side, ownerTier: attacker.tier, elem, pattern: 'B1', pal,
      color: col, sec, x: org.x, y: org.y,
      vx: Math.cos(aim) * spd, vy: Math.sin(aim) * spd, angle: aim, speed: spd,
      radius: isTech ? 10 : 11, r: isTech ? 10 : 11, power: 1.2,
      homing: (isTech ? 1.4 : 0) + tfHom, life: 1.85, maxLife: 1.85,
      dmg: (attacker.baseAtk || 400) * 0.64, hasHit: false, tier: 'basic'
    });
    return { elem, pal, origin: org, projectile: p };
  }

  function spawnSig(state, attacker, target, opts, engine) {
    const o = opts || {};
    const Roster = AHO.RosterV2;
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const rng = typeof o.rng === 'function' ? o.rng : Math.random;
    const rawLv = clamp(Math.round(Number(attacker && attacker.sorcery) || 1), 1, 5);
    const totalBase = calcSorceryDamage(attacker, target, 1.48, Roster);

    // Genderuwo / Hulk: jurus fisik gempa Lv I
    if (isPhysicalLv1(attacker) && rawLv <= 1 && !o.pattern) {
      return spawnPhysicalQuake(state, attacker, target, false, totalBase, engine);
    }

    state.seq += 1;
    const elem = o.elem || pickElement(attacker, state.seq);
    const lv = isTechEffectiveLv(elem, attacker);
    if (lv <= 1 && !o.pattern) return null;

    const pal = getElementPalette(elem);
    const origType = (attacker.hero && attacker.hero.beamOrigin) || 'weapon';
    const origin = resolveOrigin(attacker, origType);

    if (elem === 'telekinesis' && !o.pattern) {
      const m1 = chooseTkMove(state, attacker, target, lv, null, rng);
      attacker.lastTkMove = m1;
      let m2 = null;
      if (lv >= 5 && rng() < 0.45) {
        m2 = chooseTkMove(state, attacker, target, lv, m1, rng);
        if (m2 === m1) m2 = null;
      }
      const d1 = m2 ? totalBase * 0.56 : totalBase;
      const d2 = m2 ? totalBase * 0.44 : 0;
      const l1 = execTkMove(state, attacker, target, m1, lv, d1, false, engine);
      const l2 = m2 ? execTkMove(state, attacker, target, m2, lv, d2, false, engine) : null;
      const label = l2 ? (l1 + ' + ' + l2) : l1;
      emit(engine, 'sorcSpellName', { side: attacker.side, x: attacker.x, y: attacker.y - 148 - hoverOf(attacker), text: label, color: pal.sec, isUlt: false });
      return { elem, pal, pattern: m1, origin, label, hold: 0.34, projectiles: [] };
    }

    const unlocked = getUnlockedPatterns(lv);
    let pat1 = (o.pattern && (unlocked.indexOf(o.pattern) !== -1 || o.force))
      ? o.pattern
      : chooseSigPattern(attacker, rng, target, null, floorY, lv);
    if (!pat1) return null;
    if (!o.pattern) pat1 = revalidatePattern(pat1, attacker, target, lv, floorY, rng);
    attacker.lastSorceryPattern = pat1;
    attacker.castPattern = pat1;

    // Dual Source Lv V (45% chance, beda kelompok sumber B/G/L)
    let pat2 = null;
    if (lv >= 5 && !o.pattern && rng() < 0.45) {
      pat2 = chooseSigPattern(attacker, rng, target, sourceGroup(pat1), floorY, lv);
      if (pat2 === pat1) pat2 = null;
    }

    const d1 = pat2 ? totalBase * 0.56 : totalBase;
    const d2 = pat2 ? totalBase * 0.44 : 0;
    const r1 = spawnPattern(state, attacker, target, elem, pat1, lv, d1, rng, engine);
    const r2 = pat2 ? spawnPattern(state, attacker, target, elem, pat2, lv, d2, rng, engine) : null;
    const label = pat2 ? (getSpellName(elem, pat1) + ' + ' + getSpellName(elem, pat2)) : getSpellName(elem, pat1);
    emit(engine, 'sorcSpellName', { side: attacker.side, x: attacker.x, y: attacker.y - 148 - hoverOf(attacker), text: label, color: pal.sec, isUlt: false });
    return {
      elem, pal, pattern: pat1, pattern2: pat2, origin: r1.origin, label,
      hold: Math.max(r1.hold, r2 ? r2.hold : 0),
      projectiles: r1.projectiles.concat(r2 ? r2.projectiles : [])
    };
  }

  function spawnUltBeam(state, attacker, target, opts) {
    const o = opts || {};
    const Roster = AHO.RosterV2;
    state.seq += 1;
    const elem = o.elem || pickElement(attacker, state.seq);
    const pal = getElementPalette(elem);
    const origin = resolveOrigin(attacker, resolveUltOriginType(attacker));
    const tc = centerOf(target);
    const dy = tc.y - origin.y;
    const dx = tc.x - origin.x;
    const ang = Math.abs(dx) > 20 ? Math.atan2(clamp(dy, -140, 140), dx) : (attacker.facing === 1 ? 0 : Math.PI);
    const dmg = calcSorceryDamage(attacker, target, 2.85, Roster);
    const beam = {
      id: 'beam_' + state.seq,
      owner: attacker.side,
      elem, pal,
      x: origin.x, y: origin.y,
      angle: ang,
      facing: attacker.facing,
      length: 0,
      maxLength: 1100,
      width: (attacker.sorcery || 1) >= 5 ? 36 : 28,
      life: 0.92,
      maxLife: 0.92,
      hitDone: false,
      dmg,
      inStruggle: false
    };
    state.beams.push(beam);
    return { elem, pal, origin, beam, isBeam: true };
  }

  function spawnUlt(state, attacker, target, opts, engine) {
    const o = opts || {};
    const Roster = AHO.RosterV2;
    const rng = typeof o.rng === 'function' ? o.rng : Math.random;
    const elem = o.elem || pickElement(attacker, state.seq + 1);
    const pal = getElementPalette(elem);
    const lv = clamp(Math.round(Number(attacker && attacker.sorcery) || 2), 1, 5);
    const origin = resolveOrigin(attacker, resolveUltOriginType(attacker));
    const baseDmg = calcSorceryDamage(attacker, target, 2.75, Roster);
    const names = attacker && attacker.hero && attacker.hero.skillNames;
    const label = (names && names[2]) || (pal.name.toUpperCase() + ' ULTIMATE!');
    emit(engine, 'sorcSpellName', { side: attacker.side, x: attacker.x, y: attacker.y - 160 - hoverOf(attacker), text: label, color: pal.sec, isUlt: true });

    if (isPhysicalLv1(attacker) && clamp(Number(attacker && attacker.sorcery) || 1, 1, 5) <= 1 && !o.elem) {
      return spawnPhysicalQuake(state, attacker, target, true, baseDmg, engine);
    }

    if (BEAM_ELEMENTS[elem]) {
      const res = spawnUltBeam(state, attacker, target, { elem });
      if (elem === 'tech') {
        res.beam.width = 44;
        res.beam.dmg = baseDmg * 0.65;
        const each = (baseDmg * 0.45) / 4;
        for (let i = 0; i < 4; i++) {
          const a = res.beam.angle + (i - 1.5) * 0.24;
          state.seq += 1;
          pushProj(state, {
            id: state.seq + '_tm', owner: attacker.side, elem: 'tech', pattern: 'B1', pal,
            color: '#f97316', sec: '#fef08a', x: origin.x, y: origin.y,
            vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, angle: a, speed: 640,
            radius: 9, r: 9, power: 2.2, homing: 3.8, life: 2.4, maxLife: 2.4,
            delay: i * 0.06, dmg: each, hasHit: false, tier: 'ult', breakFlight: 0.7
          });
        }
      } else if (elem === 'cosmic') {
        const each = (baseDmg * 0.42) / 6;
        for (let i = 0; i < 6; i++) {
          const a = res.beam.angle + (i / 6) * Math.PI * 2;
          state.seq += 1;
          pushProj(state, {
            id: state.seq + '_cu', owner: attacker.side, elem: 'cosmic', pattern: 'B1', pal,
            color: pal.mid, sec: pal.sec, x: origin.x, y: origin.y,
            vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, angle: a, speed: 600,
            radius: 13, r: 13, power: 2.8, homing: 2.4, life: 2.4, maxLife: 2.4, dmg: each, hasHit: false, tier: 'ult'
          });
        }
      } else if (elem === 'lightning') {
        const tx = target ? target.x : (attacker.x + attacker.facing * 260);
        const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
        for (let i = -1; i <= 1; i++) {
          emit(engine, 'sorcBolt', { x1: tx + i * 70, y1: floorY - 740, x2: tx + i * 70, y2: floorY, color: pal.mid, sec: '#ffffff', lw: 7, branches: 4, life: 0.30 });
        }
      }
      return res;
    }

    if (elem === 'telekinesis') {
      execTkMove(state, attacker, target, 'TK_DEFLECT', lv, baseDmg * 0.15, true, engine);
      if (lv >= 3 && canApplyCC(target) && target && Math.abs(target.x - attacker.x) < 620) {
        execTkMove(state, attacker, target, 'TK_LIFT', lv, baseDmg * 0.55, true, engine);
        execTkMove(state, attacker, target, 'TK_DEBRIS', lv, baseDmg * 0.45, true, engine);
      } else {
        execTkMove(state, attacker, target, lv >= 4 ? 'TK_SLAB' : 'TK_PUSH', lv, baseDmg * 0.55, true, engine);
        execTkMove(state, attacker, target, lv >= 3 ? 'TK_DEBRIS' : 'TK_PUSH', lv, baseDmg * 0.45, true, engine);
      }
      return { elem, pal, origin, isBeam: false, label };
    }

    const aim = leadAngle(attacker, target, origin, 640);
    if (elem === 'void') {
      state.seq += 1;
      pushProj(state, {
        id: state.seq + '_vu', owner: attacker.side, elem: 'void', pattern: 'B1', kind: 'vortex', pal,
        color: pal.mid, sec: pal.sec, x: origin.x, y: origin.y,
        vx: Math.cos(aim) * 380, vy: Math.sin(aim) * 380, angle: aim, speed: 380,
        radius: 30, r: 30, power: 5, homing: 2.0, pull: 460, pierce: true, pierceCd: 0,
        life: 3.0, maxLife: 3.0, dmg: baseDmg * 0.52, hasHit: false, tier: 'ult', bigBoom: true
      });
      return { elem, pal, origin, isBeam: false, label };
    }

    if (elem === 'shadow' && target && !target.dead) {
      const worldW = (AHO.EngineV2 && AHO.EngineV2.WORLD_W) || 2200;
      attacker.x = clamp(target.x - (target.facing || 1) * 110, 44, worldW - 44);
      attacker.facing = target.x >= attacker.x ? 1 : -1;
      const nOrg = centerOf(attacker);
      const nAim = leadAngle(attacker, target, nOrg, 720);
      for (let i = 0; i < 4; i++) {
        const a = nAim + (i - 1.5) * 0.2;
        state.seq += 1;
        pushProj(state, {
          id: state.seq + '_su', owner: attacker.side, elem: 'shadow', pattern: 'B1', kind: 'wave', pal,
          color: pal.mid, sec: pal.sec, x: nOrg.x, y: nOrg.y,
          vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, angle: a, speed: 720,
          radius: 15, r: 15, power: 3, life: 1.9, maxLife: 1.9, dmg: (baseDmg * 1.1) / 4, hasHit: false, tier: 'ult'
        });
      }
      return { elem, pal, origin: nOrg, isBeam: false, label };
    }

    if (elem === 'wave') {
      const fc = centerOf(attacker);
      emit(engine, 'sorcExplosion', { x: fc.x, y: fc.y, r: 220, color: pal.mid, sec: pal.sec, elem: 'wave', shake: 14, flash: 0.18 });
      if (engine && target && !target.dead && Math.hypot(centerOf(target).x - fc.x, centerOf(target).y - fc.y) <= 280 + radiusOf(target)) {
        engine.applyDamage(attacker, target, baseDmg * 0.62, {
          tier: 'ult', isHeavy: true, isMelee: false, elem: 'wave', kbBase: 760,
          guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: fc.x
        });
      }
      for (let i = -1; i <= 1; i++) {
        const a = aim + i * 0.24;
        state.seq += 1;
        pushProj(state, {
          id: state.seq + '_wu', owner: attacker.side, elem: 'wave', pattern: 'B1', kind: 'wave', pal,
          color: pal.mid, sec: pal.sec, x: origin.x, y: origin.y,
          vx: Math.cos(a) * 660, vy: Math.sin(a) * 660, angle: a, speed: 660,
          radius: 18, r: 18, power: 3, life: 2.1, maxLife: 2.1, dmg: (baseDmg * 0.5) / 3, hasHit: false, tier: 'ult'
        });
      }
      return { elem, pal, origin, isBeam: false, label };
    }

    // fire / water / ice fan salvo
    const cnt = elem === 'ice' ? 7 : 5;
    const spreadStep = elem === 'ice' ? 0.16 : 0.21;
    const spd = elem === 'ice' ? 700 : 620;
    const kind = elem === 'ice' ? 'shard' : (elem === 'water' ? 'wave' : null);
    for (let i = 0; i < cnt; i++) {
      const a = aim + (i - (cnt - 1) * 0.5) * spreadStep;
      state.seq += 1;
      pushProj(state, {
        id: state.seq + '_eu', owner: attacker.side, elem, pattern: 'B1', kind, pal,
        color: pal.mid, sec: pal.sec, x: origin.x, y: origin.y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, angle: a, speed: spd,
        radius: elem === 'ice' ? 12 : 16, r: elem === 'ice' ? 12 : 16, power: 3,
        life: 2.3, maxLife: 2.3, dmg: (baseDmg * 1.12) / cnt, hasHit: false, tier: 'ult', bigBoom: elem === 'fire'
      });
    }
    return { elem, pal, origin, isBeam: false, label };
  }

  function distPointToSeg(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq <= 1e-6) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
  }

  function triggerSkyImpact(z, target, engine) {
    z.impactDone = true;
    const isBig = z.kind === 'L1';
    const iy = z.impactY !== undefined ? z.impactY : z.y;
    emit(engine, 'sorcExplosion', {
      x: z.x, y: iy - 10, r: isBig ? 185 : 84, color: z.color, sec: z.sec, elem: z.elem,
      shake: isBig ? 14 : 4, shakeY: isBig ? 280 : 80, flash: isBig ? 0.20 : 0, impact: isBig, isBig
    });
    emit(engine, 'sorcElementHit', { x: z.x, y: iy - 10, elem: z.elem, scale: isBig ? 2.0 : 1.0, angle: Math.PI * 0.5 });
    if (isBig && iy >= z.y - 40) {
      emit(engine, 'sorcCrater', { x: z.x, y: z.y, r: 112, glowColor: z.color, debris: 14, dust: 1.65 });
    }
    if (z.isBolt) {
      emit(engine, 'sorcBolt', {
        x1: z.x + (Math.random() - 0.5) * 30, y1: z.y - 760, x2: z.x, y2: z.y - 6,
        color: z.color, sec: z.sec, lw: isBig ? 8.5 : 4.2, branches: isBig ? 4 : 2, life: isBig ? 0.32 : 0.20
      });
    }
    if (!z.hitDone && target && !target.dead && engine && !engine.finished) {
      const tc = centerOf(target);
      const tr = radiusOf(target);
      const dx = Math.abs(tc.x - z.x);
      const dy = Math.abs(tc.y - iy);
      const hitOk = (z.isBolt || z.isSkyBeam)
        ? (dx <= z.r + tr * 0.72)
        : (dx <= z.r + tr * 0.82 && dy <= z.r + 76);
      if (hitOk) {
        z.hitDone = true;
        const res = engine.applyDamage(z.owner, target, z.dmg * elemDmgMul(z.elem), {
          tier: 'sig', isHeavy: isBig, isMelee: false, elem: z.elem,
          kbBase: elemKbBase(z.elem, isBig) || (isBig ? 460 : 210),
          guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: z.x
        });
        if (res && res.hit) applyElemHitEffect(z.owner, target, z.elem);
      }
    }
  }

  function step(state, dt, p1, p2, engine) {
    if (!state || dt <= 0) return;
    state.time = (state.time || 0) + dt;
    const rng = (engine && engine.rng) || Math.random;
    const worldW = (AHO.EngineV2 && AHO.EngineV2.WORLD_W) || 2200;
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;

    // 0. Tethers
    const tethers = state.tethers || [];
    for (let i = tethers.length - 1; i >= 0; i--) {
      tethers[i].timer -= dt;
      if (tethers[i].timer <= 0) tethers.splice(i, 1);
    }

    // 1. Active Beam Struggle (with manual mash input ala AH1)
    if (state.beamStruggle) {
      const bs = state.beamStruggle;
      bs.elapsed += dt;
      bs.sfxTick = (bs.sfxTick || 0) - dt;
      if (bs.sfxTick <= 0) {
        bs.sfxTick = 0.16;
        emit(engine, 'struggle', { x: bs.cx, y: bs.cy });
      }
      const powerRatio = bs.p1Power / Math.max(1, bs.p1Power + bs.p2Power);
      const mashBonus = ((bs.p1Mash || 0) - (bs.p2Mash || 0)) * 0.028;
      bs.p1Mash = 0;
      bs.p2Mash = 0;
      const jitter = (rng() - 0.5) * 0.32;
      const curPush = Number.isFinite(bs.push) ? bs.push : 0.5;
      bs.push = clamp(curPush + ((powerRatio - 0.5) * 1.15 + jitter) * dt + mashBonus, 0.12, 0.88);
      bs.ratio = bs.push;
      bs.cx = bs.p1Beam.x + (bs.p2Beam.x - bs.p1Beam.x) * bs.ratio;
      bs.cy = bs.p1Beam.y + (bs.p2Beam.y - bs.p1Beam.y) * bs.ratio;
      bs.p1Beam.length = Math.hypot(bs.cx - bs.p1Beam.x, bs.cy - bs.p1Beam.y);
      bs.p2Beam.length = Math.hypot(bs.cx - bs.p2Beam.x, bs.cy - bs.p2Beam.y);
      if (bs.elapsed >= bs.duration || bs.push <= 0.14 || bs.push >= 0.86) {
        const winner = bs.push >= 0.5 ? p1 : p2;
        const loser = winner === p1 ? p2 : p1;
        const winBeam = winner === p1 ? bs.p1Beam : bs.p2Beam;
        if (engine) {
          const bsRes = engine.applyDamage(winner, loser, winBeam.dmg * 1.25 * elemDmgMul(winBeam.elem), {
            tier: 'ult', isHeavy: true, isMelee: false, elem: winBeam.elem,
            isBeam: true, kbBase: elemKbBase(winBeam.elem, true), breakFlight: 1.5,
            guardMulOverride: GUARD_BEAM_MUL, unparryable: true, noDodge: true
          });
          if (bsRes && bsRes.hit) applyElemHitEffect(winner, loser, winBeam.elem);
        }
        loser.vx = winner.facing * 520;
        loser.vy = Math.min(loser.vy, -320);
        loser.grounded = false;
        emit(engine, 'beamWin', { winner: winner.side, loser: loser.side, elem: winBeam.elem, x: bs.cx, y: bs.cy });
        emit(engine, 'impactFrame', { dur: 0.055, dark: false });
        state.beams.length = 0;
        state.beamStruggle = null;
      }
      return;
    }

    // 2. Check for new Beam Struggle between opposing active Ult beams
    if (state.beams.length >= 2) {
      let b1 = null;
      let b2 = null;
      for (let i = 0; i < state.beams.length; i++) {
        const b = state.beams[i];
        if (b.owner === 'p1' && !b.hitDone && !b1) b1 = b;
        if (b.owner === 'p2' && !b.hitDone && !b2) b2 = b;
      }
      if (b1 && b2 && b1.facing !== b2.facing) {
        const left = b1.facing > 0 ? b1 : b2;
        const right = b1.facing > 0 ? b2 : b1;
        const cosL = Math.cos(left.angle || 0);
        const cosR = Math.cos(right.angle || 0);
        const midX = (left.x + right.x) * 0.5;
        const yL = Math.abs(cosL) > 0.1 ? left.y + Math.tan(left.angle || 0) * (midX - left.x) : left.y;
        const yR = Math.abs(cosR) > 0.1 ? right.y + Math.tan(right.angle || 0) * (midX - right.x) : right.y;
        const intersects = left.x <= right.x + 60 && (right.x - left.x) < 1100 && Math.abs(yL - yR) < 160;
        if (intersects) {
          const p1Power = (p1.baseAtk || 450) * (1 + (p1.energy || 70) * 0.005) * (0.94 + rng() * 0.12);
          const p2Power = (p2.baseAtk || 450) * (1 + (p2.energy || 70) * 0.005) * (0.94 + rng() * 0.12);
          b1.inStruggle = true; b2.inStruggle = true;
          b1.hitDone = true; b2.hitDone = true;
          const cx = (b1.x + b2.x) * 0.5;
          const cy = (b1.y + b2.y) * 0.5;
          state.beamStruggle = { duration: BEAM_STRUGGLE_DUR, elapsed: 0, sfxTick: 0, push: 0.5, p1Mash: 0, p2Mash: 0, cx, cy, p1Power, p2Power, p1Beam: b1, p2Beam: b2, ratio: 0.5 };
          emit(engine, 'beamStruggle', { x: cx, y: cy, p1Elem: b1.elem, p2Elem: b2.elem });
          emit(engine, 'impactFrame', { dur: 0.052, dark: false });
          return;
        }
      }
    }

    // 3. Step channels (B2, B3, TK_DEBRIS, TK_SLAB, TK_LIFT)
    const channels = state.channels || [];
    for (let i = channels.length - 1; i >= 0; i--) {
      const ch = channels[i];
      const owner = ch.owner;
      const interrupted = !owner || owner.dead || owner.state === 'knockdown' || owner.state === 'hitstun' || owner.state === 'stun' || owner.state === 'held';
      if (interrupted) {
        if (ch.victim) releaseHeld(ch.victim, true);
        if (ch.zone && ch.zone.phase === 'active') ch.zone.timer = 0;
        channels.splice(i, 1);
        continue;
      }
      ch.timer -= dt;
      const opp = owner.side === 'p1' ? p2 : p1;

      if (ch.kind === 'B2') {
        const z = ch.zone;
        if (!z || z.timer <= 0) { channels.splice(i, 1); continue; }
        const org = resolveOrigin(owner, (owner.hero && owner.hero.beamOrigin) || 'weapon');
        z.x = org.x; z.y = org.y;
        if (opp && !opp.dead) {
          const oc = centerOf(opp);
          const desired = Math.atan2(oc.y - org.y, oc.x - org.x);
          if (Math.cos(desired) * owner.facing > -0.15) {
            z.angle = lerpAngle(z.angle, desired, clamp(dt * 12, 0, 1));
          }
        }
      } else if (ch.kind === 'B3') {
        ch.tickTimer -= dt;
        if (ch.tickTimer <= 0 && ch.left > 0) {
          ch.tickTimer = ch.interval;
          ch.left -= 1;
          const org = resolveOrigin(owner, (owner.hero && owner.hero.beamOrigin) || 'weapon');
          const aimA = leadAngle(owner, opp, org, ch.speed) + ((ch.left % 2 === 0 ? 1 : -1) * 0.065 + (rng() - 0.5) * 0.04);
          const kind = (ch.elem === 'ice' || ch.elem === 'light') ? 'shard' : ((ch.elem === 'water' || ch.elem === 'wave') ? 'wave' : null);
          state.seq += 1;
          pushProj(state, {
            id: state.seq + '_b3', owner: owner.side, elem: ch.elem, pattern: 'B3', kind, pal: ch.pal,
            color: ch.color, sec: ch.sec, x: org.x, y: org.y,
            vx: Math.cos(aimA) * ch.speed, vy: Math.sin(aimA) * ch.speed, angle: aimA, speed: ch.speed,
            radius: 11, r: 11, power: 1.7, homing: ch.homing, life: 2.1, maxLife: 2.1, dmg: ch.dmgEach, hasHit: false, tier: 'sig'
          });
        }
        if (ch.left <= 0 || ch.timer <= 0) channels.splice(i, 1);
      } else if (ch.kind === 'TK_DEBRIS') {
        if (ch.phase === 'hover') {
          if (ch.timer <= 0) { ch.phase = 'fire'; ch.timer = 1.4; }
        } else {
          ch.tickTimer -= dt;
          if (ch.tickTimer <= 0) {
            ch.tickTimer = ch.fireInterval;
            let nextR = null;
            for (let k = 0; k < ch.rocks.length; k++) { if (!ch.rocks[k].fired) { nextR = ch.rocks[k]; break; } }
            if (nextR) {
              nextR.fired = true;
              const sx = owner.x + nextR.ox;
              const sy = owner.y + nextR.oy;
              const aim = leadAngle(owner, opp, { x: sx, y: sy }, ch.speed);
              state.seq += 1;
              pushProj(state, {
                id: state.seq + '_tkd', owner: owner.side, elem: 'telekinesis', pattern: 'B1', weaponType: 'rock',
                pal: ELEMENT_PALETTES.telekinesis, color: ch.color, sec: ch.sec,
                x: sx, y: sy, vx: Math.cos(aim) * ch.speed, vy: Math.sin(aim) * ch.speed, angle: aim, speed: ch.speed,
                radius: nextR.r, r: nextR.r, power: 2.2, homing: 1.5, life: 2.2, maxLife: 2.2,
                dmg: ch.dmgEach, hasHit: false, tier: ch.tier, onHitEffect: 'tk_debris'
              });
              emit(engine, 'sorcRing', { x: sx, y: sy, r0: 4, r1: 28, color: ch.color, sec: ch.sec, lw: 2.4, life: 0.18 });
            } else {
              channels.splice(i, 1);
            }
          }
        }
      } else if (ch.kind === 'TK_SLAB') {
        const u = 1 - clamp(ch.timer / Math.max(0.01, ch.maxTimer), 0, 1);
        ch.y = lerp(floorY - 12, ch.targetY, 1 - Math.pow(1 - u, 3));
        if (ch.timer <= 0) {
          const aim = leadAngle(owner, opp, { x: ch.x, y: ch.y }, ch.speed);
          state.seq += 1;
          pushProj(state, {
            id: state.seq + '_tks', owner: owner.side, elem: 'telekinesis', pattern: 'B1', weaponType: 'rock',
            pal: ELEMENT_PALETTES.telekinesis, color: ch.color, sec: ch.sec,
            x: ch.x, y: ch.y, vx: Math.cos(aim) * ch.speed, vy: Math.sin(aim) * ch.speed, angle: aim, speed: ch.speed,
            radius: 26, r: 26, power: 4.5, gravity: 220, life: 2.5, maxLife: 2.5,
            dmg: ch.dmg, hasHit: false, tier: ch.tier, bigBoom: true, onHitEffect: 'tk_slab'
          });
          emit(engine, 'sorcRing', { x: ch.x, y: ch.y, r0: 10, r1: 68, color: ch.color, sec: ch.sec, lw: 4, life: 0.25 });
          channels.splice(i, 1);
        }
      } else if (ch.kind === 'TK_LIFT') {
        const v = ch.victim;
        if (!v || v.dead) { channels.splice(i, 1); continue; }
        v.tkHeld = true;
        v.tkHeldTtl = 0.8;
        v.state = 'held';
        v.vx = 0; v.vy = 0;
        ch.t += dt;
        const liftDur = 0.26;
        const holdDur = 0.42;
        const slamDur = 0.14;
        if (ch.t < liftDur) {
          const u = ch.t / liftDur;
          v.x = lerp(ch.sx, ch.tx, u);
          v.y = lerp(ch.sy, ch.peakY, 1 - Math.pow(1 - u, 3));
          v.grounded = false;
        } else if (ch.t < liftDur + holdDur) {
          v.x = ch.tx + Math.sin(state.time * 28) * 4;
          v.y = ch.peakY + Math.sin(state.time * 16) * 5;
          v.grounded = false;
        } else {
          const u = clamp((ch.t - liftDur - holdDur) / slamDur, 0, 1);
          v.x = lerp(ch.tx, ch.slamX, u);
          v.y = lerp(ch.peakY, floorY, u * u);
          if (!ch.slammed && u >= 0.95) {
            ch.slammed = true;
            releaseHeld(v, true);
            v.y = floorY;
            v.grounded = true;
            emit(engine, 'sorcExplosion', { x: v.x, y: floorY - 8, r: 170, color: ch.color, sec: ch.sec, elem: 'telekinesis', shake: 14, shakeY: 280, flash: 0.18, impact: true, isBig: true });
            emit(engine, 'sorcCrater', { x: v.x, y: floorY, r: 104, glowColor: ch.color, debris: 12, dust: 1.5 });
            if (engine && !engine.finished) {
              engine.applyDamage(owner, v, ch.dmg, {
                tier: ch.tier, isHeavy: true, isMelee: false, elem: 'telekinesis',
                kbBase: 320, guardMulOverride: GUARD_BEAM_MUL, unparryable: true, noDodge: true, fromX: owner.x
              });
            }
            channels.splice(i, 1);
          }
        }
      }
    }

    // 4. Step 3-phase zones
    const zones = state.zones || [];
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      z.timer -= dt;
      const target = z.ownerSide === 'p1' ? p2 : p1;

      if (z.kind === 'B2') {
        if (z.timer <= 0) { zones.splice(i, 1); continue; }
        z.tickTimer -= dt;
        if (z.tickTimer <= 0) {
          z.tickTimer = z.tickInterval;
          if (rng() < 0.85) {
            const pa = z.angle + (rng() - 0.5) * z.halfAngle * 1.4;
            const pr = 36 + rng() * (z.range - 48);
            emit(engine, 'sorcBurst', {
              x: z.x + Math.cos(pa) * pr, y: z.y + Math.sin(pa) * pr,
              color: z.color, sec: z.sec, count: z.elem === 'fire' ? 4 : 3,
              angle: z.angle, spread: z.halfAngle * 1.3, spdMin: 80, spdMax: 260,
              ay: z.elem === 'fire' ? -110 : (z.elem === 'water' ? 320 : 0), elem: z.elem
            });
          }
          if (engine && !engine.finished && target && !target.dead) {
            const tc = centerOf(target);
            const dx = tc.x - z.x;
            const dy = tc.y - z.y;
            if (Math.hypot(dx, dy) <= z.range + radiusOf(target) && Math.abs(normAngle(Math.atan2(dy, dx) - z.angle)) <= z.halfAngle + 0.16) {
              const res = engine.applyDamage(z.owner, target, z.dmgPerTick * elemDmgMul(z.elem), {
                tier: 'sig', isHeavy: false, isMelee: false, elem: z.elem,
                kbBase: (z.elem === 'wave' || z.elem === 'water') ? 210 : 110,
                guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: z.x
              });
              if (res && res.hit) applyElemHitEffect(z.owner, target, z.elem);
            }
          }
        }
        continue;
      }

      if (z.pull && target && !target.dead && z.phase !== 'residue') {
        const dx = z.x - target.x;
        const d = Math.abs(dx);
        if (d > 14 && d < 240) target.vx += Math.sign(dx) * (1 - d / 240) * z.pull * dt;
      }

      if (z.phase === 'telegraph') {
        if (z.timer <= 0) {
          if (z.kind === 'TK_LIFT_TELE') {
            const v = z.victim;
            if (v && !v.dead && Math.abs(v.x - z.x) <= z.r + radiusOf(v) + 18 && canApplyCC(v) && z.owner && !z.owner.dead) {
              const dir = v.x >= z.owner.x ? 1 : -1;
              v.state = 'held'; v.tkHeld = true; v.tkHeldTtl = 1.5;
              v.attack = null; v.pendingCast = null; v.grounded = false;
              state.channels.push({
                kind: 'TK_LIFT', ownerSide: z.ownerSide, owner: z.owner, victim: v,
                color: z.color, sec: z.sec, tier: z.tier, dir,
                sx: v.x, sy: v.y,
                tx: clamp(z.owner.x + dir * 130, 80, worldW - 80),
                peakY: Math.max(180, floorY - 270),
                slamX: clamp(z.owner.x + dir * 210, 80, worldW - 80),
                dmg: z.dmg, t: 0, slammed: false, timer: 1.4
              });
            }
            zones.splice(i, 1);
            continue;
          }
          z.phase = 'active';
          z.timer = z.activeDur;
          z.maxTimer = z.activeDur;
          if (z.kind === 'G1') {
            emit(engine, 'sorcExplosion', { x: z.x, y: floorY - 14, r: 92, color: z.color, sec: z.sec, elem: z.elem, shake: 5 });
            emit(engine, 'sorcDust', { x: z.x, y: floorY, scale: 1.15 });
          } else if (z.kind === 'G2') {
            emit(engine, 'sorcExplosion', { x: z.x, y: floorY - 10, r: 66, color: z.color, sec: z.sec, elem: z.elem });
          } else if ((z.kind === 'L1' || z.kind === 'L2') && (z.isBolt || z.isSkyBeam)) {
            triggerSkyImpact(z, target, engine);
          }
        }
      } else if (z.phase === 'active') {
        if (z.kind === 'G1') {
          if (!z.hitDone && engine && !engine.finished && target && !target.dead) {
            const tc = centerOf(target);
            if (Math.abs(tc.x - z.x) <= z.r + radiusOf(target) * 0.8 && tc.y >= floorY - z.h - radiusOf(target)) {
              z.hitDone = true;
              const res = engine.applyDamage(z.owner, target, z.dmg * elemDmgMul(z.elem), {
                tier: 'sig', isHeavy: false, isMelee: false, elem: z.elem,
                kbBase: 220, guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: z.x
              });
              if (res && res.hit) applyElemHitEffect(z.owner, target, z.elem);
            }
          }
        } else if (z.kind === 'G2') {
          z.x += z.dir * z.speed * dt;
          z.trailTimer -= dt;
          if (z.trailTimer <= 0) {
            z.trailTimer = 0.05;
            emit(engine, 'sorcBurst', {
              x: z.x, y: floorY - 14, color: z.color, sec: z.sec, count: 3,
              angle: -Math.PI * 0.5, spread: 1.4, spdMin: 55, spdMax: 210,
              ay: z.elem === 'fire' ? -120 : (z.elem === 'water' ? 360 : 0), elem: z.elem
            });
          }
          if (!z.hitDone && engine && !engine.finished && target && !target.dead) {
            const tc = centerOf(target);
            const alt = floorY - (target.y || floorY) + hoverOf(target);
            if (Math.abs(tc.x - z.x) <= z.r + radiusOf(target) * 0.78 && alt <= z.h + 18) {
              z.hitDone = true;
              const res = engine.applyDamage(z.owner, target, z.dmg * elemDmgMul(z.elem), {
                tier: 'sig', isHeavy: false, isMelee: false, elem: z.elem,
                kbBase: elemKbBase(z.elem, false) || 360,
                guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: z.x
              });
              if (res && res.hit) applyElemHitEffect(z.owner, target, z.elem);
            }
          }
          if (z.x < 16 || z.x > worldW - 16) z.timer = 0;
        } else if ((z.kind === 'L1' || z.kind === 'L2') && !z.isBolt && !z.isSkyBeam) {
          const u = 1 - clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);
          z.objY = z.startY + (floorY - z.objR * 0.5 - z.startY) * (u * u);
          if (!z.impactDone && target && !target.dead) {
            const tc = centerOf(target);
            if (Math.hypot(tc.x - z.x, tc.y - z.objY) <= z.objR + radiusOf(target) + 12) {
              z.impactY = z.objY;
              triggerSkyImpact(z, target, engine);
            }
          }
          if (!z.impactDone && u >= 0.94) triggerSkyImpact(z, target, engine);
        }

        if (z.timer <= 0) {
          if ((z.kind === 'L1' || z.kind === 'L2') && !z.impactDone) triggerSkyImpact(z, target, engine);
          if (z.residueDur > 0) {
            z.phase = 'residue';
            z.timer = z.residueDur;
            z.maxTimer = z.residueDur;
          } else {
            zones.splice(i, 1);
          }
        }
      } else if (z.phase === 'residue') {
        if (z.timer <= 0) zones.splice(i, 1);
      }
    }

    // 5. Step projectiles (+ trail + clash)
    const list = state.projectiles;
    for (let i = list.length - 1; i >= 0; i--) {
      const pr = list[i];
      if (!pr) continue;
      if (pr.delay && pr.delay > 0) {
        pr.delay -= dt;
        continue;
      }
      pr.life -= dt;
      if (pr.life <= 0) { list.splice(i, 1); continue; }
      if (pr.pierceCd > 0) pr.pierceCd -= dt;

      const attacker = pr.owner === 'p1' ? p1 : p2;
      const target = pr.owner === 'p1' ? p2 : p1;
      const tc = target ? centerOf(target) : null;

      if (pr.gravity > 0) {
        pr.vy += pr.gravity * dt;
        pr.angle = Math.atan2(pr.vy, pr.vx);
      }
      if (pr.homing > 0 && target && !target.dead && tc) {
        const desired = Math.atan2(tc.y - pr.y, tc.x - pr.x);
        const spd = pr.speed || Math.hypot(pr.vx, pr.vy) || 600;
        pr.angle = lerpAngle(pr.angle !== undefined ? pr.angle : desired, desired, dt * pr.homing);
        pr.vx = Math.cos(pr.angle) * spd;
        pr.vy = Math.sin(pr.angle) * spd;
      }
      if (pr.pull > 0 && target && !target.dead && tc) {
        const dx = pr.x - tc.x;
        const d = Math.abs(dx);
        if (d > 14 && d < 220) target.vx += Math.sign(dx) * (1 - d / 220) * pr.pull * dt;
      }

      if (pr.pattern === 'G1' && pr.pillarH) {
        pr.y = Math.max(floorY - pr.pillarH, pr.y + pr.vy * dt * 0.25);
      } else {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.trail) {
          pr.trail.push({ x: pr.x, y: pr.y });
          if (pr.trail.length > (pr.tier === 'ult' ? 9 : 6)) pr.trail.shift();
        }
      }

      if (pr.x < -120 || pr.x > worldW + 120) {
        list.splice(i, 1);
        continue;
      }
      if (pr.pattern !== 'G1' && pr.y >= floorY) {
        emit(engine, 'sorcElementHit', { x: pr.x, y: floorY - 2, elem: pr.elem, scale: pr.bigBoom ? 1.5 : 0.8, angle: -Math.PI * 0.5 });
        if (pr.bigBoom || pr.onHitEffect === 'tk_slab') {
          const er = 140;
          emit(engine, 'sorcExplosion', { x: pr.x, y: floorY - 6, r: er, color: pr.color || pr.pal.mid, sec: pr.sec || pr.pal.sec, elem: pr.elem, shake: 10, isBig: true });
          emit(engine, 'sorcCrater', { x: pr.x, y: floorY, r: 86, glowColor: pr.color || pr.pal.mid, debris: 10, dust: 1.2 });
          if (pr.onHitEffect === 'tk_slab' && engine && !engine.finished && target && !target.dead && tc) {
            if (Math.hypot(tc.x - pr.x, tc.y - floorY) <= er + radiusOf(target)) {
              engine.applyDamage(attacker, target, pr.dmg * 0.75, {
                tier: pr.tier || 'sig', isHeavy: true, isMelee: false, elem: 'telekinesis',
                kbBase: 440, guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: pr.x
              });
            }
          }
        }
        list.splice(i, 1);
        continue;
      }

      // Hit target
      if ((!pr.hasHit || (pr.pierce && pr.pierceCd <= 0)) && engine && !engine.finished && target && !target.dead && tc) {
        const tr = radiusOf(target);
        const rad = pr.radius || pr.r || 12;
        const hit = (pr.pattern === 'G1' && pr.pillarH)
          ? (Math.abs(tc.x - pr.x) <= rad + tr && tc.y >= floorY - pr.pillarH - tr)
          : (Math.hypot(tc.x - pr.x, tc.y - pr.y) <= rad + tr);
        if (hit) {
          const hasShield = (target.weapon === 'shield' && !target.weaponThrown) ||
            (Array.isArray(target.attributes) && target.attributes.indexOf('shield') !== -1);
          const fromFront = (pr.x - tc.x) * (target.facing || 1) >= -12;
          if (target.guarding && fromFront && hasShield && pr.tier === 'basic' && pr.pattern !== 'G1') {
            const inc = Math.atan2(pr.y - tc.y, pr.x - tc.x);
            const nSpd = Math.max(420, (pr.speed || Math.hypot(pr.vx, pr.vy) || 600) * 1.18);
            pr.owner = target.side;
            pr.ownerTier = target.tier;
            pr.angle = inc;
            pr.vx = Math.cos(inc) * nSpd;
            pr.vy = Math.sin(inc) * nSpd;
            pr.life = Math.max(pr.life, 1.6);
            pr.hasHit = false;
            emit(engine, 'reflect', { side: target.side, x: tc.x, y: tc.y - 42 });
            continue;
          }
          pr.hasHit = true;
          if (pr.pierce) pr.pierceCd = 0.28;
          const isHeavy = pr.tier === 'ult' || pr.pattern === 'L1' || Boolean(pr.bigBoom);
          const prRes = engine.applyDamage(attacker, target, pr.dmg * elemDmgMul(pr.elem), {
            tier: pr.tier || 'sig', isHeavy, isMelee: false, elem: pr.elem,
            kbBase: pr.kbBase || elemKbBase(pr.elem, isHeavy),
            breakFlight: pr.breakFlight || (pr.tier === 'ult' ? 1.2 : 0),
            guardMulOverride: GUARD_BEAM_MUL, unparryable: true, fromX: pr.x
          });
          if (prRes && prRes.hit) applyElemHitEffect(attacker, target, pr.elem);
          if (pr.bigBoom || rad >= 16) {
            emit(engine, 'sorcExplosion', { x: pr.x, y: pr.y, r: pr.bigBoom ? 150 : 80, color: pr.color || pr.pal.mid, sec: pr.sec || pr.pal.sec, elem: pr.elem, shake: pr.bigBoom ? 11 : 4 });
          }
          if (!pr.pierce && pr.pattern !== 'G1') {
            list.splice(i, 1);
            continue;
          }
        }
      }

      // Projectile vs Projectile clash
      for (let j = i - 1; j >= 0; j--) {
        const q = list[j];
        if (!q || q.owner === pr.owner || q.delay > 0) continue;
        const rSum = (pr.radius || pr.r || 10) + (q.radius || q.r || 10);
        if (Math.hypot(pr.x - q.x, pr.y - q.y) <= rSum) {
          emit(engine, 'clash', { x: (pr.x + q.x) * 0.5, y: (pr.y + q.y) * 0.5, c1: pr.color || pr.pal.mid, c2: q.color || q.pal.mid });
          const pp = pr.power || 1;
          const qp = q.power || 1;
          if (pp > qp * 1.35) {
            pr.power = pp - qp * 0.6;
            list.splice(j, 1); i--;
          } else if (qp > pp * 1.35) {
            q.power = qp - pp * 0.6;
            list.splice(i, 1); break;
          } else {
            list.splice(i, 1);
            list.splice(j, 1); i--;
            break;
          }
        }
      }
    }

    // 6. Step standalone beams
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const b = state.beams[i];
      b.life -= dt;
      if (b.life <= 0) { state.beams.splice(i, 1); continue; }
      const attacker = b.owner === 'p1' ? p1 : p2;
      if (attacker && !attacker.dead && attacker.state === 'cast') {
        const oPt = resolveOrigin(attacker, resolveUltOriginType(attacker));
        b.x = oPt.x; b.y = oPt.y;
      }
      b.length = Math.min(b.maxLength, b.length + 2800 * dt);
      if (!b.hitDone && b.length > 80 && engine && !engine.finished) {
        const target = b.owner === 'p1' ? p2 : p1;
        const tc = centerOf(target);
        const tr = radiusOf(target);
        const ex = b.x + Math.cos(b.angle) * b.length;
        const ey = b.y + Math.sin(b.angle) * b.length;
        if (distPointToSeg(tc.x, tc.y, b.x, b.y, ex, ey) <= b.width * 0.65 + tr) {
          b.hitDone = true;
          const bRes = engine.applyDamage(attacker, target, b.dmg * elemDmgMul(b.elem), {
            tier: 'ult', isHeavy: true, isMelee: false, elem: b.elem,
            kbBase: elemKbBase(b.elem, true), breakFlight: 1.35, guardMulOverride: GUARD_BEAM_MUL,
            unparryable: true, noDodge: true, fromX: b.x
          });
          if (bRes && bRes.hit) applyElemHitEffect(attacker, target, b.elem);
          emit(engine, 'impactFrame', { dur: 0.052, dark: false });
        }
      }
    }
  }

  AHO.SorceryV2 = {
    SIG_COST,
    ULT_COST,
    SIG_CD,
    ULT_CD,
    GUARD_BEAM_MUL,
    BEAM_STRUGGLE_DUR,
    SIG_EN_GAIN,
    ULT_EN_GAIN,
    ELEMENT_PALETTES,
    BEAM_ELEMENTS,
    TELEGRAPH_DUR,
    COUNT_RANGE,
    RUNE_SIDES,
    SPELL_NAMES,
    getElementPalette,
    getSpellName,
    createState,
    clearState,
    mashBeamStruggle,
    cancelByOwner,
    pickElement,
    chooseSigPattern,
    revalidatePattern,
    calcSorceryDamage,
    hasGadget,
    isPhysicalLv1,
    isTechEffectiveLv,
    spawnPhysicalQuake,
    spawnBasicRanged,
    spawnRockThrow,
    spawnSig,
    spawnUlt,
    spawnUltBeam,
    step
  };
})(window);
