/* ==========================================================================
   AETHER HERO V12.3 — JS/WEAPONS.JS
   Sistem Skill Senjata (V12.3 — 36 Variasi + Lepas/Curi + Efek Warna Elemen):
   - 6 keluarga aktif: Palu, Tameng, Pedang, Belati & Cakar, Galah, Lempar
     = 36 variasi gerakan (6 per keluarga: 2 Pemula, 2 Ahli, 2 Master)
   - Jurus Master: murni cooldown 10 dtk (tanpa biaya EN), ancang-ancang terbaca,
     total damage 2-3x serangan dasar, efek dramatis (dim, shake, retakan)
   - Bonus damage senjata per level: Lv1 +0%, Lv2 +5%, Lv3 +10% (level juga membuka variasi gerakan)
   - Semua klip baru didaftarkan langsung ke AH.Poses.CLIP_V2 agar bisa
     dibuka & diedit di pose-studio.html
   ========================================================================== */

(function () {
  'use strict';
  const AH = (window.AH = window.AH || {});

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function kf(t, ease, o) {
    return Object.assign({ t, ease: ease || 'smooth' }, o);
  }

  function centerOf(f) {
    if (!f) return { x: 0, y: 0 };
    if (f.skel && f.skel.chest && f.skel.hip) {
      return {
        x: (f.skel.chest.x + f.skel.hip.x) * 0.5,
        y: (f.skel.chest.y + f.skel.hip.y) * 0.5
      };
    }
    return { x: f.x || 0, y: (f.y || 0) - 42 * (f.scale || 1) };
  }

  function radiusOf(f) {
    const s = (f && f.scale) || 1;
    const th = (f && f.thick) || 1;
    return 30 * s * (0.85 + th * 0.15);
  }

  function handOrigin(f) {
    if (AH.Poses && f.skel) {
      return AH.Poses.getBeamOrigin(f.skel, 'hand', false);
    }
    return centerOf(f);
  }


  function isCombatWeapon(wid) {
    return Boolean(wid && wid !== 'none' && wid !== 'web');
  }

  function canDropWeapon(wid) {
    return isCombatWeapon(wid) && wid !== 'claws';
  }

  function canStealWeapon(wid, ownerSide, pickerSide) {
    if (ownerSide === pickerSide) return true;
    // Mjolnir (hammer) bisa jatuh, tapi tidak bisa dicuri siapa pun (termasuk Serba Bisa)
    if (wid === 'hammer') return false;
    return isCombatWeapon(wid);
  }

  // V12.3: Warna efek senjata (kosmetik murni, tanpa bonus damage/status)
  // Putih jika Sihir I; mengikuti elemen pertama pemegang jika Sihir II-V
  function getTrailColor(f) {
    if (!f || (f.sorcery || 1) <= 1) {
      return { color: '#f8fafc', sec: '#ffffff' };
    }
    const eid = f.primaryElem || (f.elements && f.elements[0]) || 'energy';
    const el = AH.Roster && AH.Roster.getElement ? AH.Roster.getElement(eid) : null;
    if (el && el.color) {
      return { color: el.color, sec: el.sec || '#ffffff' };
    }
    return { color: '#f8fafc', sec: '#ffffff' };
  }

  function getWeaponCfg() {
    const c = AH.Roster && AH.Roster.WEAPON_CFG;
    return {
      dropBaseChance: (c && c.dropBaseChance) || 0.25,
      dropLvMult: (c && c.dropLvMult) || { 1: 1.0, 2: 0.6, 3: 0.3 },
      groundReturnSec: (c && c.groundReturnSec) || 6.0,
      stolenReturnSec: (c && c.stolenReturnSec) || 8.0,
      dropImmuneSec: (c && c.dropImmuneSec) || 8.0
    };
  }

  // ==================== 32 KLIP SENJATA CLIP_V2 ====================
  // (+ 4 klip bawaan di poses.js: hammer_swing, hammer_slam, slash_mid, thrust)
  const WEAPON_CLIPS_2A = {
    // --- PALU (hammer): Ahli (2) + Master (2) ---
    hammer_throw: {
      id: 'hammer_throw', name: 'Lempar Kembali', cat: 'heavy', fam: 'hammer', wlv: 2,
      kind: 'throw', weight: 'heavy', hitLevel: 'mid', isThrowMove: true,
      dur: 0.48, cd: 0.44, dmg: 1.15, kbX: 300, kbY: -120,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, uArmF: 24, lArmF: 60, uArmB: -28, lArmB: 8, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34, wRot: 56 }),
        kf(0.30, 'snap',   { hipY: 29, torso: -28, spineCurve: 7, head: 10, scaleX: 0.72, shiftX: -8, uArmF: -136, lArmF: -158, uArmB: 66, lArmB: 108, uLegF: 36, lLegF: -12, uLegB: -42, lLegB: -52, wRot: -52 }),
        kf(0.46, 'hold',   { hipY: 28, torso: 42, spineCurve: -8, head: -18, scaleX: 1.0, shiftX: 12, uArmF: 94, lArmF: 94, uArmB: -76, lArmB: -104, uLegF: 58, lLegF: -8, uLegB: -50, lLegB: -62, wRot: 12, vx: 140, wpnFx: 'throw_hammer', smear: { mid: 0, spread: 1.1, r: 0.95, thick: 22 } }),
        kf(0.68, 'out',    { hipY: 30, torso: 30, spineCurve: -5, head: -12, shiftX: 6, uArmF: 72, lArmF: 76, uArmB: -52, lArmB: -72, uLegF: 44, lLegF: -10, uLegB: -38, lLegB: -48, wRot: 28 }),
        kf(0.88, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 30, lArmF: 72, uArmB: -24, lArmB: 16, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 48 })
      ]
    },
    hammer_spin: {
      id: 'hammer_spin', name: 'Sapuan Putar', cat: 'heavy', fam: 'hammer', wlv: 2,
      kind: 'heavy', weight: 'heavy', hitLevel: 'low', sweep: true, reachBonus: 26,
      dur: 0.58, cd: 0.44, dmg: 1.32, kbX: 390, kbY: -220,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 20, lArmF: 58, uArmB: -32, lArmB: -4, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34, wRot: 58 }),
        kf(0.20, 'in',     { hipY: 22, torso: 34, spineCurve: -8, head: -12, scaleX: 0.44, shiftX: -6, uArmF: -88, lArmF: -112, uArmB: 48, lArmB: 82, uLegF: 52, lLegF: -26, uLegB: -38, lLegB: -64, wRot: -48 }),
        kf(0.34, 'snap',   { hipY: 21, torso: 28, spineCurve: -6, head: -6, scaleX: -0.92, shiftX: 2, uArmF: 84, lArmF: 88, uArmB: -72, lArmB: -98, uLegF: 58, lLegF: -22, uLegB: -44, lLegB: -68, wRot: 12, vx: 320 }),
        kf(0.46, 'hold',   { hipY: 22, torso: 44, spineCurve: -9, head: -14, scaleX: 1.0, shiftX: 14, uArmF: 72, lArmF: 74, uArmB: -82, lArmB: -112, uLegF: 64, lLegF: -18, uLegB: -48, lLegB: -66, wRot: 32, vx: 220, hit: true, smear: { mid: 0.25, spread: 1.85, r: 1.15, thick: 30 } }),
        kf(0.66, 'out',    { hipY: 25, torso: 32, spineCurve: -6, head: -10, scaleX: 0.78, shiftX: 8, uArmF: 18, lArmF: 10, uArmB: -56, lArmB: -76, uLegF: 48, lLegF: -16, uLegB: -38, lLegB: -52, wRot: 56, hitEnd: true }),
        kf(0.86, 'smooth', { hipY: 31, torso: 18, spineCurve: -3, head: -8, scaleX: 1.0, uArmF: 20, lArmF: 50, uArmB: -34, lArmB: -8, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 58 })
      ]
    },
    hammer_quake: {
      id: 'hammer_quake', name: 'Gempa Bumi', cat: 'heavy', fam: 'hammer', wlv: 3, isMaster: true,
      kind: 'heavy', weight: 'heavy', hitLevel: 'high', air: true, tumble: true,
      dur: 0.92, cd: 0.62, dmg: 2.60, kbX: 720, kbY: -460,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 22, lArmF: 58, uArmB: -28, lArmB: 6, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34, wRot: 56 }),
        kf(0.16, 'out',    { hipY: 19, torso: 44, spineCurve: -10, head: -14, shiftX: -6, uArmF: -42, lArmF: 12, uArmB: -32, lArmB: 18, uLegF: 68, lLegF: -36, uLegB: -48, lLegB: -82, wRot: 18, wpnFx: 'master_windup' }),
        kf(0.36, 'out',    { hipY: 42, torso: -34, spineCurve: 11, head: -18, bodyRot: -12, uArmF: -162, lArmF: -176, uArmB: -152, lArmB: -168, uLegF: 44, lLegF: -24, uLegB: -32, lLegB: -64, wRot: -64, vx: 210, vy: -420 }),
        kf(0.48, 'snap',   { hipY: 42, torso: -38, spineCurve: 12, head: -20, bodyRot: -14, uArmF: -168, lArmF: -180, uArmB: -158, lArmB: -174, uLegF: 40, lLegF: -22, uLegB: -30, lLegB: -60, wRot: -68 }),
        kf(0.57, 'hold',   { hipY: 20, torso: 64, spineCurve: -13, head: -8, bodyRot: 8, shiftX: 14, uArmF: 32, lArmF: 36, uArmB: 24, lArmB: 28, uLegF: 68, lLegF: -22, uLegB: -54, lLegB: -76, wRot: 54, vx: 120, vy: 560, wpnFx: 'hammer_quake', smear: { mid: -0.7, spread: 1.9, r: 1.35, thick: 42 } }),
        kf(0.78, 'out',    { hipY: 22, torso: 52, spineCurve: -10, head: -10, bodyRot: 4, shiftX: 8, uArmF: 20, lArmF: 14, uArmB: 14, lArmB: 10, uLegF: 58, lLegF: -22, uLegB: -48, lLegB: -66, wRot: 58 }),
        kf(0.92, 'smooth', { hipY: 30, torso: 24, spineCurve: -4, head: -8, bodyRot: 0, uArmF: 22, lArmF: 48, uArmB: -18, lArmB: 8, uLegF: 36, lLegF: -14, uLegB: -32, lLegB: -42, wRot: 56 })
      ]
    },
    hammer_storm: {
      id: 'hammer_storm', name: 'Pusaran Badai', cat: 'heavy', fam: 'hammer', wlv: 3, isMaster: true,
      kind: 'heavy', weight: 'heavy', hitLevel: 'mid', splitDmg: true, reachBonus: 34, tumble: true,
      dur: 0.90, cd: 0.60, dmg: 2.65, kbX: 620, kbY: -360,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 20, lArmF: 58, uArmB: -32, lArmB: -4, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34, wRot: 58 }),
        kf(0.24, 'snap',   { hipY: 25, torso: -28, spineCurve: 7, head: 12, scaleX: 0.52, shiftX: -8, uArmF: -124, lArmF: -148, uArmB: 64, lArmB: 112, uLegF: 44, lLegF: -16, uLegB: -42, lLegB: -58, wRot: -58, wpnFx: 'master_windup' }),
        kf(0.34, 'linear', { hipY: 27, torso: 30, spineCurve: -6, head: -10, scaleX: -0.95, uArmF: 90, lArmF: 92, uArmB: -88, lArmB: -92, uLegF: 50, lLegF: -14, uLegB: -46, lLegB: -54, wRot: 8, vx: 320, hit: true, kbX: 140, kbY: -60, wpnFx: 'storm_ring', smear: { mid: 0, spread: 2.2, r: 1.25, thick: 34 } }),
        kf(0.42, 'linear', { hipY: 28, torso: 24, spineCurve: -4, head: -6, scaleX: 0.12, uArmF: 88, lArmF: 90, uArmB: -86, lArmB: -90, uLegF: 44, lLegF: -14, uLegB: -40, lLegB: -50, wRot: 10, hitEnd: true }),
        kf(0.50, 'linear', { hipY: 28, torso: 34, spineCurve: -7, head: -12, scaleX: 1.0, uArmF: 92, lArmF: 94, uArmB: -90, lArmB: -94, uLegF: 52, lLegF: -12, uLegB: -46, lLegB: -52, wRot: 6, vx: 300, hit: true, kbX: 150, kbY: -70, wpnFx: 'storm_ring', smear: { mid: 0, spread: 2.3, r: 1.3, thick: 36 } }),
        kf(0.58, 'linear', { hipY: 28, torso: 26, spineCurve: -5, head: -8, scaleX: -0.92, uArmF: 90, lArmF: 92, uArmB: -88, lArmB: -92, uLegF: 46, lLegF: -14, uLegB: -42, lLegB: -52, wRot: 8, hitEnd: true }),
        kf(0.67, 'hold',   { hipY: 26, torso: 44, spineCurve: -9, head: -16, scaleX: 1.0, shiftX: 14, uArmF: 86, lArmF: 90, uArmB: -92, lArmB: -110, uLegF: 62, lLegF: -12, uLegB: -52, lLegB: -64, wRot: 18, vx: 260, hit: true, kbX: 680, kbY: -380, tumble: true, wpnFx: 'storm_finish', smear: { mid: -0.1, spread: 2.4, r: 1.4, thick: 40 } }),
        kf(0.84, 'out',    { hipY: 30, torso: 26, spineCurve: -4, head: -10, scaleX: 1.0, shiftX: 5, uArmF: 24, lArmF: 36, uArmB: -46, lArmB: -28, uLegF: 40, lLegF: -12, uLegB: -34, lLegB: -44, wRot: 52, hitEnd: true })
      ]
    },

    // --- TAMENG (shield): Pemula (2) + Ahli (2) + Master (2) ---
    shield_push: {
      id: 'shield_push', name: 'Dorong Tameng', cat: 'shield', fam: 'shield', wlv: 1,
      kind: 'cross', weight: 'light', hitLevel: 'mid', reachBonus: 12,
      dur: 0.42, cd: 0.32, dmg: 0.88, kbX: 340, kbY: -90,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -8, uArmF: 42, lArmF: 128, uArmB: -18, lArmB: 96, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36 }),
        kf(0.24, 'snap',   { hipY: 26, torso: 24, spineCurve: -5, head: -10, shiftX: -6, uArmF: 28, lArmF: 138, uArmB: 16, lArmB: 124, uLegF: 46, lLegF: -20, uLegB: -38, lLegB: -58, wpnFx: 'guard_on' }),
        kf(0.38, 'hold',   { hipY: 25, torso: 44, spineCurve: -8, head: -18, shiftX: 14, uArmF: 84, lArmF: 122, uArmB: -36, lArmB: 64, uLegF: 62, lLegF: -8, uLegB: -54, lLegB: -64, vx: 330, hit: true, smear: { mid: 0, spread: 0.9, r: 0.85, thick: 24 } }),
        kf(0.58, 'out',    { hipY: 27, torso: 36, spineCurve: -6, head: -14, shiftX: 10, uArmF: 72, lArmF: 120, uArmB: -26, lArmB: 78, uLegF: 52, lLegF: -10, uLegB: -46, lLegB: -54, hitEnd: true, wpnFx: 'guard_off' }),
        kf(0.82, 'smooth', { hipY: 31, torso: 18, spineCurve: -3, head: -8, shiftX: 3, uArmF: 48, lArmF: 126, uArmB: -14, lArmB: 94, uLegF: 34, lLegF: -10, uLegB: -30, lLegB: -38 })
      ]
    },
    shield_edge: {
      id: 'shield_edge', name: 'Pukul Tepi', cat: 'shield', fam: 'shield', wlv: 1,
      kind: 'cross', weight: 'heavy', hitLevel: 'high',
      dur: 0.44, cd: 0.34, dmg: 1.06, kbX: 280, kbY: -140,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 44, lArmF: 126, uArmB: -14, lArmB: 102, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.26, 'snap',   { hipY: 29, torso: -20, spineCurve: 5, head: 8, scaleX: 0.72, shiftX: -7, uArmF: -82, lArmF: -18, uArmB: 54, lArmB: 132, uLegF: 38, lLegF: -14, uLegB: -36, lLegB: -48 }),
        kf(0.40, 'hold',   { hipY: 28, torso: 38, spineCurve: -7, head: -18, scaleX: 1.0, shiftX: 12, uArmF: 96, lArmF: 102, uArmB: -64, lArmB: -42, uLegF: 56, lLegF: -8, uLegB: -48, lLegB: -58, vx: 260, hit: true, smear: { mid: -0.2, spread: 1.25, r: 0.92, thick: 22 } }),
        kf(0.60, 'out',    { hipY: 29, torso: 32, spineCurve: -5, head: -14, scaleX: 1.0, shiftX: 8, uArmF: 74, lArmF: 72, uArmB: -44, lArmB: -12, uLegF: 48, lLegF: -10, uLegB: -40, lLegB: -50, hitEnd: true }),
        kf(0.82, 'smooth', { hipY: 31, torso: 16, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 48, lArmF: 118, uArmB: -18, lArmB: 82, uLegF: 32, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    },
    shield_bounce: {
      id: 'shield_bounce', name: 'Lempar Pantul', cat: 'shield', fam: 'shield', wlv: 2,
      kind: 'throw', weight: 'heavy', hitLevel: 'mid', isThrowMove: true,
      dur: 0.46, cd: 0.42, dmg: 1.15, kbX: 280, kbY: -100,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 42, lArmF: 126, uArmB: -18, lArmB: 98, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.28, 'snap',   { hipY: 29, torso: -24, spineCurve: 6, head: 10, scaleX: 0.68, shiftX: -7, uArmF: -96, lArmF: -108, uArmB: 58, lArmB: 128, uLegF: 38, lLegF: -14, uLegB: -40, lLegB: -50 }),
        kf(0.44, 'hold',   { hipY: 28, torso: 40, spineCurve: -7, head: -18, scaleX: 1.0, shiftX: 12, uArmF: 92, lArmF: 96, uArmB: -68, lArmB: -92, uLegF: 56, lLegF: -8, uLegB: -48, lLegB: -60, vx: 120, wpnFx: 'throw_shield_bounce', smear: { mid: 0, spread: 1.2, r: 0.9, thick: 20 } }),
        kf(0.68, 'out',    { hipY: 30, torso: 28, spineCurve: -4, head: -12, shiftX: 5, uArmF: 68, lArmF: 84, uArmB: -44, lArmB: -56, uLegF: 42, lLegF: -10, uLegB: -36, lLegB: -46 }),
        kf(0.88, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 44, lArmF: 120, uArmB: -16, lArmB: 88, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    },
    shield_counter: {
      id: 'shield_counter', name: 'Tangkis-Balas', cat: 'shield', fam: 'shield', wlv: 2,
      kind: 'heavy', weight: 'heavy', hitLevel: 'mid', reachBonus: 20,
      dur: 0.62, cd: 0.46, dmg: 1.24, kbX: 440, kbY: -210,
      keys: [
        kf(0.00, 'smooth', { hipY: 31, torso: 14, spineCurve: -2, head: -6, uArmF: 38, lArmF: 138, uArmB: 22, lArmB: 130, uLegF: 34, lLegF: -14, uLegB: -30, lLegB: -44, wpnFx: 'guard_on' }),
        kf(0.14, 'hold',   { hipY: 25, torso: 18, spineCurve: -4, head: -6, shiftX: -4, uArmF: 26, lArmF: 148, uArmB: 32, lArmB: 142, uLegF: 52, lLegF: -24, uLegB: -42, lLegB: -64, wpnFx: 'counter_glint' }),
        kf(0.42, 'snap',   { hipY: 25, torso: 18, spineCurve: -4, head: -6, shiftX: -4, uArmF: 26, lArmF: 148, uArmB: 32, lArmB: 142, uLegF: 52, lLegF: -24, uLegB: -42, lLegB: -64 }),
        kf(0.54, 'hold',   { hipY: 29, torso: 46, spineCurve: -8, head: -20, shiftX: 16, uArmF: 98, lArmF: 118, uArmB: -48, lArmB: 36, uLegF: 66, lLegF: -6, uLegB: -56, lLegB: -66, vx: 420, hit: true, wpnFx: 'guard_off', smear: { mid: -0.1, spread: 1.3, r: 1.02, thick: 28 } }),
        kf(0.74, 'out',    { hipY: 30, torso: 32, spineCurve: -5, head: -14, shiftX: 8, uArmF: 74, lArmF: 112, uArmB: -30, lArmB: 62, uLegF: 50, lLegF: -10, uLegB: -42, lLegB: -52, hitEnd: true }),
        kf(0.90, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 44, lArmF: 126, uArmB: -14, lArmB: 94, uLegF: 32, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    },
    shield_ricochet: {
      id: 'shield_ricochet', name: 'Pantulan Maut', cat: 'shield', fam: 'shield', wlv: 3, isMaster: true,
      kind: 'throw', weight: 'heavy', hitLevel: 'mid', isThrowMove: true,
      dur: 0.68, cd: 0.54, dmg: 2.55, kbX: 460, kbY: -220,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 42, lArmF: 126, uArmB: -18, lArmB: 98, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.24, 'out',    { hipY: 26, torso: -30, spineCurve: 8, head: 14, scaleX: 0.56, shiftX: -10, uArmF: -118, lArmF: -136, uArmB: 68, lArmB: 136, uLegF: 48, lLegF: -20, uLegB: -48, lLegB: -64, wpnFx: 'master_windup' }),
        kf(0.40, 'snap',   { hipY: 26, torso: -34, spineCurve: 9, head: 16, scaleX: 0.42, shiftX: -12, uArmF: -126, lArmF: -146, uArmB: 74, lArmB: 142, uLegF: 50, lLegF: -22, uLegB: -50, lLegB: -68 }),
        kf(0.52, 'hold',   { hipY: 29, torso: 46, spineCurve: -9, head: -20, scaleX: 1.0, shiftX: 16, uArmF: 94, lArmF: 94, uArmB: -82, lArmB: -112, uLegF: 64, lLegF: -6, uLegB: -56, lLegB: -68, vx: 220, wpnFx: 'throw_shield_master', smear: { mid: 0, spread: 1.55, r: 1.15, thick: 32 } }),
        kf(0.76, 'out',    { hipY: 30, torso: 30, spineCurve: -5, head: -12, shiftX: 7, uArmF: 72, lArmF: 88, uArmB: -48, lArmB: -64, uLegF: 46, lLegF: -10, uLegB: -38, lLegB: -48 }),
        kf(0.92, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 44, lArmF: 122, uArmB: -16, lArmB: 90, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    },
    shield_fortress: {
      id: 'shield_fortress', name: 'Terjangan Benteng', cat: 'shield', fam: 'shield', wlv: 3, isMaster: true,
      kind: 'heavy', weight: 'heavy', hitLevel: 'mid', splitDmg: true, reachBonus: 28, tumble: true,
      dur: 0.84, cd: 0.58, dmg: 2.55, kbX: 740, kbY: -360,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -8, uArmF: 40, lArmF: 130, uArmB: -16, lArmB: 98, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.24, 'snap',   { hipY: 20, torso: 38, spineCurve: -9, head: -12, shiftX: -8, uArmF: 32, lArmF: 146, uArmB: 38, lArmB: 140, uLegF: 68, lLegF: -34, uLegB: -52, lLegB: -84, wpnFx: 'master_windup' }),
        kf(0.36, 'hold',   { hipY: 22, torso: 56, spineCurve: -11, head: -20, bodyRot: 10, shiftX: 16, uArmF: 82, lArmF: 126, uArmB: 46, lArmB: 128, uLegF: 70, lLegF: -14, uLegB: -62, lLegB: -76, vx: 720, hit: true, kbX: 280, kbY: -60, wpnFx: 'fortress_boom', smear: { mid: 0, spread: 1.05, r: 1.15, thick: 34 } }),
        kf(0.48, 'linear', { hipY: 23, torso: 54, spineCurve: -10, head: -18, bodyRot: 8, shiftX: 16, uArmF: 80, lArmF: 124, uArmB: 42, lArmB: 124, uLegF: 66, lLegF: -14, uLegB: -58, lLegB: -72, vx: 620, hitEnd: true }),
        kf(0.56, 'hold',   { hipY: 24, torso: 58, spineCurve: -11, head: -22, bodyRot: 12, shiftX: 18, uArmF: 94, lArmF: 118, uArmB: -42, lArmB: 48, uLegF: 72, lLegF: -10, uLegB: -64, lLegB: -74, vx: 520, hit: true, kbX: 780, kbY: -380, tumble: true, wpnFx: 'fortress_finish', smear: { mid: -0.1, spread: 1.4, r: 1.25, thick: 40 } }),
        kf(0.76, 'out',    { hipY: 28, torso: 36, spineCurve: -6, head: -14, bodyRot: 0, shiftX: 6, uArmF: 66, lArmF: 116, uArmB: -24, lArmB: 72, uLegF: 48, lLegF: -12, uLegB: -42, lLegB: -52, hitEnd: true, wpnFx: 'guard_off' }),
        kf(0.92, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 44, lArmF: 126, uArmB: -14, lArmB: 94, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    },

    // --- PEDANG (sword, dual_sword, double_blade): Ahli (2) + Master (2) ---
    sword_cross: {
      id: 'sword_cross', name: 'Tebasan Silang', cat: 'blade', fam: 'sword', wlv: 2,
      kind: 'slash', weight: 'light', hitLevel: 'mid', splitDmg: true, reachBonus: 16,
      dur: 0.56, cd: 0.40, dmg: 1.32, kbX: 310, kbY: -130,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 24, lArmF: 68, uArmB: -32, lArmB: 8, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -32, wRot: 58, wRotB: -48 }),
        kf(0.20, 'snap',   { hipY: 27, torso: -20, spineCurve: 5, head: 10, scaleX: 0.72, shiftX: -6, uArmF: -136, lArmF: -162, uArmB: -120, lArmB: -146, uLegF: 38, lLegF: -14, uLegB: -40, lLegB: -50, wRot: -56, wRotB: -50 }),
        kf(0.32, 'hold',   { hipY: 26, torso: 42, spineCurve: -8, head: -18, scaleX: 1.0, shiftX: 12, uArmF: 52, lArmF: 44, uArmB: -82, lArmB: -112, uLegF: 58, lLegF: -10, uLegB: -48, lLegB: -60, wRot: 48, wRotB: -44, vx: 260, hit: true, kbX: 120, kbY: -40, smear: { mid: -0.45, spread: 1.35, r: 1.08, thick: 26 } }),
        kf(0.42, 'snap',   { hipY: 26, torso: -12, spineCurve: 3, head: 6, scaleX: 0.78, shiftX: 4, uArmF: 18, lArmF: -12, uArmB: -132, lArmB: -158, uLegF: 50, lLegF: -12, uLegB: -44, lLegB: -56, wRot: 62, wRotB: -58, hitEnd: true }),
        kf(0.54, 'hold',   { hipY: 25, torso: 44, spineCurve: -8, head: -20, scaleX: 1.0, shiftX: 15, uArmF: 118, lArmF: 132, uArmB: 64, lArmB: 58, uLegF: 64, lLegF: -8, uLegB: -54, lLegB: -64, wRot: -28, wRotB: 42, vx: 240, hit: true, kbX: 320, kbY: -140, smear: { mid: 0.45, spread: 1.4, r: 1.12, thick: 28 } }),
        kf(0.76, 'out',    { hipY: 29, torso: 28, spineCurve: -4, head: -12, scaleX: 1.0, shiftX: 5, uArmF: 42, lArmF: 78, uArmB: 12, lArmB: 28, uLegF: 40, lLegF: -12, uLegB: -34, lLegB: -44, wRot: 48, wRotB: -22, hitEnd: true })
      ]
    },
    sword_rising: {
      id: 'sword_rising', name: 'Tebas Naik', cat: 'blade', fam: 'sword', wlv: 2,
      kind: 'uppercut', weight: 'heavy', hitLevel: 'high', launch: true, reachBonus: 18,
      dur: 0.56, cd: 0.44, dmg: 1.24, kbX: 150, kbY: -690,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 24, lArmF: 68, uArmB: -32, lArmB: 8, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -32, wRot: 58 }),
        kf(0.24, 'snap',   { hipY: 20, torso: 50, spineCurve: -11, head: -18, shiftX: -4, uArmF: 18, lArmF: -18, uArmB: -48, lArmB: -76, uLegF: 64, lLegF: -34, uLegB: -46, lLegB: -78, wRot: 66 }),
        kf(0.38, 'hold',   { hipY: 42, torso: -26, spineCurve: 9, head: -18, bodyRot: -8, shiftX: 10, uArmF: 166, lArmF: 180, uArmB: -56, lArmB: -88, uLegF: 52, lLegF: -24, uLegB: -22, lLegB: -40, wRot: -32, vx: 210, vy: -420, hit: true, smear: { mid: -1.15, spread: 1.35, r: 1.12, thick: 28 } }),
        kf(0.58, 'out',    { hipY: 41, torso: -24, spineCurve: 7, head: -14, bodyRot: -4, shiftX: 8, uArmF: 152, lArmF: 168, uArmB: -42, lArmB: -64, uLegF: 44, lLegF: -22, uLegB: -20, lLegB: -38, wRot: -18, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 33, torso: 6, spineCurve: -1, head: -6, bodyRot: 0, uArmF: 54, lArmF: 96, uArmB: -26, lArmB: 4, uLegF: 32, lLegF: -12, uLegB: -26, lLegB: -36, wRot: 44 })
      ]
    },
    sword_iai: {
      id: 'sword_iai', name: 'Iai Kilat', cat: 'blade', fam: 'sword', wlv: 3, isMaster: true,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', tumble: true,
      dur: 0.78, cd: 0.56, dmg: 2.58, kbX: 520, kbY: -280,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, uArmF: 24, lArmF: 68, uArmB: -32, lArmB: 8, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -32, wRot: 58 }),
        kf(0.18, 'hold',   { hipY: 19, torso: 48, spineCurve: -10, head: -18, shiftX: -8, uArmF: -46, lArmF: 64, uArmB: 42, lArmB: 96, uLegF: 68, lLegF: -34, uLegB: -52, lLegB: -84, wRot: -72, wpnFx: 'master_windup' }),
        kf(0.42, 'snap',   { hipY: 19, torso: 50, spineCurve: -11, head: -20, shiftX: -10, uArmF: -50, lArmF: 62, uArmB: 44, lArmB: 98, uLegF: 70, lLegF: -36, uLegB: -54, lLegB: -86, wRot: -74, wpnFx: 'iai_glint' }),
        kf(0.50, 'hold',   { hipY: 22, torso: 52, spineCurve: -9, head: -16, shiftX: 18, uArmF: -128, lArmF: -156, uArmB: 78, lArmB: 112, uLegF: 68, lLegF: -16, uLegB: -58, lLegB: -74, wRot: 24, wpnFx: 'iai_dash', smear: { mid: 0, spread: 0.55, r: 1.45, thick: 36 } }),
        kf(0.74, 'out',    { hipY: 26, torso: 34, spineCurve: -5, head: -12, shiftX: 8, uArmF: -86, lArmF: -118, uArmB: 44, lArmB: 72, uLegF: 48, lLegF: -14, uLegB: -42, lLegB: -56, wRot: 42 }),
        kf(0.92, 'smooth', { hipY: 32, torso: 18, spineCurve: -2, head: -8, uArmF: 20, lArmF: 62, uArmB: -28, lArmB: 10, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 56 })
      ]
    },
    sword_storm: {
      id: 'sword_storm', name: 'Badai Seribu Tebas', cat: 'blade', fam: 'sword', wlv: 3, isMaster: true,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', splitDmg: true, reachBonus: 28, tumble: true,
      dur: 0.96, cd: 0.62, dmg: 2.80, kbX: 640, kbY: -340,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 24, lArmF: 68, uArmB: -32, lArmB: 8, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -32, wRot: 58, wRotB: -48 }),
        kf(0.22, 'snap',   { hipY: 23, torso: 34, spineCurve: -8, head: -14, scaleX: 0.62, shiftX: -8, uArmF: -138, lArmF: -164, uArmB: -122, lArmB: -148, uLegF: 52, lLegF: -24, uLegB: -46, lLegB: -68, wRot: -58, wRotB: -52, wpnFx: 'master_windup' }),
        kf(0.30, 'snap',   { hipY: 26, torso: 40, spineCurve: -7, head: -16, scaleX: 1.0, shiftX: 12, uArmF: 72, lArmF: 74, uArmB: -82, lArmB: -108, uLegF: 56, lLegF: -10, uLegB: -48, lLegB: -58, wRot: 36, wRotB: 32, vx: 250, hit: true, kbX: 90, kbY: -30, wpnFx: 'flurry_spark', smear: { mid: -0.5, spread: 1.4, r: 1.15, thick: 26 } }),
        kf(0.36, 'linear', { hipY: 26, torso: 20, spineCurve: -4, head: -8, scaleX: -0.82, uArmF: -96, lArmF: -124, uArmB: 78, lArmB: 84, uLegF: 48, lLegF: -12, uLegB: -42, lLegB: -52, wRot: -48, wRotB: 42, hitEnd: true }),
        kf(0.41, 'snap',   { hipY: 27, torso: 42, spineCurve: -8, head: -18, scaleX: 1.0, shiftX: 14, uArmF: 112, lArmF: 124, uArmB: 54, lArmB: 46, uLegF: 58, lLegF: -10, uLegB: -50, lLegB: -60, wRot: -24, wRotB: 46, vx: 240, hit: true, kbX: 90, kbY: -40, wpnFx: 'flurry_spark', smear: { mid: 0.45, spread: 1.45, r: 1.18, thick: 26 } }),
        kf(0.46, 'linear', { hipY: 26, torso: -16, spineCurve: 4, head: 6, scaleX: 0.45, uArmF: -124, lArmF: -148, uArmB: -112, lArmB: -136, uLegF: 46, lLegF: -14, uLegB: -42, lLegB: -54, wRot: -56, wRotB: -52, hitEnd: true }),
        kf(0.51, 'snap',   { hipY: 25, torso: 44, spineCurve: -8, head: -18, scaleX: -0.95, shiftX: 12, uArmF: 46, lArmF: 38, uArmB: -74, lArmB: -98, uLegF: 60, lLegF: -12, uLegB: -50, lLegB: -62, wRot: 52, wRotB: 28, vx: 230, hit: true, kbX: 90, kbY: -40, wpnFx: 'flurry_spark', smear: { mid: 0, spread: 1.65, r: 1.22, thick: 28 } }),
        kf(0.56, 'linear', { hipY: 27, torso: 18, spineCurve: -3, head: -6, scaleX: 0.55, uArmF: -110, lArmF: -138, uArmB: 82, lArmB: 96, uLegF: 50, lLegF: -12, uLegB: -44, lLegB: -54, wRot: -44, wRotB: -22, hitEnd: true }),
        kf(0.61, 'snap',   { hipY: 28, torso: 42, spineCurve: -8, head: -18, scaleX: 1.0, shiftX: 14, uArmF: 94, lArmF: 96, uArmB: -68, lArmB: -92, uLegF: 58, lLegF: -10, uLegB: -48, lLegB: -58, wRot: 18, wRotB: 48, vx: 240, hit: true, kbX: 110, kbY: -60, wpnFx: 'flurry_spark', smear: { mid: -0.3, spread: 1.6, r: 1.24, thick: 28 } }),
        kf(0.67, 'linear', { hipY: 25, torso: -28, spineCurve: 7, head: 12, scaleX: 0.66, shiftX: -4, uArmF: -152, lArmF: -170, uArmB: -138, lArmB: -158, uLegF: 44, lLegF: -14, uLegB: -42, lLegB: -54, wRot: -62, wRotB: -58, hitEnd: true }),
        kf(0.74, 'hold',   { hipY: 24, torso: 56, spineCurve: -11, head: -14, scaleX: 1.0, shiftX: 18, uArmF: 42, lArmF: 44, uArmB: 28, lArmB: 30, uLegF: 68, lLegF: -16, uLegB: -56, lLegB: -68, wRot: 50, wRotB: 44, vx: 280, hit: true, kbX: 680, kbY: -360, tumble: true, wpnFx: 'storm_finish', smear: { mid: -0.55, spread: 2.0, r: 1.38, thick: 38 } }),
        kf(0.90, 'out',    { hipY: 30, torso: 26, spineCurve: -4, head: -10, scaleX: 1.0, shiftX: 4, uArmF: 24, lArmF: 54, uArmB: -24, lArmB: 12, uLegF: 36, lLegF: -12, uLegB: -32, lLegB: -42, wRot: 54, wRotB: -36, hitEnd: true })
      ]
    },

    // --- BELATI & CAKAR (dagger, claws): Pemula (2) + Ahli (2) + Master (2) ---
    dagger_stab: {
      id: 'dagger_stab', name: 'Tikam', cat: 'dagger', fam: 'dagger', wlv: 1,
      kind: 'jab', weight: 'light', hitLevel: 'mid', reachBonus: 8,
      dur: 0.34, cd: 0.24, dmg: 0.84, kbX: 160, kbY: -50,
      keys: [
        kf(0.00, 'smooth', { hipY: 31, torso: 20, spineCurve: -3, head: -10, uArmF: 36, lArmF: 108, uArmB: -22, lArmB: 72, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 28, wRotB: -36 }),
        kf(0.22, 'snap',   { hipY: 26, torso: 14, spineCurve: -2, head: -8, scaleX: 0.82, shiftX: -6, uArmF: -44, lArmF: 84, uArmB: 42, lArmB: 118, uLegF: 44, lLegF: -18, uLegB: -38, lLegB: -56, wRot: 0, wRotB: -24 }),
        kf(0.36, 'hold',   { hipY: 25, torso: 44, spineCurve: -8, head: -20, scaleX: 1.0, shiftX: 14, uArmF: 94, lArmF: 92, uArmB: -58, lArmB: -24, uLegF: 62, lLegF: -8, uLegB: -54, lLegB: -64, wRot: 0, wRotB: -42, vx: 300, hit: true, smear: { mid: 0, spread: 0.45, r: 0.92, thick: 16 } }),
        kf(0.58, 'out',    { hipY: 27, torso: 36, spineCurve: -6, head: -16, shiftX: 9, uArmF: 82, lArmF: 90, uArmB: -42, lArmB: -4, uLegF: 50, lLegF: -10, uLegB: -44, lLegB: -54, wRot: 8, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 31, torso: 20, spineCurve: -3, head: -10, uArmF: 40, lArmF: 104, uArmB: -20, lArmB: 64, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -32 })
      ]
    },
    dagger_rend: {
      id: 'dagger_rend', name: 'Cabik', cat: 'dagger', fam: 'dagger', wlv: 1,
      kind: 'slash', weight: 'light', hitLevel: 'high', reachBonus: 10,
      dur: 0.38, cd: 0.28, dmg: 0.96, kbX: 220, kbY: -120,
      keys: [
        kf(0.00, 'smooth', { hipY: 31, torso: 20, spineCurve: -3, head: -10, scaleX: 1.0, uArmF: 36, lArmF: 106, uArmB: -20, lArmB: 70, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 28, wRotB: -30 }),
        kf(0.24, 'snap',   { hipY: 20, torso: 46, spineCurve: -10, head: -16, scaleX: 0.78, shiftX: -5, uArmF: 26, lArmF: -12, uArmB: 42, lArmB: 6, uLegF: 62, lLegF: -32, uLegB: -46, lLegB: -76, wRot: 52, wRotB: 48 }),
        kf(0.38, 'hold',   { hipY: 30, torso: 10, spineCurve: 2, head: -10, scaleX: 1.0, shiftX: 12, uArmF: 138, lArmF: 156, uArmB: 122, lArmB: 142, uLegF: 52, lLegF: -8, uLegB: -42, lLegB: -48, wRot: -24, wRotB: -20, vx: 260, hit: true, smear: { mid: -0.75, spread: 1.35, r: 0.96, thick: 22 } }),
        kf(0.60, 'out',    { hipY: 30, torso: 16, spineCurve: -1, head: -10, shiftX: 7, uArmF: 112, lArmF: 134, uArmB: 96, lArmB: 118, uLegF: 44, lLegF: -10, uLegB: -36, lLegB: -44, wRot: -8, wRotB: -12, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 31, torso: 20, spineCurve: -3, head: -10, uArmF: 44, lArmF: 108, uArmB: -14, lArmB: 68, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -28 })
      ]
    },
    dagger_lunge: {
      id: 'dagger_lunge', name: 'Terjang', cat: 'dagger', fam: 'dagger', wlv: 2,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', air: true, reachBonus: 24,
      dur: 0.50, cd: 0.38, dmg: 1.24, kbX: 360, kbY: -160,
      keys: [
        kf(0.00, 'smooth', { hipY: 30, torso: 22, spineCurve: -4, head: -10, bodyRot: 0, uArmF: 34, lArmF: 102, uArmB: -22, lArmB: 68, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -32 }),
        kf(0.22, 'snap',   { hipY: 18, torso: 56, spineCurve: -11, head: -22, bodyRot: 10, shiftX: -8, uArmF: -58, lArmF: 44, uArmB: -48, lArmB: 52, uLegF: 72, lLegF: -38, uLegB: -56, lLegB: -88, wRot: 0, wRotB: 0 }),
        kf(0.36, 'hold',   { hipY: 34, torso: 36, spineCurve: -4, head: -22, bodyRot: 38, shiftX: 16, uArmF: 98, lArmF: 96, uArmB: 84, lArmB: 88, uLegF: -48, lLegF: -78, uLegB: -64, lLegB: -92, wRot: 0, wRotB: 0, vx: 560, vy: -190, hit: true, wpnFx: 'lunge_trail', smear: { mid: 0, spread: 0.75, r: 1.12, thick: 24 } }),
        kf(0.58, 'out',    { hipY: 32, torso: 30, spineCurve: -3, head: -16, bodyRot: 22, shiftX: 10, uArmF: 78, lArmF: 84, uArmB: 62, lArmB: 70, uLegF: -12, lLegF: -48, uLegB: -36, lLegB: -64, wRot: 12, wRotB: 8, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 31, torso: 20, spineCurve: -3, head: -10, bodyRot: 0, uArmF: 38, lArmF: 104, uArmB: -18, lArmB: 64, uLegF: 30, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -28 })
      ]
    },
    dagger_spin: {
      id: 'dagger_spin', name: 'Putaran Ganda', cat: 'dagger', fam: 'dagger', wlv: 2,
      kind: 'slash', weight: 'light', hitLevel: 'mid', splitDmg: true, reachBonus: 20,
      dur: 0.54, cd: 0.38, dmg: 1.32, kbX: 300, kbY: -130,
      keys: [
        kf(0.00, 'smooth', { hipY: 30, torso: 20, spineCurve: -3, head: -10, scaleX: 1.0, uArmF: 34, lArmF: 102, uArmB: -22, lArmB: 68, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -32 }),
        kf(0.18, 'in',     { hipY: 23, torso: 28, spineCurve: -6, head: -10, scaleX: 0.42, shiftX: -4, uArmF: -82, lArmF: -96, uArmB: 72, lArmB: 88, uLegF: 52, lLegF: -24, uLegB: -42, lLegB: -64, wRot: -36, wRotB: 28 }),
        kf(0.30, 'hold',   { hipY: 24, torso: 36, spineCurve: -7, head: -14, scaleX: -0.96, shiftX: 10, uArmF: 90, lArmF: 92, uArmB: -88, lArmB: -90, uLegF: 56, lLegF: -18, uLegB: -46, lLegB: -60, wRot: 12, wRotB: -12, vx: 320, hit: true, kbX: 110, kbY: -40, smear: { mid: -0.15, spread: 1.95, r: 1.06, thick: 24 } }),
        kf(0.42, 'linear', { hipY: 25, torso: 26, spineCurve: -5, head: -8, scaleX: 0.14, uArmF: 88, lArmF: 90, uArmB: -86, lArmB: -88, uLegF: 48, lLegF: -18, uLegB: -40, lLegB: -56, wRot: 10, wRotB: -10, hitEnd: true }),
        kf(0.54, 'hold',   { hipY: 24, torso: 40, spineCurve: -8, head: -16, scaleX: 1.0, shiftX: 14, uArmF: 94, lArmF: 96, uArmB: -92, lArmB: -94, uLegF: 60, lLegF: -14, uLegB: -48, lLegB: -62, wRot: 18, wRotB: -18, vx: 260, hit: true, kbX: 320, kbY: -140, smear: { mid: 0.15, spread: 2.05, r: 1.12, thick: 26 } }),
        kf(0.78, 'out',    { hipY: 29, torso: 24, spineCurve: -4, head: -10, scaleX: 1.0, shiftX: 4, uArmF: 44, lArmF: 94, uArmB: -28, lArmB: 48, uLegF: 36, lLegF: -12, uLegB: -30, lLegB: -42, wRot: 24, wRotB: -28, hitEnd: true })
      ]
    },
    dagger_shadow: {
      id: 'dagger_shadow', name: 'Tarian Bayangan', cat: 'dagger', fam: 'dagger', wlv: 3, isMaster: true,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', splitDmg: true, reachBonus: 30, tumble: true,
      dur: 0.94, cd: 0.58, dmg: 2.65, kbX: 580, kbY: -320,
      keys: [
        kf(0.00, 'smooth', { hipY: 30, torso: 22, spineCurve: -4, head: -10, uArmF: 34, lArmF: 102, uArmB: -22, lArmB: 68, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -32 }),
        kf(0.20, 'hold',   { hipY: 18, torso: 52, spineCurve: -11, head: -20, shiftX: -8, uArmF: 44, lArmF: 132, uArmB: -44, lArmB: 42, uLegF: 70, lLegF: -36, uLegB: -54, lLegB: -86, wRot: -32, wRotB: -48, wpnFx: 'master_windup' }),
        kf(0.32, 'snap',   { hipY: 26, torso: 44, spineCurve: -8, head: -18, shiftX: 14, uArmF: 102, lArmF: 112, uArmB: -68, lArmB: -92, uLegF: 62, lLegF: -10, uLegB: -52, lLegB: -62, wRot: 22, wRotB: -36, wpnFx: 'shadow_blink_behind', hit: true, kbX: 90, kbY: -40, smear: { mid: -0.4, spread: 1.5, r: 1.2, thick: 28 } }),
        kf(0.44, 'linear', { hipY: 24, torso: 28, spineCurve: -5, head: -10, scaleX: 0.6, uArmF: -52, lArmF: 62, uArmB: 52, lArmB: 112, uLegF: 52, lLegF: -16, uLegB: -42, lLegB: -58, wRot: -28, wRotB: 28, hitEnd: true }),
        kf(0.54, 'snap',   { hipY: 28, torso: 46, spineCurve: -8, head: -20, scaleX: 1.0, shiftX: 16, uArmF: -64, lArmF: -88, uArmB: 112, lArmB: 128, uLegF: 64, lLegF: -10, uLegB: -54, lLegB: -64, wRot: -34, wRotB: 18, wpnFx: 'shadow_blink_front', hit: true, kbX: 100, kbY: -120, smear: { mid: 0.4, spread: 1.55, r: 1.22, thick: 28 } }),
        kf(0.66, 'linear', { hipY: 36, torso: -18, spineCurve: 5, head: -10, uArmF: -138, lArmF: -162, uArmB: -124, lArmB: -152, uLegF: 44, lLegF: -18, uLegB: -34, lLegB: -52, wRot: -52, wRotB: -52, hitEnd: true }),
        kf(0.75, 'hold',   { hipY: 22, torso: 58, spineCurve: -11, head: -16, shiftX: 18, uArmF: 48, lArmF: 36, uArmB: 34, lArmB: 24, uLegF: 68, lLegF: -18, uLegB: -56, lLegB: -70, wRot: 48, wRotB: 46, vx: 240, hit: true, kbX: 600, kbY: -340, tumble: true, wpnFx: 'storm_finish', smear: { mid: 0, spread: 2.1, r: 1.38, thick: 38 } }),
        kf(0.92, 'out',    { hipY: 31, torso: 22, spineCurve: -3, head: -10, uArmF: 38, lArmF: 102, uArmB: -20, lArmB: 66, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -32, hitEnd: true })
      ]
    },
    dagger_frenzy: {
      id: 'dagger_frenzy', name: 'Amukan Buas', cat: 'dagger', fam: 'dagger', wlv: 3, isMaster: true,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', splitDmg: true, reachBonus: 26, tumble: true,
      dur: 0.94, cd: 0.60, dmg: 2.75, kbX: 620, kbY: -340,
      keys: [
        kf(0.00, 'smooth', { hipY: 30, torso: 22, spineCurve: -4, head: -10, scaleX: 1.0, uArmF: 34, lArmF: 102, uArmB: -22, lArmB: 68, uLegF: 32, lLegF: -12, uLegB: -28, lLegB: -38, wRot: 24, wRotB: -32 }),
        kf(0.20, 'snap',   { hipY: 19, torso: 50, spineCurve: -11, head: -14, scaleX: 0.85, shiftX: -8, uArmF: -84, lArmF: -48, uArmB: -72, lArmB: -36, uLegF: 68, lLegF: -34, uLegB: -52, lLegB: -82, wRot: -42, wRotB: -42, wpnFx: 'master_windup' }),
        kf(0.28, 'snap',   { hipY: 22, torso: 44, spineCurve: -9, head: -16, scaleX: 1.0, shiftX: 12, uArmF: 124, lArmF: 142, uArmB: -56, lArmB: -24, uLegF: 60, lLegF: -18, uLegB: -50, lLegB: -68, wRot: -18, wRotB: -32, vx: 280, hit: true, kbX: 85, kbY: -30, wpnFx: 'flurry_spark', smear: { mid: -0.65, spread: 1.35, r: 1.12, thick: 26 } }),
        kf(0.34, 'linear', { hipY: 22, torso: 36, spineCurve: -7, head: -12, scaleX: 0.78, uArmF: -44, lArmF: -12, uArmB: -76, lArmB: -42, uLegF: 56, lLegF: -18, uLegB: -46, lLegB: -64, hitEnd: true }),
        kf(0.40, 'snap',   { hipY: 23, torso: 46, spineCurve: -9, head: -18, scaleX: 1.0, shiftX: 14, uArmF: -52, lArmF: -18, uArmB: 128, lArmB: 146, uLegF: 62, lLegF: -16, uLegB: -52, lLegB: -66, wRot: -30, wRotB: -16, vx: 260, hit: true, kbX: 85, kbY: -35, wpnFx: 'flurry_spark', smear: { mid: 0.55, spread: 1.4, r: 1.14, thick: 26 } }),
        kf(0.46, 'linear', { hipY: 22, torso: 38, spineCurve: -8, head: -14, scaleX: -0.82, uArmF: 72, lArmF: 44, uArmB: -68, lArmB: -32, uLegF: 58, lLegF: -18, uLegB: -48, lLegB: -66, hitEnd: true }),
        kf(0.52, 'snap',   { hipY: 24, torso: 48, spineCurve: -9, head: -18, scaleX: 1.0, shiftX: 14, uArmF: 96, lArmF: 92, uArmB: 84, lArmB: 78, uLegF: 64, lLegF: -16, uLegB: -52, lLegB: -68, wRot: 14, wRotB: 12, vx: 250, hit: true, kbX: 85, kbY: -40, wpnFx: 'flurry_spark', smear: { mid: 0, spread: 1.65, r: 1.18, thick: 28 } }),
        kf(0.58, 'linear', { hipY: 20, torso: 42, spineCurve: -9, head: -16, uArmF: 22, lArmF: -16, uArmB: 32, lArmB: -12, uLegF: 64, lLegF: -26, uLegB: -50, lLegB: -74, hitEnd: true }),
        kf(0.64, 'snap',   { hipY: 32, torso: 14, spineCurve: 2, head: -12, shiftX: 14, uArmF: 148, lArmF: 164, uArmB: 136, lArmB: 154, uLegF: 56, lLegF: -12, uLegB: -44, lLegB: -54, wRot: -24, wRotB: -22, vx: 240, hit: true, kbX: 100, kbY: -80, wpnFx: 'flurry_spark', smear: { mid: -0.8, spread: 1.6, r: 1.2, thick: 28 } }),
        kf(0.70, 'linear', { hipY: 30, torso: -22, spineCurve: 6, head: -8, uArmF: -146, lArmF: -168, uArmB: -136, lArmB: -162, uLegF: 46, lLegF: -14, uLegB: -38, lLegB: -50, hitEnd: true }),
        kf(0.76, 'hold',   { hipY: 21, torso: 58, spineCurve: -12, head: -16, shiftX: 18, uArmF: 44, lArmF: 32, uArmB: 36, lArmB: 26, uLegF: 70, lLegF: -20, uLegB: -58, lLegB: -72, wRot: 52, wRotB: 50, vx: 280, hit: true, kbX: 660, kbY: -360, tumble: true, wpnFx: 'storm_finish', smear: { mid: 0, spread: 2.0, r: 1.35, thick: 36 } }),
        kf(0.92, 'out',    { hipY: 30, torso: 24, spineCurve: -4, head: -10, uArmF: 38, lArmF: 100, uArmB: -20, lArmB: 64, uLegF: 34, lLegF: -12, uLegB: -30, lLegB: -40, wRot: 24, wRotB: -30, hitEnd: true })
      ]
    },

    // --- GALAH (spear, scythe): Pemula (2) + Ahli (2) + Master (2) ---
    pole_thrust: {
      id: 'pole_thrust', name: 'Tusuk Galah', cat: 'polearm', fam: 'polearm', wlv: 1,
      kind: 'slash', weight: 'light', hitLevel: 'mid', reachBonus: 34,
      dur: 0.44, cd: 0.34, dmg: 0.98, kbX: 290, kbY: -80,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, uArmF: 28, lArmF: 76, uArmB: -24, lArmB: 42, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -34, wRot: 36 }),
        kf(0.28, 'snap',   { hipY: 25, torso: -14, spineCurve: 4, head: 6, scaleX: 0.72, shiftX: -10, uArmF: -64, lArmF: 88, uArmB: 52, lArmB: 112, uLegF: 38, lLegF: -16, uLegB: -46, lLegB: -68, wRot: 0 }),
        kf(0.42, 'hold',   { hipY: 24, torso: 38, spineCurve: -7, head: -18, scaleX: 1.0, shiftX: 18, uArmF: 90, lArmF: 90, uArmB: 42, lArmB: 90, uLegF: 68, lLegF: -4, uLegB: -62, lLegB: -68, wRot: 0, vx: 380, hit: true, smear: { mid: 0, spread: 0.3, r: 1.28, thick: 16 } }),
        kf(0.62, 'out',    { hipY: 26, torso: 30, spineCurve: -5, head: -14, shiftX: 12, uArmF: 76, lArmF: 88, uArmB: 28, lArmB: 82, uLegF: 56, lLegF: -6, uLegB: -50, lLegB: -58, wRot: 6, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 31, torso: 16, spineCurve: -2, head: -8, uArmF: 34, lArmF: 78, uArmB: -18, lArmB: 48, uLegF: 32, lLegF: -10, uLegB: -30, lLegB: -36, wRot: 32 })
      ]
    },
    pole_sweep: {
      id: 'pole_sweep', name: 'Sapu Galah', cat: 'polearm', fam: 'polearm', wlv: 1,
      kind: 'kick', weight: 'light', hitLevel: 'low', sweep: true, reachBonus: 30,
      dur: 0.50, cd: 0.38, dmg: 0.94, kbX: 160, kbY: -180,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 28, lArmF: 74, uArmB: -24, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -34, wRot: 40 }),
        kf(0.24, 'snap',   { hipY: 20, torso: 36, spineCurve: -8, head: -12, scaleX: 0.48, shiftX: -6, uArmF: -86, lArmF: -112, uArmB: 48, lArmB: 92, uLegF: 62, lLegF: -28, uLegB: -46, lLegB: -78, wRot: -44 }),
        kf(0.40, 'hold',   { hipY: 19, torso: 48, spineCurve: -10, head: -14, scaleX: 1.0, shiftX: 14, uArmF: 44, lArmF: 36, uArmB: -54, lArmB: -38, uLegF: 68, lLegF: -22, uLegB: -52, lLegB: -76, wRot: 46, vx: 260, hit: true, smear: { mid: 0.4, spread: 1.55, r: 1.24, thick: 22 } }),
        kf(0.62, 'out',    { hipY: 23, torso: 36, spineCurve: -7, head: -12, shiftX: 8, uArmF: 18, lArmF: 12, uArmB: -42, lArmB: -16, uLegF: 52, lLegF: -18, uLegB: -42, lLegB: -62, wRot: 54, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 31, torso: 16, spineCurve: -2, head: -8, uArmF: 30, lArmF: 70, uArmB: -22, lArmB: 38, uLegF: 32, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 38 })
      ]
    },
    pole_hook: {
      id: 'pole_hook', name: 'Kait Tarik', cat: 'polearm', fam: 'polearm', wlv: 2,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', reachBonus: 48,
      dur: 0.56, cd: 0.42, dmg: 1.18, kbX: -460, kbY: -120,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, uArmF: 28, lArmF: 74, uArmB: -24, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -34, wRot: 40 }),
        kf(0.24, 'snap',   { hipY: 25, torso: 44, spineCurve: -9, head: -18, shiftX: 16, uArmF: 88, lArmF: 90, uArmB: 54, lArmB: 88, uLegF: 68, lLegF: -8, uLegB: -58, lLegB: -68, wRot: 22, vx: 220, wpnFx: 'hook_reach' }),
        kf(0.38, 'hold',   { hipY: 26, torso: -24, spineCurve: 6, head: 10, scaleX: 0.82, shiftX: -12, uArmF: -48, lArmF: 32, uArmB: -62, lArmB: -24, uLegF: 54, lLegF: -16, uLegB: -52, lLegB: -68, wRot: -38, vx: -140, hit: true, smear: { mid: 0, spread: 0.85, r: 1.32, thick: 20 } }),
        kf(0.62, 'out',    { hipY: 28, torso: -12, spineCurve: 3, head: 4, scaleX: 1.0, shiftX: -6, uArmF: -24, lArmF: 52, uArmB: -42, lArmB: 12, uLegF: 44, lLegF: -14, uLegB: -40, lLegB: -52, wRot: -12, hitEnd: true }),
        kf(0.84, 'smooth', { hipY: 31, torso: 14, spineCurve: -2, head: -6, uArmF: 28, lArmF: 72, uArmB: -22, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 36 })
      ]
    },
    pole_vault: {
      id: 'pole_vault', name: 'Lompat Galah', cat: 'polearm', fam: 'polearm', wlv: 2,
      kind: 'kick', weight: 'heavy', hitLevel: 'high', air: true, reachBonus: 24,
      dur: 0.64, cd: 0.46, dmg: 1.28, kbX: 400, kbY: -220,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 16, spineCurve: -2, head: -8, bodyRot: 0, uArmF: 28, lArmF: 74, uArmB: -24, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -34, wRot: 40 }),
        kf(0.18, 'out',    { hipY: 22, torso: 44, spineCurve: -9, head: -14, bodyRot: 8, shiftX: 6, uArmF: 52, lArmF: 48, uArmB: 42, lArmB: 38, uLegF: 62, lLegF: -28, uLegB: -48, lLegB: -74, wRot: 48 }),
        kf(0.32, 'snap',   { hipY: 42, torso: -16, spineCurve: 5, head: -10, bodyRot: 28, uArmF: 118, lArmF: 132, uArmB: 108, lArmB: 122, uLegF: 96, lLegF: -46, uLegB: 72, lLegB: -64, wRot: -26, vx: 420, vy: -490, wpnFx: 'lunge_trail' }),
        kf(0.48, 'hold',   { hipY: 40, torso: 28, spineCurve: -5, head: -16, bodyRot: 44, shiftX: 12, uArmF: 36, lArmF: 28, uArmB: -56, lArmB: -78, uLegF: 118, lLegF: 114, uLegB: -42, lLegB: -88, wRot: 44, vx: 320, vy: 280, hit: true, smear: { mid: 0.35, spread: 1.4, r: 1.25, thick: 26 } }),
        kf(0.70, 'out',    { hipY: 32, torso: 26, spineCurve: -4, head: -10, bodyRot: 12, shiftX: 4, uArmF: 32, lArmF: 56, uArmB: -32, lArmB: -16, uLegF: 46, lLegF: -18, uLegB: -34, lLegB: -52, wRot: 42, hitEnd: true }),
        kf(0.88, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, bodyRot: 0, uArmF: 28, lArmF: 72, uArmB: -22, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 38 })
      ]
    },
    pole_windmill: {
      id: 'pole_windmill', name: 'Kincir Maut', cat: 'polearm', fam: 'polearm', wlv: 3, isMaster: true,
      kind: 'slash', weight: 'heavy', hitLevel: 'mid', splitDmg: true, reachBonus: 38, tumble: true,
      dur: 0.94, cd: 0.62, dmg: 2.70, kbX: 640, kbY: -360,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 28, lArmF: 74, uArmB: -24, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -34, wRot: 40 }),
        kf(0.22, 'snap',   { hipY: 24, torso: -22, spineCurve: 6, head: 10, scaleX: 0.56, shiftX: -8, uArmF: -124, lArmF: -148, uArmB: 62, lArmB: 108, uLegF: 48, lLegF: -18, uLegB: -44, lLegB: -62, wRot: -54, wpnFx: 'master_windup' }),
        kf(0.32, 'linear', { hipY: 26, torso: 30, spineCurve: -6, head: -10, scaleX: -0.96, uArmF: 90, lArmF: 92, uArmB: -88, lArmB: -92, uLegF: 52, lLegF: -14, uLegB: -46, lLegB: -56, wRot: 12, vx: 300, hit: true, kbX: 120, kbY: -40, wpnFx: 'storm_ring', smear: { mid: 0, spread: 2.35, r: 1.32, thick: 32 } }),
        kf(0.40, 'linear', { hipY: 28, torso: 20, spineCurve: -4, head: -6, scaleX: 0.14, uArmF: 132, lArmF: 144, uArmB: -48, lArmB: -62, uLegF: 46, lLegF: -14, uLegB: -42, lLegB: -52, wRot: -28, hitEnd: true }),
        kf(0.48, 'linear', { hipY: 26, torso: 34, spineCurve: -7, head: -12, scaleX: 1.0, uArmF: 88, lArmF: 90, uArmB: -86, lArmB: -90, uLegF: 54, lLegF: -12, uLegB: -48, lLegB: -54, wRot: 20, vx: 280, hit: true, kbX: 120, kbY: -50, wpnFx: 'storm_ring', smear: { mid: -0.2, spread: 2.35, r: 1.34, thick: 34 } }),
        kf(0.55, 'linear', { hipY: 27, torso: 22, spineCurve: -4, head: -6, scaleX: -0.94, uArmF: 52, lArmF: 42, uArmB: -96, lArmB: -112, uLegF: 48, lLegF: -14, uLegB: -44, lLegB: -54, wRot: 48, hitEnd: true }),
        kf(0.62, 'linear', { hipY: 26, torso: 36, spineCurve: -7, head: -12, scaleX: 0.25, uArmF: 118, lArmF: 126, uArmB: -72, lArmB: -88, uLegF: 56, lLegF: -12, uLegB: -48, lLegB: -56, wRot: -18, vx: 260, hit: true, kbX: 130, kbY: -70, wpnFx: 'storm_ring', smear: { mid: 0.2, spread: 2.4, r: 1.36, thick: 34 } }),
        kf(0.68, 'linear', { hipY: 25, torso: -24, spineCurve: 6, head: 10, scaleX: 0.72, uArmF: -148, lArmF: -168, uArmB: 64, lArmB: 102, uLegF: 44, lLegF: -14, uLegB: -42, lLegB: -54, wRot: -60, hitEnd: true }),
        kf(0.75, 'hold',   { hipY: 24, torso: 52, spineCurve: -10, head: -16, scaleX: 1.0, shiftX: 16, uArmF: 84, lArmF: 88, uArmB: -82, lArmB: -104, uLegF: 66, lLegF: -12, uLegB: -56, lLegB: -66, wRot: 18, vx: 280, hit: true, kbX: 680, kbY: -380, tumble: true, wpnFx: 'storm_finish', smear: { mid: 0, spread: 2.5, r: 1.45, thick: 40 } }),
        kf(0.92, 'out',    { hipY: 31, torso: 18, spineCurve: -3, head: -8, scaleX: 1.0, uArmF: 30, lArmF: 70, uArmB: -22, lArmB: 38, uLegF: 32, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 36, hitEnd: true })
      ]
    },
    pole_dive: {
      id: 'pole_dive', name: 'Hujaman Langit', cat: 'polearm', fam: 'polearm', wlv: 3, isMaster: true,
      kind: 'heavy', weight: 'heavy', hitLevel: 'high', air: true, tumble: true,
      dur: 0.96, cd: 0.64, dmg: 2.68, kbX: 680, kbY: -440,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, bodyRot: 0, uArmF: 28, lArmF: 74, uArmB: -24, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -34, wRot: 40 }),
        kf(0.16, 'out',    { hipY: 18, torso: 46, spineCurve: -10, head: -14, shiftX: -6, uArmF: -48, lArmF: 24, uArmB: 32, lArmB: 82, uLegF: 70, lLegF: -36, uLegB: -52, lLegB: -84, wRot: -24, wpnFx: 'master_windup' }),
        kf(0.36, 'out',    { hipY: 42, torso: -28, spineCurve: 9, head: -20, bodyRot: -16, uArmF: -164, lArmF: -178, uArmB: 72, lArmB: 124, uLegF: 48, lLegF: -24, uLegB: -34, lLegB: -68, wRot: -58, wpnFx: 'pole_leap' }),
        kf(0.48, 'snap',   { hipY: 42, torso: 18, spineCurve: -2, head: 14, bodyRot: 48, uArmF: 18, lArmF: 16, uArmB: -64, lArmB: -88, uLegF: -44, lLegF: -72, uLegB: -62, lLegB: -90, wRot: 12 }),
        kf(0.58, 'hold',   { hipY: 22, torso: 62, spineCurve: -12, head: -6, bodyRot: 16, shiftX: 16, uArmF: 28, lArmF: 26, uArmB: -52, lArmB: -72, uLegF: 68, lLegF: -20, uLegB: -54, lLegB: -76, wRot: 36, wpnFx: 'pole_sky_dive', smear: { mid: -0.9, spread: 1.8, r: 1.4, thick: 42 } }),
        kf(0.78, 'out',    { hipY: 24, torso: 46, spineCurve: -8, head: -10, bodyRot: 4, shiftX: 8, uArmF: 24, lArmF: 42, uArmB: -36, lArmB: -24, uLegF: 52, lLegF: -16, uLegB: -44, lLegB: -58, wRot: 42 }),
        kf(0.92, 'smooth', { hipY: 31, torso: 16, spineCurve: -2, head: -8, bodyRot: 0, uArmF: 28, lArmF: 72, uArmB: -22, lArmB: 38, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36, wRot: 38 })
      ]
    },

    // --- LEMPAR (batarang, rings): Pemula (2) + Ahli (2) + Master (2) ---
    thrown_straight: {
      id: 'thrown_straight', name: 'Lempar Lurus', cat: 'thrown', fam: 'thrown', wlv: 1,
      kind: 'throw', weight: 'light', hitLevel: 'mid', isMultiThrow: true,
      dur: 0.36, cd: 0.30, dmg: 0.84, kbX: 190, kbY: -60,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 42, lArmF: 128, uArmB: -16, lArmB: 102, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.26, 'snap',   { hipY: 30, torso: -20, spineCurve: 5, head: 8, scaleX: 0.76, shiftX: -6, uArmF: -88, lArmF: -102, uArmB: 54, lArmB: 126, uLegF: 36, lLegF: -12, uLegB: -36, lLegB: -46 }),
        kf(0.42, 'hold',   { hipY: 29, torso: 34, spineCurve: -6, head: -16, scaleX: 1.0, shiftX: 10, uArmF: 94, lArmF: 94, uArmB: -62, lArmB: -84, uLegF: 50, lLegF: -8, uLegB: -44, lLegB: -54, vx: 80, wpnFx: 'throw_straight', smear: { mid: 0, spread: 0.75, r: 0.85, thick: 16 } }),
        kf(0.68, 'out',    { hipY: 31, torso: 22, spineCurve: -3, head: -10, shiftX: 4, uArmF: 64, lArmF: 96, uArmB: -32, lArmB: 24, uLegF: 38, lLegF: -10, uLegB: -32, lLegB: -42 }),
        kf(0.90, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 100, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 })
      ]
    },
    thrown_close: {
      id: 'thrown_close', name: 'Pukul Dekat', cat: 'thrown', fam: 'thrown', wlv: 1,
      kind: 'cross', weight: 'light', hitLevel: 'mid', reachBonus: 10,
      dur: 0.38, cd: 0.28, dmg: 0.90, kbX: 280, kbY: -100,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -8, scaleX: 1.0, uArmF: 44, lArmF: 132, uArmB: -14, lArmB: 108, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.24, 'snap',   { hipY: 28, torso: -16, spineCurve: 4, head: 6, scaleX: 0.78, shiftX: -4, uArmF: -72, lArmF: -18, uArmB: 58, lArmB: 134, uLegF: 40, lLegF: -14, uLegB: -34, lLegB: -48 }),
        kf(0.38, 'hold',   { hipY: 29, torso: 36, spineCurve: -6, head: -16, scaleX: 1.0, shiftX: 12, uArmF: 98, lArmF: 102, uArmB: -56, lArmB: -34, uLegF: 54, lLegF: -8, uLegB: -44, lLegB: -54, vx: 220, hit: true, smear: { mid: -0.2, spread: 1.15, r: 0.9, thick: 20 } }),
        kf(0.62, 'out',    { hipY: 31, torso: 14, spineCurve: -1, head: -6, shiftX: -6, uArmF: 58, lArmF: 118, uArmB: -28, lArmB: 64, uLegF: 36, lLegF: -12, uLegB: -34, lLegB: -46, vx: -160, hitEnd: true }),
        kf(0.86, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 100, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 })
      ]
    },
    thrown_curve: {
      id: 'thrown_curve', name: 'Lempar Melengkung', cat: 'thrown', fam: 'thrown', wlv: 2,
      kind: 'throw', weight: 'light', hitLevel: 'mid', isMultiThrow: true,
      dur: 0.46, cd: 0.38, dmg: 1.20, kbX: 240, kbY: -90,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 102, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.26, 'snap',   { hipY: 28, torso: -24, spineCurve: 6, head: 10, scaleX: 0.64, shiftX: -7, uArmF: -104, lArmF: -118, uArmB: -92, lArmB: -108, uLegF: 40, lLegF: -14, uLegB: -40, lLegB: -52 }),
        kf(0.44, 'hold',   { hipY: 29, torso: 36, spineCurve: -6, head: -16, scaleX: 1.0, shiftX: 12, uArmF: 112, lArmF: 118, uArmB: 68, lArmB: 62, uLegF: 52, lLegF: -8, uLegB: -46, lLegB: -56, vx: 60, wpnFx: 'throw_curve', smear: { mid: 0, spread: 1.35, r: 0.96, thick: 20 } }),
        kf(0.70, 'out',    { hipY: 31, torso: 22, spineCurve: -3, head: -10, shiftX: 4, uArmF: 68, lArmF: 102, uArmB: 18, lArmB: 72, uLegF: 38, lLegF: -10, uLegB: -32, lLegB: -42 }),
        kf(0.90, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 100, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 })
      ]
    },
    thrown_triple: {
      id: 'thrown_triple', name: 'Lempar Tiga', cat: 'thrown', fam: 'thrown', wlv: 2,
      kind: 'throw', weight: 'light', hitLevel: 'mid', isMultiThrow: true,
      dur: 0.48, cd: 0.40, dmg: 1.24, kbX: 220, kbY: -80,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 102, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.24, 'snap',   { hipY: 26, torso: 8, spineCurve: -1, head: -4, scaleX: 0.72, shiftX: -6, uArmF: 44, lArmF: 144, uArmB: -48, lArmB: 132, uLegF: 44, lLegF: -16, uLegB: -38, lLegB: -52 }),
        kf(0.42, 'hold',   { hipY: 30, torso: 30, spineCurve: -5, head: -14, scaleX: 1.0, shiftX: 10, uArmF: 96, lArmF: 98, uArmB: -78, lArmB: -96, uLegF: 54, lLegF: -8, uLegB: -46, lLegB: -56, vx: -90, wpnFx: 'throw_triple', smear: { mid: 0, spread: 1.45, r: 0.98, thick: 22 } }),
        kf(0.70, 'out',    { hipY: 31, torso: 18, spineCurve: -2, head: -8, shiftX: 3, uArmF: 62, lArmF: 108, uArmB: -34, lArmB: 52, uLegF: 36, lLegF: -10, uLegB: -30, lLegB: -40 }),
        kf(0.90, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 100, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 })
      ]
    },
    thrown_surround: {
      id: 'thrown_surround', name: 'Kepungan Segala Arah', cat: 'thrown', fam: 'thrown', wlv: 3, isMaster: true,
      kind: 'throw', weight: 'heavy', hitLevel: 'mid', isMultiThrow: true,
      dur: 0.78, cd: 0.56, dmg: 2.60, kbX: 360, kbY: -220,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 102, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.22, 'out',    { hipY: 24, torso: -20, spineCurve: 6, head: -8, scaleX: 0.58, shiftX: -6, uArmF: 148, lArmF: 162, uArmB: 136, lArmB: 154, uLegF: 48, lLegF: -20, uLegB: -42, lLegB: -60, wpnFx: 'master_windup' }),
        kf(0.38, 'snap',   { hipY: 34, torso: -10, spineCurve: 4, head: -6, scaleX: -0.92, uArmF: 92, lArmF: 94, uArmB: -90, lArmB: -92, uLegF: 40, lLegF: -12, uLegB: -36, lLegB: -46, vx: -120, wpnFx: 'throw_surround', smear: { mid: 0, spread: 2.2, r: 1.15, thick: 28 } }),
        kf(0.62, 'hold',   { hipY: 32, torso: 28, spineCurve: -5, head: -14, scaleX: 1.0, shiftX: 10, uArmF: 96, lArmF: 104, uArmB: 72, lArmB: 96, uLegF: 46, lLegF: -10, uLegB: -38, lLegB: -48, wpnFx: 'surround_snap' }),
        kf(0.86, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, uArmF: 44, lArmF: 124, uArmB: -16, lArmB: 98, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    },
    thrown_chain: {
      id: 'thrown_chain', name: 'Ledakan Berantai', cat: 'thrown', fam: 'thrown', wlv: 3, isMaster: true,
      kind: 'throw', weight: 'heavy', hitLevel: 'mid', isMultiThrow: true,
      dur: 0.88, cd: 0.60, dmg: 2.76, kbX: 460, kbY: -280,
      keys: [
        kf(0.00, 'smooth', { hipY: 32, torso: 12, spineCurve: -2, head: -6, scaleX: 1.0, uArmF: 42, lArmF: 126, uArmB: -16, lArmB: 102, uLegF: 28, lLegF: -10, uLegB: -26, lLegB: -34 }),
        kf(0.20, 'snap',   { hipY: 25, torso: -24, spineCurve: 6, head: 10, scaleX: 0.68, shiftX: -8, uArmF: -112, lArmF: -128, uArmB: 64, lArmB: 132, uLegF: 46, lLegF: -18, uLegB: -44, lLegB: -60, wpnFx: 'master_windup' }),
        kf(0.34, 'snap',   { hipY: 28, torso: 36, spineCurve: -6, head: -16, scaleX: 1.0, shiftX: 10, uArmF: 94, lArmF: 96, uArmB: -68, lArmB: -92, uLegF: 52, lLegF: -10, uLegB: -44, lLegB: -56, wpnFx: 'throw_chain_shot', smear: { mid: -0.1, spread: 1.1, r: 0.96, thick: 22 } }),
        kf(0.46, 'linear', { hipY: 28, torso: -16, spineCurve: 4, head: 6, scaleX: 0.72, uArmF: -64, lArmF: -88, uArmB: -104, lArmB: -124, uLegF: 46, lLegF: -12, uLegB: -42, lLegB: -54 }),
        kf(0.56, 'snap',   { hipY: 29, torso: 38, spineCurve: -7, head: -16, scaleX: 1.0, shiftX: 12, uArmF: -62, lArmF: -84, uArmB: 96, lArmB: 98, uLegF: 54, lLegF: -10, uLegB: -46, lLegB: -56, wpnFx: 'throw_chain_shot', smear: { mid: 0.1, spread: 1.1, r: 0.96, thick: 22 } }),
        kf(0.68, 'snap',   { hipY: 30, torso: 44, spineCurve: -8, head: -18, shiftX: 14, uArmF: 102, lArmF: 106, uArmB: 84, lArmB: 88, uLegF: 58, lLegF: -8, uLegB: -50, lLegB: -60, vx: -110, wpnFx: 'throw_chain_final', smear: { mid: 0, spread: 1.6, r: 1.15, thick: 30 } }),
        kf(0.88, 'smooth', { hipY: 32, torso: 14, spineCurve: -2, head: -6, uArmF: 44, lArmF: 124, uArmB: -16, lArmB: 98, uLegF: 30, lLegF: -10, uLegB: -28, lLegB: -36 })
      ]
    }
  };

  // Daftarkan langsung ke AH.Poses.CLIP_V2 agar Pose Studio & engine otomatis membacanya
  if (AH.Poses && AH.Poses.CLIP_V2) {
    Object.assign(AH.Poses.CLIP_V2, WEAPON_CLIPS_2A);
  }

  // ==================== DAFTAR GERAKAN PER KELUARGA (6 KELUARGA) ====================
  const FAMILY_MOVES = {
    hammer: {
      1: ['hammer_swing', 'hammer_slam'],
      2: ['hammer_throw', 'hammer_spin'],
      3: ['hammer_quake', 'hammer_storm']
    },
    shield: {
      1: ['shield_push', 'shield_edge'],
      2: ['shield_bounce', 'shield_counter'],
      3: ['shield_ricochet', 'shield_fortress']
    },
    sword: {
      1: ['slash_mid', 'thrust'],
      2: ['sword_cross', 'sword_rising'],
      3: ['sword_iai', 'sword_storm']
    },
    dagger: {
      1: ['dagger_stab', 'dagger_rend'],
      2: ['dagger_lunge', 'dagger_spin'],
      3: ['dagger_shadow', 'dagger_frenzy']
    },
    polearm: {
      1: ['pole_thrust', 'pole_sweep'],
      2: ['pole_hook', 'pole_vault'],
      3: ['pole_windmill', 'pole_dive']
    },
    thrown: {
      1: ['thrown_straight', 'thrown_close'],
      2: ['thrown_curve', 'thrown_triple'],
      3: ['thrown_surround', 'thrown_chain']
    }
  };

  const ACTIVE_FAMILIES = new Set(Object.keys(FAMILY_MOVES));

  function getFamilyId(f) {
    if (!f || f.weaponThrown || !f.weapon || f.weapon === 'none' || f.weapon === 'web') return null;
    const fam = AH.Roster && AH.Roster.getWeaponFamily ? AH.Roster.getWeaponFamily(f.weapon) : null;
    if (!fam || !ACTIVE_FAMILIES.has(fam.id)) return null;
    return fam.id;
  }

  function getEffectiveLv(f) {
    if (!f || f.weaponThrown || !f.weapon || f.weapon === 'none' || f.weapon === 'web') return 0;
    if (AH.Roster && AH.Roster.getEffectiveWeaponLv) {
      return AH.Roster.getEffectiveWeaponLv(f, f.weapon, Boolean(f.weaponStolen));
    }
    return f.weaponAll ? 3 : clamp(Math.round(Number(f.weaponLv) || 1), 1, 3);
  }

  function getMasterCooldown() {
    return (AH.Roster && AH.Roster.WEAPON_CFG && AH.Roster.WEAPON_CFG.masterCooldown) || 10.0;
  }

  function isMasterReady(f) {
    return getEffectiveLv(f) >= 3 && ((f.cd && f.cd.weaponMaster) || 0) <= 0;
  }

  function canUseClip(f, clipId) {
    const clip = AH.Poses && AH.Poses.CLIP_V2 && AH.Poses.CLIP_V2[clipId];
    if (!clip) return false;
    if (clip.isThrowMove && f.weaponThrown) return false;
    const reqLv = clip.wlv || 1;
    if (getEffectiveLv(f) < reqLv) return false;
    if (clip.isMaster && !isMasterReady(f)) return false;
    return true;
  }

  function pickWeighted(items, lastId) {
    if (!items.length) return null;
    let sum = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].id === lastId && items.length > 1) items[i].w *= 0.25;
      sum += items[i].w;
    }
    let r = Math.random() * sum;
    for (let i = 0; i < items.length; i++) {
      r -= items[i].w;
      if (r <= 0) return items[i].id;
    }
    return items[items.length - 1].id;
  }

  // Pilih variasi gerakan sesuai keluarga, level efektif, jarak, posisi, dan opsi wantMaster
  function chooseMove(f, opp, step, opts) {
    const famId = getFamilyId(f);
    if (!famId) return null;
    const lv = getEffectiveLv(f);
    if (lv < 1) return null;
    const o = opts || {};
    const fc = centerOf(f);
    const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 80, y: fc.y };
    const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
    const oppAir = Boolean(opp && !opp.grounded && opp.y < f.y - 45);
    const oppGuarding = Boolean(opp && opp.guarding);
    const oppAttacking = Boolean(opp && opp.attack && opp.attack.phase === 'windup');
    const grounded = f.grounded !== false;

    // 1. Jurus Master (hanya bila wantMaster && lv >= 3 && CD 10 dtk siap)
    if (o.wantMaster && isMasterReady(f)) {
      const mList = FAMILY_MOVES[famId][3] || [];
      const weighted = [];
      for (let i = 0; i < mList.length; i++) {
        const id = mList[i];
        if (!canUseClip(f, id)) continue;
        let w = 1;
        if (id === 'hammer_quake') w = grounded && dist < 270 ? 4.2 : 0.4;
        else if (id === 'hammer_storm') w = dist < 240 ? 4.0 : 0.8;
        else if (id === 'shield_ricochet') w = dist > 140 && dist < 760 ? 4.5 : (dist < 140 ? 1.2 : 0);
        else if (id === 'shield_fortress') w = dist < 380 ? 4.2 : 0.6;
        else if (id === 'sword_iai') w = dist > 90 && dist < 440 ? 4.6 : 1.0;
        else if (id === 'sword_storm') w = dist < 210 ? 4.4 : 0.4;
        else if (id === 'dagger_shadow') w = dist > 80 && dist < 440 ? 4.6 : 1.2;
        else if (id === 'dagger_frenzy') w = dist < 200 ? 4.4 : 0.4;
        else if (id === 'pole_windmill') w = dist < 240 ? 4.2 : 0.6;
        else if (id === 'pole_dive') w = grounded && dist < 440 ? 4.5 : 0.8;
        else if (id === 'thrown_surround') w = dist > 140 && dist < 740 ? 4.5 : 1.2;
        else if (id === 'thrown_chain') w = dist > 110 && dist < 720 ? 4.4 : 1.0;
        if (w > 0) weighted.push({ id, w });
      }
      const chosenM = pickWeighted(weighted, f.lastWeaponMove);
      if (chosenM) {
        f.lastWeaponMove = chosenM;
        return chosenM;
      }
    }

    // 2. Jika dipanggil dari jarak menengah/jauh (mis. lempar senjata Ahli)
    if (o.preferRanged) {
      let rangedPool = [];
      if (famId === 'hammer') rangedPool = [{ id: 'hammer_throw', w: 3 }];
      else if (famId === 'shield') rangedPool = [{ id: 'shield_bounce', w: 3 }];
      else if (famId === 'dagger') rangedPool = [{ id: 'dagger_lunge', w: 3 }];
      else if (famId === 'polearm') rangedPool = [{ id: 'pole_hook', w: 3.4 }, { id: 'pole_vault', w: 2.8 }];
      else if (famId === 'thrown') {
        rangedPool = [
          { id: 'thrown_triple', w: 3.8 },
          { id: 'thrown_curve', w: 3.6 },
          { id: 'thrown_straight', w: 2.6 }
        ];
      }
      const validR = rangedPool.filter((it) => canUseClip(f, it.id));
      const chosenR = pickWeighted(validR, f.lastWeaponMove);
      if (chosenR) {
        f.lastWeaponMove = chosenR;
        return chosenR;
      }
      return null;
    }

    // 3. Variasi normal (Pemula + Ahli yang terbuka, mewarisi level bawah)
    const pool = [];
    const maxNormal = Math.min(2, lv);
    for (let l = 1; l <= maxNormal; l++) {
      const arr = FAMILY_MOVES[famId][l] || [];
      for (let i = 0; i < arr.length; i++) {
        const id = arr[i];
        if (!canUseClip(f, id)) continue;
        let w = 0;
        if (id === 'hammer_swing') w = oppAir ? 4.2 : (step === 0 ? 3.8 : 2.4);
        else if (id === 'hammer_slam') w = oppGuarding ? 4.8 : (step === 2 || o.preferHeavy ? 3.8 : 1.8);
        else if (id === 'hammer_throw') w = dist > 155 ? 4.4 : 0.4;
        else if (id === 'hammer_spin') w = !oppAir && dist < 170 ? (step >= 1 ? 4.2 : 2.6) : 0;

        else if (id === 'shield_push') w = step === 0 ? 3.8 : (dist < 110 ? 3.0 : 1.8);
        else if (id === 'shield_edge') w = oppAir ? 3.6 : (step === 1 ? 3.6 : 2.6);
        else if (id === 'shield_bounce') w = dist > 145 ? 4.5 : 0.35;
        else if (id === 'shield_counter') w = oppAttacking ? 5.2 : (step === 2 ? 2.8 : 1.6);

        else if (id === 'slash_mid') w = oppAir ? 3.8 : (step === 0 ? 3.8 : 2.2);
        else if (id === 'thrust') w = dist > 85 ? 3.8 : (step === 1 ? 3.2 : 2.0);
        else if (id === 'sword_cross') w = dist < 155 ? (step >= 1 ? 4.2 : 2.4) : 0.8;
        else if (id === 'sword_rising') w = oppAir ? 4.6 : (grounded && (step === 2 || o.preferLauncher) ? 3.8 : 1.5);

        else if (id === 'dagger_stab') w = step === 0 ? 4.0 : 2.4;
        else if (id === 'dagger_rend') w = oppAir ? 4.2 : (step === 1 ? 3.8 : 2.6);
        else if (id === 'dagger_lunge') w = dist > 110 ? 4.5 : (step === 2 ? 2.4 : 1.0);
        else if (id === 'dagger_spin') w = dist < 155 ? (step >= 1 ? 4.2 : 2.6) : 0.6;

        else if (id === 'pole_thrust') w = dist > 95 ? 4.0 : (step === 0 ? 3.6 : 2.2);
        else if (id === 'pole_sweep') w = !oppAir && dist < 170 ? (step === 1 || oppGuarding ? 4.0 : 2.4) : 0;
        else if (id === 'pole_hook') w = dist > 115 && dist < 240 ? 4.4 : 0.9;
        else if (id === 'pole_vault') w = grounded && (oppAir || dist > 125 || step === 2 || o.preferLauncher) ? 3.8 : 1.0;

        else if (id === 'thrown_close') w = dist < 115 ? 4.4 : 0.8;
        else if (id === 'thrown_straight') w = dist > 95 ? 3.6 : 1.6;
        else if (id === 'thrown_curve') w = dist > 105 ? 4.0 : 1.2;
        else if (id === 'thrown_triple') w = dist > 100 ? (step >= 1 ? 4.2 : 2.8) : 1.4;

        if (w > 0) pool.push({ id, w });
      }
    }

    const chosen = pickWeighted(pool, f.lastWeaponMove) || FAMILY_MOVES[famId][1][0];
    f.lastWeaponMove = chosen;
    return chosen;
  }

  // ==================== EFEK KEYFRAME & JURUS MASTER ====================
  function spawnWeaponBoomerang(eng, f, opp, angle, opts) {
    if (f.weaponThrown || !f.weapon || f.weapon === 'none') return;
    const o = opts || {};
    const org = handOrigin(f);
    const elem = (f.elements && f.elements[0]) || 'wave';
    const tc = getTrailColor(f);
    let aim = angle;
    if (opp && !opp.dead && AH.AI && AH.AI.computePredictiveAim) {
      aim = AH.AI.computePredictiveAim(f, opp, o.speed || 820, org);
    }
    const wOwner = eng.weapons ? eng.weapons.markThrown(eng, f) : f.side;
    if (!wOwner) return;
    if (!eng.weapons) f.weaponThrown = true;
    eng.playSfx('throw', { pitch: o.pitch || 1.0, vol: o.vol || 0.95 });
    eng._spawnProj(f, {
      x: org.x,
      y: org.y,
      angle: aim,
      speed: (o.speed || 820) * (f.projSpeedMul || 1),
      r: o.r || (f.weapon === 'shield' ? 19 : 17),
      dmg: f.atk * (o.dmgMul || 1.15) * ((AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1),
      power: o.power || 2.8,
      tier: o.tier || 'sig',
      elem,
      color: o.color || tc.color,
      sec: o.sec || tc.sec,
      weaponType: f.weapon,
      weaponOwnerSide: wOwner,
      isBoomerang: true,
      returnTimer: o.returnTimer || 0.6,
      returning: false,
      bouncesLeft: o.bouncesLeft || 0,
      homingBounce: Boolean(o.homingBounce),
      pierce: true,
      kb: o.kb || 340,
      life: o.life || 2.8,
      bigBoom: Boolean(o.bigBoom),
      enOnHit: 6
    });
    if (eng.fx && !eng.headless) {
      eng.fx.spawnRing({ x: org.x, y: org.y, r0: 8, r1: o.bigBoom ? 58 : 34, color: tc.color, lw: o.bigBoom ? 4 : 2.5, life: 0.24 });
    }
  }


  function spawnThrownCopy(eng, f, opp, angle, opts) {
    const o = opts || {};
    const org = o.origin || handOrigin(f);
    const elem = (f.elements && f.elements[0]) || 'wave';
    let aim = angle;
    if (o.aimOverride !== undefined) {
      aim = o.aimOverride;
    } else if (o.predictive !== false && opp && !opp.dead && AH.AI && AH.AI.computePredictiveAim) {
      aim = AH.AI.computePredictiveAim(f, opp, o.speed || 840, org);
    }
    const wt = f.weapon === 'rings' ? 'rings' : 'batarang';
    const tc = getTrailColor(f);
    const col = o.color || tc.color;
    const sec = o.sec || tc.sec;
    eng._spawnProj(f, {
      x: org.x,
      y: org.y,
      angle: aim + (o.spread || 0),
      speed: (o.speed || 840) * (f.projSpeedMul || 1),
      r: o.r || (wt === 'rings' ? 12 : 11),
      dmg: f.atk * (o.dmgMul || 0.84) * ((AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1),
      power: o.power || 2.0,
      tier: o.tier || 'sig',
      elem,
      castId: o.castId,
      weaponType: wt,
      color: col,
      sec,
      isBoomerang: false,
      curve: o.curve || 0,
      homing: o.homing || 0,
      holdTimer: o.holdTimer || 0,
      snapSfx: Boolean(o.snapSfx),
      gravity: o.gravity || 0,
      pierce: Boolean(o.pierce),
      kb: o.kb !== undefined ? o.kb : 220,
      life: o.life || 2.3,
      bigBoom: Boolean(o.bigBoom),
      enOnHit: o.enOnHit !== undefined ? o.enOnHit : 4
    });
  }

  function onKeyEvent(eng, f, opp, atk, k) {
    const fxTag = k && k.wpnFx;
    if (!fxTag) return;
    const fc = centerOf(f);
    const oc = opp ? centerOf(opp) : { x: fc.x + f.facing * 200, y: fc.y };
    const s = f.scale || 1;
    const tc = getTrailColor(f);
    const col = tc.color;
    const sec = tc.sec;
    const floorY = eng.floorY || 900;
    const worldW = eng.worldW || 2200;

    if (fxTag === 'guard_on') {
      atk.guardActive = true;
      f.guarding = true;
      return;
    }
    if (fxTag === 'guard_off') {
      atk.guardActive = false;
      f.guarding = false;
      return;
    }
    if (fxTag === 'counter_glint') {
      if (eng.fx && !eng.headless) {
        const sx = (f.skel && f.skel.shieldPos) ? f.skel.shieldPos.x : fc.x + f.facing * 18;
        const sy = (f.skel && f.skel.shieldPos) ? f.skel.shieldPos.y : fc.y;
        eng.fx.spawnRing({ x: sx, y: sy, r0: 28, r1: 6, color: '#fde68a', lw: 3, life: 0.22 });
      }
      return;
    }
    if (fxTag === 'master_windup') {
      eng.playSfx('cast', { pitch: 0.78, vol: 0.95 });
      if (eng.fx && !eng.headless && !eng.isMiniDuel) {
        eng.fx.triggerDim(0.38, 0.42);
        eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 66 * s, r1: 12 * s, color: col, lw: 4, life: 0.30 });
        eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 44 * s, r1: 8 * s, color: sec, lw: 2.5, life: 0.22 });
        if (f.grounded) eng.fx.spawnLandingDust(f.x, floorY, 1.25);
      }
      if (atk.clipId === 'shield_fortress') {
        atk.guardActive = true;
        f.guarding = true;
      }
      return;
    }
    if (fxTag === 'throw_hammer') {
      spawnWeaponBoomerang(eng, f, opp, atk.angle, { speed: 840, dmgMul: 1.15, returnTimer: 0.58, r: 18, kb: 360 });
      return;
    }
    if (fxTag === 'throw_shield_bounce') {
      spawnWeaponBoomerang(eng, f, opp, atk.angle, { speed: 860, dmgMul: 0.92, returnTimer: 0.95, life: 3.0, bouncesLeft: 1, homingBounce: true, r: 19, kb: 320 });
      return;
    }
    if (fxTag === 'throw_shield_master') {
      spawnWeaponBoomerang(eng, f, opp, atk.angle, { speed: 980, dmgMul: 0.76, returnTimer: 1.85, life: 3.8, bouncesLeft: 3, homingBounce: true, r: 22, power: 4.0, kb: 360, bigBoom: true, vol: 1.1 });
      if (eng.fx && !eng.headless && !eng.isMiniDuel) eng.fx.addShake(8, f.facing * 180, 0);
      return;
    }
    if (fxTag === 'hammer_quake') {
      const gx = clamp(f.x + f.facing * 52 * s, 40, worldW - 40);
      eng.playSfx('sorc_boom', { pitch: 0.66, vol: 1.1 });
      if (eng.sorcery && eng.sorcery.spawnExplosion) {
        eng.sorcery.spawnExplosion(eng, gx, floorY - 10, 210 * s, col, sec, { shake: 16, shakeY: 340, flash: 0.24, impulse: true, impact: !eng.isMiniDuel });
      }
      if (eng.fx && !eng.headless) {
        eng.fx.spawnGroundSlam(gx, floorY, 1.9 * s, col);
        eng.fx.spawnCrater(gx, floorY, 136 * s, { glowColor: col });
        eng.fx.spawnDebris(gx, floorY, 16, { spdMin: 200, spdMax: 580, sizeMax: 11 });
        eng.fx.spawnRing({ x: gx, y: floorY - 6, r0: 18, r1: 270 * s, color: col, lw: 7, life: 0.42 });
      }
      if (opp && !opp.dead) {
        const dx = Math.abs(oc.x - gx);
        const dy = Math.abs(floorY - oc.y);
        if (dx <= 265 * s + radiusOf(opp) && dy <= 165 * s + radiusOf(opp)) {
          const dir = oc.x >= gx ? 1 : -1;
          eng._dealDamage(f, opp, f.atk * atk.dmgMul * ((AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1), {
            tier: 'heavy', elem: atk.elem, isMelee: true, totalHits: 1,
            weight: 'heavy', angle: dir === 1 ? -0.45 : Math.PI + 0.45,
            kbX: dir * 740, kbY: -480, hitstop: 0.085, impact: true,
            breakFlight: 1.4, triggersTumble: true
          });
        }
      }
      return;
    }
    if (fxTag === 'storm_ring') {
      eng.playSfx('whoosh', { pitch: 0.85, vol: 0.9 });
      if (eng.fx && !eng.headless) {
        eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 18, r1: 118 * s, color: col, lw: 4, life: 0.24 });
        if (!eng.isMiniDuel) eng.fx.addShake(5);
      }
      // Tarikan pusaran halus agar lawan tidak lepas di tengah 3 hit
      if (opp && !opp.dead && Math.abs(oc.x - fc.x) < 185) {
        opp.vx += Math.sign(fc.x - oc.x) * 140;
      }
      return;
    }
    if (fxTag === 'storm_finish') {
      eng.playSfx('sorc_boom', { pitch: 0.84, vol: 1.0 });
      if (eng.sorcery && eng.sorcery.spawnExplosion) {
        eng.sorcery.spawnExplosion(eng, fc.x + f.facing * 42 * s, fc.y, 145 * s, col, sec, { shake: 12, flash: 0.16, impulse: true });
      } else if (eng.fx && !eng.headless) {
        eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 16, r1: 155 * s, color: col, lw: 6, life: 0.34 });
      }
      return;
    }
    if (fxTag === 'fortress_boom') {
      f.invulnTimer = Math.max(f.invulnTimer || 0, 0.32);
      eng.playSfx('sonic_boom', { vol: 1.0 });
      if (eng.fx && !eng.headless) {
        eng.fx.spawnSonicBoom(fc.x, fc.y, f.facing === 1 ? 0 : Math.PI, col, 1.35 * s);
        if (f.skel) eng.fx.spawnAfterimage(f.skel, col, { life: 0.26 });
        if (!eng.isMiniDuel) eng.fx.addShake(8, f.facing * 200, 0);
      }
      return;
    }
    if (fxTag === 'fortress_finish') {
      eng.playSfx('sorc_boom', { pitch: 0.76, vol: 1.05 });
      if (eng.sorcery && eng.sorcery.spawnExplosion) {
        eng.sorcery.spawnExplosion(eng, fc.x + f.facing * 46 * s, fc.y, 165 * s, col, sec, { shake: 13, flash: 0.18, impulse: true });
      }
      if (eng.fx && !eng.headless && f.grounded) {
        eng.fx.spawnCrater(f.x + f.facing * 36 * s, floorY, 82 * s, { glowColor: col });
      }
      return;
    }
    if (fxTag === 'iai_glint') {
      eng.playSfx('parry_blade', { pitch: 1.45, vol: 0.85 });
      if (eng.fx && !eng.headless) {
        const hx = (f.skel && f.skel.handF) ? f.skel.handF.x : fc.x;
        const hy = (f.skel && f.skel.handF) ? f.skel.handF.y : fc.y;
        eng.fx.spawnRing({ x: hx, y: hy, r0: 4, r1: 48, color: '#ffffff', lw: 3, life: 0.18 });
      }
      return;
    }
    if (fxTag === 'iai_dash') {
      const startX = f.x;
      const startY = fc.y;
      const dir = f.facing || 1;
      let targetX = clamp(startX + dir * 290 * s, 44, worldW - 44);
      if (opp && !opp.dead && (opp.x - startX) * dir > -20 && Math.abs(opp.x - startX) < 420) {
        targetX = clamp(opp.x + dir * 96 * s, 44, worldW - 44);
      }
      f.invulnTimer = Math.max(f.invulnTimer || 0, 0.18);
      if (eng.fx && !eng.headless) {
        if (f.skel) eng.fx.spawnAfterimage(f.skel, col, { life: 0.30 });
        eng.fx.spawnBeam(startX, startY, targetX, startY, 22 * s, col, '#ffffff', 0.28);
        eng.fx.spawnSlash((startX + targetX) * 0.5, startY, dir === 1 ? 0 : Math.PI, Math.abs(targetX - startX) * 0.55, col, '#ffffff', { life: 0.30 });
        if (!eng.isMiniDuel) {
          eng.fx.addShake(13, dir * 260, 0);
          eng.fx.addFlash('#ffffff', 0.20, true);
        }
      }
      eng.playSfx('slash', { pitch: 1.25, vol: 1.1, mat: 'blade' });
      eng.playSfx('blitz', { vol: 0.95 });

      const minX = Math.min(startX, targetX) - 32;
      const maxX = Math.max(startX, targetX) + 32;
      if (opp && !opp.dead && oc.x >= minX && oc.x <= maxX && Math.abs(oc.y - startY) <= 115 * s + radiusOf(opp)) {
        if (eng.sorcery && eng.sorcery.spawnExplosion) {
          eng.sorcery.spawnExplosion(eng, oc.x, oc.y, 130 * s, col, '#ffffff', { shake: 10 });
        }
        eng._dealDamage(f, opp, f.atk * atk.dmgMul * ((AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1), {
          tier: 'heavy', elem: atk.elem, isMelee: true, totalHits: 1,
          weight: 'heavy', angle: dir === 1 ? -0.18 : Math.PI + 0.18,
          kbX: dir * 560, kbY: -280, hitstop: 0.09, impact: true,
          breakFlight: 1.3, triggersTumble: true
        });
      }
      f.x = targetX;
      f.vx = dir * 120;
      if (opp && !opp.dead) f.facing = opp.x >= f.x ? 1 : -1;
      return;
    }

    if (fxTag === 'lunge_trail') {
      eng.playSfx('dash', { pitch: 1.15, vol: 0.9 });
      if (eng.fx && !eng.headless && f.skel) {
        eng.fx.spawnAfterimage(f.skel, col, { life: 0.22 });
        if (f.grounded) eng.fx.spawnDashDust(f.x, floorY, f.facing, 0, 1.1 * s);
      }
      return;
    }
    if (fxTag === 'shadow_blink_behind' || fxTag === 'shadow_blink_front') {
      f.invulnTimer = Math.max(f.invulnTimer || 0, 0.22);
      if (eng.fx && !eng.headless) {
        eng.fx.spawnVanish(fc.x, fc.y, col, f.skel);
        if (!eng.isMiniDuel) eng.fx.addShake(6);
      }
      eng.playSfx('vanish', { pitch: fxTag === 'shadow_blink_behind' ? 1.05 : 1.2, vol: 0.95 });
      if (opp && !opp.dead) {
        const sideSign = fxTag === 'shadow_blink_behind' ? -(opp.facing || 1) : (opp.facing || 1);
        f.x = clamp(opp.x + sideSign * 78 * s, 44, worldW - 44);
        f.y = clamp(opp.y, 110, floorY);
        f.grounded = f.y >= floorY - 1;
        f.facing = opp.x >= f.x ? 1 : -1;
        f.vx = f.facing * 180;
        if (eng.fx && !eng.headless) {
          eng.fx.spawnSlash(oc.x, oc.y, (Math.random() - 0.5) * 1.4, 74 * s, col, '#ffffff', { life: 0.2 });
        }
      }
      return;
    }
    if (fxTag === 'hook_reach') {
      eng.playSfx('whoosh', { pitch: 1.1, vol: 0.8 });
      if (eng.fx && !eng.headless) {
        eng.fx.spawnRing({ x: fc.x + f.facing * 98 * s, y: fc.y, r0: 6, r1: 30 * s, color: sec, lw: 2.5, life: 0.18 });
      }
      return;
    }
    if (fxTag === 'pole_leap') {
      f.grounded = false;
      f.vy = -590;
      if (opp && !opp.dead) {
        const dx = opp.x - f.x;
        f.vx = clamp(dx * 2.1, -560, 560);
      } else {
        f.vx = f.facing * 320;
      }
      eng.playSfx('super_jump', { pitch: 1.1, vol: 0.95 });
      if (eng.fx && !eng.headless) {
        eng.fx.spawnLandingDust(f.x, floorY, 1.25 * s);
        if (f.skel) eng.fx.spawnAfterimage(f.skel, col, { life: 0.28 });
      }
      return;
    }
    if (fxTag === 'pole_sky_dive') {
      const targetX = (opp && !opp.dead && Math.abs(opp.x - f.x) < 420)
        ? clamp(opp.x, 48, worldW - 48)
        : clamp(f.x + f.facing * 90 * s, 48, worldW - 48);
      if (eng.fx && !eng.headless) {
        eng.fx.spawnBeam(f.x, fc.y, targetX, floorY, 26 * s, col, '#ffffff', 0.28);
      }
      f.x = targetX;
      f.y = floorY;
      f.vy = 0;
      f.vx = f.facing * 90;
      f.grounded = true;
      eng.playSfx('sorc_boom', { pitch: 0.72, vol: 1.1 });
      if (eng.sorcery && eng.sorcery.spawnExplosion) {
        eng.sorcery.spawnExplosion(eng, targetX, floorY - 12, 200 * s, col, sec, { shake: 15, shakeY: 320, flash: 0.22, impulse: true, impact: !eng.isMiniDuel });
      }
      if (eng.fx && !eng.headless) {
        eng.fx.spawnGroundSlam(targetX, floorY, 1.85 * s, col);
        eng.fx.spawnCrater(targetX, floorY, 128 * s, { glowColor: col });
        eng.fx.spawnDebris(targetX, floorY, 15, { spdMin: 200, spdMax: 560, sizeMax: 10 });
        eng.fx.spawnRing({ x: targetX, y: floorY - 6, r0: 18, r1: 245 * s, color: col, lw: 6, life: 0.4 });
      }
      if (opp && !opp.dead) {
        const dx = Math.abs(oc.x - targetX);
        const dy = Math.abs(floorY - oc.y);
        if (dx <= 230 * s + radiusOf(opp) && dy <= 190 * s + radiusOf(opp)) {
          const dir = oc.x >= targetX ? 1 : -1;
          eng._dealDamage(f, opp, f.atk * atk.dmgMul * ((AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1), {
            tier: 'heavy', elem: atk.elem, isMelee: true, totalHits: 1,
            weight: 'heavy', angle: dir === 1 ? -0.42 : Math.PI + 0.42,
            kbX: dir * 700, kbY: -460, hitstop: 0.085, impact: true,
            breakFlight: 1.4, triggersTumble: true
          });
        }
      }
      return;
    }
    if (fxTag === 'throw_straight') {
      eng.playSfx('throw', { pitch: 1.15, vol: 0.9 });
      spawnThrownCopy(eng, f, opp, atk.angle, { speed: 880, dmgMul: 0.86, tier: 'basic', kb: 200 });
      return;
    }
    if (fxTag === 'throw_curve') {
      eng.playSfx('throw', { pitch: 1.05, vol: 0.95 });
      const dir = f.facing || 1;
      spawnThrownCopy(eng, f, opp, atk.angle, { speed: 780, dmgMul: 0.62, spread: -0.42 * dir, curve: 2.35 * dir, homing: 2.2, tier: 'sig', kb: 160, castId: atk.castId });
      spawnThrownCopy(eng, f, opp, atk.angle, { speed: 780, dmgMul: 0.62, spread: 0.42 * dir, curve: -2.35 * dir, homing: 2.2, tier: 'sig', kb: 160, castId: atk.castId });
      return;
    }
    if (fxTag === 'throw_triple') {
      eng.playSfx('throw', { pitch: 1.22, vol: 0.95 });
      [-0.22, 0, 0.22].forEach((sp) => {
        spawnThrownCopy(eng, f, opp, atk.angle, { speed: 840, dmgMul: 0.44, spread: sp, homing: 1.1, tier: 'sig', kb: 140, castId: atk.castId });
      });
      return;
    }
    if (fxTag === 'throw_surround') {
      eng.playSfx('throw', { pitch: 0.92, vol: 1.05 });
      const tx = (opp && !opp.dead) ? oc.x : clamp(fc.x + f.facing * 260, 140, worldW - 140);
      const ty = (opp && !opp.dead) ? oc.y : (floorY - 70);
      const count = 6;
      const rad = 165 * s;
      if (eng.fx && !eng.headless) {
        eng.fx.spawnRing({ x: tx, y: ty, r0: rad * 1.15, r1: rad * 0.85, color: col, lw: 3, life: 0.34 });
      }
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const px = clamp(tx + Math.cos(a) * rad, 32, worldW - 32);
        const py = clamp(ty + Math.sin(a) * rad, 48, floorY - 24);
        const inA = Math.atan2(ty - py, tx - px);
        spawnThrownCopy(eng, f, opp, inA, {
          origin: { x: px, y: py },
          aimOverride: inA,
          speed: 980,
          dmgMul: (atk.dmgMul || 2.6) / count,
          r: 13,
          power: 3.0,
          tier: 'sig',
          castId: atk.castId,
          holdTimer: 0.26,
          homing: 3.2,
          snapSfx: i === 0,
          kb: 180,
          life: 1.8,
          bigBoom: i === 0
        });
        if (eng.fx && !eng.headless) {
          eng.fx.spawnRing({ x: px, y: py, r0: 4, r1: 24, color: sec, lw: 2, life: 0.24 });
        }
      }
      return;
    }
    if (fxTag === 'surround_snap') {
      if (eng.fx && !eng.headless && !eng.isMiniDuel) eng.fx.addShake(9);
      return;
    }
    if (fxTag === 'throw_chain_shot' || fxTag === 'throw_chain_final') {
      const isFinal = fxTag === 'throw_chain_final';
      eng.playSfx('throw', { pitch: isFinal ? 0.85 : 1.18, vol: isFinal ? 1.08 : 0.92 });
      const eachDmg = (atk.dmgMul || 2.76) * (isFinal ? 0.42 : 0.29);
      spawnThrownCopy(eng, f, opp, atk.angle, {
        speed: isFinal ? 920 : 840,
        dmgMul: eachDmg,
        r: isFinal ? 16 : 13,
        power: isFinal ? 3.8 : 2.8,
        tier: 'sig',
        castId: atk.castId,
        homing: isFinal ? 2.6 : 1.8,
        kb: isFinal ? 460 : 180,
        bigBoom: true,
        color: isFinal ? '#f97316' : (f.weapon === 'rings' ? '#f5b841' : '#ef4444'),
        sec: '#fef08a'
      });
      if (isFinal && eng.fx && !eng.headless && !eng.isMiniDuel) {
        eng.fx.addShake(10, f.facing * 200, 0);
      }
      return;
    }
    if (fxTag === 'flurry_spark') {
      if (eng.fx && !eng.headless) {
        const ang = (Math.random() - 0.5) * 2.2;
        eng.fx.spawnSlash(fc.x + f.facing * 52 * s, fc.y + (Math.random() - 0.5) * 32, ang, 64 * s, col, sec, { life: 0.16 });
      }
    }
  }


  // ==================== WEAPON MANAGER (STATE MACHINE: HELD / FLYING / GROUND) ====================
  class WeaponManager {
    constructor() {
      this.items = { p1: null, p2: null };
      this.time = 0;
    }

    reset() {
      this.items.p1 = null;
      this.items.p2 = null;
      this.time = 0;
    }

    init(p1, p2) {
      this.reset();
      [p1, p2].forEach((f) => {
        if (!f) return;
        f.weaponDropImmune = 0;
        const ow = f.ownWeapon || f.weapon || 'none';
        f.ownWeapon = ow;
        if (isCombatWeapon(ow)) {
          this.items[f.side] = {
            ownerSide: f.side,
            weaponId: ow,
            throwable: Boolean(f.throwable),
            state: 'held',
            holderSide: f.side,
            x: f.x || 0,
            y: (f.y || 900) - 42,
            vx: 0,
            vy: 0,
            rot: 0,
            vrot: 0,
            grounded: true,
            timer: 0,
            maxTimer: 0,
            pickupCd: 0,
            ownerAura: f.aura || '#5ce1ff',
            ownerAccent: f.accent || '#ffffff',
            ownerSec: f.secondary || '#334155',
            scale: f.scale || 1.0
          };
        }
        this.syncFighter(f);
      });
    }

    _fighterOf(eng, side) {
      if (!eng) return null;
      if (side === 'p1') return eng.p1;
      if (side === 'p2') return eng.p2;
      return null;
    }

    getActiveItem(side) {
      const other = side === 'p1' ? 'p2' : 'p1';
      const stolen = this.items[other];
      if (stolen && stolen.holderSide === side && (stolen.state === 'held' || stolen.state === 'flying')) {
        return stolen;
      }
      const own = this.items[side];
      if (own && own.holderSide === side && (own.state === 'held' || own.state === 'flying')) {
        return own;
      }
      return null;
    }

    syncFighter(f) {
      if (!f) return;
      const prevW = f.weapon;
      const prevThrown = f.weaponThrown;
      const active = this.getActiveItem(f.side);
      if (active) {
        f.weapon = active.weaponId;
        f.throwable = active.throwable;
        f.weaponThrown = active.state === 'flying';
        f.weaponStolen = active.ownerSide !== f.side;
      } else {
        const own = this.items[f.side];
        f.weapon = own ? 'none' : (f.ownWeapon || 'none');
        f.throwable = false;
        f.weaponThrown = false;
        f.weaponStolen = false;
      }

      // Batalkan serangan senjata yang sedang berjalan bila senjata berubah (lepas/dicuri/kembali)
      if (f.attack && f.attack.clipId && (prevW !== f.weapon || (!prevThrown && f.weaponThrown))) {
        const clip = AH.Poses && AH.Poses.CLIP_V2 && AH.Poses.CLIP_V2[f.attack.clipId];
        const isThrowAnim = Boolean(clip && (clip.isThrowMove || clip.isMultiThrow || clip.kind === 'throw'));
        const isWpnClip = Boolean(clip && clip.cat && clip.cat !== 'unarmed' && clip.cat !== 'grab');
        if (isWpnClip && !(isThrowAnim && f.weaponThrown)) {
          if (f.attack.guardActive) f.guarding = false;
          f.attack = null;
        }
      }
    }

    markThrown(eng, f) {
      if (!f) return null;
      const active = this.getActiveItem(f.side);
      if (!active || active.state !== 'held') return null;
      active.state = 'flying';
      active.holderSide = f.side;
      this.syncFighter(f);
      return active.ownerSide;
    }

    _purgeBoomerangs(eng, ownerSide) {
      if (!eng || !Array.isArray(eng.projectiles)) return;
      for (let i = eng.projectiles.length - 1; i >= 0; i--) {
        const p = eng.projectiles[i];
        if (p && p.isBoomerang && (p.weaponOwnerSide === ownerSide || (!p.weaponOwnerSide && p.ownerSide === ownerSide))) {
          eng.projectiles.splice(i, 1);
        }
      }
    }

    _hasFlyingBoomerang(eng, ownerSide) {
      if (!eng || !Array.isArray(eng.projectiles)) return false;
      for (let i = 0; i < eng.projectiles.length; i++) {
        const p = eng.projectiles[i];
        if (p && p.isBoomerang && (p.weaponOwnerSide === ownerSide || (!p.weaponOwnerSide && p.ownerSide === ownerSide))) {
          return true;
        }
      }
      return false;
    }

    onProjectileEnd(eng, p) {
      if (!p || !p.isBoomerang) return;
      const ownerSide = p.weaponOwnerSide || p.ownerSide;
      const item = this.items[ownerSide];
      if (!item) {
        if (p.owner) p.owner.weaponThrown = false;
        return;
      }
      if (item.state !== 'flying') return;
      const cfg = getWeaponCfg();
      const holder = item.holderSide ? this._fighterOf(eng, item.holderSide) : null;
      if (item.holderSide && item.holderSide !== ownerSide) {
        if (holder && !holder.dead && item.timer > 0) {
          item.state = 'held';
          this.syncFighter(holder);
        } else {
          this._returnToOwner(eng, item, !eng.finished);
        }
        return;
      }
      item.state = 'held';
      item.holderSide = ownerSide;
      const owner = this._fighterOf(eng, ownerSide);
      if (owner) {
        this.syncFighter(owner);
      } else {
        item.timer = cfg.groundReturnSec;
      }
    }

    _returnToOwner(eng, item, showFx) {
      if (!item) return;
      const cfg = getWeaponCfg();
      this._purgeBoomerangs(eng, item.ownerSide);
      const prevHolderSide = item.holderSide;
      const wasAway = item.state !== 'held' || prevHolderSide !== item.ownerSide;
      item.state = 'held';
      item.holderSide = item.ownerSide;
      item.timer = 0;
      item.maxTimer = 0;
      item.pickupCd = 0;
      item.grounded = true;

      const owner = this._fighterOf(eng, item.ownerSide);
      if (owner && !owner.dead) {
        if (wasAway) {
          owner.weaponDropImmune = Math.max(owner.weaponDropImmune || 0, cfg.dropImmuneSec);
        }
        this.syncFighter(owner);
        if (showFx && wasAway && eng && eng.fx && !eng.headless) {
          const tc = getTrailColor(owner);
          eng.playSfx('catch', { pitch: 1.08, vol: 0.85 });
          eng.fx.spawnRing({ x: owner.x, y: owner.y - 42 * (owner.scale || 1), r0: 6, r1: 42, color: tc.color, lw: 2.5, life: 0.24 });
          eng.fx.spawnText(owner.x, owner.y - 84 * (owner.scale || 1), 'KEMBALI!', '#7dd3fc', { size: 11, life: 0.5 });
        }
      }
      if (prevHolderSide && prevHolderSide !== item.ownerSide) {
        const prevHolder = this._fighterOf(eng, prevHolderSide);
        if (prevHolder) this.syncFighter(prevHolder);
      }
    }

    tryDrop(eng, victim, attacker, reason) {
      if (!victim || victim.dead) return false;
      if ((victim.weaponDropImmune || 0) > 0) return false;
      const active = this.getActiveItem(victim.side);
      if (!active || active.state !== 'held') return false;
      if (!canDropWeapon(active.weaponId)) return false;

      const cfg = getWeaponCfg();
      const effLv = getEffectiveLv(victim);
      const mult = (cfg.dropLvMult && cfg.dropLvMult[effLv] !== undefined) ? cfg.dropLvMult[effLv] : 1.0;
      const chance = cfg.dropBaseChance * mult;
      if (Math.random() >= chance) return false;

      return this.forceDrop(eng, victim, active, attacker, reason);
    }

    forceDrop(eng, victim, item, attacker) {
      if (!item || !victim) return false;
      const cfg = getWeaponCfg();
      const floorY = (eng && eng.floorY) || 900;
      const worldW = (eng && eng.worldW) || 2200;
      const dir = attacker ? (victim.x >= attacker.x ? 1 : -1) : -(victim.facing || 1);

      item.state = 'ground';
      item.holderSide = null;
      item.timer = cfg.groundReturnSec;
      item.maxTimer = cfg.groundReturnSec;
      item.pickupCd = 0.42;
      item.grounded = false;
      item.x = clamp((victim.x || 0) + dir * 20, 42, worldW - 42);
      item.y = Math.min(floorY - 18, (victim.y || floorY) - 46 * (victim.scale || 1));
      item.vx = dir * (170 + Math.random() * 140);
      item.vy = -(290 + Math.random() * 140);
      item.rot = Math.random() * Math.PI * 2;
      item.vrot = dir * (8 + Math.random() * 6);

      if (item.weaponId === 'shield') victim.guarding = false;
      this.syncFighter(victim);

      if (eng && eng.playSfx) eng.playSfx('parry_blade', { pitch: 0.72, vol: 0.9 });
      if (eng && eng.fx && !eng.headless) {
        eng.fx.spawnText(victim.x, victim.y - 78 * (victim.scale || 1), 'SENJATA LEPAS!', '#fbbf24', { size: 12, life: 0.65 });
      }
      return true;
    }

    findPickupable(f, maxDist) {
      if (!f || f.dead || f.weaponThrown || f.weaponStolen) return null;
      if (f.special || f.tumble || (f.stunTimer || 0) > 0 || (f.hitstunTimer || 0) > 0 || (f.downT || 0) > 0 || (f.rootTimer || 0) > 0) return null;
      let best = null;
      let bestScore = Infinity;
      const sides = ['p1', 'p2'];
      for (let i = 0; i < sides.length; i++) {
        const item = this.items[sides[i]];
        if (!item || item.state !== 'ground' || item.pickupCd > 0) continue;
        if (!canStealWeapon(item.weaponId, item.ownerSide, f.side)) continue;
        const dx = Math.abs(item.x - f.x);
        const dy = Math.abs(item.y - f.y);
        if (dx <= maxDist && dy <= 115) {
          const isOwn = item.ownerSide === f.side;
          const score = dx - (isOwn ? 180 : 0);
          if (score < bestScore) {
            bestScore = score;
            best = { item, isOwn, dist: dx };
          }
        }
      }
      return best;
    }

    tryPickup(eng, f) {
      const found = this.findPickupable(f, 82);
      if (!found) return false;
      const cfg = getWeaponCfg();
      const item = found.item;
      item.state = 'held';
      item.holderSide = f.side;
      item.pickupCd = 0;
      item.grounded = true;

      if (found.isOwn) {
        item.timer = 0;
        item.maxTimer = 0;
        f.weaponDropImmune = Math.max(f.weaponDropImmune || 0, cfg.dropImmuneSec);
        if (eng && eng.playSfx) eng.playSfx('catch', { vol: 0.9 });
        if (eng && eng.fx && !eng.headless) {
          eng.fx.spawnText(f.x, f.y - 78 * (f.scale || 1), 'PUNGUT!', '#a7f3d0', { size: 11, life: 0.45 });
        }
      } else {
        item.timer = cfg.stolenReturnSec;
        item.maxTimer = cfg.stolenReturnSec;
        if (eng && eng.playSfx) eng.playSfx('catch', { pitch: 0.88, vol: 1.0 });
        if (eng && eng.fx && !eng.headless) {
          eng.fx.spawnRing({ x: f.x, y: f.y - 42 * (f.scale || 1), r0: 8, r1: 48, color: '#f5b841', lw: 3, life: 0.28 });
          eng.fx.spawnText(f.x, f.y - 84 * (f.scale || 1), 'DICURI!', '#fde047', { size: 12, life: 0.65 });
        }
      }
      this.syncFighter(f);
      return true;
    }

    getGroundItems() {
      const out = [];
      if (this.items.p1 && this.items.p1.state === 'ground') out.push(this.items.p1);
      if (this.items.p2 && this.items.p2.state === 'ground') out.push(this.items.p2);
      return out;
    }

    onFighterKO(eng, deadFighter) {
      if (!deadFighter) return;
      const side = deadFighter.side;
      const other = side === 'p1' ? 'p2' : 'p1';
      // Jika petarung KO sedang memegang senjata curian, kembalikan ke pemiliknya
      const otherItem = this.items[other];
      if (otherItem && otherItem.holderSide === side) {
        this._returnToOwner(eng, otherItem, false);
      }
      // Jika senjata sendiri sedang terbang, bersihkan proyektil & jatuhkan rapi di lokasi
      const ownItem = this.items[side];
      if (ownItem && ownItem.state === 'flying') {
        this._purgeBoomerangs(eng, side);
        ownItem.state = 'held';
        ownItem.holderSide = side;
        this.syncFighter(deadFighter);
      }
    }

    update(eng, dt) {
      this.time += dt;
      const floorY = (eng && eng.floorY) || 900;
      const worldW = (eng && eng.worldW) || 2200;

      if (eng && eng.p1 && eng.p1.weaponDropImmune > 0) {
        eng.p1.weaponDropImmune = Math.max(0, eng.p1.weaponDropImmune - dt);
      }
      if (eng && eng.p2 && eng.p2.weaponDropImmune > 0) {
        eng.p2.weaponDropImmune = Math.max(0, eng.p2.weaponDropImmune - dt);
      }

      const sides = ['p1', 'p2'];
      for (let i = 0; i < sides.length; i++) {
        const item = this.items[sides[i]];
        if (!item) continue;
        if (item.pickupCd > 0) item.pickupCd = Math.max(0, item.pickupCd - dt);

        if (item.state === 'ground') {
          if (!item.grounded) {
            item.vy += 1950 * dt;
            item.x += item.vx * dt;
            item.y += item.vy * dt;
            item.rot += item.vrot * dt;
            if (item.x < 38) { item.x = 38; item.vx = Math.abs(item.vx) * 0.4; }
            if (item.x > worldW - 38) { item.x = worldW - 38; item.vx = -Math.abs(item.vx) * 0.4; }
            if (item.y >= floorY - 6) {
              item.y = floorY - 6;
              if (Math.abs(item.vy) > 165) {
                item.vy = -item.vy * 0.28;
                item.vx *= 0.6;
                item.vrot *= 0.5;
                if (eng && eng.playSfx) eng.playSfx('thud', { vol: 0.42, pitch: 1.35 });
              } else {
                item.vy = 0; item.vx = 0; item.vrot = 0;
                item.grounded = true;
                item.rot = 0.08;
              }
            }
          }
          if (!eng.finished) {
            item.timer -= dt;
            if (item.timer <= 0) {
              this._returnToOwner(eng, item, true);
            }
          }
        } else {
          // Jaga agar senjata tidak pernah tersangkut di state 'flying' tanpa proyektil aktif
          if (item.state === 'flying' && !this._hasFlyingBoomerang(eng, item.ownerSide)) {
            this.onProjectileEnd(eng, { isBoomerang: true, weaponOwnerSide: item.ownerSide });
          }
          // Senjata curian kembali otomatis setelah 8 detik (atau jika pencuri KO)
          if (item.holderSide && item.holderSide !== item.ownerSide) {
            const holder = this._fighterOf(eng, item.holderSide);
            item.timer -= dt;
            if (item.timer <= 0 || !holder || holder.dead) {
              this._returnToOwner(eng, item, !eng.finished);
            }
          }
        }
      }
    }

    drawGround(ctx, isLight, floorY) {
      if (!AH.Render || !AH.Render.drawWeaponShape) return;
      const sides = ['p1', 'p2'];
      for (let i = 0; i < sides.length; i++) {
        const item = this.items[sides[i]];
        if (!item || item.state !== 'ground') continue;
        const blink = item.timer < 1.5 && Math.floor(this.time * 12) % 2 === 0;
        const pulse = 0.72 + 0.28 * Math.sin(this.time * 6 + i);
        const s = (item.scale || 1) * 0.92;
        const fakeF = { aura: item.ownerAura, accent: item.ownerAccent, secondary: item.ownerSec };
        const ringCol = item.weaponId === 'hammer' ? '#60a5fa' : '#fde68a';

        ctx.save();
        if (AH.Render.drawGlow && !blink) {
          AH.Render.drawGlow(ctx, item.x, floorY - 2, 34 * pulse, ringCol, isLight ? 0.35 : 0.55);
        }
        // Cincin indikator sisa waktu kembali
        const frac = item.maxTimer > 0 ? clamp(item.timer / item.maxTimer, 0, 1) : 1;
        ctx.save();
        ctx.translate(item.x, floorY + 2);
        ctx.scale(1, 0.24);
        ctx.strokeStyle = ringCol;
        ctx.globalAlpha = blink ? 0.25 : 0.65;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 28, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
        ctx.stroke();
        ctx.restore();

        // Gambar senjata (set ganda untuk dual_sword & dagger)
        ctx.translate(item.x, item.y);
        ctx.globalAlpha = blink ? 0.45 : 1;
        if (item.weaponId === 'dual_sword' || item.weaponId === 'dagger') {
          ctx.save();
          ctx.rotate(item.rot - 0.18);
          ctx.translate(-12 * s, 0);
          AH.Render.drawWeaponShape(ctx, item.weaponId, s, fakeF, null, false);
          ctx.restore();
          ctx.save();
          ctx.rotate(item.rot + 0.18);
          ctx.translate(-8 * s, 3 * s);
          AH.Render.drawWeaponShape(ctx, item.weaponId, s, fakeF, null, true);
          ctx.restore();
        } else {
          ctx.rotate(item.rot);
          ctx.translate(-10 * s, 0);
          AH.Render.drawWeaponShape(ctx, item.weaponId, s, fakeF, null, false);
        }
        ctx.restore();
      }
    }
  }

  AH.Weapons = {
    FAMILY_MOVES,
    ACTIVE_FAMILIES,
    WEAPON_CLIPS_2A,
    getFamilyId,
    getEffectiveLv,
    getMasterCooldown,
    isMasterReady,
    canUseClip,
    isCombatWeapon,
    canDropWeapon,
    canStealWeapon,
    getTrailColor,
    chooseMove,
    onKeyEvent,
    create() {
      return new WeaponManager();
    }
  };
})();
