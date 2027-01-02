/**
 * js/sorcery-v2.js — Aether Hero: Origin (Tahap 4C)
 * Sistem Sorcery V2 (100% headless — tanpa DOM, Canvas, maupun AudioContext).
 *
 * Fokus pada 5 elemen aktif 2 hero Base (Andre: Sorcery V, Yaya Killer: Sorcery III):
 *   cosmic, void, light, telekinesis, energy.
 *
 * Semua titik asal proyektil/beam wajib melalui `RigAdapter.getBeamOrigin(f, originType)`
 * dan collision melalui `RigAdapter.getAnchor` / `RigAdapter.getBounds`.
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

  const ELEMENT_PALETTES = Object.freeze({
    cosmic: Object.freeze({ id: 'cosmic', name: 'Kosmik', core: '#fff7d6', mid: '#f5b841', edge: '#6d28d9' }),
    void: Object.freeze({ id: 'void', name: 'Void', core: '#f5e1ff', mid: '#9333ea', edge: '#1e1b4b' }),
    light: Object.freeze({ id: 'light', name: 'Cahaya', core: '#ffffff', mid: '#fde047', edge: '#f59e0b' }),
    telekinesis: Object.freeze({ id: 'telekinesis', name: 'Telekinesis', core: '#e0f2fe', mid: '#38bdf8', edge: '#2563eb' }),
    energy: Object.freeze({ id: 'energy', name: 'Energi', core: '#fff0f7', mid: '#ff4da6', edge: '#9d174d' })
  });

  const B_FAN_SPREADS = Object.freeze([-0.14, 0, 0.14]);
  const G2_Y_OFFSETS = Object.freeze([-22, 22]);
  const L2_SPECS = Object.freeze([
    Object.freeze({ perp: -7, back: 0, spd: 920, delay: 0 }),
    Object.freeze({ perp: 7, back: 16, spd: 860, delay: 0.08 })
  ]);

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function elemDmgMul(elem) {
    return (elem === 'energy' || (typeof elem === 'string' && elem.toLowerCase() === 'energy')) ? 1.08 : 1.0;
  }

  function elemLightKbBase(elem, isHeavy) {
    const isLight = elem === 'light' || (typeof elem === 'string' && elem.toLowerCase() === 'light');
    if (!isLight) return 0;
    const base = isHeavy ? 470 : 250;
    return base * 1.2;
  }

  function applyElemHitEffect(attacker, target, elem) {
    if (!elem || !attacker || !target) return;
    const e = typeof elem === 'string' ? elem.toLowerCase() : '';
    if (e === 'cosmic') {
      const maxEn = Number.isFinite(attacker.maxEn) ? attacker.maxEn : 100;
      const cur = Number.isFinite(attacker.en) ? attacker.en : 0;
      attacker.en = clamp(cur + 6, 0, maxEn);
    } else if (e === 'void') {
      const cur = Number.isFinite(target.en) ? target.en : 0;
      target.en = Math.max(0, cur - 10);
    } else if (e === 'telekinesis' && !target.dead) {
      const ax = Number.isFinite(attacker.x) ? attacker.x : 0;
      const tx = Number.isFinite(target.x) ? target.x : 0;
      const pullDir = ax >= tx ? 1 : -1;
      const curVx = Number.isFinite(target.vx) ? target.vx : 0;
      target.vx = curVx + pullDir * 120;
      if (target.state === 'hitstun' && Number.isFinite(target.hitstunTimer)) {
        target.hitstunTimer = Math.max(0, target.hitstunTimer + 0.06);
      }
    }
  }

  function getElementPalette(elemId) {
    const k = String(elemId || 'energy').toLowerCase();
    return ELEMENT_PALETTES[k] || ELEMENT_PALETTES.energy;
  }

  function createState() {
    return {
      projectiles: [],
      beams: [],
      beamStruggle: null,
      seq: 0
    };
  }

  function clearState(state) {
    if (!state) return;
    state.projectiles.length = 0;
    state.beams.length = 0;
    state.beamStruggle = null;
  }

  function pickElement(fighter, seq) {
    const list = fighter && fighter.hero && Array.isArray(fighter.hero.elements) && fighter.hero.elements.length
      ? fighter.hero.elements
      : ['energy'];
    return list[Math.abs(seq | 0) % list.length];
  }

  const PATTERN_WEIGHTS = Object.freeze({
    B1: 0.10, B2: 0.14, B3: 0.14, G1: 0.16, G2: 0.16, L1: 0.16, L2: 0.14
  });
  const FALLBACK_PATTERNS = Object.freeze([
    Object.freeze([]),
    Object.freeze([]),
    Object.freeze(['B1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1', 'G2', 'L1']),
    Object.freeze(['B1', 'B2', 'B3', 'G1', 'G2', 'L1', 'L2'])
  ]);

  function chooseSigPattern(fighter, rng) {
    const lv = Math.max(1, Math.min(5, Number(fighter && fighter.sorcery) || 1));
    const Roster = AHO.RosterV2;
    const table = (Roster && Roster.SORCERY_PATTERNS) || FALLBACK_PATTERNS;
    const pool = table[lv];
    if (!Array.isArray(pool) || pool.length === 0) return null;
    if (pool.length === 1) return pool[0];
    const r = typeof rng === 'function' ? rng() : Math.random();
    let total = 0;
    for (let i = 0; i < pool.length; i++) total += PATTERN_WEIGHTS[pool[i]] || 0.1;
    let acc = r * total;
    for (let i = 0; i < pool.length; i++) {
      acc -= PATTERN_WEIGHTS[pool[i]] || 0.1;
      if (acc <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function calcSorceryDamage(attacker, target, baseMult, Roster) {
    const atk = Math.max(10, Number(attacker && attacker.baseAtk) || 400);
    const lvMulArr = (Roster && Roster.SORCERY_LV_MUL) || [1.0, 1.0, 1.03, 1.06, 1.09, 1.12];
    const aLv = Math.max(1, Math.min(5, Number(attacker && attacker.sorcery) || 1));
    const tLv = Math.max(1, Math.min(5, Number(target && target.sorcery) || 1));
    let dmg = atk * baseMult * (lvMulArr[aLv] || 1.0);
    const ds = aLv - tLv;
    if (ds > 0) {
      const diffBase = (Roster && Roster.SORCERY_DIFF_BASE) || 1.06;
      dmg *= Math.pow(diffBase, ds);
    }
    return dmg;
  }

  /* Tinggi hover badan pemilik (f.hoverY). getBeamOrigin murni skeleton,
     jadi SorceryV2 yang menggeser asal proyektil/beam — satu sumber dengan
     RigAdapter.getAnchor dan renderer. */
  function hoverOf(fighter) {
    return (fighter && Number.isFinite(fighter.hoverY)) ? fighter.hoverY : 0;
  }

  function spawnSig(state, attacker, target, opts) {
    const o = opts || {};
    const Rig = AHO.RigAdapter;
    const Roster = AHO.RosterV2;
    const Engine = AHO.EngineV2;
    const floorY = (Engine && Engine.FLOOR_Y) || 900;
    const rng = typeof o.rng === 'function' ? o.rng : Math.random;

    const pattern = o.pattern || chooseSigPattern(attacker, rng);
    if (!pattern) return null;
    state.seq += 1;
    const elem = o.elem || pickElement(attacker, state.seq);
    const pal = getElementPalette(elem);

    const origType = (attacker.hero && attacker.hero.beamOrigin) || 'weapon';
    const origin = Rig.getBeamOrigin(attacker, origType);
    origin.y -= hoverOf(attacker);
    const tc = Rig.getAnchor(target, 'center');
    const predTime = clamp(Math.abs(tc.x - origin.x) / 760, 0.08, 0.42);
    const leadX = clamp(tc.x + (target.vx || 0) * predTime * 0.55, 60, ((Engine && Engine.WORLD_W) || 2200) - 60);
    const leadY = tc.y;

    const totalBase = calcSorceryDamage(attacker, target, pattern === 'L1' ? 1.85 : (pattern === 'G1' ? 1.55 : 1.35), Roster);
    const spawned = [];

    if (pattern === 'B2') {
      const spd = 760;
      const baseAng = Math.atan2(leadY - origin.y, leadX - origin.x);
      const spreads = [-0.14, 0, 0.14];
      for (let i = 0; i < spreads.length; i++) {
        const ang = baseAng + spreads[i];
        const p = {
          id: `${state.seq}_${i}`,
          owner: attacker.side,
          elem,
          pattern,
          pal,
          x: origin.x,
          y: origin.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 15,
          life: 1.85,
          maxLife: 1.85,
          dmg: totalBase * 0.42,
          hasHit: false
        };
        state.projectiles.push(p);
        spawned.push(p);
      }
    } else if (pattern === 'G1') {
      const worldW = (Engine && Engine.WORLD_W) || 2200;
      const frontMin = attacker.facing === 1 ? Math.max(attacker.x + 28, origin.x) : 60;
      const frontMax = attacker.facing === -1 ? Math.min(attacker.x - 28, origin.x) : worldW - 60;
      const pillarX = clamp(leadX, Math.min(frontMin, frontMax), Math.max(frontMin, frontMax));
      const p = {
        id: `${state.seq}_g`,
        owner: attacker.side,
        elem,
        pattern: 'G1',
        pal,
        x: pillarX,
        y: floorY - 12,
        vx: 0,
        vy: -540,
        radius: 34,
        pillarH: 185,
        life: 0.72,
        maxLife: 0.72,
        delay: 0.18,
        dmg: totalBase,
        hasHit: false
      };
      state.projectiles.push(p);
      spawned.push(p);
    } else if (pattern === 'L1') {
      const rawStartX = leadX - attacker.facing * 90;
      const startX = attacker.facing === 1
        ? Math.max(origin.x - 10, rawStartX)
        : Math.min(origin.x + 10, rawStartX);
      const startY = floorY - 380;
      const ang = Math.atan2(leadY - startY, leadX - startX);
      const spd = 560;
      const p = {
        id: `${state.seq}_l`,
        owner: attacker.side,
        elem,
        pattern: 'L1',
        pal,
        x: startX,
        y: startY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 44,
        life: 1.5,
        maxLife: 1.5,
        dmg: totalBase,
        hasHit: false
      };
      state.projectiles.push(p);
      spawned.push(p);
    } else if (pattern === 'B3') {
      const spd = 800;
      const baseAng = Math.atan2(leadY - origin.y, leadX - origin.x);
      for (let i = 0; i < B_FAN_SPREADS.length; i++) {
        const ang = baseAng + B_FAN_SPREADS[i];
        const p = {
          id: `${state.seq}_b3_${i}`,
          owner: attacker.side,
          elem,
          pattern: 'B3',
          pal,
          x: origin.x,
          y: origin.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 15,
          life: 1.85,
          maxLife: 1.85,
          dmg: totalBase * 0.45,
          hasHit: false
        };
        state.projectiles.push(p);
        spawned.push(p);
      }
    } else if (pattern === 'G2') {
      const spd = 780;
      for (let i = 0; i < G2_Y_OFFSETS.length; i++) {
        const sy = origin.y + G2_Y_OFFSETS[i];
        const ang = Math.atan2(leadY - sy, leadX - origin.x);
        const p = {
          id: `${state.seq}_g2_${i}`,
          owner: attacker.side,
          elem,
          pattern: 'G2',
          pal,
          x: origin.x,
          y: sy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 17,
          life: 1.85,
          maxLife: 1.85,
          dmg: totalBase * 0.6,
          hasHit: false
        };
        state.projectiles.push(p);
        spawned.push(p);
      }
    } else if (pattern === 'L2') {
      const baseAng = Math.atan2(leadY - origin.y, leadX - origin.x);
      const dirCos = Math.cos(baseAng);
      const dirSin = Math.sin(baseAng);
      const perpX = -dirSin;
      const perpY = dirCos;
      const fwdSign = leadX >= origin.x ? 1 : -1;
      for (let i = 0; i < L2_SPECS.length; i++) {
        const sp = L2_SPECS[i];
        const sx = origin.x + perpX * sp.perp - fwdSign * sp.back;
        const sy = origin.y + perpY * sp.perp;
        const p = {
          id: `${state.seq}_l2_${i}`,
          owner: attacker.side,
          elem,
          pattern: 'L2',
          pal,
          x: sx,
          y: sy,
          vx: dirCos * sp.spd,
          vy: dirSin * sp.spd,
          radius: 15,
          life: 1.75,
          maxLife: 1.75,
          delay: sp.delay,
          dmg: totalBase * 0.6,
          hasHit: false
        };
        state.projectiles.push(p);
        spawned.push(p);
      }
    } else {
      const spd = 840;
      const ang = Math.atan2(leadY - origin.y, leadX - origin.x);
      const p = {
        id: `${state.seq}_b1`,
        owner: attacker.side,
        elem,
        pattern: 'B1',
        pal,
        x: origin.x,
        y: origin.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 22,
        life: 1.9,
        maxLife: 1.9,
        dmg: totalBase,
        hasHit: false
      };
      state.projectiles.push(p);
      spawned.push(p);
    }

    return { elem, pal, pattern, origin, projectiles: spawned };
  }

  function resolveUltOriginType(attacker) {
    const heroOrig = attacker && attacker.hero && (attacker.hero.ultBeamOrigin || attacker.hero.beamOrigin);
    if (heroOrig === 'eyes' || heroOrig === 'hands' || heroOrig === 'hand') return heroOrig;
    if (heroOrig === 'weapon' && attacker.weapon && attacker.weapon !== 'none' && !attacker.weaponThrown) {
      return 'weapon';
    }
    return 'hands';
  }

  function spawnUltBeam(state, attacker, target, opts) {
    const o = opts || {};
    const Rig = AHO.RigAdapter;
    const Roster = AHO.RosterV2;

    state.seq += 1;
    const elem = o.elem || pickElement(attacker, state.seq);
    const pal = getElementPalette(elem);
    const origType = resolveUltOriginType(attacker);
    const origin = Rig.getBeamOrigin(attacker, origType);
    origin.y -= hoverOf(attacker);
    const tc = Rig.getAnchor(target, 'center');
    const dy = tc.y - origin.y;
    const dx = tc.x - origin.x;
    const ang = Math.abs(dx) > 20 ? Math.atan2(clamp(dy, -120, 120), dx) : (attacker.facing === 1 ? 0 : Math.PI);

    const dmg = calcSorceryDamage(attacker, target, 3.10, Roster);
    const beam = {
      id: `beam_${state.seq}`,
      owner: attacker.side,
      elem,
      pal,
      x: origin.x,
      y: origin.y,
      angle: ang,
      facing: attacker.facing,
      length: 0,
      maxLength: 1050,
      width: attacker.sorcery >= 5 ? 36 : 28,
      life: 0.92,
      maxLife: 0.92,
      hitDone: false,
      dmg,
      inStruggle: false
    };
    state.beams.push(beam);
    return { elem, pal, origin, beam };
  }

  function distPointToSeg(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq <= 1e-6) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
  }

  function step(state, dt, p1, p2, engine) {
    if (!state || dt <= 0) return;
    const Rig = AHO.RigAdapter;
    const rng = (engine && engine.rng) || Math.random;
    const worldW = (AHO.EngineV2 && AHO.EngineV2.WORLD_W) || 2200;
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;

    // 1. Active Beam Struggle
    if (state.beamStruggle) {
      const bs = state.beamStruggle;
      bs.elapsed += dt;
      const u = clamp(bs.elapsed / bs.duration, 0, 1);
      const powerRatio = bs.p1Power / Math.max(1, bs.p1Power + bs.p2Power);
      const osc = Math.sin(bs.elapsed * 22) * 0.035;
      bs.ratio = clamp(0.5 + (powerRatio - 0.5) * u * 1.9 + osc, 0.14, 0.86);
      bs.cx = bs.p1Beam.x + (bs.p2Beam.x - bs.p1Beam.x) * bs.ratio;
      bs.cy = bs.p1Beam.y + (bs.p2Beam.y - bs.p1Beam.y) * bs.ratio;
      bs.p1Beam.length = Math.hypot(bs.cx - bs.p1Beam.x, bs.cy - bs.p1Beam.y);
      bs.p2Beam.length = Math.hypot(bs.cx - bs.p2Beam.x, bs.cy - bs.p2Beam.y);

      if (bs.elapsed >= bs.duration) {
        const winner = bs.p1Power >= bs.p2Power ? p1 : p2;
        const loser = winner === p1 ? p2 : p1;
        const winBeam = winner === p1 ? bs.p1Beam : bs.p2Beam;
        const bsRes = engine.applyDamage(winner, loser, winBeam.dmg * 1.18 * elemDmgMul(winBeam.elem), {
          tier: 'ult',
          isHeavy: true,
          isMelee: false,
          elem: winBeam.elem,
          kbBase: elemLightKbBase(winBeam.elem, true),
          guardMulOverride: GUARD_BEAM_MUL,
          unparryable: true,
          noDodge: true
        });
        if (bsRes && bsRes.hit) applyElemHitEffect(winner, loser, winBeam.elem);
        loser.vx = winner.facing * 520;
        loser.vy = Math.min(loser.vy, -320);
        loser.grounded = false;
        engine._emit('beamWin', {
          winner: winner.side,
          loser: loser.side,
          elem: winBeam.elem,
          x: bs.cx,
          y: bs.cy
        });
        engine._emit('impactFrame', { dur: 0.055, dark: true });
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
          b1.inStruggle = true;
          b2.inStruggle = true;
          b1.hitDone = true;
          b2.hitDone = true;
          const cx = (b1.x + b2.x) * 0.5;
          const cy = (b1.y + b2.y) * 0.5;
          state.beamStruggle = {
            duration: BEAM_STRUGGLE_DUR,
            elapsed: 0,
            cx,
            cy,
            p1Power,
            p2Power,
            p1Beam: b1,
            p2Beam: b2,
            ratio: 0.5
          };
          engine._emit('beamStruggle', { x: cx, y: cy, p1Elem: b1.elem, p2Elem: b2.elem });
          engine._emit('impactFrame', { dur: 0.052, dark: true });
          return;
        }
      }
    }

    // 3. Step projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      if (pr.delay && pr.delay > 0) {
        pr.delay -= dt;
        continue;
      }
      pr.life -= dt;
      if (pr.life <= 0) {
        state.projectiles.splice(i, 1);
        continue;
      }
      if (pr.pattern === 'G1') {
        // Ground pillar stays at target X and rises upward
        pr.y = Math.max(floorY - pr.pillarH, pr.y + pr.vy * dt * 0.25);
      } else {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
      }

      if (pr.x < -120 || pr.x > worldW + 120 || pr.y > floorY + 80) {
        state.projectiles.splice(i, 1);
        continue;
      }

      if (!pr.hasHit && !engine.finished) {
        const attacker = pr.owner === 'p1' ? p1 : p2;
        const target = pr.owner === 'p1' ? p2 : p1;
        const tc = Rig.getAnchor(target, 'center');
        const tr = Rig.getBounds(target).radius;
        let hit = false;
        if (pr.pattern === 'G1') {
          hit = Math.abs(tc.x - pr.x) <= pr.radius + tr && tc.y >= floorY - pr.pillarH - tr;
        } else {
          hit = Math.hypot(tc.x - pr.x, tc.y - pr.y) <= pr.radius + tr;
        }
        if (hit) {
          pr.hasHit = true;
          const prHeavy = pr.pattern === 'L1';
          const prRes = engine.applyDamage(attacker, target, pr.dmg * elemDmgMul(pr.elem), {
            tier: 'sig',
            isHeavy: prHeavy,
            isMelee: false,
            elem: pr.elem,
            kbBase: elemLightKbBase(pr.elem, prHeavy),
            guardMulOverride: GUARD_BEAM_MUL,
            unparryable: true,
            fromX: pr.x
          });
          if (prRes && prRes.hit) applyElemHitEffect(attacker, target, pr.elem);
          if (pr.pattern !== 'G1') {
            state.projectiles.splice(i, 1);
          }
        }
      }
    }

    // 4. Step standalone beams
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const b = state.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        state.beams.splice(i, 1);
        continue;
      }
      const attacker = b.owner === 'p1' ? p1 : p2;
      if (attacker && !attacker.dead && attacker.state === 'cast') {
        const oPt = Rig.getBeamOrigin(attacker, resolveUltOriginType(attacker));
        b.x = oPt.x;
        b.y = oPt.y - hoverOf(attacker);
      }
      const growSpeed = 2800;
      b.length = Math.min(b.maxLength, b.length + growSpeed * dt);

      if (!b.hitDone && b.length > 80 && !engine.finished) {
        const target = b.owner === 'p1' ? p2 : p1;
        const tc = Rig.getAnchor(target, 'center');
        const tr = Rig.getBounds(target).radius;
        const ex = b.x + Math.cos(b.angle) * b.length;
        const ey = b.y + Math.sin(b.angle) * b.length;
        const d = distPointToSeg(tc.x, tc.y, b.x, b.y, ex, ey);
        if (d <= b.width * 0.65 + tr) {
          b.hitDone = true;
          const bRes = engine.applyDamage(attacker, target, b.dmg * elemDmgMul(b.elem), {
            tier: 'ult',
            isHeavy: true,
            isMelee: false,
            elem: b.elem,
            kbBase: elemLightKbBase(b.elem, true),
            guardMulOverride: GUARD_BEAM_MUL,
            unparryable: true,
            noDodge: true,
            fromX: b.x
          });
          if (bRes && bRes.hit) applyElemHitEffect(attacker, target, b.elem);
          engine._emit('impactFrame', { dur: 0.052, dark: true });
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
    getElementPalette,
    createState,
    clearState,
    pickElement,
    chooseSigPattern,
    calcSorceryDamage,
    spawnSig,
    spawnUltBeam,
    step
  };
})(window);
