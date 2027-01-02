/**
 * js/ai-v2.js — Aether Hero: Origin (Fase 2: Otak AI Priority State Machine)
 * 100% headless — tanpa DOM, Canvas, AudioContext, Set, maupun Map (aman di Node VM).
 * Diadaptasi dari Aether Hero 1 (js/ai.js).
 *
 * Fitur:
 *   - Pemindaian ancaman proyektil (findThreat) + predictive aim (gravitasi-aware)
 *   - Hindar zona sihir (G1, G2, L1, L2, B2, TK_LIFT_TELE) dengan reaksi manusiawi
 *     (reactWin 0.24-0.44s, dodgeProb 0.34-0.72, dikunci per zona via aiDecision[side])
 *   - Spacing arketipe: zoner (kiting 320-540 + kabur pojok), brawler, assassin, duelist
 *   - Terbang 2D sejati (wantFly + moveY) + anti-cheese hover tracker (6.2s/5 zoner, 4.0s/3 melee)
 *   - Counter-Ult reaction, kejar/pungut senjata jatuh, anti-air (super-jump & rock throw)
 *   - Profil khusus: isHeavyBruiser & isLv1PureMelee (Genderuwo ala Hulk AH1),
 *     serta hasBasicRanged / tech (Emperor ala Iron Man AH1 & zoner Andre)
 *
 * Global namespace: window.AHO.AiV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const COSTS = { basic: 0, sig: 25, ult: 65, dash: 8, vanish: 12 };

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function centerOf(f) {
    const Rig = AHO.RigAdapter;
    if (Rig && f) return Rig.getAnchor(f, 'center');
    const hov = (f && Number.isFinite(f.hoverY)) ? f.hoverY : 0;
    return { x: (f && f.x) || 0, y: ((f && f.y) || 900) - 64 - hov };
  }

  function boundsOf(f) {
    const Rig = AHO.RigAdapter;
    if (Rig && f) return Rig.getBounds(f);
    return { radius: 34, height: 130, meleeReach: 110 };
  }

  function hoverOf(f) {
    return (f && Number.isFinite(f.hoverY)) ? f.hoverY : 0;
  }

  function hasGadget(f, id) {
    if (!f || !id) return false;
    const g = f.gadgets || (f.hero && f.hero.gadgets);
    return Array.isArray(g) && g.indexOf(id) !== -1;
  }

  function hasBasicRanged(f) {
    if (!f) return false;
    if (f.archetype === 'zoner') return true;
    if (f.id === 'emperor' || f.id === 'iron_man' || hasGadget(f, 'tech')) return true;
    return false;
  }

  function isHeavyBruiser(f) {
    if (!f) return false;
    return f.id === 'genderuwo' || f.id === 'hulk' || (f.hitScale || 1) >= 1.2 ||
      (f.hero && (f.hero.thick || 1) >= 1.25);
  }

  function isAgileFighter(f) {
    if (!f) return false;
    return f.archetype === 'assassin' || f.archetype === 'duelist' ||
      f.mobility === 'hybrid' || (f.mastery || 0) >= 3 || (f.speed || 70) >= 88;
  }

  function isLv1PureMelee(f) {
    if (!f) return false;
    if ((f.sorcery || 1) > 1) return false;
    if (hasGadget(f, 'tech') || hasGadget(f, 'webbing')) return false;
    if (hasBasicRanged(f)) return false;
    return true;
  }

  function canFlyNow(f) {
    return Boolean(f && (f.mobility === 'flight' || f.flight) && (f.flightLockTimer || 0) <= 0);
  }

  function canUseMaster(f) {
    if (!f || f.dead) return false;
    if (!f.weapon || f.weapon === 'none' || f.weaponThrown || f.disarmed) return false;
    return (f.weaponLv || 1) >= 3;
  }

  function estimateProjSpeed(f) {
    if (!f) return 680;
    if (hasGadget(f, 'tech')) return 780;
    const elems = (f.hero && f.hero.elements) || [];
    if (elems.indexOf('lightning') !== -1 || elems.indexOf('light') !== -1) return 800;
    if (isLv1PureMelee(f)) return 680;
    return 720;
  }

  function ensureMem(f, rng) {
    if (!f.ai || typeof f.ai !== 'object') f.ai = {};
    const m = f.ai;
    if (m._v2) return m;
    m._v2 = true;
    m.thinkTimer = 0;
    m.guardHold = 0;
    m.guardCd = 0;
    m.retreatTimer = 0;
    m.escapeCd = 0;
    m.projDodgeCd = 0;
    m.ultReactCd = 0;
    m.antiAirJumpCd = 0;
    m.rangedCd = 0;
    m.throwCd = 0;
    m.airHoverTime = 0;
    m.airShots = 0;
    m.engageTimer = 0;
    m.preferredShift = (rng() - 0.5) * 32;
    m.desiredAlt = 85 + rng() * 95;
    m.replanTimer = 1.0 + rng() * 1.2;
    m.strafeSign = f.side === 'p1' ? 1 : -1;
    m.state = 'idle';
    return m;
  }

  function getAtkPhase(f) {
    if (!f || f.state !== 'attack' || !f.attack) return 'none';
    const a = f.attack;
    if (a.elapsed < a.hitOn) return 'windup';
    if (a.elapsed <= a.hitOff) return 'active';
    return 'recovery';
  }

  function findThreat(f, projectiles, rng) {
    if (!Array.isArray(projectiles) || !projectiles.length) return null;
    const fc = centerOf(f);
    const s = f.scale || 1.0;
    // Revisi #2: jangkauan & jendela reaksi manusiawi agar AI tidak membaca masa depan
    const scanR = 210 + (f.skill || 70) * 0.95;
    const reactProb = clamp(0.16 + ((f.skill || 70) / 100) * 0.24, 0.16, 0.40);
    const rFn = typeof rng === 'function' ? rng : Math.random;
    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p || p.owner === f.side || (p.delay && p.delay > 0)) continue;
      const rad = p.radius || p.r || 10;
      const dx = fc.x - p.x;
      const dy = fc.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > scanR + rad) continue;

      const pspd = Math.hypot(p.vx || 0, p.vy || 0);
      if (pspd < 25) continue;

      const dot = (dx * p.vx + dy * p.vy) / (Math.max(1, dist) * pspd);
      if (dot < 0.62) continue;

      const tHit = dist / pspd;
      if (tHit > 0.30) continue;

      // Kunci keputusan per proyektil sekali saja (tidak re-roll 60x/detik!)
      if (!p.aiDec) p.aiDec = Object.create(null);
      if (p.aiDec[f.side] === undefined) {
        p.aiDec[f.side] = rFn() < reactProb;
      }
      if (!p.aiDec[f.side]) continue;

      const cx = p.x + p.vx * tHit;
      const cy = p.y + p.vy * tHit;
      const missDist = Math.hypot(fc.x - cx, fc.y - cy);
      const hitRad = 44 * s + rad + 20;
      if (missDist > hitRad) continue;

      const weight = p.tier === 'ult' ? 0.5 : (p.tier === 'sig' ? 0.78 : 1.0);
      const score = tHit * weight;
      if (score < bestScore) {
        bestScore = score;
        best = {
          proj: p,
          dist,
          tHit,
          projAngle: Math.atan2(p.vy, p.vx),
          isHeavy: p.tier === 'ult' || p.tier === 'sig' || (p.power || 1) >= 2.2
        };
      }
    }
    return best;
  }

  function computePredictiveAim(f, opp, projSpeed, origin, floorY) {
    const fc = origin || centerOf(f);
    if (!opp || opp.dead) return f && f.facing === -1 ? Math.PI : 0;
    const oc = centerOf(opp);
    const dx = oc.x - fc.x;
    const dy = oc.y - fc.y;
    const dist = Math.hypot(dx, dy);
    const spd = Math.max(220, projSpeed || 680);
    const t = clamp(dist / spd, 0.03, 0.65);
    const skillBonus = f.archetype === 'zoner' ? 0.0058 : 0.0052;
    const lead = clamp(0.48 + (f.skill || 70) * skillBonus, 0.48, 0.96);

    let tx = oc.x + (opp.vx || 0) * t * lead;
    let ty = oc.y + (opp.vy || 0) * t * lead;

    if (!opp.grounded && !opp.flying) {
      const g = (opp.vy || 0) > 0 ? 3350 : 2100;
      ty += 0.5 * g * t * t * lead * 0.34;
      ty = Math.min(ty, (floorY || 900) - 26);
    }
    return Math.atan2(ty - fc.y, tx - fc.x);
  }

  function makeOutput(aimAngle) {
    return {
      moveX: 0,
      moveY: 0,
      jump: false,
      superJump: false,
      crouch: false,
      guard: false,
      attack: false,
      ranged: false,
      throwRock: false,
      dash: false,
      dashAngle: null,
      wantFly: null,
      sig: false,
      ult: false,
      move: null,
      aimAngle: aimAngle || 0,
      state: 'idle'
    };
  }

  function decide(f, opp, world, dt, rngFn) {
    const rng = typeof rngFn === 'function' ? rngFn : Math.random;
    const d = clamp(Number(dt) || 0, 0, 0.05);
    const out = makeOutput(0);
    if (!f || !opp || f.dead || opp.dead || (world && world.finished) || d <= 0) {
      return out;
    }

    const W = (world && world.w) || 2200;
    const floorY = (world && world.floorY) || 900;
    const time = (world && world.time) || 0;
    const mem = ensureMem(f, rng);

    // Tick AI memory timers
    mem.thinkTimer = Math.max(0, mem.thinkTimer - d);
    mem.guardCd = Math.max(0, mem.guardCd - d);
    mem.retreatTimer = Math.max(0, mem.retreatTimer - d);
    mem.escapeCd = Math.max(0, mem.escapeCd - d);
    mem.projDodgeCd = Math.max(0, (mem.projDodgeCd || 0) - d);
    mem.ultReactCd = Math.max(0, (mem.ultReactCd || 0) - d);
    mem.antiAirJumpCd = Math.max(0, mem.antiAirJumpCd - d);
    mem.rangedCd = Math.max(0, mem.rangedCd - d);
    mem.throwCd = Math.max(0, mem.throwCd - d);
    mem.engageTimer = Math.max(0, mem.engageTimer - d);
    mem.replanTimer -= d;
    if (mem.replanTimer <= 0) {
      mem.replanTimer = 1.1 + rng() * 1.3;
      mem.preferredShift = (rng() - 0.5) * 34;
      mem.desiredAlt = 85 + rng() * 95;
      if (rng() < 0.35) mem.strafeSign = -mem.strafeSign;
    }

    const fc = centerOf(f);
    const oc = centerOf(opp);
    const fb = boundsOf(f);
    const ob = boundsOf(opp);
    const dx = oc.x - fc.x;
    const dy = oc.y - fc.y;
    const absDx = Math.abs(dx);
    const dist = Math.hypot(dx, dy);
    const dirX = dx >= 0 ? 1 : -1;
    const directAngle = Math.atan2(dy, dx);
    const myAlt = Math.max(0, floorY - (f.y || floorY) + hoverOf(f));
    const oppAlt = Math.max(0, floorY - (opp.y || floorY) + hoverOf(opp));
    const heightDiff = oppAlt - myAlt; // > 0 means opponent is higher

    const meleeReach = fb.meleeReach + ob.radius * 0.55;
    const arch = f.archetype || 'brawler';
    const isZoner = arch === 'zoner';
    const isDuelist = arch === 'duelist';
    const isMelee = !isZoner;
    const bruiser = isHeavyBruiser(f);
    const agile = isAgileFighter(f);
    const flyer = canFlyNow(f);
    const pureLv1 = isLv1PureMelee(f);
    const canRanged = hasBasicRanged(f);
    const oppIsZoner = opp.archetype === 'zoner' || (hasBasicRanged(opp) && dist > 260);
    const oppApproaching = ((opp.vx || 0) * (-dirX)) > 90;

    // Anti-cheese hover tracker for flying heroes
    if (f.flying && myAlt > 85) {
      mem.airHoverTime += d;
      const maxHover = isZoner ? 6.2 : 4.0;
      const maxShots = isZoner ? 5 : 3;
      if ((mem.airHoverTime > maxHover || mem.airShots >= maxShots) && mem.engageTimer <= 0) {
        mem.engageTimer = isZoner ? (1.8 + rng() * 0.9) : (2.8 + rng() * 1.1);
        mem.airHoverTime = 0;
        mem.airShots = 0;
      }
    } else {
      mem.airHoverTime = Math.max(0, mem.airHoverTime - d * 1.8);
    }

    out.aimAngle = computePredictiveAim(f, opp, estimateProjSpeed(f), fc, floorY);
    out.dashAngle = directAngle;

    const myPhase = getAtkPhase(f);
    const myCasting = f.state === 'cast' || Boolean(f.pendingCast);

    // 0. If currently in active combo, allow clean cancel chaining
    if (f.state === 'attack' && f.attack) {
      if (f.attack.step < 2 && f.attack.elapsed >= f.attack.cancelOn * 0.85 && absDx <= meleeReach + 24 && Math.abs(dy) < 110) {
        out.attack = true;
      } else if (f.attack.step === 2 && f.attack.elapsed >= f.attack.duration * 0.78 && !bruiser) {
        mem.retreatTimer = isDuelist ? (0.28 + rng() * 0.24) : (0.36 + rng() * 0.30);
      }
      out.state = 'attack';
      mem.state = 'attack';
      return out;
    }

    if (myCasting || myPhase === 'windup' || myPhase === 'active' ||
        f.state === 'knockdown' || f.state === 'getup' || f.state === 'hitstun' ||
        f.state === 'stun' || f.state === 'held' || f.state === 'parry' || f.state === 'evade') {
      out.state = f.state;
      mem.state = f.state;
      return out;
    }

    const oppPhase = getAtkPhase(opp);
    const oppInvuln = (opp.invulnTimer || 0) > 0.08;
    const oppCasting = opp.state === 'cast' || Boolean(opp.pendingCast);
    const oppCastingUlt = oppCasting && opp.castKind === 'ult';
    const oppHeavyWindup = oppPhase === 'windup' && Boolean(opp.attack && opp.attack.isHeavy);
    const oppCloseThreat = (oppPhase === 'windup' || oppPhase === 'active') && absDx < ob.meleeReach + fb.radius * 1.15 && Math.abs(dy) < 105;
    const oppDowned = opp.state === 'knockdown' || opp.state === 'getup';
    const oppVulnerable = !oppInvuln && Boolean(
      oppPhase === 'recovery' ||
      opp.state === 'stun' ||
      opp.state === 'hitstun' ||
      opp.state === 'held' ||
      opp.tumble
    );
    const threat = mem.projDodgeCd <= 0 ? findThreat(f, world && world.projectiles, rng) : null;

    // Continue active guard hold if danger persists
    if (mem.guardHold > 0) {
      mem.guardHold -= d;
      if ((threat || oppCloseThreat || oppCasting) && (f.grounded || f.flying)) {
        out.guard = true;
        out.state = 'guard';
        mem.state = 'guard';
        if (mem.guardHold <= 0) mem.guardCd = isDuelist ? 0.55 : 0.85;
        return out;
      }
      mem.guardHold = 0;
    }

    const hpRatio = f.hp / Math.max(1, f.maxHp);
    const oppHpRatio = opp.hp / Math.max(1, opp.maxHp);
    const enRatio = f.en / Math.max(1, f.maxEn);
    const nearLeftWall = f.x < 200;
    const nearRightWall = f.x > W - 200;
    const cornered = (nearLeftWall && dirX === 1) || (nearRightWall && dirX === -1);
    const reflex = clamp(0.45 + ((f.skill || 70) / 100) * 0.45 + (f.mastery || 0) * 0.05, 0.4, 1.0);

    // =========================================================================
    // 1. AVOID SORCERY ZONES (G1, G2, L1, L2, B2, TK_LIFT_TELE)
    // =========================================================================
    const zones = world && world.sorceryZones;
    if (Array.isArray(zones) && zones.length) {
      const reactWin = clamp(0.14 + ((f.skill || 70) / 100) * 0.14, 0.14, 0.28);
      const dodgeProb = clamp(0.16 + ((f.skill || 70) / 100) * 0.26, 0.16, 0.42);
      const wantsToAvoid = (z) => {
        if (!z.aiDecision) return rng() < dodgeProb;
        if (z.aiDecision[f.side] === undefined) {
          z.aiDecision[f.side] = rng() < dodgeProb;
        }
        return z.aiDecision[f.side];
      };
      let bestZ = null;
      let bestUrg = Infinity;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (!z || z.ownerSide === f.side || z.phase === 'residue') continue;
        if (z.kind === 'G1' || z.kind === 'L1' || z.kind === 'L2' || z.kind === 'TK_LIFT_TELE') {
          const dxZ = Math.abs((f.x || 0) - z.x);
          if (dxZ < z.r + 34) {
            if (z.kind === 'G1' && myAlt > (z.h || 230) + 12) continue;
            const urg = z.phase === 'active' ? 0.05 : z.timer;
            if (urg <= reactWin && wantsToAvoid(z) && urg < bestUrg) { bestUrg = urg; bestZ = z; }
          }
        } else if (z.kind === 'G2') {
          const rel = (f.x || 0) - z.x;
          const approaching = rel * z.dir > -16 && Math.abs(rel) < 155;
          if (approaching && myAlt < (z.h || 80) + 16 && wantsToAvoid(z)) {
            const urg = Math.abs(rel) / Math.max(140, z.speed || 500);
            if (urg < bestUrg) { bestUrg = urg; bestZ = z; }
          }
        } else if (z.kind === 'B2') {
          const ddx = fc.x - z.x;
          const ddy = fc.y - z.y;
          const dd = Math.hypot(ddx, ddy);
          if (dd < (z.range || 320) + 22 && Math.abs(normAngle(Math.atan2(ddy, ddx) - z.angle)) < (z.halfAngle || 0.38) + 0.14) {
            if (wantsToAvoid(z) && 0.2 < bestUrg) { bestUrg = 0.2; bestZ = z; }
          }
        }
      }
      if (bestZ) {
        if (bestZ.kind === 'G2') {
          if (flyer) {
            out.wantFly = true;
            out.moveY = -1;
            out.moveX = dirX * 0.4;
          } else if (f.grounded && f.jumpCd <= 0) {
            out.jump = true;
            out.moveX = isMelee ? dirX * 0.7 : -dirX * 0.5;
          }
          out.state = 'avoid_zone';
          mem.state = 'avoid_zone';
          return out;
        }
        if (bestZ.kind === 'B2') {
          if (f.grounded && f.jumpCd <= 0 && cornered) {
            out.jump = true;
            out.moveX = dirX;
          } else {
            out.moveX = cornered ? dirX * 0.6 : -dirX;
          }
          out.state = 'avoid_zone';
          mem.state = 'avoid_zone';
          return out;
        }
        let escDir = (f.x || 0) >= bestZ.x ? 1 : -1;
        if (escDir === -1 && f.x < 140) escDir = 1;
        if (escDir === 1 && f.x > W - 140) escDir = -1;
        out.moveX = escDir;
        if (bestZ.kind === 'G1' && flyer) {
          out.wantFly = true;
          out.moveY = -0.85;
        } else if (bestUrg < 0.28 && f.dashCd <= 0 && f.en >= COSTS.dash) {
          out.dashAngle = escDir === 1 ? 0 : Math.PI;
          out.dash = true;
        }
        out.state = 'avoid_zone';
        mem.state = 'avoid_zone';
        return out;
      }
    }

    // =========================================================================
    // 2. PRIORITY DEFENSE (PROJECTILES & CLOSE MELEE)
    // =========================================================================
    if (threat || (oppCloseThreat && (oppHeavyWindup || oppPhase === 'windup'))) {
      const imminentProj = Boolean(threat && threat.tHit < 0.22);
      const imminentMelee = Boolean(oppCloseThreat && (oppHeavyWindup || rng() < reflex * d * 14));

      // 2a. Guard / Parry (duelist & high mastery prefer parrying)
      const guardReady = mem.guardCd <= 0 && (f.grounded || f.flying);
      const guardBias = (isDuelist ? 0.52 : (bruiser ? 0.30 : 0.28)) + (f.mastery || 0) * 0.06;
      if (guardReady && (imminentProj || oppCloseThreat) && rng() < guardBias * d * 20) {
        out.guard = true;
        mem.guardHold = isDuelist ? 0.24 : 0.18;
        if (threat) mem.projDodgeCd = 1.25 + rng() * 0.45;
        out.state = 'guard';
        mem.state = 'guard';
        return out;
      }

      // 2b. Controlled Salto Flip evade (only vs heavy windup or heavy projectile, low frequency)
      if (agile && f.grounded && f.salto_flipCd <= 0 && f.en >= 10 &&
          (oppHeavyWindup || (threat && threat.isHeavy && threat.tHit < 0.30)) &&
          rng() < d * 4.5) {
        out.move = 'salto_flip';
        out.state = 'evade';
        mem.state = 'evade';
        return out;
      }

      // 2c. Dash / Jump dodge (bruiser tanks light projectiles at close range)
      const tankThrough = bruiser && threat && !threat.isHeavy && dist < 195 && hpRatio > 0.36;
      if ((imminentProj || imminentMelee) && !tankThrough) {
        if (f.dashCd <= 0 && f.en >= COSTS.dash) {
          if (flyer && (f.flying || !f.grounded)) {
            const evadeUp = myAlt < 340 ? -0.78 : 0.62;
            const horiz = (isMelee && oppIsZoner) ? dirX * 0.9 : (cornered ? dirX * 0.85 : -dirX * 0.65);
            out.dashAngle = Math.atan2(evadeUp, horiz);
          } else if (isMelee && threat && dist > 140) {
            out.dashAngle = dirX > 0 ? 0 : Math.PI;
          } else if (cornered) {
            out.dashAngle = dirX > 0 ? -0.68 : -Math.PI + 0.68;
          } else {
            out.dashAngle = dirX > 0 ? Math.PI : 0;
          }
          out.dash = true;
          out.moveX = Math.cos(out.dashAngle);
          out.moveY = Math.sin(out.dashAngle);
          if (threat) mem.projDodgeCd = 1.35 + rng() * 0.55;
          out.state = 'dodge';
          mem.state = 'dodge';
          return out;
        }
        if (threat && !threat.isHeavy && f.grounded && f.jumpCd <= 0 && Math.abs(Math.sin(threat.projAngle)) < 0.45) {
          out.jump = true;
          out.moveX = isMelee ? dirX : (cornered ? dirX * 0.8 : -dirX * 0.35);
          mem.projDodgeCd = 1.2 + rng() * 0.45;
          out.state = 'dodge';
          mem.state = 'dodge';
          return out;
        }
      }
    }

    // =========================================================================
    // 3. COUNTER ULTIMATE REACTION
    // =========================================================================
    if (oppCastingUlt && !oppInvuln) {
      if (f.ultCd <= 0 && f.en >= COSTS.ult && (!pureLv1 || dist < 350) && ((f.skill || 70) >= 56 || hpRatio < 0.55 || isZoner)) {
        out.ult = true;
        out.state = 'counter_ult';
        mem.state = 'counter_ult';
        return out;
      }
      if (mem.ultReactCd <= 0 && f.dashCd <= 0 && f.en >= COSTS.dash) {
        mem.ultReactCd = 2.2;
        if (rng() < 0.42) {
          out.dashAngle = flyer ? (myAlt < 220 ? -Math.PI * 0.42 : Math.PI * 0.35) : (dirX > 0 ? -0.9 : -Math.PI + 0.9);
          out.dash = true;
          if (f.grounded) out.jump = true;
          out.state = 'dodge';
          mem.state = 'dodge';
          return out;
        }
      }
    }

    // =========================================================================
    // 4. SEEK OWN DROPPED WEAPON
    // =========================================================================
    const dropped = world && world.droppedWeapons;
    if ((f.weaponThrown || !f.weapon || f.weapon === 'none') && !f.weaponStolen && Array.isArray(dropped) && dropped.length && !oppCastingUlt) {
      let ownW = null;
      for (let i = 0; i < dropped.length; i++) {
        const dw = dropped[i];
        if (!dw || !dw.grounded || !dw.canPickup) continue;
        const isOwn = dw.side === f.side;
        const canSteal = !isOwn && dw.weapon !== 'hammer' && Math.abs(dw.x - f.x) <= 340;
        if (isOwn) { ownW = dw; break; }
        if (canSteal && !ownW) ownW = dw;
      }
      if (ownW) {
        const dxW = ownW.x - f.x;
        if (Math.abs(dxW) <= 560) {
          out.moveX = dxW >= 0 ? 1 : -1;
          if (f.flying && myAlt > 60) {
            out.moveY = 0.9;
            out.wantFly = false;
          }
          if (Math.abs(dxW) > 190 && f.dashCd <= 0 && f.en >= COSTS.dash + 10) {
            out.dashAngle = dxW >= 0 ? 0 : Math.PI;
            out.dash = true;
          }
          out.state = 'seek_weapon';
          mem.state = 'seek_weapon';
          return out;
        }
      }
    }

    // =========================================================================
    // 5. ANTI-AIR (OPPONENT HIGH ABOVE)
    // =========================================================================
    const oppIsHigh = heightDiff > 85 && !opp.grounded;
    if (oppIsHigh && !f.flying) {
      out.state = 'anti_air';
      mem.state = 'anti_air';
      if (flyer) {
        out.wantFly = true;
        out.moveX = isZoner ? (absDx > 500 ? dirX : (absDx < 280 ? -dirX : 0)) : dirX * (absDx > 80 ? 0.95 : 0.25);
        out.moveY = -0.95;
        if (isMelee && dist > 300 && f.dashCd <= 0 && f.en >= COSTS.dash + 8) {
          out.dashAngle = directAngle;
          out.dash = true;
        }
      } else if (isZoner) {
        out.moveX = absDx < 280 ? (cornered ? dirX : -dirX) : (absDx > 520 ? dirX : 0);
      } else {
        out.moveX = absDx > 48 ? dirX : 0;
        const superJumpReachX = (f.jumpPower || 1) >= 1.3 ? 420 : 320;
        if (f.grounded && absDx < superJumpReachX && mem.antiAirJumpCd <= 0) {
          if (heightDiff > 125 && (f.superJumpCd || 0) <= 0) {
            out.superJump = true;
            mem.antiAirJumpCd = 0.95;
          } else if (f.jumpCd <= 0) {
            out.jump = true;
            mem.antiAirJumpCd = 0.65;
          }
        } else if (!f.grounded && heightDiff > 55 && (f.airJumpsLeft || 0) > 0 && (f.vy || 0) > -90 && f.jumpCd <= 0) {
          out.jump = true;
        }
      }

      // Anti-air attack: rock throw for pure melee (Genderuwo), ranged/sig for casters/tech
      if (!oppInvuln) {
        if (pureLv1 && f.grounded && mem.throwCd <= 0 && (f.throwCd || 0) <= 0 && dist > 150 && dist < 820 && rng() < d * 3.8) {
          out.throwRock = true;
          mem.throwCd = 2.0;
        } else if (!pureLv1 && f.sigCd <= 0 && f.en >= COSTS.sig && dist < 860 && rng() < d * 2.8) {
          out.sig = true;
        } else if (canRanged && f.basicCd <= 0 && mem.rangedCd <= 0 && dist < 820 && rng() < d * 4.5) {
          out.ranged = true;
          mem.rangedCd = 0.34;
        }
      }
      return out;
    }

    // =========================================================================
    // 6. WAIT FOR STANDUP (DO NOT SPAM DOWNED OPPONENT)
    // =========================================================================
    if (oppDowned && isMelee) {
      const waitMin = Math.max(105, meleeReach * 0.78);
      const waitMax = Math.max(175, meleeReach * 1.25);
      if (absDx < waitMin) out.moveX = -dirX * 0.65;
      else if (absDx > waitMax) out.moveX = dirX * 0.5;
      out.state = 'wait_standup';
      mem.state = 'wait_standup';
      return out;
    }

    // Brief tactical retreat after finishing combo
    if (mem.retreatTimer > 0 && !cornered) {
      out.moveX = -dirX * 0.85;
      out.state = 'retreat';
      mem.state = 'retreat';
      return out;
    }

    // =========================================================================
    // 7. MAIN MOVEMENT: FLIGHT 2D vs GROUNDED/HYBRID (ARCHETYPE SPACING)
    // =========================================================================
    const lowEnergy = f.en < COSTS.sig;
    const forceEngage = mem.engageTimer > 0 || (oppVulnerable && !isZoner);
    const closeCombatZoner = isZoner && dist < 210;

    let idealMin = meleeReach * 0.68;
    let idealMax = meleeReach * 1.02;
    if (arch === 'brawler') {
      idealMin = meleeReach * 0.56;
      idealMax = meleeReach * 0.90;
    } else if (arch === 'assassin') {
      idealMin = meleeReach * 0.68;
      idealMax = meleeReach * 1.00;
    } else if (isDuelist) {
      idealMin = meleeReach * 0.78;
      idealMax = meleeReach * 1.12;
    } else if (isZoner) {
      idealMin = forceEngage ? 210 : 320;
      idealMax = forceEngage ? 360 : 540;
    }

    if (hpRatio < 0.24 && oppHpRatio > 0.48 && !lowEnergy && isZoner) {
      idealMin += 80;
      idealMax += 120;
    }
    if (lowEnergy && isZoner) {
      idealMin *= 0.84;
      idealMax *= 0.88;
    }
    idealMin += mem.preferredShift * 0.4;
    idealMax += mem.preferredShift;

    // 7a. True Flight 2D (Andre, Emperor)
    if (flyer) {
      const hasFlyEn = f.en >= (f.flying ? 14 : 26);
      const wantAirborne = hasFlyEn && (isZoner || !forceEngage || oppAlt > 70 || (isMelee && oppIsZoner && dist > 240));
      if (!hasFlyEn && f.flying) {
        out.wantFly = false;
      } else if (wantAirborne && !f.flying && (f.grounded ? (rng() < d * (isZoner ? 4.2 : 2.6) || oppAlt > 75 || (isZoner && absDx < 260)) : true)) {
        out.wantFly = true;
      } else if (!wantAirborne && f.flying && opp.grounded && dist < 210 && (isMelee || enRatio < 0.30)) {
        out.wantFly = false;
      }

      if (f.flying || out.wantFly) {
        const flyCap = Math.max(90, ((world && world.maxFlightAlt) || 230) - 8);
        const zonerAlt = closeCombatZoner
          ? Math.min(flyCap, 190)
          : clamp(oppAlt + mem.desiredAlt * 0.80, 75, flyCap);
        const meleeAlt = forceEngage
          ? clamp(oppAlt + (heightDiff < -40 ? 55 : 12), 24, flyCap)
          : clamp(oppAlt + mem.desiredAlt * 0.62, 50, flyCap);
        const targetAlt = isZoner ? zonerAlt : meleeAlt;
        const targetY = floorY - targetAlt;
        out.moveY = clamp((targetY - f.y) / 100, -1, 1);

        if (closeCombatZoner) {
          out.state = 'close_combat';
          if (cornered && mem.escapeCd <= 0) {
            out.moveX = dirX * 0.92;
            out.moveY = -0.95;
            if (f.dashCd <= 0 && f.en >= COSTS.dash + 6) {
              out.dashAngle = Math.atan2(-0.82, dirX * 0.75);
              out.dash = true;
              mem.escapeCd = 0.9;
            }
          } else {
            out.moveX = -dirX * 0.94;
            out.moveY = -0.58;
            if (absDx < 140 && f.dashCd <= 0 && f.en >= COSTS.dash + 8 && f.basicCd > 0.08) {
              out.dashAngle = Math.atan2(-0.55, -dirX);
              out.dash = true;
              mem.escapeCd = 0.85;
            }
          }
        } else if (absDx > idealMax) {
          out.state = 'chase';
          out.moveX = dirX;
          if (absDx > idealMax + (isMelee ? 160 : 280) && f.dashCd <= 0 && f.en >= COSTS.dash + 10 && rng() < d * (isMelee ? 4.4 : 2.6)) {
            out.dashAngle = directAngle;
            out.dash = true;
          }
        } else if (absDx < idealMin) {
          out.state = 'retreat';
          if (cornered) {
            out.moveX = dirX * 0.75;
            out.moveY = -0.85;
          } else {
            out.moveX = -dirX * (isZoner && oppApproaching ? 1.0 : 0.85);
          }
        } else {
          out.state = 'hover_strafe';
          out.moveX = Math.sin(time * 2.4 + (f.side === 'p1' ? 0 : 1.7)) * 0.45;
        }
      }
    }

    // 7b. Grounded & Hybrid
    if (!flyer || (!f.flying && !out.wantFly)) {
      if (closeCombatZoner) {
        out.state = 'close_combat';
        if (cornered && mem.escapeCd <= 0) {
          out.moveX = dirX * 0.88;
          if (f.dashCd <= 0 && f.en >= COSTS.dash + 6) {
            out.dashAngle = dirX > 0 ? -0.78 : -Math.PI + 0.78;
            out.dash = true;
            if (f.grounded) out.jump = true;
            mem.escapeCd = 0.95;
          } else if (f.grounded && f.jumpCd <= 0) {
            out.jump = true;
          }
        } else {
          out.moveX = -dirX * 0.95;
          if (absDx < 130 && f.dashCd <= 0 && f.en >= COSTS.dash + 8 && f.basicCd > 0.08) {
            out.dashAngle = dirX > 0 ? Math.PI : 0;
            out.dash = true;
            mem.escapeCd = 0.85;
          }
        }
      } else if (oppVulnerable && isMelee && absDx > idealMax) {
        out.state = 'punish';
        out.moveX = dirX;
        if (absDx > 180 && absDx < 640 && f.dashCd <= 0 && f.en >= COSTS.dash + 6) {
          out.dashAngle = directAngle;
          out.dash = true;
        }
      } else if (absDx > idealMax) {
        out.state = 'chase';
        out.moveX = dirX;
        const dashGap = oppIsZoner ? 135 : 190;
        if (isMelee && absDx > idealMax + dashGap && f.dashCd <= 0 && f.en >= COSTS.dash + 8 && rng() < d * (oppIsZoner ? 5.6 : 3.8)) {
          out.dashAngle = directAngle;
          out.dash = true;
        }
      } else if (absDx < idealMin && !cornered) {
        out.state = 'retreat';
        out.moveX = -dirX * 0.78;
      } else {
        out.state = 'footsies';
        if (isDuelist) {
          out.moveX = Math.sin(time * 3.1 + (f.side === 'p1' ? 0 : 1.9)) * 0.42;
        }
      }
    }

    // =========================================================================
    // 8. ATTACK DECISIONS
    // =========================================================================
    const inMelee = absDx <= meleeReach + 16 && Math.abs(dy) <= 102;
    const inSigRange = pureLv1 ? (dist < 290 && Math.abs(dy) < 130) : (dist < 900);
    const inUltRange = pureLv1 ? (dist < 360 && Math.abs(dy) < 150) : (dist < 1120);
    const aligned = Math.abs(normAngle(out.aimAngle - directAngle)) < 0.78;

    // 8a. Ultimate
    if (!oppInvuln && !oppDowned && f.ultCd <= 0 && f.en >= COSTS.ult && inUltRange && aligned) {
      const ultBias = (oppVulnerable ? 0.92 : (isZoner ? 0.42 : (pureLv1 ? 0.52 : 0.26))) +
        (enRatio > 0.85 ? 0.30 : 0) + (hpRatio < 0.35 ? 0.25 : 0);
      const ultRate = isZoner ? 5.4 : (oppIsZoner && dist > 260 ? 3.4 : 2.2);
      if (rng() < ultBias * d * ultRate) {
        out.ult = true;
        if (f.flying) mem.airShots += 2;
        out.state = 'ult';
        mem.state = 'ult';
        return out;
      }
    }

    // 8b. Signature (Sorcery II-V, Tech Lv I Emperor, or Physical Quake Lv I Genderuwo)
    if (!oppInvuln && !oppDowned && f.sigCd <= 0 && f.en >= COSTS.sig && inSigRange && aligned) {
      const sigBias = oppVulnerable ? 0.90 : (closeCombatZoner ? 0.92 : (isZoner && oppApproaching ? 0.75 : (enRatio > 0.55 ? 0.52 : 0.28)));
      const saveForUlt = f.ultCd <= 0.65 && f.en >= 52 && f.en < COSTS.ult && !oppVulnerable && !closeCombatZoner;
      const sigRate = isZoner ? 6.4 : (pureLv1 ? 3.6 : (oppIsZoner && dist > 220 ? 4.0 : 2.1));
      if (!saveForUlt && rng() < sigBias * d * sigRate) {
        out.sig = true;
        if (f.flying) mem.airShots += 1;
        out.state = 'sig';
        mem.state = 'sig';
        return out;
      }
    }

    // 8c. Rock throw for pure melee brawler (Genderuwo) when facing distant zoner
    if (pureLv1 && f.grounded && !inMelee && mem.throwCd <= 0 && (f.throwCd || 0) <= 0 && f.basicCd <= 0 && absDx > 320 && absDx < 820) {
      if (rng() < d * (oppIsZoner ? 2.8 : 1.4)) {
        out.throwRock = true;
        mem.throwCd = 2.4;
        out.state = 'throw_rock';
        mem.state = 'throw_rock';
        return out;
      }
    }

    // 8d. Melee attack & balanced move mix
    if (inMelee && f.basicCd <= 0 && mem.thinkTimer <= 0 && !oppDowned) {
      mem.thinkTimer = isZoner ? (0.34 + rng() * 0.24) : (0.16 + rng() * 0.18);
      const roll = rng();
      const masterReady = canUseMaster(f) && f.masterCd <= 0 && f.grounded;
      const spinReady = f.spin_slashCd <= 0 && f.en >= 12 && f.grounded;
      const isUnarmed = !f.weapon || f.weapon === 'none';

      if (masterReady && (oppVulnerable || roll < 0.16)) {
        out.move = 'master';
      } else if (isUnarmed && f.grounded && (f.grabCd || 0) <= 0 && absDx < 110 && roll < 0.22) {
        out.move = 'grab';
      } else if (spinReady && (oppVulnerable || roll < 0.24)) {
        out.move = 'spin_slash';
      } else if (f.grounded && absDx < fb.height * 0.88 && f.kickCd <= 0 && roll < (isDuelist ? 0.36 : 0.32)) {
        out.move = 'kick';
      } else if (f.grounded && f.jabCd <= 0 && roll < 0.44) {
        out.move = 'jab';
      } else {
        out.attack = true;
      }
      out.state = isZoner ? 'close_combat' : 'combo';
      mem.state = out.state;
      return out;
    }

    // 8e. Basic ranged (Zoner / Emperor Repulsor)
    if (!inMelee && canRanged && f.basicCd <= 0 && mem.rangedCd <= 0 && (f.rangedCd || 0) <= 0) {
      const rangedCap = isZoner ? 960 : 720;
      if (dist < rangedCap && (isZoner || !oppInvuln)) {
        out.ranged = true;
        mem.rangedCd = isZoner ? (oppVulnerable ? 0.22 : 0.32) : 0.52;
        if (f.flying) mem.airShots += 1;
        out.state = 'ranged';
        mem.state = 'ranged';
        return out;
      }
    }

    mem.state = out.state;
    return out;
  }

  AHO.AiV2 = {
    decide,
    findThreat,
    computePredictiveAim,
    hasGadget,
    hasBasicRanged,
    isHeavyBruiser,
    isAgileFighter,
    isLv1PureMelee
  };
})(window);
