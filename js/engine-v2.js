/**
 * js/engine-v2.js — Aether Hero: Origin (Tahap 4B)
 * Core Combat Engine V2 (100% headless — tanpa DOM, Canvas, maupun rAF).
 *
 * Seluruh hitbox, radius badan, jangkauan serang, anchor senjata, serta pemetaan
 * waktu klip (`hitOn`, `hitOff`, `cancelOn`, `smearOn`, `smearOff`) wajib melalui
 * `window.AHO.RigAdapter` (Single Source of Truth).
 *
 * Global namespace: window.AHO.EngineV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const WORLD_W = 2200;
  const WORLD_H = 1050;
  const FLOOR_Y = 900;
  const CEIL_Y = 24;
  const WALL_PAD = 24;
  const DUEL_TIMEOUT = 240;

  const GRAVITY_UP = 2100;
  const GRAVITY_DOWN = 3350;
  const GRAVITY_TUMBLE_DOWN = 3700;

  const COSTS = Object.freeze({
    basic: 0,
    sig: 25,
    ult: 65,
    dash: 8,
    vanish: 12
  });

  const BASE_CD = Object.freeze({
    basic: 0.42,
    dash: 0.92,
    jump: 0.16,
    superJump: 1.85,
    throw: 2.0,
    parry: 1.55
  });

  const EN_GAIN = Object.freeze({
    hit: 9,
    clash: 5,
    swing: 2.2,
    hurtBasic: 2.2
  });

  const BALANCE = Object.freeze({
    meleeBonus: 1.08,
    // Selisih level sihir (1.06) sudah dihitung di SorceryV2.calcSorceryDamage.
    damageTaken: 0.94,
    cap: 0 // 0 = nonaktif sesuai V1 M2
  });

  const OVERDRIVE_TABLE = Object.freeze({
    normal: Object.freeze({ level: 1, label: 'NORMAL', dmg: 1.0, spd: 1.0, en: 1.0, cd: 1.0, heal: 1.0, ls: 1.0 }),
    od2: Object.freeze({ level: 2, label: 'OD 2×', dmg: 2.0, spd: 1.26, en: 1.9, cd: 1.24, heal: 0.42, ls: 0.34 }),
    od4: Object.freeze({ level: 4, label: 'OD 4×', dmg: 4.0, spd: 1.46, en: 2.5, cd: 1.42, heal: 0.16, ls: 0.14 })
  });

  /* Move tambahan di luar kombo dasar. reach = kelipatan tinggi badan (tanpa bonus senjata),
     reachMul = kelipatan jangkauan senjata. rate mempercepat klip sekaligus timing serangan. */
  const MOVES = Object.freeze({
    jab: Object.freeze({ cost: 0, cd: 0.2, rate: 1.35, dmg: 0.6, step: 24, reach: 0.68, limb: 'handF' }),
    kick: Object.freeze({ cost: 0, cd: 0.9, rate: 1.1, dmg: 0.95, step: 60, reach: 0.74, limb: 'toeF', kb: 560 }),
    spin_slash: Object.freeze({ cost: 12, cd: 3.2, rate: 1, dmg: 1.9, step: 190, reachMul: 1.28, heavy: true, allAround: true, hitstop: 0.075 }),
    master: Object.freeze({ cost: 0, cd: 10.0, rate: 1.05, dmg: 2.65, step: 220, reachMul: 1.42, kb: 560, heavy: true, allAround: false, hitstop: 0.088 }),
    grab: Object.freeze({ cost: 0, cd: 3.6, rate: 1.0, dmg: 1.65, step: 90, reach: 0.80, kb: 480, heavy: true, allAround: false, hitstop: 0.075 }),
    salto_flip: Object.freeze({ cost: 10, cd: 2.4, duration: 0.75, invulnFrom: 0.1, invulnTime: 0.42, hop: 330 })
  });

  // Spesifikasi spin_slash unarmed tanpa memutasi MOVES.spin_slash.
  const UNARMED_SPIN_SPEC = Object.freeze({
    cost: 12, cd: 3.2, rate: 1.15, dmg: 1.9, step: 190, reachMul: 1.0,
    heavy: true, allAround: false, hitstop: 0.075, clipId: 'unarmed_3'
  });

  function canUseMaster(f) {
    if (!f || f.dead) return false;
    if (!f.weapon || f.weapon === 'none' || f.weaponThrown || f.disarmed) return false;
    return (f.weaponLv || 1) >= 3;
  }

  /* Bobot pukulan (light/med/heavy): hitstop & pushback dasar. Nilai yang sama
     dikirim ke VFX lewat event `hit` (weight) agar rasa layar konsisten. */
  const HIT_FEEL = Object.freeze({
    light: Object.freeze({ hitstop: 0.028, kb: 250 }),
    med: Object.freeze({ hitstop: 0.048, kb: 380 }),
    heavy: Object.freeze({ hitstop: 0.075, kb: 470 })
  });

  function idleClip(f) {
    return f.flight && f.grounded ? 'float_idle' : f.clips.idle;
  }

  function dashClip(f) {
    return f.flight ? 'fly_dash' : 'dash_fwd';
  }

  /* Kelas klip untuk blending hover penerbangan (cermin CLIP_ID_MAP SkinnedAdapterV2):
     1 = melayang penuh (float_idle/fly_dash), -1 = dilepas (crouch/knockdown/salto). */
  const HOVER_CLIP_FALLBACK = Object.freeze({
    float_idle: 8, fly_dash: 9,
    crouch_hold: 2, crouch_test: 2, getup_flip: 2,
    knockdown: 5, hit_stagger: 5,
    salto_flip: 7, jump_air: 7
  });
  const HOVER_BLEND_RATE = 15;
  const HOVER_BLEND_RATE_FAST = 40;
  const HOVER_BIND_TORSO = 174;

  function hoverClipClass(clipId) {
    const map = (AHO.SkinnedAdapterV2 && AHO.SkinnedAdapterV2.CLIP_ID_MAP) || HOVER_CLIP_FALLBACK;
    const id = map[clipId] || 0;
    if (id === 8 || id === 9) return 1;
    if (id === 2 || id === 5 || id === 7) return -1;
    return 0;
  }

  const COMBO_RESET_TIME = 1.35;
  const COMBO_TAKEN_DECAY = 1.25;
  const CLASH_PUSH = 320;
  const DODGE_CD = 1.25;
  const PARRY_DURATION = 0.30;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function safeNum(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function hasAttr(f, id) {
    return Boolean(f && id && Array.isArray(f.attributes) && f.attributes.indexOf(id) !== -1);
  }

  function getOverdrive(timeSec) {
    const t = Math.max(0, safeNum(timeSec, 0));
    if (t >= 120) return OVERDRIVE_TABLE.od4;
    if (t >= 60) return OVERDRIVE_TABLE.od2;
    return OVERDRIVE_TABLE.normal;
  }

  function getClipSet(weaponId) {
    if (weaponId === 'star_staff') {
      return {
        idle: 'staff_idle',
        combo: ['staff_1', 'staff_2', 'staff_3']
      };
    }
    if (weaponId === 'scythe') {
      return {
        idle: 'scythe_idle',
        combo: ['scythe_1', 'scythe_2', 'scythe_3']
      };
    }
    if (weaponId === 'cyan_sword' || weaponId === 'sword' || weaponId === 'dual_sword' || weaponId === 'double_blade') {
      return {
        idle: 'idle_stance',
        combo: ['slash_mid', 'sword_cross', 'overhead_cleave']
      };
    }
    if (weaponId === 'crescent_staff' || weaponId === 'spear' || weaponId === 'polearm') {
      return {
        idle: 'staff_idle',
        combo: ['pole_thrust', 'pole_sweep', 'pole_hook']
      };
    }
    return {
      idle: 'idle_stance',
      combo: ['unarmed_1', 'unarmed_2', 'unarmed_3']
    };
  }

  function distPointToSeg(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq <= 1e-6) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    return Math.hypot(px - cx, py - cy);
  }

  function extractEventTime(meta, type, fallback) {
    if (meta && Array.isArray(meta.events)) {
      for (let i = 0; i < meta.events.length; i++) {
        if (meta.events[i] && meta.events[i].type === type) {
          return safeNum(meta.events[i].t, fallback);
        }
      }
    }
    return fallback;
  }

  function extractSmearWindow(meta) {
    if (!meta || !Array.isArray(meta.events)) return null;
    let onT = null;
    let offT = null;
    for (let i = 0; i < meta.events.length; i++) {
      const ev = meta.events[i];
      if (!ev) continue;
      if (ev.type === 'smearOn' && onT == null) onT = ev.t;
      else if (ev.type === 'smearOff' && offT == null) offT = ev.t;
    }
    if (onT == null || offT == null || offT <= onT) return null;
    // Waktu event klip (smearOn/smearOff) sudah normalized [0,1] — cocok langsung dengan tNorm.
    return { onT: clamp(onT, 0, 1), offT: clamp(offT, 0, 1) };
  }

  function emptyInput() {
    return {
      moveX: 0, moveY: 0, jump: false, superJump: false, crouch: false,
      guard: false, attack: false, ranged: false, throwRock: false,
      dash: false, dashAngle: null, wantFly: null,
      sig: false, ult: false, move: null, aimAngle: null
    };
  }

  function makeFighter(side, hero, stats, startX, facing, controlMode, Rig) {
    const weapon = hero.weapon || 'none';
    const clips = getClipSet(weapon);
    const f = {
      side,
      id: hero.id,
      name: hero.name,
      hero,
      bodyType: hero.bodyType === 'female' ? 'female' : 'male',
      scale: safeNum(hero.scale, hero.bodyType === 'female' ? 0.98 : 1.04),
      weapon,
      homeWeapon: weapon,
      weaponThrown: false,
      weaponStolen: false,
      stolenTimer: 0,
      weaponDropImmune: 0,
      lastWeaponMove: null,
      lastUnarmedMove: null,
      spinYaw: 0,
      weaponLv: stats.weaponLv,
      weaponMul: stats.weaponMul,
      archetype: hero.archetype || 'brawler',
      mobility: hero.mobility || 'grounded',
      flight: hero.mobility === 'flight',
      // Hover eksplisit (px dunia) — satu sumber untuk RigAdapter, SorceryV2, renderer.
      hoverY: 0,
      hoverBlend: 0,
      hoverInit: false,
      hoverCfg: null,
      // Skala hitbox visual (Genderuwo 1.24 mengikuti worldScale rig beast).
      hitScale: safeNum(hero.hitScale, 1),
      noDisarm: weapon === 'none',
      jabCd: 0,
      kickCd: 0,
      spin_slashCd: 0,
      masterCd: 0,
      grabCd: 0,
      salto_flipCd: 0,
      moveTimer: 0,
      jumpPower: safeNum(hero.jumpPower, 1.0),
      aura: hero.aura || (side === 'p1' ? '#f5c442' : '#ff4da6'),
      tier: stats.tier,
      tierLabel: stats.tierLabel,
      tierMult: stats.tierMult,
      mastery: stats.mastery,
      masteryGrade: stats.masteryGrade,
      sorcery: stats.sorcery,
      sorceryRoman: stats.sorceryRoman,
      power: stats.power,
      speed: stats.speed,
      energy: stats.energy,
      skill: stats.skill,
      speedRating: stats.speedRating,
      spdRatio: 1.0,
      traits: stats.traits.slice(),
      attributes: stats.attributes.slice(),
      gadgets: Array.isArray(stats.gadgets) ? stats.gadgets.slice() : [],
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      baseAtk: stats.atk,
      maxEn: stats.maxEn,
      en: Math.round(stats.maxEn * 0.28),
      enRegen: stats.enRegen,
      totemChance: stats.traits.indexOf('totem') !== -1 ? 100 : 0,
      // World kinematics
      x: startX,
      y: FLOOR_Y,
      vx: 0,
      vy: 0,
      facing,
      grounded: true,
      flying: false,
      flightLockTimer: 0,
      airJumpsLeft: hero.mobility === 'flight' ? 2 : 1,
      // Combat state
      control: controlMode === 'human' ? 'human' : 'ai',
      state: 'neutral', // neutral|walk|run|crouch|guard|dash|attack|parry|hitstun|knockdown|getup|ko
      clipId: clips.idle,
      clips,
      guarding: false,
      dead: false,
      hitFlash: 0,
      invulnTimer: 0,
      dodgeCd: 0,
      parryCd: 0,
      parryT: 0,
      dashTimer: 0,
      dashCd: 0,
      jumpCd: 0,
      superJumpCd: 0,
      throwCd: 0,
      rangedCd: 0,
      basicCd: 0,
      sigCd: 1.2,
      ultCd: 6.0,
      wingGustCd: 0,
      orbitAngle: side === 'p1' ? 0 : Math.PI,
      orbitHitCd: 0,
      hitstunTimer: 0,
      knockdownTimer: 0,
      getupTimer: 0,
      castLockTimer: 0,
      castTotalDur: 0,
      castKind: null,
      castElem: null,
      castPattern: null,
      lastSorceryPattern: null,
      lastTkMove: null,
      pendingCast: null,
      // Status elemen & CC (Fase 1)
      burnTimer: 0,
      burnTick: 0,
      burnDps: 0,
      burnAttacker: null,
      slowTimer: 0,
      shockTimer: 0,
      stunTimer: 0,
      blindTimer: 0,
      ccImmuneTimer: 0,
      tkHeld: false,
      tkHeldTtl: 0,
      comboStep: 0,
      comboResetTimer: 0,
      comboTaken: 0,
      comboTakenTimer: 0,
      comboLanded: 0,
      comboLandedTimer: 0,
      attack: null, // { clipId, step, elapsed, duration, hitOn, hitOff, cancelOn, smearOn, smearOff, hasHit, bufferedAttack, isHeavy }
      tumble: false,
      // AI memory
      ai: {
        thinkTimer: 0,
        decision: 'approach',
        retreatTimer: 0,
        guardTimer: 0,
        strafeBias: side === 'p1' ? 1 : -1
      },
      // Input
      input: emptyInput(),
      prevAttackDown: false,
      prevJumpDown: false,
      prevDashDown: false,
      prevSigDown: false,
      prevUltDown: false,
      prevSuperJumpDown: false,
      prevRangedDown: false,
      prevThrowDown: false,
      // RigAdapter containers
      animPlayer: null,
      skel: null,
      // Match stats
      stats: {
        dmg: 0,
        hits: 0,
        crits: 0,
        guards: 0,
        parries: 0,
        dodges: 0,
        clashes: 0,
        lifesteal: 0,
        totemUsed: 0,
        casts: 0,
        beams: 0,
        disarms: 0
      }
    };

    f.clipId = idleClip(f);
    Rig.stepPose(f, f.clipId, 0);
    return f;
  }

  class DuelEngine {
    constructor(opts) {
      const o = opts || {};
      const Roster = AHO.RosterV2;
      const Traits = AHO.TraitsV2;
      const Rig = AHO.RigAdapter;
      if (!Roster || !Traits || !Rig) {
        throw new Error('EngineV2 memerlukan RosterV2, TraitsV2, dan RigAdapter.');
      }
      this.Roster = Roster;
      this.Traits = Traits;
      this.Rig = Rig;

      this.rng = typeof o.rng === 'function' ? o.rng : Math.random;
      this.onEvent = typeof o.onEvent === 'function' ? o.onEvent : null;
      this.equalized = Boolean(o.equalized);
      this.equalNoPassives = Boolean(this.equalized && o.equalNoPassives);
      this.timeout = safeNum(o.timeout, DUEL_TIMEOUT);

      const h1 = (typeof o.p1 === 'string' ? Roster.getHero(o.p1) : o.p1) || Roster.getHero('andre');
      const h2 = (typeof o.p2 === 'string' ? Roster.getHero(o.p2) : o.p2) || Roster.getHero('yaya_killer');

      const s1 = Roster.computeCombatStats(h1, { equalized: this.equalized, equalNoPassives: this.equalNoPassives });
      const s2 = Roster.computeCombatStats(h2, { equalized: this.equalized, equalNoPassives: this.equalNoPassives });

      const midX = WORLD_W * 0.5;
      const startGap = 250;
      this.p1 = makeFighter('p1', h1, s1, midX - startGap * 0.5, 1, o.p1Control || 'ai', Rig);
      this.p2 = makeFighter('p2', h2, s2, midX + startGap * 0.5, -1, o.p2Control || 'ai', Rig);

      this.p1.spdRatio = this.p1.speedRating / Math.max(1, this.p2.speedRating);
      this.p2.spdRatio = this.p2.speedRating / Math.max(1, this.p1.speedRating);

      this._h1 = h1;
      this._h2 = h2;
      this._s1 = s1;
      this._s2 = s2;
      this.headless = Boolean(o.headless);
      this.roundsToWin = Math.max(1, Math.round(safeNum(o.roundsToWin, 2)));
      this.roundNum = 1;
      this.roundWins = { p1: 0, p2: 0 };
      this.roundBreakTimer = 0;
      this.totalTime = 0;

      this.time = 0;
      this.hitstop = 0;
      this.odLevel = 1;
      this.finished = false;
      this.finishReason = null; // 'ko' | 'timeout'
      this.winner = null; // 'p1' | 'p2' | 'draw'
      this.Sorcery = AHO.SorceryV2 || null;
      this.Ai = AHO.AiV2 || null;
      this.Weapons = AHO.WeaponsV2 || null;
      this.sorceryState = this.Sorcery ? this.Sorcery.createState() : null;
      this.droppedWeapons = [];
      this.eventQueue = [];
      this.metrics = {
        hits: 0,
        crits: 0,
        guards: 0,
        parries: 0,
        dodges: 0,
        clashes: 0,
        knockdowns: 0,
        totems: 0,
        casts: 0,
        beams: 0,
        disarms: 0,
        moves: { jab: 0, kick: 0, spin_slash: 0, master: 0, salto_flip: 0 }
      };
    }

    _emit(type, payload) {
      const ev = Object.assign({ type, time: this.time }, payload || {});
      this.eventQueue.push(ev);
      if (this.onEvent) this.onEvent(ev);
    }

    pollEvents() {
      if (!this.eventQueue.length) return [];
      const out = this.eventQueue.slice();
      this.eventQueue.length = 0;
      return out;
    }

    setInput(side, inputObj) {
      const f = side === 'p1' ? this.p1 : this.p2;
      if (!f || !inputObj) return;
      f.input.moveX = clamp(safeNum(inputObj.moveX, 0), -1, 1);
      f.input.moveY = clamp(safeNum(inputObj.moveY, 0), -1, 1);
      f.input.jump = Boolean(inputObj.jump);
      f.input.superJump = Boolean(inputObj.superJump);
      f.input.crouch = Boolean(inputObj.crouch);
      f.input.guard = Boolean(inputObj.guard);
      f.input.attack = Boolean(inputObj.attack);
      f.input.ranged = Boolean(inputObj.ranged);
      f.input.throwRock = Boolean(inputObj.throwRock);
      f.input.dash = Boolean(inputObj.dash);
      f.input.dashAngle = Number.isFinite(inputObj.dashAngle) ? inputObj.dashAngle : null;
      f.input.wantFly = typeof inputObj.wantFly === 'boolean' ? inputObj.wantFly : null;
      f.input.sig = Boolean(inputObj.sig);
      f.input.ult = Boolean(inputObj.ult);
      f.input.aimAngle = Number.isFinite(inputObj.aimAngle) ? inputObj.aimAngle : null;
      f.input.move = MOVES[inputObj.move] ? inputObj.move : null;
    }

    setControl(side, mode) {
      const f = side === 'p1' ? this.p1 : this.p2;
      if (!f) return;
      f.control = mode === 'human' ? 'human' : 'ai';
      if (f.control === 'human') f.input = emptyInput();
    }

    forceTime(sec) {
      this.time = Math.max(0, safeNum(sec, 0));
      const od = getOverdrive(this.time);
      if (od.level !== this.odLevel) {
        this.odLevel = od.level;
        this._emit('overdrive', { level: od.level, label: od.label });
      }
      return od;
    }

    getOverdrive() {
      return getOverdrive(this.time);
    }

    mashStruggle(side) {
      if (!this.Sorcery || !this.sorceryState || typeof this.Sorcery.mashBeamStruggle !== 'function') return false;
      return this.Sorcery.mashBeamStruggle(this.sorceryState, side === 'p2' ? 'p2' : 'p1');
    }

    _other(f) {
      return f === this.p1 ? this.p2 : this.p1;
    }

    _trainedGuard(target, attacker) {
      const d = (target.mastery || 0) - ((attacker && attacker.mastery) || 0);
      return d > 0 ? Math.pow(BALANCE.damageTaken, d) : 1;
    }

    _capDamage(_target, dmg) {
      if (!(BALANCE.cap > 0)) return dmg;
      return Math.min(dmg, Math.max(1, _target.maxHp * BALANCE.cap));
    }

    _baseMoveSpeed(f, od) {
      const spdScale = 0.85 + (f.speed / 100) * 0.42;
      const slowMul = (f && (f.slowTimer || 0) > 0) ? 0.56 : 1.0;
      const wingMul = hasAttr(f, 'wings') ? 1.12 : 1.0;
      let crownMul = 1.0;
      if (f) {
        const opp = this._other(f);
        if (opp && !opp.dead && hasAttr(opp, 'crown')) {
          const fc = this.Rig.getAnchor(f, 'center');
          const oc = this.Rig.getAnchor(opp, 'center');
          if (Math.hypot(oc.x - fc.x, oc.y - fc.y) < 82 * (opp.scale || 1)) crownMul = 0.78;
        }
      }
      return 315 * spdScale * od.spd * slowMul * wingMul * crownMul;
    }

    _runSpeed(f, od) {
      return this._baseMoveSpeed(f, od) * 1.62;
    }

    _jumpVel(f) {
      return 860 * (0.94 + (f.speed / 100) * 0.14) * f.jumpPower;
    }

    // Revisi #1: batas tertinggi terbang = puncak loncatan tertinggi karakter (normal vs super-jump).
    _maxFlightAlt(f) {
      const v = this._jumpVel(f || { speed: 80, jumpPower: 1 });
      const hJump = (v * v) / (2 * GRAVITY_UP);
      const jv = clamp(990 * Math.pow((f && f.jumpPower) || 1, 0.78), 960, 1440);
      const hSuper = (jv * jv) / (2 * GRAVITY_UP);
      return Math.max(hJump, hSuper);
    }

    _setClip(f, clipId) {
      if (f.clipId !== clipId) {
        f.clipId = clipId;
      }
    }

    _startAttack(f, step, od) {
      const comboLen = f.clips.combo.length;
      const idx = clamp(step, 0, comboLen - 1);
      let clipId = f.clips.combo[idx];
      const opp = this._other(f);
      const W = this.Weapons || AHO.WeaponsV2;
      if (W) {
        if (f.weapon && f.weapon !== 'none' && !f.weaponThrown) {
          // Campur jurus keluarga AH1 dengan kombo dasar (60% variasi AH1 agar segar)
          if (this.rng() < 0.65 || f.weapon === 'cyan_sword' || f.weapon === 'crescent_staff') {
            const picked = W.chooseWeaponMove(f, opp, idx, {}, this.rng);
            if (picked) { clipId = picked; f.lastWeaponMove = picked; }
          }
        } else if (this.rng() < 0.72) {
          const picked = W.chooseUnarmedMove(f, opp, idx, {}, this.rng);
          if (picked) { clipId = picked; f.lastUnarmedMove = picked; }
        }
      }
      const meta = this.Rig.getClipMeta(clipId) || this.Rig.getClipMeta(f.clips.combo[idx]);
      if (meta) clipId = meta.id;
      const dur = meta ? meta.duration : 0.48;
      const hitOn = extractEventTime(meta, 'hitOn', 0.25) * dur;
      const hitOff = extractEventTime(meta, 'hitOff', 0.48) * dur;
      const cancelOn = extractEventTime(meta, 'cancelOn', 0.62) * dur;
      const smearWin = extractSmearWindow(meta);

      f.state = 'attack';
      f.guarding = false;
      f.comboStep = idx;
      f.comboResetTimer = COMBO_RESET_TIME;
      f.basicCd = Math.max(0.14, BASE_CD.basic / od.cd);
      f.en = Math.min(f.maxEn, f.en + EN_GAIN.swing);
      f.attack = {
        clipId,
        step: idx,
        elapsed: 0,
        duration: dur,
        hitOn,
        hitOff,
        cancelOn,
        smearOn: smearWin ? smearWin.onT : null,
        smearOff: smearWin ? smearWin.offT : null,
        hasHit: false,
        bufferedAttack: false,
        isHeavy: Boolean((meta && meta.meta && (meta.meta.weight === 'heavy' || meta.meta.tumble || meta.meta.isMaster)) || idx === comboLen - 1),
        clipMeta: (meta && meta.meta) || null
      };
      this._setClip(f, clipId);
      // Slight forward combat step
      f.vx = f.facing * (idx === 2 ? 240 : 150) * od.spd;
      if (idx === 2 && f.weapon === 'scythe' && f.grounded) {
        f.vy = -260;
        f.grounded = false;
      }
      const center = this.Rig.getAnchor(f, 'center');
      this._emit('swing', { side: f.side, clipId, step: idx, x: center.x, y: center.y });
    }

    _getMoveSpec(f, name) {
      if (name === 'spin_slash' && (!f || !f.weapon || f.weapon === 'none')) {
        return UNARMED_SPIN_SPEC;
      }
      return MOVES[name] || null;
    }

    _masterClip(f) {
      const W = this.Weapons || AHO.WeaponsV2;
      if (W && typeof W.chooseWeaponMove === 'function') {
        const picked = W.chooseWeaponMove(f, this._other(f), 2, { wantMaster: true }, this.rng);
        if (picked) { f.lastWeaponMove = picked; return picked; }
      }
      return 'spin_slash';
    }

    _moveClip(f, name) {
      if (name === 'jab') return this._jabClip(f);
      if (name === 'kick') return 'kick_front';
      if (name === 'spin_slash') return (!f.weapon || f.weapon === 'none') ? UNARMED_SPIN_SPEC.clipId : 'spin_slash';
      if (name === 'master') return this._masterClip(f);
      if (name === 'grab') {
        const W = this.Weapons || AHO.WeaponsV2;
        const g = W && typeof W.chooseGrabMove === 'function' ? W.chooseGrabMove(f, this.rng) : 'body_slam';
        return g || 'body_slam';
      }
      return name;
    }

    _startMove(f, name, od) {
      const mv = this._getMoveSpec(f, name);
      if (!mv || f.dead || this.finished || !f.grounded) return false;
      if (name === 'master' && !canUseMaster(f)) return false;
      const chaining = f.state === 'attack' && f.attack && f.attack.elapsed >= f.attack.cancelOn;
      const free = f.state === 'neutral' || f.state === 'walk' || f.state === 'run' || f.state === 'guard' || f.state === 'crouch';
      if (!(free || chaining) || f[name + 'Cd'] > 0 || f.en < mv.cost) return false;
      f.en -= mv.cost;
      f[name + 'Cd'] = mv.cd / od.cd;
      f.guarding = false;

      if (name === 'salto_flip') {
        const opp = this._other(f);
        const away = f.x >= opp.x ? 1 : -1;
        // Bila punggung sudah dekat dinding, salto maju melewati lawan.
        const room = away > 0 ? WORLD_W - WALL_PAD - f.x : f.x - WALL_PAD;
        const flipDir = room < 150 ? -away : away;
        f.state = 'evade';
        f.attack = null;
        f.moveTimer = mv.duration;
        f.vx = flipDir * mv.hop;
        f.vy = -620;
        f.grounded = false;
        this._setClip(f, name);
      } else {
        const clipId = this._moveClip(f, name);
        const meta = this.Rig.getClipMeta(clipId) || this.Rig.getClipMeta('unarmed_3');
        const dur = meta ? meta.duration : 0.48;
        const smearWin = extractSmearWindow(meta);
        const last = f.clips.combo.length - 1;
        const resolvedClipId = meta ? meta.id : clipId;
        f.state = 'attack';
        f.comboResetTimer = COMBO_RESET_TIME;
        f.en = Math.min(f.maxEn, f.en + EN_GAIN.swing);
        f.attack = {
          clipId: resolvedClipId,
          move: name,
          rate: mv.rate,
          // Jab membuka kombo; kick, spin_slash, dan master menutupnya.
          step: name === 'jab' ? 0 : last,
          elapsed: 0,
          duration: dur,
          hitOn: extractEventTime(meta, 'hitOn', 0.25) * dur,
          hitOff: extractEventTime(meta, 'hitOff', 0.48) * dur,
          cancelOn: extractEventTime(meta, 'cancelOn', 0.62) * dur,
          smearOn: smearWin ? smearWin.onT : null,
          smearOff: smearWin ? smearWin.offT : null,
          hasHit: false,
          bufferedAttack: false,
          isHeavy: Boolean(mv.heavy || (meta && meta.meta && meta.meta.weight === 'heavy')),
          clipMeta: (meta && meta.meta) || null
        };
        f.vx = f.facing * mv.step * od.spd;
        if (name === 'master' && meta && meta.label) {
          this._emit('sorcSpellName', { side: f.side, x: f.x, y: f.y - 148 - (f.hoverY || 0), text: String(meta.label).toUpperCase() + '!', color: '#ffe58f', isUlt: false });
        }
        this._setClip(f, resolvedClipId);
        const c = this.Rig.getAnchor(f, 'center');
        this._emit('swing', { side: f.side, clipId: resolvedClipId, step: f.attack.step, x: c.x, y: c.y });
      }
      this.metrics.moves[name] = (this.metrics.moves[name] || 0) + 1;
      this._emit('move', { side: f.side, move: name });
      return true;
    }

    _jabClip(f) {
      return f.weapon === 'star_staff' ? 'staff_1' : 'unarmed_1';
    }

    triggerMove(side, name) {
      const f = side === 'p1' ? this.p1 : this.p2;
      return f ? this._startMove(f, name, getOverdrive(this.time)) : false;
    }

    setFlight(side, enabled, flightCfg) {
      const f = side === 'p1' ? this.p1 : this.p2;
      if (!f) return;
      f.flight = Boolean(enabled);
      // Profil hover (height/bobAmp/bobSpeed) dari preset skinned; null = tanpa hover.
      if (flightCfg && (Number.isFinite(flightCfg.height) || Number.isFinite(flightCfg.bobAmp) || Number.isFinite(flightCfg.bobSpeed))) {
        f.hoverCfg = {
          height: safeNum(flightCfg.height, 34),
          bobAmp: safeNum(flightCfg.bobAmp, 5),
          bobSpeed: safeNum(flightCfg.bobSpeed, 3.4)
        };
        f.hoverInit = false;
      } else {
        f.hoverCfg = null;
        f.hoverBlend = 0;
        f.hoverInit = false;
        f.hoverY = 0;
      }
    }

    _startDash(f, dir, od, dashAngle) {
      if (f.dashCd > 0 || f.en < COSTS.dash) return false;
      f.en = Math.max(0, f.en - COSTS.dash);
      f.dashCd = Math.max(0.32, BASE_CD.dash / od.cd);
      f.dashTimer = 0.24;
      f.state = 'dash';
      f.guarding = false;
      f.attack = null;
      const spd = this._runSpeed(f, od) * 1.48;
      let d = dir === 0 ? f.facing : (dir > 0 ? 1 : -1);
      if (Number.isFinite(dashAngle)) {
        const cx = Math.cos(dashAngle);
        const sy = Math.sin(dashAngle);
        if (Math.abs(cx) > 0.08) d = cx >= 0 ? 1 : -1;
        f.vx = cx * spd;
        if (f.flying || !f.grounded || sy < -0.25) {
          f.vy = sy * spd * 0.86;
          if (sy < -0.25) f.grounded = false;
        }
      } else {
        f.vx = d * spd;
      }
      f.facing = d;
      this._setClip(f, dashClip(f));
      const dc = this.Rig.getAnchor(f, 'center');
      this._emit('dash', { side: f.side, x: dc.x, y: dc.y, dir: d, color: f.aura, snapshot: this.Rig.getSnapshotPose(f) });
      return true;
    }

    _doBasicRanged(f, opp, od, aimAngle) {
      if (!this.Sorcery || !this.sorceryState || typeof this.Sorcery.spawnBasicRanged !== 'function') return false;
      if (f.basicCd > 0 || f.rangedCd > 0) return false;
      f.basicCd = Math.max(0.18, (BASE_CD.basic * (f.archetype === 'zoner' ? 0.98 : 1.18)) / od.cd);
      f.rangedCd = f.archetype === 'zoner' ? 0.24 : 0.42;
      f.en = Math.min(f.maxEn, f.en + EN_GAIN.swing * 0.65);
      f.facing = opp.x >= f.x ? 1 : -1;
      f.guarding = false;
      this._setClip(f, 'cast_sig');
      const res = this.Sorcery.spawnBasicRanged(this.sorceryState, f, opp, { aimAngle }, this);
      if (res) {
        this._emit('swing', { side: f.side, clipId: 'cast_sig', step: 0, x: res.origin.x, y: res.origin.y });
      }
      return Boolean(res);
    }

    _doRockThrow(f, opp, od, aimAngle) {
      if (!this.Sorcery || !this.sorceryState || typeof this.Sorcery.spawnRockThrow !== 'function') return false;
      if (f.basicCd > 0 || f.throwCd > 0) return false;
      f.basicCd = Math.max(0.28, (BASE_CD.basic * 1.1) / od.cd);
      f.throwCd = Math.max(1.1, BASE_CD.throw / od.cd);
      f.facing = opp.x >= f.x ? 1 : -1;
      f.guarding = false;
      this._setClip(f, 'unarmed_2');
      const res = this.Sorcery.spawnRockThrow(this.sorceryState, f, opp, { aimAngle }, this);
      if (res) {
        this._emit('swing', { side: f.side, clipId: 'unarmed_2', step: 1, x: res.origin.x, y: res.origin.y });
      }
      return Boolean(res);
    }

    _dropWeapon(f) {
      if (!f || f.noDisarm || f.weaponThrown || f.weaponStolen || !f.homeWeapon || f.homeWeapon === 'none') return false;
      if ((f.weaponDropImmune || 0) > 0) return false;
      const W = this.Weapons || AHO.WeaponsV2;
      const w = f.homeWeapon;
      if (W && !W.canDropWeapon(w)) return false;
      const grip = this.Rig.getAnchor(f, 'weaponGripF');
      f.weaponThrown = true;
      f.weapon = 'none';
      f.clips = getClipSet('none');
      if (f.state !== 'knockdown' && f.state !== 'ko') {
        f.clipId = idleClip(f);
      }
      const item = {
        side: f.side,
        weapon: w,
        x: clamp(grip.x, WALL_PAD + 40, WORLD_W - WALL_PAD - 40),
        y: Math.min(FLOOR_Y - 10, grip.y),
        vx: -f.facing * 240,
        vy: -320,
        angle: 0.25,
        timer: (W && W.DROP_GROUND_DUR) || 6.0,
        pickupDelay: 0.7,
        canPickup: false,
        grounded: false
      };
      this.droppedWeapons.push(item);
      f.stats.disarms += 1;
      this.metrics.disarms += 1;
      this._emit('disarm', { side: f.side, weapon: w, x: item.x, y: item.y });
      return true;
    }

    triggerDisarm(side) {
      const f = side === 'p1' ? this.p1 : this.p2;
      return this._dropWeapon(f);
    }

    _restoreWeapon(f, item, reason) {
      if (!f || !item) return;
      const W = this.Weapons || AHO.WeaponsV2;
      const other = this._other(f);
      if (other && other.weaponStolen && other.weapon === f.homeWeapon) {
        other.weaponStolen = false;
        other.stolenTimer = 0;
        other.weapon = other.homeWeapon && !other.weaponThrown ? other.homeWeapon : 'none';
        other.clips = getClipSet(other.weapon);
        if (other.state === 'neutral') other.clipId = idleClip(other);
      }
      f.weaponThrown = false;
      f.weaponStolen = false;
      f.weaponDropImmune = (W && W.DROP_IMMUNE_DUR) || 8.0;
      f.weapon = f.homeWeapon;
      f.clips = getClipSet(f.homeWeapon);
      if (f.state === 'neutral') f.clipId = idleClip(f);
      this._emit('pickup', { side: f.side, weapon: f.homeWeapon, reason: reason || 'auto', x: f.x, y: FLOOR_Y - 40 });
    }

    _updateDroppedWeapons(dt) {
      for (let k = 0; k < 2; k++) {
        const f = k === 0 ? this.p1 : this.p2;
        if (f && f.weaponDropImmune > 0) f.weaponDropImmune = Math.max(0, f.weaponDropImmune - dt);
        if (f && f.weaponStolen) {
          f.stolenTimer -= dt;
          if (f.stolenTimer <= 0 || f.dead) {
            const owner = this._other(f);
            this._restoreWeapon(owner, { weapon: owner.homeWeapon }, 'steal_timeout');
          }
        }
      }
      for (let i = this.droppedWeapons.length - 1; i >= 0; i--) {
        const d = this.droppedWeapons[i];
        d.timer -= dt;
        d.pickupDelay -= dt;
        if (!d.grounded) {
          d.vy += GRAVITY_DOWN * 0.72 * dt;
          d.x = clamp(d.x + d.vx * dt, WALL_PAD + 40, WORLD_W - WALL_PAD - 40);
          d.y += d.vy * dt;
          d.angle += 6.2 * dt;
          if (d.y >= FLOOR_Y - 6) {
            d.y = FLOOR_Y - 6;
            d.vy = 0;
            d.vx = 0;
            d.angle = 0.08;
            d.grounded = true;
          }
        }
        d.canPickup = d.grounded && d.pickupDelay <= 0;
        const owner = d.side === 'p1' ? this.p1 : this.p2;
        if (d.timer <= 0) {
          this.droppedWeapons.splice(i, 1);
          this._restoreWeapon(owner, d, 'timeout');
        } else if (d.canPickup && !owner.dead && Math.abs(owner.x - d.x) <= 58 && Math.abs(owner.y - FLOOR_Y) <= 45) {
          this.droppedWeapons.splice(i, 1);
          this._restoreWeapon(owner, d, 'walkover');
        } else if (d.canPickup) {
          const thief = this._other(owner);
          const W = this.Weapons || AHO.WeaponsV2;
          const canSteal = thief && !thief.dead && !thief.weaponStolen && (!thief.weapon || thief.weapon === 'none') &&
            (W ? W.canStealWeapon(d.weapon, d.side, thief.side) : d.weapon !== 'hammer');
          if (canSteal && Math.abs(thief.x - d.x) <= 58 && Math.abs(thief.y - FLOOR_Y) <= 45) {
            this.droppedWeapons.splice(i, 1);
            thief.weapon = d.weapon;
            thief.weaponStolen = true;
            thief.stolenTimer = (W && W.STEAL_DUR) || 8.0;
            thief.clips = getClipSet(d.weapon);
            if (thief.state === 'neutral') thief.clipId = idleClip(thief);
            this._emit('weaponSteal', { side: thief.side, from: owner.side, weapon: d.weapon, x: thief.x, y: FLOOR_Y - 60 });
          }
        }
      }
    }

    _castTiming(clipId, fallbackDur, fallbackAntic) {
      const meta = this.Rig.getClipMeta(clipId);
      const dur = meta && Number.isFinite(meta.duration) && meta.duration > 0 ? meta.duration : fallbackDur;
      const antic = meta && meta.phases && Number.isFinite(meta.phases.anticipationEnd)
        ? clamp(meta.phases.anticipationEnd, 0, 0.8)
        : fallbackAntic;
      return { dur, delay: dur * antic };
    }

    _cancelCast(f) {
      if (!f) return;
      const had = Boolean(f.pendingCast || f.state === 'cast');
      f.pendingCast = null;
      f.castKind = null;
      f.castElem = null;
      f.castPattern = null;
      if (had && this.Sorcery && this.sorceryState && typeof this.Sorcery.cancelByOwner === 'function') {
        this.Sorcery.cancelByOwner(this.sorceryState, f.side);
      }
    }

    _releasePendingCast(f, opp) {
      const pc = f && f.pendingCast;
      if (!pc) return null;
      f.pendingCast = null;
      if (!this.Sorcery || !this.sorceryState || this.finished || f.dead || !opp || opp.dead) return null;
      if (pc.kind === 'ult') {
        const res = typeof this.Sorcery.spawnUlt === 'function'
          ? this.Sorcery.spawnUlt(this.sorceryState, f, opp, { elem: pc.elem, rng: this.rng }, this)
          : this.Sorcery.spawnUltBeam(this.sorceryState, f, opp, { elem: pc.elem });
        if (!res) return null;
        f.stats.beams += 1;
        this.metrics.beams += 1;
        this._emit('beam', { side: f.side, elem: res.elem, x: res.origin.x, y: res.origin.y, isBeam: res.isBeam !== false });
        return res;
      }
      const res = this.Sorcery.spawnSig(this.sorceryState, f, opp, { rng: this.rng, pattern: pc.pattern, elem: pc.elem, force: pc.force }, this);
      if (!res) return null;
      if (res.hold && res.hold > f.castLockTimer) {
        f.castLockTimer = res.hold;
      }
      f.stats.casts += 1;
      this.metrics.casts += 1;
      this._emit('cast', { side: f.side, elem: res.elem, pattern: res.pattern, x: res.origin.x, y: res.origin.y });
      return res;
    }

    triggerSig(side, opts) {
      if (!this.Sorcery || !this.sorceryState || this.finished) return null;
      const f = side === 'p1' ? this.p1 : this.p2;
      const opp = this._other(f);
      const o = opts || {};
      if (!f || f.dead || f.state === 'knockdown' || f.state === 'hitstun' || f.state === 'getup' || f.state === 'cast' || f.state === 'stun' || f.state === 'held') return null;
      if (!o.force && (f.sigCd > 0 || f.en < this.Sorcery.SIG_COST)) return null;
      const isPhys = typeof this.Sorcery.isPhysicalLv1 === 'function' && this.Sorcery.isPhysicalLv1(f) && (f.sorcery || 1) <= 1;
      const chosenPattern = o.pattern || (isPhys ? null : this.Sorcery.chooseSigPattern(f, this.rng, opp, null, FLOOR_Y));
      if (!chosenPattern && !isPhys) return null;
      const chosenElem = o.elem || this.Sorcery.pickElement(f, (this.sorceryState.seq || 0) + 1);
      const od = getOverdrive(this.time);
      const timing = this._castTiming('cast_sig', 0.42, 0.30);
      f.en = Math.max(0, f.en - (o.force ? Math.min(f.en, this.Sorcery.SIG_COST) : this.Sorcery.SIG_COST));
      f.sigCd = Math.max(0.95, this.Sorcery.SIG_CD / od.cd);
      f.guarding = false;
      f.attack = null;
      f.vx *= 0.22;
      f.state = 'cast';
      f.castKind = 'sig';
      f.castElem = chosenElem;
      f.castPattern = chosenPattern;
      f.castTotalDur = timing.dur;
      f.castLockTimer = timing.dur;
      f.facing = opp.x >= f.x ? 1 : -1;
      f.pendingCast = { kind: 'sig', timer: timing.delay, pattern: chosenPattern, elem: chosenElem, force: Boolean(o.force) };
      this._setClip(f, 'cast_sig');
      const org = this.Rig.getBeamOrigin(f, (f.hero && f.hero.beamOrigin) || 'weapon');
      this._emit('sorcCastStart', { side: f.side, x: org.x, y: org.y - (f.hoverY || 0), elem: chosenElem, tier: 'sig' });
      return { queued: true, kind: 'sig', pattern: chosenPattern, elem: chosenElem, delay: timing.delay };
    }

    triggerUlt(side, opts) {
      if (!this.Sorcery || !this.sorceryState || this.finished) return null;
      const f = side === 'p1' ? this.p1 : this.p2;
      const opp = this._other(f);
      const o = opts || {};
      if (!f || f.dead || f.state === 'knockdown' || f.state === 'hitstun' || f.state === 'getup' || f.state === 'cast' || f.state === 'stun' || f.state === 'held') return null;
      if (!o.force && (f.ultCd > 0 || f.en < this.Sorcery.ULT_COST)) return null;
      const chosenElem = o.elem || this.Sorcery.pickElement(f, (this.sorceryState.seq || 0) + 1);
      const od = getOverdrive(this.time);
      const timing = this._castTiming('cast_ult', 0.65, 0.36);
      f.en = Math.max(0, f.en - (o.force ? Math.min(f.en, this.Sorcery.ULT_COST) : this.Sorcery.ULT_COST));
      f.ultCd = Math.max(3.2, this.Sorcery.ULT_CD / od.cd);
      f.guarding = false;
      f.attack = null;
      f.vx *= 0.14;
      f.state = 'cast';
      f.castKind = 'ult';
      f.castElem = chosenElem;
      f.castPattern = null;
      f.castTotalDur = timing.dur;
      f.castLockTimer = timing.dur;
      f.facing = opp.x >= f.x ? 1 : -1;
      f.pendingCast = { kind: 'ult', timer: timing.delay, elem: chosenElem };
      this._setClip(f, 'cast_ult');
      const origType = (f.hero && (f.hero.ultBeamOrigin || f.hero.beamOrigin)) || 'hands';
      const org = origType === 'chest' ? this.Rig.getAnchor(f, 'chest') : this.Rig.getBeamOrigin(f, origType);
      const oy = origType === 'chest' ? org.y : (org.y - (f.hoverY || 0));
      this._emit('sorcCastStart', { side: f.side, x: org.x, y: oy, elem: chosenElem, tier: 'ult' });
      return { queued: true, kind: 'ult', elem: chosenElem, delay: timing.delay };
    }

    _startKnockdown(f, kbX, kbY) {
      if (f.dead) {
        f.state = 'ko';
        f.clipId = 'knockdown';
        f.attack = null;
        f.guarding = false;
        f.vx = kbX * 0.7;
        f.vy = Math.min(f.vy, -240);
        if (f.vy < 0) f.grounded = false;
        return;
      }
      this._cancelCast(f);
      f.flying = false;
      f.flightLockTimer = Math.max(f.flightLockTimer || 0, 0.9);
      f.state = 'knockdown';
      f.attack = null;
      f.guarding = false;
      f.tumble = true;
      f.knockdownTimer = 0.92;
      f.vx = kbX;
      f.vy = Math.min(kbY, -260);
      f.grounded = false;
      this._setClip(f, 'knockdown');
      this.metrics.knockdowns += 1;
      const c = this.Rig.getAnchor(f, 'center');
      this._emit('knockdown', { side: f.side, x: c.x, y: c.y });
    }

    _applyRawDamage(attacker, target, dmg, source) {
      let amount = Math.max(0.5, safeNum(dmg, 0));
      if (source === 'thorns') {
        amount *= this._trainedGuard(target, attacker);
      }
      target.hp -= amount;
      target.hitFlash = 0.85;
      if (attacker && attacker !== target) {
        attacker.stats.dmg += amount;
      }

      if (target.hp <= 0) {
        const totemRes = this.Traits.rollTotemRevive(target, this.rng);
        if (totemRes.revived) {
          target.stats.totemUsed += 1;
          this.metrics.totems += 1;
          target.hp = totemRes.reviveHp;
          target.invulnTimer = totemRes.invulnTimer;
          target.totemChance = totemRes.nextChance;
          target.tumble = false;
          target.hitstunTimer = 0;
          target.knockdownTimer = 0;
          target.getupTimer = 0;
          target.state = 'neutral';
          target.attack = null;
          this._setClip(target, idleClip(target));
          if (attacker && attacker !== target) {
            attacker.vx += (attacker.x >= target.x ? 1 : -1) * 520;
            attacker.vy -= 260;
            if (attacker.vy < 0) attacker.grounded = false;
          }
          const tc = this.Rig.getAnchor(target, 'center');
          this._emit('totem', {
            side: target.side,
            x: tc.x,
            y: tc.y,
            prevChance: totemRes.prevChance,
            nextChance: totemRes.nextChance,
            reviveHp: totemRes.reviveHp
          });
          return 'revived';
        }
        if (this.Traits.hasTrait(target, 'totem') && target.totemChance > 0) {
          target.totemChance = 0;
        }
        target.hp = 0;
        target.dead = true;
        this._cancelCast(target);
        target.state = 'ko';
        target.attack = null;
        target.tkHeld = false;
        target.guarding = false;
        this._setClip(target, 'knockdown');
        if (!this.finished && this.roundBreakTimer <= 0) {
          const winSide = attacker && attacker !== target ? attacker.side : (target.side === 'p1' ? 'p2' : 'p1');
          this._endRound(winSide, 'ko');
        }
        return 'ko';
      }
      return 'ok';
    }

    /**
     * Pipeline damage lengkap sesuai Tahap 4B & LEGACY_SYSTEMS.md Bagian 4.3.
     * Juga dipakai langsung oleh unit test Node VM (`applyDamage`).
     */
    applyDamage(attacker, target, rawDmg, opts) {
      if (!target || target.dead) return { hit: false, reason: 'dead', dmg: 0 };
      const o = opts || {};
      const od = getOverdrive(this.time);
      const tc = this.Rig.getAnchor(target, 'center');
      const isHeavy = Boolean(o.isHeavy || o.tier === 'heavy');
      const weight = o.weight === 'med' || o.weight === 'heavy' ? o.weight : (o.weight === 'light' ? 'light' : (isHeavy ? 'heavy' : 'light'));
      const feel = HIT_FEEL[weight];
      // Timer hitstop = bobot serangan (atau nilai move eksplisit), selalu angka aman.
      const hitStop = Math.max(safeNum(o.hitstop, 0), feel.hitstop);
      const isMelee = o.isMelee !== false;
      const elem = o.elem || (attacker && attacker.weapon === 'scythe' ? 'slash' : 'energy');

      if (target.invulnTimer > 0) {
        target.stats.dodges += 1;
        this.metrics.dodges += 1;
        this._emit('dodge', { side: target.side, x: tc.x, y: tc.y, invuln: true });
        return { hit: false, reason: 'invuln', dmg: 0 };
      }

      // Check front guard / parry
      const attX = attacker ? attacker.x : (o.fromX != null ? o.fromX : target.x - target.facing * 60);
      const fromFront = (attX - target.x) * target.facing >= -12;
      let guardMul = 1.0;

      if (target.guarding && fromFront && target.state !== 'knockdown' && target.state !== 'hitstun') {
        // Attempt mastery parry
        if (target.parryCd <= 0 && !o.unparryable) {
          const mInfo = this.Roster.getMastery(target);
          const armedMul = (target.weapon && target.weapon !== 'none') ? this.Roster.MASTERY_PARRY_ARMED_MUL : 1;
          const heavyMul = isHeavy ? this.Roster.MASTERY_PARRY_HEAVY_MUL : 1;
          const parryChance = clamp(mInfo.parryChance * armedMul * heavyMul, 0, 0.72);
          if (this.rng() < parryChance) {
            target.parryCd = BASE_CD.parry;
            target.parryT = PARRY_DURATION;
            target.state = 'parry';
            target.guarding = false;
            target.attack = null;
            target.stats.parries += 1;
            this.metrics.parries += 1;
            this._setClip(target, 'parry_snap');
            if (attacker) {
              attacker.vx = -attacker.facing * 260;
              attacker.hitstunTimer = 0.28;
              attacker.state = 'hitstun';
              attacker.attack = null;
              this._setClip(attacker, 'hit_stagger');
            }
            const W = this.Weapons || AHO.WeaponsV2;
            const dropP = W ? W.rollDropChance(attacker) : 0.30;
            if (attacker && dropP > 0 && this.rng() < dropP) {
              this._dropWeapon(attacker);
            }
            this.hitstop = Math.max(this.hitstop, 0.072);
            this._emit('parry', { side: target.side, attacker: attacker ? attacker.side : null, x: tc.x, y: tc.y });
            return { hit: false, reason: 'parry', dmg: 0 };
          }
        }
        const hasShield = (target.weapon === 'shield' && !target.weaponThrown) || hasAttr(target, 'shield');
        const isBeam = Boolean(o.isBeam || o.guardMulOverride === 0.58);
        guardMul = hasShield ? (isBeam ? 0.34 : 0.28) : (o.guardMulOverride != null ? o.guardMulOverride : 0.48);
        target.stats.guards += 1;
        this.metrics.guards += 1;
      }

      const cleanHit = guardMul === 1.0;

      // Reflex dodge (Ultra Instinct + speed ratio + skill)
      if (cleanHit && target.dodgeCd <= 0 && o.tier !== 'ult' && target.state !== 'knockdown') {
        const uiBonus = this.Traits.getDodgeBonus(target);
        const spdBonus = target.spdRatio > 1.15 ? Math.min(0.14, (target.spdRatio - 1.15) * 0.16) : 0;
        const skillBonus = (target.skill || 70) * 0.0007;
        const dodgeChance = clamp(uiBonus + spdBonus + skillBonus, 0, 0.28);
        if (!o.noDodge && this.rng() < dodgeChance) {
          target.dodgeCd = DODGE_CD;
          target.stats.dodges += 1;
          this.metrics.dodges += 1;
          const pushDir = target.x >= attX ? 1 : -1;
          target.vx += pushDir * 290;
          this._emit('dodge', { side: target.side, x: tc.x, y: tc.y, invuln: false, color: target.aura, snapshot: this.Rig.getSnapshotPose(target) });
          return { hit: false, reason: 'dodge', dmg: 0 };
        }
      }

      let dmg = safeNum(rawDmg, 1) * od.dmg * guardMul;

      if (cleanHit) {
        const comboScale = clamp(1 - target.comboTaken * 0.08, 0.45, 1.0);
        dmg *= comboScale;
        target.comboTaken += 1;
        target.comboTakenTimer = COMBO_TAKEN_DECAY;
      }

      if (attacker) {
        dmg *= this.Traits.getDamageOutMult(attacker, target, this.time);
        if (isMelee && attacker.weapon && attacker.weapon !== 'none') {
          dmg *= this.Roster.getWeaponLv(attacker).mult;
        }
      }

      const critParams = this.Traits.getCritParams(attacker, elem);
      const isCrit = cleanHit && !o.noCrit && this.rng() < critParams.chance;
      if (isCrit && attacker) {
        dmg *= critParams.mult;
        attacker.stats.crits += 1;
        this.metrics.crits += 1;
      }

      dmg *= this.Traits.getDamageInMult(target, this.time);
      dmg *= o.fixedJitter ? 1.0 : (0.94 + this.rng() * 0.12);

      if (attacker && isMelee) {
        const dm = (attacker.mastery || 0) - (target.mastery || 0);
        if (dm > 0) dmg *= Math.pow(BALANCE.meleeBonus, dm);
      }
      dmg *= this._trainedGuard(target, attacker);
      dmg = this._capDamage(target, Math.max(1, dmg));

      if (attacker) {
        const drained = this.Traits.calcDrain(attacker, target, o.tier || 'basic');
        if (drained > 0) {
          target.en = Math.max(0, target.en - drained);
          attacker.en = Math.min(attacker.maxEn, attacker.en + drained);
        }
        const ls = this.Traits.calcLifesteal(attacker, dmg, od.ls);
        if (ls > 0 && !attacker.dead) {
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + ls);
          attacker.stats.lifesteal += ls;
        }
        attacker.stats.hits += 1;
        // Hanya melee/basic yang memberi +9 EN; mencegah sihir multi-hit (B2/B3) balik modal.
        if (isMelee || o.tier === 'basic' || !o.tier) {
          attacker.en = Math.min(attacker.maxEn, attacker.en + EN_GAIN.hit);
        }
        attacker.comboLanded += 1;
        attacker.comboLandedTimer = 1.65;
      }
      const hurtEnGain = o.tier === 'ult' ? 11 : (o.tier === 'sig' ? 5.5 : EN_GAIN.hurtBasic);
      target.en = Math.min(target.maxEn, target.en + hurtEnGain);
      this.metrics.hits += 1;

      const pushSign = attX <= target.x ? 1 : -1;
      const kbBase = o.kbBase || Math.round(feel.kb * (isCrit ? 1.18 : 1));
      const capeMul = hasAttr(target, 'cape') ? 0.68 : 1.0;
      const kbMul = (guardMul < 1 ? 0.45 : 1.0) * capeMul;
      const kbX = Number.isFinite(o.kbX) ? o.kbX * kbMul : (pushSign * kbBase * kbMul);
      const kbY = (Number.isFinite(o.kbY) ? (cleanHit ? o.kbY : 0) : ((isHeavy && cleanHit) ? -290 : 0)) * capeMul;

      if (cleanHit && o.breakFlight > 0) {
        target.flying = false;
        target.flightLockTimer = Math.max(target.flightLockTimer || 0, o.breakFlight);
      }

      if (cleanHit) {
        if (isHeavy || o.isGrab) {
          const Wd = this.Weapons || AHO.WeaponsV2;
          const dp = Wd ? Wd.rollDropChance(target) : 0;
          if (dp > 0 && this.rng() < dp) this._dropWeapon(target);
          this._startKnockdown(target, kbX, kbY);
          this.hitstop = Math.max(this.hitstop, hitStop);
        } else {
          target.vx = kbX;
          target.hitstunTimer = isCrit ? 0.36 : 0.28;
          this._cancelCast(target);
          target.state = 'hitstun';
          target.attack = null;
          this._setClip(target, 'hit_stagger');
          this.hitstop = Math.max(this.hitstop, hitStop);
          if (isCrit) {
            this._emit('impactFrame', { dur: 0.045, dark: true });
          }
        }
      } else {
        target.vx = kbX;
        this.hitstop = Math.max(this.hitstop, hitStop * 0.6);
        this._emit('guard', { side: target.side, dmg: Math.round(dmg), x: tc.x, y: tc.y });
      }

      if (cleanHit && !isMelee && attacker && this.Roster && typeof this.Roster.getElement === 'function') {
        const elInfo = this.Roster.getElement(elem);
        const st = elInfo && elInfo.status;
        if (st === 'burn') {
          target.burnTimer = Math.max(target.burnTimer || 0, o.tier === 'ult' ? 3.2 : 1.8);
          target.burnDps = Math.max(target.burnDps || 0, (attacker.baseAtk || 400) * 0.22 * od.dmg);
          target.burnAttacker = attacker;
        } else if (st === 'slow') {
          target.slowTimer = Math.max(target.slowTimer || 0, o.tier === 'ult' ? 2.6 : 1.3);
        } else if (st === 'shock' && (o.tier === 'sig' || o.tier === 'ult')) {
          this._cancelCast(target);
          target.stunTimer = Math.max(target.stunTimer || 0, o.tier === 'ult' ? 0.55 : 0.24);
          target.shockTimer = 0.65;
          if (!target.dead && target.state !== 'knockdown' && target.state !== 'ko') {
            target.state = 'stun';
            target.attack = null;
          }
        } else if (st === 'blind' && (o.tier === 'sig' || o.tier === 'ult')) {
          target.blindTimer = Math.max(target.blindTimer || 0, o.tier === 'ult' ? 2.2 : 1.35);
        }
      }

      const rawResult = this._applyRawDamage(attacker, target, dmg, isMelee ? 'melee' : 'sorcery');
      if (rawResult === 'ko' && !target.dead) target.dead = true;
      if (rawResult === 'ko' && target.state !== 'ko') target.state = 'ko';

      const thornsDmg = this.Traits.calcThorns(target, dmg, isMelee, cleanHit);
      if (thornsDmg > 0 && attacker && !attacker.dead && !this.finished) {
        this._applyRawDamage(target, attacker, thornsDmg, 'thorns');
      }

      this._emit(isCrit ? 'crit' : 'hit', {
        attacker: attacker ? attacker.side : null,
        side: target.side,
        dmg: Math.round(dmg),
        crit: isCrit,
        guarded: !cleanHit,
        heavy: isHeavy,
        isMelee,
        elem,
        weight,
        kbX,
        kbY,
        x: tc.x,
        y: tc.y
      });

      return { hit: true, dmg, crit: isCrit, guarded: !cleanHit, result: rawResult };
    }

    _checkMeleeContacts() {
      const a = this.p1;
      const b = this.p2;
      if (a.dead || b.dead || this.finished) return;

      const aAtk = a.attack;
      const bAtk = b.attack;
      const aActive = Boolean(a.state === 'attack' && aAtk && !aAtk.hasHit && aAtk.elapsed >= aAtk.hitOn && aAtk.elapsed <= aAtk.hitOff);
      const bActive = Boolean(b.state === 'attack' && bAtk && !bAtk.hasHit && bAtk.elapsed >= bAtk.hitOn && bAtk.elapsed <= bAtk.hitOff);

      const ab = this.Rig.getBounds(a);
      const bb = this.Rig.getBounds(b);
      const ac = this.Rig.getAnchor(a, 'center');
      const bc = this.Rig.getAnchor(b, 'center');

      // 1. Clash check when both swing actively in reach
      if (aActive && bActive) {
        const dist = Math.hypot(bc.x - ac.x, bc.y - ac.y);
        const clashRange = Math.max(ab.meleeReach, bb.meleeReach) + Math.min(ab.radius, bb.radius) * 0.65;
        if (dist <= clashRange) {
          aAtk.hasHit = true;
          bAtk.hasHit = true;
          a.vx = -a.facing * CLASH_PUSH;
          b.vx = -b.facing * CLASH_PUSH;
          a.en = Math.min(a.maxEn, a.en + EN_GAIN.clash);
          b.en = Math.min(b.maxEn, b.en + EN_GAIN.clash);
          a.stats.clashes += 1;
          b.stats.clashes += 1;
          this.metrics.clashes += 1;
          this.hitstop = Math.max(this.hitstop, 0.068);
          this._emit('clash', { x: (ac.x + bc.x) * 0.5, y: (ac.y + bc.y) * 0.5 });
          return;
        }
      }

      if (aActive) this._testSingleHit(a, b, ab, bb, ac, bc);
      if (bActive && !b.dead && !a.dead) this._testSingleHit(b, a, bb, ab, bc, ac);
    }

    getStrikeSegment(att) {
      const atk = att && att.attack;
      const mv = atk && atk.move ? this._getMoveSpec(att, atk.move) : null;
      const limb = mv && mv.limb;
      const hasWeap = !limb && Boolean(att && att.weapon && att.weapon !== 'none');
      const start = this.Rig.getAnchor(att, limb === 'toeF' ? 'hipF' : (hasWeap ? 'weaponGripF' : 'center'));
      const end = this.Rig.getAnchor(att, limb || (hasWeap ? 'weaponTip' : 'handF'));
      const attBounds = this.Rig.getBounds(att);
      const reach = limb ? attBounds.height * mv.reach : attBounds.meleeReach * ((mv && mv.reachMul) || 1);
      return { start, end, reach, limb, hasWeap, mv };
    }

    _testSingleHit(att, def, attBounds, defBounds, attCenter, defCenter) {
      const atk = att.attack;
      if (!atk || atk.hasHit) return;

      const { start: strikeStart, end: strikeEnd, reach, hasWeap, mv } = this.getStrikeSegment(att);
      const allAround = Boolean(mv && mv.allAround);

      const segDist = distPointToSeg(defCenter.x, defCenter.y, strikeStart.x, strikeStart.y, strikeEnd.x, strikeEnd.y);
      const dx = (defCenter.x - attCenter.x) * att.facing;
      const dy = Math.abs(defCenter.y - attCenter.y);
      const maxDy = Math.max(attBounds.height, defBounds.height) * 0.85;
      const vecX = (strikeEnd.x - strikeStart.x) * att.facing;
      const vecY = strikeEnd.y - strikeStart.y;
      const vecLen = Math.hypot(vecX, vecY);
      const tipForward = (strikeEnd.x - attCenter.x) * att.facing;
      const aimedForward = tipForward >= -attBounds.radius * 0.35 && (vecLen < 8 || vecX >= Math.abs(vecY) * 0.45);

      const inSegment = segDist <= defBounds.radius * 1.15 &&
        (allAround || (dx >= -defBounds.radius * 0.35 && tipForward >= -attBounds.radius * 0.5));
      const inUnarmedClose = !hasWeap && !allAround && aimedForward &&
        dx >= -defBounds.radius * 0.25 &&
        dx <= reach + defBounds.radius * 0.65 &&
        dy <= maxDy;

      if (inSegment || inUnarmedClose) {
        atk.hasHit = true;
        const cm = atk.clipMeta;
        // S-grade Mastery Throw Reversal (30% chance to break a grab)
        if (cm && cm.isGrab && (def.mastery || 0) >= 4 && !def.dead && this.rng() < 0.30) {
          att.vx = -att.facing * 320;
          att.hitstunTimer = 0.36;
          att.state = 'hitstun';
          att.attack = null;
          this._emit('sorcText', { x: def.x, y: def.y - 120, text: 'REVERSAL!', color: '#38bdf8', size: 18 });
          return;
        }
        const stepMult = cm && cm.dmg ? cm.dmg : (mv ? mv.dmg : (atk.step === 2 ? 1.55 : (atk.step === 1 ? 1.20 : 1.0)));
        const baseDmg = (att.baseAtk || 450) * stepMult;
        const weight = (cm && cm.weight === 'heavy') || (mv && mv.heavy) || atk.isHeavy ? 'heavy' : (mv === MOVES.kick ? 'med' : 'light');
        this.applyDamage(att, def, baseDmg, {
          tier: atk.isHeavy ? 'heavy' : 'basic',
          isHeavy: atk.isHeavy,
          isGrab: Boolean(cm && cm.isGrab),
          weight,
          isMelee: true,
          kbBase: (cm && cm.kbX) ? cm.kbX : (mv ? mv.kb : 0),
          hitstop: mv ? mv.hitstop : 0,
          elem: att.weapon === 'scythe' ? 'slash' : 'energy'
        });
      }
    }

    _computeAiInput(f, opp, dt) {
      const aiMod = this.Ai || AHO.AiV2;
      if (aiMod && typeof aiMod.decide === 'function') {
        const world = {
          w: WORLD_W,
          h: WORLD_H,
          floorY: FLOOR_Y,
          time: this.time,
          finished: this.finished,
          projectiles: this.sorceryState ? this.sorceryState.projectiles : [],
          sorceryZones: this.sorceryState ? this.sorceryState.zones : [],
          droppedWeapons: this.droppedWeapons,
          maxFlightAlt: this._maxFlightAlt(f)
        };
        return aiMod.decide(f, opp, world, dt, this.rng);
      }
      const out = emptyInput();
      if (f.dead || opp.dead || this.finished) return out;

      const dtProb = (ratePerSec) => 1 - Math.pow(1 - clamp(ratePerSec, 0, 0.999), dt);
      const ai = f.ai;
      ai.thinkTimer -= dt;
      ai.retreatTimer = Math.max(0, ai.retreatTimer - dt);
      ai.guardTimer = Math.max(0, ai.guardTimer - dt);

      const fb = this.Rig.getBounds(f);
      const ob = this.Rig.getBounds(opp);
      const dist = Math.abs(opp.x - f.x);
      const dir = opp.x >= f.x ? 1 : -1;
      const idealRange = f.archetype === 'zoner'
        ? fb.meleeReach * 1.04
        : (f.archetype === 'assassin' ? fb.meleeReach * 0.86 : fb.meleeReach * 0.94);

      // Hold off attacking knocked-down opponent
      if (opp.state === 'knockdown' || opp.state === 'getup') {
        if (dist < idealRange * 0.9) out.moveX = -dir * 0.7;
        else if (dist > idealRange * 1.4) out.moveX = dir * 0.6;
        return out;
      }

      // Reactive guard when opponent swings nearby
      const oppAttacking = opp.state === 'attack' && opp.attack && opp.attack.elapsed < opp.attack.hitOff;
      if (ai.guardTimer > 0) {
        out.guard = true;
        return out;
      }
      if (oppAttacking && dist <= ob.meleeReach + fb.radius * 1.1 && ai.thinkTimer <= 0) {
        const guardProb = 0.28 + (f.mastery || 0) * 0.08 + (f.archetype === 'zoner' ? 0.08 : 0);
        const roll = this.rng();
        if (f.salto_flipCd <= 0 && f.en >= MOVES.salto_flip.cost && f.grounded && roll < 0.2) {
          ai.thinkTimer = 0.4;
          out.move = 'salto_flip';
          return out;
        }
        if (roll < 0.2 + guardProb) {
          ai.guardTimer = 0.34 + this.rng() * 0.24;
          ai.thinkTimer = 0.26;
          out.guard = true;
          return out;
        }
      }

      const spinReady = f.spin_slashCd <= 0 && f.en >= MOVES.spin_slash.cost && f.grounded;
      const masterReady = canUseMaster(f) && f.masterCd <= 0 && f.en >= MOVES.master.cost && f.grounded;
      // Punish: lawan sedang pemulihan setelah ayunannya meleset (dikalibrasi per detik).
      const whiffed = opp.state === 'attack' && opp.attack && opp.attack.elapsed > opp.attack.hitOff;
      if (masterReady && whiffed && dist <= fb.meleeReach * 1.35 && this.rng() < dtProb(0.32)) {
        out.move = 'master';
        return out;
      }
      if (spinReady && whiffed && dist <= fb.meleeReach * 1.2 && this.rng() < dtProb(0.52)) {
        out.move = 'spin_slash';
        return out;
      }

      // Brief tactical retreat after finishing a combo
      if (ai.retreatTimer > 0) {
        out.moveX = -dir;
        if (f.en >= COSTS.dash && dist < fb.meleeReach * 0.9 && this.rng() < dtProb(0.84)) {
          out.dash = true;
        }
        return out;
      }

      // Attack chain when inside reach
      if (dist <= fb.meleeReach + ob.radius * 0.78) {
        if (f.state === 'attack' && f.attack) {
          if (f.attack.step < 2 && f.attack.elapsed >= f.attack.cancelOn * 0.8) {
            out.attack = true;
          } else if (f.attack.step === 2 && f.attack.elapsed >= f.attack.duration * 0.75) {
            ai.retreatTimer = 0.55 + this.rng() * 0.45;
            ai.thinkTimer = 0.34 + this.rng() * 0.26;
          }
          return out;
        }
        if (f.basicCd <= 0 && ai.thinkTimer <= 0) {
          ai.thinkTimer = 0.38 + this.rng() * 0.34;
          const roll = this.rng();
          if (masterReady && dist <= fb.meleeReach * 1.35 && roll > 0.94) out.move = 'master';
          else if (dist < fb.height * 0.86 && f.kickCd <= 0 && roll < 0.45) out.move = 'kick';
          else if (spinReady && roll > 0.86) out.move = 'spin_slash';
          else if (f.jabCd <= 0 && roll < 0.48) out.move = 'jab';
          else out.attack = true;
          if (dist < idealRange * 0.85 && this.rng() < 0.28) {
            ai.retreatTimer = 0.28 + this.rng() * 0.28;
          }
          return out;
        }
        // Footsies micro-adjustment to hold weapon-tip distance
        if (dist < idealRange * 0.80) out.moveX = -dir * 0.78;
        return out;
      }

      // Sorcery usage based on archetype
      if (this.Sorcery && dist > fb.meleeReach * 0.95) {
        if (f.ultCd <= 0 && f.en >= this.Sorcery.ULT_COST && dist < 820) {
          const ultRate = f.archetype === 'zoner' ? 0.86 : 0.57;
          if (this.rng() < dtProb(ultRate)) {
            out.ult = true;
            return out;
          }
        }
        if ((f.sorcery || 1) >= 2 && f.sigCd <= 0 && f.en >= this.Sorcery.SIG_COST && dist < 760) {
          const sigRate = f.archetype === 'zoner' ? 0.96 : 0.74;
          if (this.rng() < dtProb(sigRate)) {
            out.sig = true;
            return out;
          }
        }
      }

      // Approach opponent aggressively (assassin dashes more often)
      out.moveX = dir;
      if (dist > fb.meleeReach * 1.9 && f.dashCd <= 0 && f.en >= COSTS.dash) {
        const dashRate = f.archetype === 'assassin' ? 0.99 : 0.88;
        if (this.rng() < dtProb(dashRate)) out.dash = true;
      }
      if (f.grounded && dist > fb.meleeReach * 1.3 && dist < fb.meleeReach * 2.4 && this.rng() < dtProb(0.38)) {
        out.jump = true;
      }
      return out;
    }

    /**
     * Hover penerbangan: rumus & blending sama dengan flightStep Astra v8
     * (height + sin(t * bobSpeed) * bobAmp) * blend * skala bind, sehingga
     * hitbox (RigAdapter), proyektil (SorceryV2), dan renderer membaca tinggi yang sama.
     * Tanpa alokasi objek.
     */
    _updateHover(f, dt) {
      if (!f) return;
      const cfg = f.hoverCfg;
      if (!cfg) {
        f.hoverBlend = 0;
        f.hoverY = 0;
        return;
      }
      const cls = hoverClipClass(f.clipId);
      if (!f.hoverInit) {
        // Frame pertama bodyState renderer juga langsung snap ke target.
        f.hoverInit = true;
        f.hoverBlend = (cls === -1 || !f.flight) ? 0 : 1;
      } else if (cls === 1) {
        f.hoverBlend = 1;
      } else {
        const target = (cls === -1 || !f.flight) ? 0 : 1;
        const rate = cls === -1 ? HOVER_BLEND_RATE_FAST : HOVER_BLEND_RATE;
        let b = target + (f.hoverBlend - target) * Math.exp(-dt * rate);
        if (Math.abs(target - b) < 0.002) b = target;
        f.hoverBlend = b;
      }
      const sk = f.skel;
      const bind = (AHO.SkinnedAdapterV2 && AHO.SkinnedAdapterV2.BIND_TORSO) || HOVER_BIND_TORSO;
      const ratio = f.bodyType === 'female' ? 0.265 : 0.275;
      const scale = (sk && sk.worldHeight > 1) ? (sk.worldHeight * ratio / bind) : safeNum(f.scale, 1);
      const h = cfg.height + Math.sin(this.time * cfg.bobSpeed) * cfg.bobAmp;
      f.hoverY = h * f.hoverBlend * scale;
    }

    _updateFighter(f, opp, dt, od) {
      // Passive decay & timers
      f.hitFlash = Math.max(0, f.hitFlash - dt * 3.8);
      f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      f.dodgeCd = Math.max(0, f.dodgeCd - dt);
      f.parryCd = Math.max(0, f.parryCd - dt);
      f.parryT = Math.max(0, f.parryT - dt);
      f.dashCd = Math.max(0, f.dashCd - dt * (hasAttr(f, 'wings') ? 1.25 : 1.0));
      f.wingGustCd = Math.max(0, (f.wingGustCd || 0) - dt);
      f.orbitHitCd = Math.max(0, (f.orbitHitCd || 0) - dt);
      f.orbitAngle = (f.orbitAngle || 0) + dt * (4.8 + (f.speed || 70) * 0.02) * (f.side === 'p1' ? 1 : -1);
      f.jumpCd = Math.max(0, f.jumpCd - dt);
      f.superJumpCd = Math.max(0, (f.superJumpCd || 0) - dt);
      f.throwCd = Math.max(0, (f.throwCd || 0) - dt);
      f.rangedCd = Math.max(0, (f.rangedCd || 0) - dt);
      f.flightLockTimer = Math.max(0, (f.flightLockTimer || 0) - dt);
      f.basicCd = Math.max(0, f.basicCd - dt);
      f.sigCd = Math.max(0, f.sigCd - dt);
      f.ultCd = Math.max(0, f.ultCd - dt);
      f.jabCd = Math.max(0, f.jabCd - dt);
      f.kickCd = Math.max(0, f.kickCd - dt);
      f.spin_slashCd = Math.max(0, f.spin_slashCd - dt);
      f.masterCd = Math.max(0, f.masterCd - dt);
      f.grabCd = Math.max(0, (f.grabCd || 0) - dt);
      f.salto_flipCd = Math.max(0, f.salto_flipCd - dt);

      if (f.comboResetTimer > 0) {
        f.comboResetTimer -= dt;
        if (f.comboResetTimer <= 0) f.comboStep = 0;
      }
      if (f.comboTakenTimer > 0) {
        f.comboTakenTimer -= dt;
        if (f.comboTakenTimer <= 0) f.comboTaken = 0;
      }
      if (f.comboLandedTimer > 0) {
        f.comboLandedTimer -= dt;
        if (f.comboLandedTimer <= 0) f.comboLanded = 0;
      }

      if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
      if (f.shockTimer > 0) f.shockTimer = Math.max(0, f.shockTimer - dt);
      if (f.blindTimer > 0) f.blindTimer = Math.max(0, f.blindTimer - dt);
      if (f.ccImmuneTimer > 0) f.ccImmuneTimer = Math.max(0, f.ccImmuneTimer - dt);

      if (!f.dead) {
        // Passive EN regen & Regen trait (terbang 2D memakan energi & tanpa regen pasif)
        if (f.flying) {
          const maxAlt = this._maxFlightAlt(f);
          const alt = Math.max(0, FLOOR_Y - (f.y || FLOOR_Y));
          const overAlt = Math.max(0, alt - maxAlt * 0.55);
          const span = Math.max(40, maxAlt * 0.45);
          const drainRate = 5.5 + Math.pow(overAlt / span, 1.5) * 9.5;
          f.en = Math.max(0, f.en - drainRate * dt);
          if (f.en <= 0.5) {
            f.flying = false;
            f.flightLockTimer = Math.max(f.flightLockTimer || 0, 1.8);
            this._emit('lowEn', { side: f.side, x: f.x, y: f.y - 110 });
          }
        } else {
          const techEn = hasAttr(f, 'tech_frame') ? 2.1 : 0;
          const capeEnMul = hasAttr(f, 'cape') ? 1.15 : 1.0;
          f.en = Math.min(f.maxEn, f.en + (f.enRegen * 0.42 * capeEnMul + techEn) * od.en * dt);
        }

        // Atribut aktif: Wings gust push (CD 3s)
        if (hasAttr(f, 'wings') && f.wingGustCd <= 0 && !opp.dead) {
          const fcA = this.Rig.getAnchor(f, 'center');
          const ocA = this.Rig.getAnchor(opp, 'center');
          if (Math.hypot(ocA.x - fcA.x, ocA.y - fcA.y) < 68) {
            f.wingGustCd = 3.0;
            const gDir = ocA.x >= fcA.x ? 1 : -1;
            const gKb = hasAttr(opp, 'cape') ? 210 : 340;
            opp.vx += gDir * gKb;
            opp.vy -= 120;
            this._emit('sorcRing', { x: fcA.x, y: fcA.y, r0: 20, r1: 88, color: f.aura, lw: 2.6, life: 0.25 });
          }
        }

        // Atribut aktif: Crown hapus proyektil basic dari musuh bertier lebih rendah
        if (hasAttr(f, 'crown') && !this.equalized && this.sorceryState && Array.isArray(this.sorceryState.projectiles)) {
          const fcA = this.Rig.getAnchor(f, 'center');
          const cr = 82 * (f.scale || 1);
          const plist = this.sorceryState.projectiles;
          for (let pi = plist.length - 1; pi >= 0; pi--) {
            const p = plist[pi];
            if (!p || p.owner === f.side || p.tier !== 'basic') continue;
            const pTier = Number.isFinite(p.ownerTier) ? p.ownerTier : opp.tier;
            if (pTier > f.tier && Math.hypot(p.x - fcA.x, p.y - fcA.y) <= cr + (p.radius || p.r || 10)) {
              this._emit('sorcBurst', { x: p.x, y: p.y, color: '#ffe58f', sec: '#ffffff', count: 5, spdMin: 40, spdMax: 140, elem: 'light' });
              plist.splice(pi, 1);
            }
          }
        }

        // Atribut aktif: Orbit Weapon (2 bilah orbit)
        if (hasAttr(f, 'orbit_weapon') && !this.finished) {
          const fcA = this.Rig.getAnchor(f, 'center');
          const ocA = this.Rig.getAnchor(opp, 'center');
          const obR = this.Rig.getBounds(opp).radius;
          const rx = 52 * (f.scale || 1);
          const ry = 26 * (f.scale || 1);
          const plist = this.sorceryState && this.sorceryState.projectiles;
          for (let oi = 0; oi < 2; oi++) {
            const oa = (f.orbitAngle || 0) + oi * Math.PI;
            const bx = fcA.x + Math.cos(oa) * rx;
            const by = fcA.y + Math.sin(oa) * ry;
            if (f.orbitHitCd <= 0 && !opp.dead && Math.hypot(ocA.x - bx, ocA.y - by) <= obR + 12) {
              f.orbitHitCd = 0.58;
              this.applyDamage(f, opp, (f.baseAtk || 400) * 0.40, {
                tier: 'basic', elem: 'energy', isMelee: true,
                kbX: (ocA.x >= fcA.x ? 1 : -1) * 140, kbY: -60
              });
            }
            if (Array.isArray(plist)) {
              for (let pi = plist.length - 1; pi >= 0; pi--) {
                const p = plist[pi];
                if (!p || p.owner === f.side || p.tier !== 'basic') continue;
                if (Math.hypot(p.x - bx, p.y - by) <= (p.radius || p.r || 10) + 12) {
                  this._emit('sorcBurst', { x: p.x, y: p.y, color: '#ffffff', sec: f.aura, count: 5, spdMin: 50, spdMax: 160, elem: 'energy' });
                  plist.splice(pi, 1);
                }
              }
            }
          }
        }
        const heal = this.Traits.calcRegen(f, dt, od.heal);
        if (heal > 0) f.hp = Math.min(f.maxHp, f.hp + heal);
        if (f.burnTimer > 0) {
          f.burnTimer = Math.max(0, f.burnTimer - dt);
          f.burnTick += dt;
          if (f.burnTick >= 0.35) {
            f.burnTick = 0;
            this._applyRawDamage(f.burnAttacker || opp, f, (f.burnDps || 12) * 0.35, 'burn');
            if (f.dead) return;
          }
        }
      }

      // Compute input if AI
      const inp = f.control === 'ai' ? this._computeAiInput(f, opp, dt) : f.input;
      const attackEdge = inp.attack && (f.control === 'ai' || !f.prevAttackDown);
      const jumpEdge = inp.jump && (f.control === 'ai' || !f.prevJumpDown);
      const dashEdge = inp.dash && (f.control === 'ai' || !f.prevDashDown);
      const sigEdge = inp.sig && (f.control === 'ai' || !f.prevSigDown);
      const ultEdge = inp.ult && (f.control === 'ai' || !f.prevUltDown);
      const superJumpEdge = Boolean(inp.superJump) && (f.control === 'ai' || !f.prevSuperJumpDown);
      const rangedEdge = Boolean(inp.ranged) && (f.control === 'ai' || !f.prevRangedDown);
      const throwEdge = Boolean(inp.throwRock) && (f.control === 'ai' || !f.prevThrowDown);
      f.prevAttackDown = inp.attack;
      f.prevJumpDown = inp.jump;
      f.prevDashDown = inp.dash;
      f.prevSigDown = inp.sig;
      f.prevUltDown = inp.ult;
      f.prevSuperJumpDown = Boolean(inp.superJump);
      f.prevRangedDown = Boolean(inp.ranged);
      f.prevThrowDown = Boolean(inp.throwRock);
      // Move manusia/AI bersifat sekali pakai.
      if (inp.move) {
        this._startMove(f, inp.move, od);
        inp.move = null;
      }

      const toOpp = opp.x >= f.x ? 1 : -1;
      if (f.state !== 'cast' && f.pendingCast) {
        f.pendingCast = null;
        f.castKind = null;
      }

      if (f.state === 'ko') {
        f.vx *= Math.pow(0.08, dt);
        this._setClip(f, 'knockdown');
      } else if (f.state === 'knockdown') {
        f.vx *= Math.pow(0.18, dt);
        f.knockdownTimer -= dt;
        this._setClip(f, 'knockdown');
        if (f.knockdownTimer <= 0 && f.grounded) {
          f.state = 'getup';
          f.tumble = false;
          f.getupTimer = 0.9;
          f.invulnTimer = Math.max(f.invulnTimer, 0.68);
          this._setClip(f, 'getup_flip');
        }
      } else if (f.state === 'getup') {
        f.vx *= Math.pow(0.15, dt);
        f.getupTimer -= dt;
        this._setClip(f, 'getup_flip');
        if (f.getupTimer <= 0) {
          f.state = 'neutral';
          f.facing = toOpp;
          this._setClip(f, idleClip(f));
        }
      } else if (f.state === 'held') {
        f.vx = 0;
        f.vy = 0;
        f.tkHeldTtl = Math.max(0, (f.tkHeldTtl || 0) - dt);
        this._setClip(f, 'hit_stagger');
        if (f.tkHeldTtl <= 0 || !f.tkHeld) {
          f.tkHeld = false;
          f.state = 'neutral';
          this._setClip(f, idleClip(f));
        }
        return;
      } else if (f.state === 'stun') {
        f.vx *= Math.pow(0.08, dt);
        f.stunTimer = Math.max(0, (f.stunTimer || 0) - dt);
        this._setClip(f, 'hit_stagger');
        if (f.stunTimer <= 0) {
          f.state = 'neutral';
          this._setClip(f, idleClip(f));
        }
      } else if (f.state === 'hitstun') {
        f.vx *= Math.pow(0.10, dt);
        f.hitstunTimer -= dt;
        this._setClip(f, 'hit_stagger');
        if (f.hitstunTimer <= 0) {
          f.state = 'neutral';
          this._setClip(f, idleClip(f));
        }
      } else if (f.state === 'parry') {
        f.vx *= Math.pow(0.12, dt);
        this._setClip(f, 'parry_snap');
        if (f.parryT <= 0) {
          f.state = 'neutral';
          this._setClip(f, idleClip(f));
        }
      } else if (f.state === 'cast') {
        f.vx *= Math.pow(0.04, dt);
        if (f.flying) f.vy *= Math.pow(0.05, dt);
        if (f.pendingCast) {
          f.facing = toOpp;
          f.pendingCast.timer -= dt;
          if (f.pendingCast.timer <= 0) {
            this._releasePendingCast(f, opp);
          }
        }
        f.castLockTimer = Math.max(0, (f.castLockTimer || 0) - dt);
        // Klip cast sesuai jenis rapal (Signature vs Ultimate Beam).
        this._setClip(f, f.castKind === 'ult' ? 'cast_ult' : 'cast_sig');
        if (f.castLockTimer <= 0) {
          f.state = 'neutral';
          f.castKind = null;
          f.castElem = null;
          f.castPattern = null;
          f.pendingCast = null;
        }
      } else if (f.state === 'dash') {
        f.dashTimer -= dt;
        this._setClip(f, dashClip(f));
        if (f.dashTimer <= 0) {
          f.state = 'neutral';
          f.vx *= 0.45;
          this._setClip(f, idleClip(f));
        }
      } else if (f.state === 'evade') {
        const mv = MOVES.salto_flip;
        const before = mv.duration - f.moveTimer;
        f.moveTimer -= dt;
        f.vx *= Math.pow(0.22, dt);
        if (before < mv.invulnFrom && before + dt >= mv.invulnFrom) {
          const bonus = (f.mastery || 0) >= 4 ? 0.15 : 0;
          f.invulnTimer = Math.max(f.invulnTimer, mv.invulnTime + bonus);
        }
        this._setClip(f, 'salto_flip');
        if (f.moveTimer <= 0) {
          f.state = 'neutral';
          f.facing = toOpp;
          this._setClip(f, idleClip(f));
        }
      } else if (f.state === 'attack' && f.attack) {
        const atk = f.attack;
        atk.elapsed += dt * od.spd * (atk.rate || 1);
        f.vx *= Math.pow(0.08, dt);
        if (f.flying) f.vy *= Math.pow(0.05, dt);
        this._setClip(f, atk.clipId);

        if (attackEdge && atk.step < f.clips.combo.length - 1) {
          atk.bufferedAttack = true;
        }
        if (atk.bufferedAttack && atk.elapsed >= atk.cancelOn) {
          this._startAttack(f, atk.step + 1, od);
        } else if (atk.elapsed >= atk.duration) {
          const nextStep = (atk.step + 1) % f.clips.combo.length;
          f.comboStep = atk.step === f.clips.combo.length - 1 ? 0 : nextStep;
          f.attack = null;
          f.state = 'neutral';
          this._setClip(f, idleClip(f));
        }
      } else {
        // Neutral / Walk / Run / Crouch / Guard / True Flight 2D
        f.facing = toOpp;
        const canFly = (f.mobility === 'flight' || f.flight) && (f.flightLockTimer || 0) <= 0;
        if (canFly) {
          if (inp.wantFly === true && !f.flying && f.en >= 12) {
            f.en = Math.max(0, f.en - 4);
            f.flying = true;
            f.grounded = false;
            f.vy = Math.min(f.vy, -240);
          } else if (inp.wantFly === false && f.flying) {
            f.flying = false;
          }
        } else if (f.flying) {
          f.flying = false;
        }
        f.guarding = Boolean(inp.guard && (f.grounded || f.flying));

        // 80% melee brake saat AI vs AI & lawan sedang mengayun (memicu parry/clash)
        const oppSwinging = opp.state === 'attack' && opp.attack && opp.attack.elapsed <= opp.attack.hitOff;
        const aiBrake = f.control === 'ai' && opp.control === 'ai' && oppSwinging && this.rng() < 0.8;

        if (ultEdge && this.triggerUlt(f.side)) {
          // fired ult
        } else if (sigEdge && this.triggerSig(f.side)) {
          // fired signature
        } else if (dashEdge && this._startDash(f, inp.moveX, od, inp.dashAngle)) {
          // started dash
        } else if (throwEdge && this._doRockThrow(f, opp, od, inp.aimAngle)) {
          // threw anti-air boulder
        } else if (rangedEdge && this._doBasicRanged(f, opp, od, inp.aimAngle)) {
          // fired basic ranged / repulsor
        } else if (attackEdge && f.basicCd <= 0) {
          if (aiBrake) {
            f.basicCd = Math.max(f.basicCd, 0.09);
          } else {
            this._startAttack(f, f.comboStep, od);
          }
        } else if (superJumpEdge && f.grounded && f.superJumpCd <= 0) {
          const jv = clamp(990 * Math.pow(f.jumpPower || 1, 0.78), 960, 1440);
          f.vy = -jv;
          f.vx += (inp.moveX || f.facing) * 200;
          f.grounded = false;
          f.superJumpCd = BASE_CD.superJump;
          f.jumpCd = BASE_CD.jump;
          f.guarding = false;
          f.state = 'neutral';
          this._setClip(f, 'jump_air');
          this._emit('sorcGroundSlam', { x: f.x, y: FLOOR_Y, scale: 0.72, color: f.aura });
        } else if (jumpEdge && f.jumpCd <= 0 && (f.grounded || f.airJumpsLeft > 0 || (canFly && !f.flying && f.en >= 12))) {
          if (!f.grounded && canFly && !f.flying && f.en >= 12) {
            f.en = Math.max(0, f.en - 4);
            f.flying = true;
            f.vy = Math.min(f.vy, -260);
            f.jumpCd = BASE_CD.jump;
            this._setClip(f, 'float_idle');
          } else {
            if (!f.grounded) f.airJumpsLeft -= 1;
            f.vy = -this._jumpVel(f);
            f.grounded = false;
            f.jumpCd = BASE_CD.jump;
            f.guarding = false;
            f.state = 'neutral';
            this._setClip(f, 'jump_air');
          }
        } else if (f.guarding) {
          f.state = 'guard';
          f.vx *= Math.pow(0.05, dt);
          if (f.flying) f.vy *= Math.pow(0.05, dt);
          this._setClip(f, 'guard_hold');
        } else if (f.flying) {
          const flySpd = this._runSpeed(f, od) * 0.92;
          const mx = Math.abs(inp.moveX) > 0.06 ? inp.moveX : 0;
          const my = Math.abs(inp.moveY || 0) > 0.06 ? inp.moveY : 0;
          const mag = Math.hypot(mx, my);
          const nx = mag > 1 ? mx / mag : mx;
          const ny = mag > 1 ? my / mag : my;
          const k = 1 - Math.exp(-10 * dt);
          f.vx += (nx * flySpd - f.vx) * k;
          f.vy += (ny * flySpd - f.vy) * k;
          f.state = mag > 0.2 ? 'run' : 'neutral';
          this._setClip(f, Math.hypot(f.vx, f.vy) > flySpd * 0.55 ? 'fly_dash' : 'float_idle');
        } else if (inp.crouch && f.grounded) {
          f.state = 'crouch';
          f.vx *= Math.pow(0.06, dt);
          this._setClip(f, 'crouch_hold');
        } else if (Math.abs(inp.moveX) > 0.08) {
          const movingFwd = inp.moveX * f.facing > 0;
          const dist = Math.abs(opp.x - f.x);
          const wantRun = movingFwd && dist > 260 && Math.abs(inp.moveX) > 0.85;
          const spd = wantRun ? this._runSpeed(f, od) : (movingFwd ? this._baseMoveSpeed(f, od) : this._baseMoveSpeed(f, od) * 0.78);
          f.vx = inp.moveX * spd;
          if (f.grounded) {
            f.state = wantRun ? 'run' : 'walk';
            if (f.flight) this._setClip(f, wantRun ? 'fly_dash' : 'float_idle');
            else this._setClip(f, wantRun ? 'run_fwd' : (movingFwd ? 'walk_fwd' : 'walk_back'));
          } else {
            this._setClip(f, 'jump_air');
          }
        } else {
          f.state = 'neutral';
          f.vx *= Math.pow(0.05, dt);
          this._setClip(f, f.grounded ? idleClip(f) : 'jump_air');
        }
      }

      // Asymmetric gravity & integration (disabled during active 2D flight)
      if (!f.grounded && !f.flying) {
        const g = f.vy < 0 ? GRAVITY_UP : (f.tumble ? GRAVITY_TUMBLE_DOWN : GRAVITY_DOWN);
        f.vy += g * dt;
      }

      f.x += f.vx * dt;
      f.y += f.vy * dt;

      // Arena bounds clamping
      if (f.x < WALL_PAD) {
        f.x = WALL_PAD;
        if (f.vx < 0) f.vx = 0;
      } else if (f.x > WORLD_W - WALL_PAD) {
        f.x = WORLD_W - WALL_PAD;
        if (f.vx > 0) f.vx = 0;
      }

      const minY = f.flying ? Math.max(CEIL_Y + 95, FLOOR_Y - this._maxFlightAlt(f)) : CEIL_Y;
      if (f.y < minY) {
        f.y = minY;
        if (f.vy < 0) f.vy = 0;
      }
      if (f.y >= FLOOR_Y) {
        f.y = FLOOR_Y;
        if (f.vy > 0) f.vy = 0;
        f.flying = false;
        if (!f.grounded) {
          f.grounded = true;
          f.airJumpsLeft = f.mobility === 'flight' ? 2 : 1;
          this._emit('land', { side: f.side, x: f.x, y: FLOOR_Y });
        }
      }
    }

    _resolvePushbox() {
      const a = this.p1;
      const b = this.p2;
      if (a.state === 'knockdown' || b.state === 'knockdown' || a.dead || b.dead) return;
      if (a.state === 'evade' || b.state === 'evade' || a.state === 'held' || b.state === 'held') return;
      if (Math.abs(a.y - b.y) > 95) return;

      const minDist = (this.Rig.getBounds(a).radius + this.Rig.getBounds(b).radius) * 1.58;
      const dx = b.x - a.x;
      const dist = Math.abs(dx);
      if (dist < minDist) {
        const push = (minDist - dist) * 0.5;
        const sign = dx === 0 ? (a.facing >= 0 ? 1 : -1) : (dx > 0 ? 1 : -1);
        a.x = clamp(a.x - sign * push, WALL_PAD, WORLD_W - WALL_PAD);
        b.x = clamp(b.x + sign * push, WALL_PAD, WORLD_W - WALL_PAD);
      }
    }

    _endRound(winSide, reason) {
      if (this.finished || this.roundBreakTimer > 0) return;
      const loserSide = winSide === 'p1' ? 'p2' : 'p1';
      this.totalTime += this.time;
      this.roundWins[winSide] = (this.roundWins[winSide] || 0) + 1;
      const matchWon = this.roundWins[winSide] >= this.roundsToWin;
      if (reason === 'ko') {
        this._emit('ko', { winner: winSide, loser: loserSide, reason: 'ko', matchWon, roundNum: this.roundNum });
      }
      this._emit('roundEnd', {
        roundNum: this.roundNum,
        winner: winSide,
        loser: loserSide,
        reason,
        roundWins: { p1: this.roundWins.p1, p2: this.roundWins.p2 },
        roundsToWin: this.roundsToWin,
        matchWon
      });
      if (!matchWon) {
        this.roundBreakTimer = this.headless ? 0.01 : 1.75;
        return;
      }
      this.finished = true;
      this.finishReason = reason;
      this.winner = winSide;
      if (reason === 'timeout') {
        this._emit('timeout', { winner: winSide, reason: 'timeout' });
      }
    }

    _startNextRound() {
      const p1Ctrl = this.p1.control;
      const p2Ctrl = this.p2.control;
      const p1Stats = Object.assign({}, this.p1.stats);
      const p2Stats = Object.assign({}, this.p2.stats);
      const p1HoverCfg = this.p1.hoverCfg;
      const p2HoverCfg = this.p2.hoverCfg;
      const p1Flight = this.p1.flight;
      const p2Flight = this.p2.flight;
      const midX = WORLD_W * 0.5;
      const startGap = 250;

      this.p1 = makeFighter('p1', this._h1, this._s1, midX - startGap * 0.5, 1, p1Ctrl, this.Rig);
      this.p2 = makeFighter('p2', this._h2, this._s2, midX + startGap * 0.5, -1, p2Ctrl, this.Rig);
      this.p1.spdRatio = this.p1.speedRating / Math.max(1, this.p2.speedRating);
      this.p2.spdRatio = this.p2.speedRating / Math.max(1, this.p1.speedRating);
      this.p1.stats = p1Stats;
      this.p2.stats = p2Stats;
      if (p1HoverCfg) this.setFlight('p1', p1Flight, p1HoverCfg);
      if (p2HoverCfg) this.setFlight('p2', p2Flight, p2HoverCfg);

      this.time = 0;
      this.hitstop = 0;
      this.odLevel = 1;
      this.droppedWeapons.length = 0;
      if (this.Sorcery && this.sorceryState) {
        this.Sorcery.clearState(this.sorceryState);
      }
      this._emit('roundStart', {
        roundNum: this.roundNum,
        roundWins: { p1: this.roundWins.p1, p2: this.roundWins.p2 },
        roundsToWin: this.roundsToWin
      });
    }

    _finishTimeout() {
      if (this.finished || this.roundBreakTimer > 0) return;
      const p1Pct = this.p1.hp / Math.max(1, this.p1.maxHp);
      const p2Pct = this.p2.hp / Math.max(1, this.p2.maxHp);
      let winSide;
      if (Math.abs(p1Pct - p2Pct) > 1e-4) {
        winSide = p1Pct > p2Pct ? 'p1' : 'p2';
      } else if (Math.abs(this.p1.stats.dmg - this.p2.stats.dmg) > 1e-2) {
        winSide = this.p1.stats.dmg > this.p2.stats.dmg ? 'p1' : 'p2';
      } else {
        winSide = this.rng() < 0.5 ? 'p1' : 'p2';
      }
      this._endRound(winSide, 'timeout');
    }

    step(dtRaw) {
      const dt = clamp(safeNum(dtRaw, 0), 0, 0.05);
      if (dt <= 0) return;

      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, safeNum(this.hitstop, 0) - dt);
        return;
      }

      if (this.roundBreakTimer > 0) {
        this.roundBreakTimer -= dt;
        if (this.roundBreakTimer <= 0) {
          this.roundBreakTimer = 0;
          this.roundNum += 1;
          this._startNextRound();
        }
        return;
      }

      if (!this.finished) {
        this.time += dt;
        const od = getOverdrive(this.time);
        if (od.level !== this.odLevel) {
          this.odLevel = od.level;
          this._emit('overdrive', { level: od.level, label: od.label });
        }
        if (this.time >= this.timeout) {
          this._finishTimeout();
        }
      }

      const od = getOverdrive(this.time);
      const inStruggle = Boolean(this.sorceryState && this.sorceryState.beamStruggle);
      if (!inStruggle) {
        this._updateFighter(this.p1, this.p2, dt, od);
        this._updateFighter(this.p2, this.p1, dt, od);
        this._resolvePushbox();
      }
      this._updateHover(this.p1, dt);
      this._updateHover(this.p2, dt);
      this._updateDroppedWeapons(dt);

      // Advance Skeleton V2 via RigAdapter (Single Source of Truth)
      const p1Speed = this.p1.state === 'attack' ? od.spd * ((this.p1.attack && this.p1.attack.rate) || 1) : 1;
      const p2Speed = this.p2.state === 'attack' ? od.spd * ((this.p2.attack && this.p2.attack.rate) || 1) : 1;
      const dispatchClipEv = (f, opp) => (ev) => {
        if (!ev || !ev.type) return;
        const d = ev.data || {};
        if (ev.type === 'sfx' && d.name) {
          this._emit('clipSfx', { name: d.name, side: f.side });
        } else if (ev.type === 'impulse') {
          if (Number.isFinite(d.vx) && d.vx !== 0) f.vx = (f.facing || 1) * d.vx;
          if (Number.isFinite(d.vy) && d.vy !== 0) { f.vy = d.vy; if (d.vy < 0) f.grounded = false; }
        } else if (ev.type === 'wpnFx') {
          const W = this.Weapons || AHO.WeaponsV2;
          if (W && typeof W.handleWpnFx === 'function') W.handleWpnFx(d, f, opp, this);
        }
      };
      this.Rig.stepPose(this.p1, this.p1.clipId, dt * p1Speed, { onEvent: dispatchClipEv(this.p1, this.p2) });
      this.Rig.stepPose(this.p2, this.p2.clipId, dt * p2Speed, { onEvent: dispatchClipEv(this.p2, this.p1) });

      if (!this.finished && !inStruggle) {
        this._checkMeleeContacts();
      }
      if (this.Sorcery && this.sorceryState) {
        this.Sorcery.step(this.sorceryState, dt, this.p1, this.p2, this);
      }
    }

    getSnapshot() {
      const od = getOverdrive(this.time);
      const pack = (f) => ({
        side: f.side,
        id: f.id,
        name: f.name,
        tierLabel: f.tierLabel,
        weapon: f.weapon,
        weaponThrown: f.weaponThrown,
        hp: Math.round(f.hp),
        maxHp: f.maxHp,
        en: Math.round(f.en * 10) / 10,
        maxEn: f.maxEn,
        x: Math.round(f.x * 10) / 10,
        y: Math.round(f.y * 10) / 10,
        hoverY: Math.round((f.hoverY || 0) * 10) / 10,
        flying: Boolean(f.flying),
        facing: f.facing,
        state: f.state,
        clipId: f.clipId,
        comboLanded: f.comboLanded,
        dead: f.dead,
        stats: Object.assign({}, f.stats)
      });
      return {
        time: Math.round(this.time * 100) / 100,
        totalTime: Math.round((this.totalTime + (this.finished ? 0 : this.time)) * 100) / 100,
        roundNum: this.roundNum,
        roundsToWin: this.roundsToWin,
        roundWins: { p1: this.roundWins.p1, p2: this.roundWins.p2 },
        roundBreakTimer: Math.round(this.roundBreakTimer * 100) / 100,
        overdrive: od,
        finished: this.finished,
        finishReason: this.finishReason,
        winner: this.winner,
        hitstop: this.hitstop,
        metrics: Object.assign({}, this.metrics),
        droppedWeapons: this.droppedWeapons.length,
        projectiles: this.sorceryState ? this.sorceryState.projectiles.length : 0,
        beams: this.sorceryState ? this.sorceryState.beams.length : 0,
        beamStruggle: Boolean(this.sorceryState && this.sorceryState.beamStruggle),
        p1: pack(this.p1),
        p2: pack(this.p2)
      };
    }
  }

  function createDuel(opts) {
    return new DuelEngine(opts);
  }

  AHO.EngineV2 = {
    WORLD_W,
    WORLD_H,
    FLOOR_Y,
    CEIL_Y,
    WALL_PAD,
    DUEL_TIMEOUT,
    GRAVITY_UP,
    GRAVITY_DOWN,
    GRAVITY_TUMBLE_DOWN,
    COSTS,
    BASE_CD,
    EN_GAIN,
    OVERDRIVE_TABLE,
    getOverdrive,
    getClipSet,
    MOVES,
    createDuel,
    DuelEngine
  };
})(window);
