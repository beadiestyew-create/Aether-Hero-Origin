/* ==========================================================================
   AETHER HERO V6.5: MARVEL EDITION — JS/ENGINE.JS
   2D Side-View Kinetic Brawler (2200x1050): Asymmetric Gravity, Air Recovery
   (Tech Flip), True Flight, Wall-Climb, Manual Web-Zip, Super-Jump, 3-Phase
   Combos, Boomerang Weapons, Combo Scaling, 80+s Pacing, Beam Struggle & Guard
   ========================================================================== */

(function () {
  'use strict';
  const AH = (window.AH = window.AH || {});

  const WORLD_W = 2200;
  const WORLD_H = 1050;
  const FLOOR_Y = 900;
  const CEIL_Y = 24;
  const WALL_PAD = 24;

  // Gravitasi asimetris: naik tetap lincah, jatuh terasa berat & snappy
  const GRAVITY_UP = 2100;
  const GRAVITY_DOWN = 3350;
  const GRAVITY_TUMBLE_DOWN = 3700;

  const COSTS = { basic: 0, sig: 25, ult: 65, dash: 8, vanish: 12 };
  const BASE_CD = {
    basic: 0.34,
    sig: 2.65,
    ult: 8.6,
    dash: 0.92,
    vanish: 4.5,
    jump: 0.16,
    superJump: 1.5,
    webZip: 2.4,
    diveSlam: 4.2,
    tackle: 3.8,
    weaponMaster: 10.0
  };

  const EN_GAIN_BASIC_HIT = 9;
  const EN_GAIN_BASIC_CLASH = 5;
  const EN_GAIN_BASIC_SWING = 2.2;

  const isArmed = (x) => !x.weaponThrown && x.weapon && !['none', 'web', 'claws', 'rings'].includes(x.weapon);
  const getWeaponCat = (x) => {
    if (AH.Poses && AH.Poses.getWeaponCategory) return AH.Poses.getWeaponCategory(x);
    if (!x || x.weaponThrown || !x.weapon || x.weapon === 'none') return 'unarmed';
    if (x.weapon === 'hammer') return 'heavy';
    if (BLADE_WEAPONS.includes(x.weapon)) return 'blade';
    return 'unarmed';
  };

  // ===== PENYEIMBANG BELA DIRI (Panduan bagian 3) — ubah angkanya di sini =====
  // V16.6: Celah Teknik lunak (selaras dengan kurva M2 — mastery & sorcery memberi peluang upset tanpa membalik total)
  const BALANCE = {
    meleeBonus: 1.08,     // damage melee pihak lebih terlatih, pangkat selisih mastery
    sorceryBonus: 1.06,   // damage skill/sihir pihak lebih tinggi, pangkat selisih sorcery
    damageTaken: 0.94,    // pengurangan damage masuk pihak lebih terlatih, pangkat selisih mastery
    maxTierGap: 4,        // Celah Teknik mati bila selisih tier lebih dari ini
    strength: [0, 1 / 3, 2 / 3, 1, 1],
    floor: { light: 0, heavy: 0, throw: 0 }, // dimatikan di M2 agar tidak over-compensate
    tune: {
      1: [0, 0, 0, 0],
      2: [0, 0, 0, 0],
      3: [0, 0, 0, 0]
    },
    cap: 0,               // 0 = nonaktif di M2
    gapOneBonus: 0.5,
    dodgeBonus: 0.04,
    dodgeCapUnderdog: 0.36
  };

  const BLADE_WEAPONS = ['sword', 'dual_sword', 'double_blade', 'dagger', 'claws', 'spear', 'star_staff', 'scythe'];
  const BEAM_ELEMENTS = ['light', 'lightning', 'energy', 'tech', 'cosmic'];

  function clamp(v, a, b) {
    if (!Number.isFinite(v)) return a;
    return v < a ? a : (v > b ? b : v);
  }

  function safeNum(n, fallback) {
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(a, b, t) {
    return a + normAngle(b - a) * clamp(t, 0, 1);
  }

  function pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 0.0001) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function makeStats() {
    return {
      dmg: 0,
      hits: 0,
      dodges: 0,
      blocks: 0,
      crits: 0,
      lifesteal: 0,
      clashes: 0,
      sigs: 0,
      ults: 0,
      totemUsed: 0
    };
  }

  function bodyCenter(f) {
    if (!f) return { x: 0, y: 0 };
    if (f.skel && f.skel.chest && f.skel.hip) {
      return {
        x: (f.skel.chest.x + f.skel.hip.x) * 0.5,
        y: (f.skel.chest.y + f.skel.hip.y) * 0.5
      };
    }
    return { x: f.x || 0, y: (f.y || 0) - 45 * (f.scale || 1) };
  }

  function bodyRadius(f) {
    const s = f.scale || 1;
    const th = f.thick || 1;
    return 30 * s * (0.85 + th * 0.15);
  }

  function meleeReachOf(f) {
    const s = f.scale || 1;
    const hasLongWeap = f.weapon && f.weapon !== 'none' && f.weapon !== 'web' && f.weapon !== 'batarang' && !f.weaponThrown;
    const weapBonus = (f.weapon === 'spear' || f.weapon === 'star_staff') ? 38 : (hasLongWeap ? 24 : 0);
    return (82 + (s - 1) * 28 + weapBonus);
  }

  function isHeavyHero(f) {
    return (f.thick || 1) >= 1.25 || f.id === 'hulk' || f.id === 'thanos' || f.weapon === 'hammer' || f.weapon === 'double_blade';
  }

  function isRangedBasicHero(f) {
    return f.archetype === 'zoner' ||
      f.weapon === 'web' ||
      f.weapon === 'batarang' ||
      f.weapon === 'rings' ||
      f.id === 'deadpool' ||
      f.id === 'iron_man' ||
      f.id === 'superman';
  }

  function isSpiderHero(f) {
    return f.id === 'spider_man' || f.weapon === 'web';
  }

  function resolveCastOriginType(f, tier) {
    const raw = (tier === 'ult' && f.ultBeamOrigin) ? f.ultBeamOrigin : f.beamOrigin;
    if (raw && raw !== 'auto') return raw;
    if (f.weapon && f.weapon !== 'none' && f.weapon !== 'web' && !f.weaponThrown) return 'weapon';
    return tier === 'ult' ? 'hands' : 'hand';
  }

  function castPoseFor(f, tier) {
    const orig = resolveCastOriginType(f, tier);
    if (orig === 'chest') return 'cast_chest';
    if (orig === 'eyes' || orig === 'forehead') return 'cast_eyes';
    if (orig === 'hands') return 'cast_hands';
    return 'cast_hand';
  }

  function createFighter(char, side, x, y, opts, startHpRatio) {
    const cstats = AH.Roster.computeCombatStats(char, opts);
    const hpRatio = startHpRatio !== undefined && startHpRatio !== null
      ? clamp(Number(startHpRatio), 0.05, 1)
      : 1;
    const hasTotem = cstats.traits.includes('totem');
    const baseElems = Array.isArray(char.elements) && char.elements.length ? char.elements.slice(0, 4) : ['energy'];
    const sorcery = AH.Roster && AH.Roster.getSorcery ? AH.Roster.getSorcery(char) : 1;
    const gadgets = AH.Roster && AH.Roster.getGadgets ? AH.Roster.getGadgets(char) : [];
    // V11.2: Level I dengan Tech memakai ['tech'] saja; Level II+ menggabungkan 'tech' ke giliran sementara
    let elems = baseElems.slice();
    if (sorcery <= 1 && gadgets.includes('tech')) {
      elems = ['tech'];
    } else {
      if (gadgets.includes('tech') && !elems.includes('tech')) elems.unshift('tech');
      if (sorcery >= 2 && gadgets.includes('webbing') && !elems.includes('webbing')) elems.push('webbing');
    }
    const mobility = char.mobility || 'grounded';
    const maxJumps = mobility === 'hybrid' ? 2 : (mobility === 'flight' ? 2 : 1);
    const maxAirDashes = mobility === 'hybrid' ? 2 : 1;

    const f = {
      side,
      id: char.id,
      name: char.displayName || char.name,
      baseName: char.name,
      category: char.category,
      tier: cstats.tier,
      rawTier: char.tier,
      aura: char.aura || '#7c5cff',
      color: char.color || char.aura || '#7c5cff',
      secondary: char.secondary || '#1e1b4b',
      accent: char.accent || '#ffffff',
      scale: char.scale || 1.0,
      thick: char.thick || 1.0,
      headStyle: char.headStyle || 'plain',
      weapon: char.weapon || 'none',
      ownWeapon: char.weapon || 'none',
      weaponLv: AH.Roster && AH.Roster.getWeaponLv ? AH.Roster.getWeaponLv(char) : 1,
      weaponAll: AH.Roster && AH.Roster.getWeaponAll ? AH.Roster.getWeaponAll(char) : false,
      weaponStolen: false,
      weaponDropImmune: 0,
      skinColor: AH.Roster && AH.Roster.getSkinColor ? AH.Roster.getSkinColor(char) : '#d8b496',
      bodyBuild: AH.Roster && AH.Roster.getDefaultBodyBuild ? AH.Roster.getDefaultBodyBuild(char) : 'athletic',
      bodyType: AH.Roster && AH.Roster.getBodyType ? AH.Roster.getBodyType(char) : (char.bodyType || 'male'),
      outfitTop: char.outfitTop || 'none',
      outfitBottom: char.outfitBottom || 'none',
      faceStyle: char.faceStyle || 'auto',
      expression: char.expression || 'auto',
      hairStyle: AH.Roster && AH.Roster.getHairStyle ? AH.Roster.getHairStyle(char) : (char.hairStyle || 'none'),
      hairColor: AH.Roster && AH.Roster.getHairColor ? AH.Roster.getHairColor(char) : (char.hairColor || '#18181b'),
      hairSim: null,
      attrSim: null,
      shoeStyle: AH.Roster && AH.Roster.getShoeStyle ? AH.Roster.getShoeStyle(char) : (char.shoeStyle || 'boot'),
      shoeColor: AH.Roster && AH.Roster.getShoeColor ? AH.Roster.getShoeColor(char) : (char.shoeColor || '#18181b'),
      eyeColor: AH.Roster && AH.Roster.getEyeColor ? AH.Roster.getEyeColor(char) : (char.eyeColor || null),
      visuals: AH.Roster && AH.Roster.getVisuals ? AH.Roster.getVisuals(char) : (Array.isArray(char.visuals) ? char.visuals.slice() : []),
      mobility,
      wallClimb: Boolean(char.wallClimb),
      jumpPower: char.jumpPower || 1.0,
      beamOrigin: char.beamOrigin || 'auto',
      ultBeamOrigin: char.ultBeamOrigin || null,
      throwable: Boolean(char.throwable),
      weaponThrown: false,
      icon: char.icon || null,
      photo: char.photo || null,
      archetype: char.archetype || 'brawler',
      sorcery,
      gadgets,
      primaryElem: baseElems[0] || 'energy',
      elements: elems,
      elemCursor: 0,
      skillNames: Array.isArray(char.skillNames) ? char.skillNames.slice() : [],
      traits: cstats.traits,
      attributes: cstats.attributes,
      variantIndex: char.variantIndex || 0,

      power: cstats.power,
      speed: cstats.speed,
      energy: cstats.energy,
      skill: cstats.skill,
      maxHp: cstats.maxHp,
      hp: Math.round(cstats.maxHp * hpRatio),
      atk: cstats.atk,
      maxEn: cstats.maxEn,
      // V6.5: Energi awal 28% & CD awal ULT 6s agar awal duel fokus adu mekanik
      en: Math.round(cstats.maxEn * 0.28),
      enRegen: cstats.enRegen,
      speedRating: cstats.speedRating,
      spdRatio: 1,
      projSpeedMul: 1,

      x,
      y,
      vx: 0,
      vy: 0,
      floorY: FLOOR_Y,
      facing: side === 'p1' ? 1 : -1,
      aimAngle: side === 'p1' ? 0 : Math.PI,
      flyAngle: side === 'p1' ? 0 : Math.PI,
      orbitAngle: side === 'p1' ? 0 : Math.PI,
      orbitHitCd: 0,
      wingGustCd: 0,

      // Mobilitas vertikal & tembok
      grounded: y >= FLOOR_Y - 1,
      flying: false,
      flightLockTimer: 0,
      maxJumps,
      jumpsLeft: maxJumps,
      maxAirDashes,
      airDashesLeft: maxAirDashes,
      onWall: false,
      wallSide: 0, // -1 kiri, +1 kanan
      wallAttachCd: 0,
      webTarget: null,
      webTimer: 0,
      isBraking: false,

      // Aksi & kombo 3 fase
      cd: {
        basic: 0, sig: 1.2, ult: 6.0, dash: 0,
        vanish: 0.8, jump: 0, superJump: 0, webZip: 0.4, diveSlam: 0, tackle: 0, weaponMaster: 2.0
      },
      attack: null,
      comboStep: 0,
      comboResetTimer: 0,
      comboCount: 0,
      comboTaken: 0,
      comboTakenTimer: 0,
      diving: false,
      diveHitDone: false,
      diveElem: null,

      dashing: false,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      isBlitz: false,
      afterTimer: 0,
      charging: false,
      chargeFxTimer: 0,
      guarding: false,
      guardTimer: 0,

      castTimer: 0,
      castMax: 0,
      castTier: null,
      castElem: null,
      castAngle: 0,
      lastCastTier: null,
      castHoldTimer: 0,
      recoverTimer: 0,
      lastRecoverMax: 0,
      lastBeamUlt: null,

      // Hitstun, tumble realistis, air recovery, wall-splat, knockdown
      hitFlash: 0,
      invulnTimer: 0,
      dodgeCd: 0,
      hitstunTimer: 0,
      stunTimer: 0,
      shockTimer: 0,
      tumble: false,
      tumbleAngle: null,
      tumbleAngVel: 0,
      techFlipTimer: 0,
      wallSplatTimer: 0,
      knockdownTimer: 0,
      skidTimer: 0,
      lastSkidX: x,
      bounceCount: 0,

      // Status elemen
      burnTimer: 0,
      burnTick: 0,
      burnDps: 0,
      bleedTimer: 0,
      bleedTick: 0,
      bleedDps: 0,
      slowTimer: 0,
      blindTimer: 0,
      rootTimer: 0,
      ccImmuneTimer: 0,

      totemChance: hasTotem ? 100 : 0,
      dead: false,
      stats: makeStats(),
      ai: null,
      pose: AH.Poses ? AH.Poses.createPoseState() : null,
      poseName: 'idle',
      posePhase: 0,
      skel: null,
      sourceChar: char
    };

    if (AH.Poses) {
      f.skel = AH.Poses.computeSkeleton(f);
    }
    return f;
  }

  class BattleEngine {
    constructor(canvas, opts) {
      const o = opts || {};
      this.canvas = canvas || null;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.headless = !canvas || Boolean(o.headless);
      this.isMiniDuel = Boolean(o.isMiniDuel);

      this.onHud = o.onHud || null;
      this.onFinish = o.onFinish || null;
      this.onMiniDuelChange = o.onMiniDuelChange || null;
      this.onCountdown = o.onCountdown || null;

      this.quality = o.quality || 'normal';
      this.reduceFlash = this.isMiniDuel ? true : Boolean(o.reduceFlash);
      this.brutalFx = Boolean(o.brutalFx);
      // Matikan hitstop di Mini Duel menu utama agar latar tetap mulus
      this.hitstopEnabled = this.isMiniDuel ? false : (o.hitstop !== false);
      this.cameraZoomEnabled = o.cameraZoom !== false;
      this.anyWallClimb = Boolean(o.anyWallClimb);
      this.themeId = o.themeId || 'galaxy';

      this.worldW = WORLD_W;
      this.worldH = WORLD_H;
      this.floorY = FLOOR_Y;

      this.vw = o.width || 420;
      this.vh = o.height || 620;
      this.w = this.worldW;
      this.h = this.worldH;
      this.dpr = 1;

      this.fx = this.headless ? null : AH.Effects.create({
        quality: this.quality,
        reduceFlash: this.reduceFlash,
        brutalFx: this.brutalFx,
        hitstop: this.hitstopEnabled,
        floorY: this.floorY
      });
      this.bg = this.headless ? null : AH.Render.createBackground(
        this.worldW, this.worldH, this.floorY, this.themeId, this.quality
      );
      this.cam = this.headless ? null : AH.Render.createCamera({
        worldW: this.worldW,
        worldH: this.worldH,
        floorY: this.floorY,
        zoomEnabled: this.cameraZoomEnabled,
        minZoom: this.isMiniDuel ? 0.24 : 0.20,
        maxZoom: this.isMiniDuel ? 1.15 : 2.1
      });

      this.running = false;
      this.paused = false;
      this.finished = false;
      this.finishDelay = 0;
      this.finishPayload = null;
      this.rafId = 0;
      this.lastTs = 0;
      this.hudTimer = 0;

      this.mode = 'calc';
      this.simSpeed = 1;
      this.time = 0;
      this.overdrive = 0;
      this.interactiveArena = !this.isMiniDuel;
      this.equalized = false;
      this.equalNoPassives = false;
      this.matchLabel = 'DUEL';
      this.roundIntroTimer = 0;
      this.roundIntroLabel = '';
      this.countdownTimer = 0;
      this.countdownStage = 0;
      this.fightBannerTimer = 0;
      this.roundsToWin = 2;
      this.roundNum = 1;
      this.roundWins = { p1: 0, p2: 0 };
      this.roundBreakTimer = 0;
      this.totalTime = 0;
      this.maxOverdrive = 0;
      this.accStats = { p1: makeStats(), p2: makeStats() };
      this.matchCfg = null;
      this.postFightTimer = 0;

      this.p1 = null;
      this.p2 = null;
      this.projectiles = [];
      this.sorcery = AH.Sorcery ? AH.Sorcery.create() : null;
      this.weapons = AH.Weapons && AH.Weapons.create ? AH.Weapons.create() : null;
      this.arenaProps = { platforms: [], vehicles: [], microProps: [], waters: [], nextVehicleT: 14 };
      this.beamStruggle = null;
      this.log = [];

      // Input manual P1
      this.input = {
        moveX: 0,
        moveY: 0,
        prevMoveY: 0,
        charging: false,
        guarding: false,
        queued: {
          basic: 0, sig: 0, ult: 0, dash: 0,
          jump: 0, heavy: 0, vanish: 0, throw: 0, guard: 0
        }
      };

      this.miniRestartTimer = 0;
      this._boundLoop = (ts) => this._loop(ts);

      if (!this.headless) this.resize();
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const nw = Math.round(rect.width * dpr);
      const nh = Math.round(rect.height * dpr);
      if (this.canvas.width !== nw || this.canvas.height !== nh) {
        this.canvas.width = nw;
        this.canvas.height = nh;
      }
      this.dpr = dpr;
      this.vw = rect.width;
      this.vh = rect.height;
    }

    setQuality(q) {
      this.quality = q || 'normal';
      if (this.fx) this.fx.setOptions({ quality: this.quality });
      if (this.bg) this.bg.setQuality(this.quality);
    }

    setReduceFlash(b) {
      this.reduceFlash = this.isMiniDuel ? true : Boolean(b);
      if (this.fx) this.fx.setOptions({ reduceFlash: this.reduceFlash });
      if (this.bg && this.bg.setReduceFlash) this.bg.setReduceFlash(this.reduceFlash);
    }

    setBrutalFx(b) {
      this.brutalFx = Boolean(b);
      if (this.fx) this.fx.setOptions({ brutalFx: this.brutalFx });
    }

    setHitstop(b) {
      this.hitstopEnabled = this.isMiniDuel ? false : Boolean(b);
      if (this.fx) this.fx.setOptions({ hitstop: this.hitstopEnabled });
    }

    setCameraZoom(b) {
      this.cameraZoomEnabled = Boolean(b);
      if (this.cam) this.cam.setZoomEnabled(this.cameraZoomEnabled);
    }

    setAnyWallClimb(b) {
      this.anyWallClimb = Boolean(b);
    }

    setTheme(id) {
      this.themeId = id || 'galaxy';
      if (this.bg) this.bg.setTheme(this.themeId);
      if (!this.headless && !this.isMiniDuel && this.running && AH.Audio && AH.Audio.startArenaAmbient) {
        AH.Audio.startArenaAmbient(this.themeId);
      }
    }

    setParallax(nx, ny) {
      if (this.bg) this.bg.setParallax(nx, ny);
    }

    triggerTapBurst(sx, sy) {
      if (!this.fx) return;
      const pt = this.cam ? this.cam.screenToWorld(sx, sy, this.vw, this.vh) : { x: sx, y: sy };
      const col = this.p1 ? this.p1.aura : '#5ce1ff';
      const sec = this.p2 ? this.p2.aura : '#f5b841';
      this.fx.spawnRing({ x: pt.x, y: pt.y, r0: 6, r1: 68, color: col, lw: 2.5, life: 0.35 });
      this.fx.spawnBurst(pt.x, pt.y, col, sec, 12, { spdMin: 50, spdMax: 210, sizeMax: 4, shape: 'star' });
      this.fx.addImpulse(pt.x, pt.y, 180, 220);
    }

    setMoveInput(dx, dy) {
      const len = Math.hypot(dx || 0, dy || 0);
      if (len > 1) {
        this.input.moveX = dx / len;
        this.input.moveY = dy / len;
      } else {
        this.input.moveX = dx || 0;
        this.input.moveY = dy || 0;
      }
    }

    setCharging(val) {
      this.input.charging = Boolean(val);
    }

    setGuarding(val) {
      this.input.guarding = Boolean(val);
    }

    isCountdown() {
      return this.roundIntroTimer > 0 || this.countdownTimer > 0 || this.fightBannerTimer > 0 || this.postFightTimer > 0;
    }

    triggerAction(act) {
      if (this.isCountdown()) return;
      if (this.input.queued[act] !== undefined) {
        this.input.queued[act] = 0.22;
      }
      if (this.beamStruggle && this.mode !== 'calc' && (act === 'basic' || act === 'sig' || act === 'ult')) {
        this.beamStruggle.p1Mash = (this.beamStruggle.p1Mash || 0) + 1;
      }
    }

    setPaused(val) {
      this.paused = Boolean(val);
      if (!this.isMiniDuel && AH.Audio && AH.Audio.setArenaAmbientPaused) AH.Audio.setArenaAmbientPaused(this.paused);
      if (!this.paused) this.lastTs = performance.now();
    }

    setSimSpeed(spd) {
      const n = Number(spd);
      if ([0.5, 1, 2, 4].includes(n)) this.simSpeed = n;
    }

    playSfx(name, opts) {
      if (this.headless || this.isMiniDuel || !AH.Audio) return;
      let o = opts;
      if (o && Number.isFinite(o.x) && !Number.isFinite(o.pan) && this.cam && this.vw > 0) {
        const span = Math.max(260, (this.vw / Math.max(0.24, this.cam.zoom || 1)) * 0.55);
        o = Object.assign({}, o, { pan: clamp((o.x - this.cam.x) / span, -0.85, 0.85) });
      }
      AH.Audio.play(name, o);
    }

    addLog(text) {
      if (this.isMiniDuel) return;
      this.log.push(`[${formatTime(this.time)}] ${text}`);
      if (this.log.length > 60) this.log.shift();
    }

    startMatch(cfg) {
      if (!this.headless) this.resize();
      this.matchCfg = Object.assign({}, cfg);
      // V11.0: Mode Aksi & Taktis sementara dikunci (maintenance)
      this.mode = 'calc';
      this.interactiveArena = !this.headless && !this.isMiniDuel && (cfg.interactiveArena !== false);
      this.equalized = Boolean(cfg.equalized);
      this.equalNoPassives = Boolean(cfg.equalNoPassives);
      this.matchLabel = cfg.label || 'DUEL';

      // V16.7: Sistem ronde (Best of 3 / menang 2 ronde untuk duel normal; 1 ronde untuk mini-duel / survival)
      this.roundsToWin = this.isMiniDuel ? 1 : (cfg.roundsToWin ? Math.max(1, Math.round(Number(cfg.roundsToWin))) : 2);
      this.roundNum = 1;
      this.roundWins = { p1: 0, p2: 0 };
      this.roundBreakTimer = 0;
      this.totalTime = 0;
      this.maxOverdrive = 0;
      this.accStats = { p1: makeStats(), p2: makeStats() };

      this.simSpeed = 1;
      this.paused = false;
      this.log.length = 0;
      if (cfg.theme) this.setTheme(cfg.theme);
      if (this.bg && this.bg.setReduceFlash) this.bg.setReduceFlash(this.reduceFlash);

      this._startRound(true);

      if (!this.headless) {
        this.running = true;
        this.lastTs = performance.now();
        cancelAnimationFrame(this.rafId);
        this.rafId = requestAnimationFrame(this._boundLoop);
        if (!this.isMiniDuel && AH.Audio && AH.Audio.startArenaAmbient) {
          AH.Audio.startArenaAmbient(this.themeId);
          AH.Audio.setArenaAmbientOverdrive(0);
        }
      }
    }

    _getRoundLabel() {
      if (this.roundsToWin > 1 && this.roundWins.p1 === this.roundsToWin - 1 && this.roundWins.p2 === this.roundsToWin - 1) {
        return 'FINAL ROUND';
      }
      return `ROUND ${this.roundNum}`;
    }

    _startRound(isFirst) {
      const cfg = this.matchCfg || {};
      const c1 = cfg.p1;
      const c2 = cfg.p2;

      this.finished = false;
      this.finishDelay = 0;
      this.finishPayload = null;
      this.roundBreakTimer = 0;
      this.time = 0;
      this.overdrive = 0;
      this.projectiles.length = 0;
      if (this.sorcery) this.sorcery.reset();
      if (this.weapons) this.weapons.reset();
      this.beamStruggle = null;
      this.hudTimer = 0;
      this.miniRestartTimer = 0;
      if (this.postFightTimer > 0) this._endPreFightShow();
      this.postFightTimer = 0;
      this.fightBannerTimer = 0;

      const wantCd = !this.headless && !this.isMiniDuel && Boolean(cfg.countdown);
      if (wantCd) {
        if (this.roundsToWin > 1) {
          this.roundIntroLabel = this._getRoundLabel();
          this.roundIntroTimer = isFirst ? 0.95 : 1.05;
          // Ronde 1 tetap pakai hitungan 3-2-1; ronde 2+ langsung FIGHT agar tempo kompetitif terasa cepat
          this.countdownTimer = isFirst ? 2.7 : 0;
          this.countdownStage = isFirst ? 4 : -1;
        } else {
          this.roundIntroLabel = '';
          this.roundIntroTimer = 0;
          this.countdownTimer = 2.7;
          this.countdownStage = 4;
        }
      } else {
        this.roundIntroLabel = '';
        this.roundIntroTimer = 0;
        this.countdownTimer = 0;
        this.countdownStage = 0;
      }

      this.input.moveX = 0;
      this.input.moveY = 0;
      this.input.prevMoveY = 0;
      this.input.charging = false;
      this.input.guarding = false;
      for (const k of Object.keys(this.input.queued)) this.input.queued[k] = 0;

      if (this.bg && this.bg.resetDamage) this.bg.resetDamage();
      if (this.bg && this.bg.setOverdrive) this.bg.setOverdrive(0);
      if (!this.isMiniDuel && AH.Audio && AH.Audio.setArenaAmbientOverdrive) {
        AH.Audio.setArenaAmbientOverdrive(0);
      }
      this._initArenaProps();
      if (this.fx) {
        this.fx.reset();
        this.fx.setFloorY(this.floorY);
      }

      const midX = this.worldW * 0.5;
      const spread = this.isMiniDuel ? 180 : 210;
      const fOpts = {
        equalized: this.equalized,
        equalNoPassives: this.equalNoPassives,
        isMiniDuel: this.isMiniDuel
      };

      const p1HpRatio = isFirst ? cfg.p1StartHpRatio : 1;
      this.p1 = createFighter(c1, 'p1', midX - spread, this.floorY, fOpts, p1HpRatio);
      this.p2 = createFighter(c2, 'p2', midX + spread, this.floorY, fOpts, 1);

      this.p1.facing = 1;
      this.p2.facing = -1;
      this.p1.aimAngle = 0;
      this.p2.aimAngle = Math.PI;
      this.p1.preFightAct = null;
      this.p2.preFightAct = null;
      this.p1.preFightPose = null;
      this.p2.preFightPose = null;
      this.p1.preFightSpinAngle = null;
      this.p2.preFightSpinAngle = null;
      this.p1.preFightBlend = 0;
      this.p2.preFightBlend = 0;
      this.p1.hairSim = null;
      this.p2.hairSim = null;
      this.p1.attrSim = null;
      this.p2.attrSim = null;
      if (this.weapons) this.weapons.init(this.p1, this.p2);
      this._updateSpeedRatios();

      if (this.cam) {
        this.cam.snap(this.p1, this.p2, this.vw, this.vh);
      }
      if (this.fx) {
        this.fx.spawnLandingDust(this.p1.x, this.floorY, 1.0);
        this.fx.spawnLandingDust(this.p2.x, this.floorY, 1.0);
        this.fx.spawnRing({ x: this.p1.x, y: this.floorY - 40, r0: 6, r1: 70, color: this.p1.aura, lw: 3, life: 0.38 });
        this.fx.spawnRing({ x: this.p2.x, y: this.floorY - 40, r0: 6, r1: 70, color: this.p2.aura, lw: 3, life: 0.38 });
      }

      this._setupMastery(cfg);
      if (isFirst) {
        const boTag = this.roundsToWin > 1 ? ` [BO${this.roundsToWin * 2 - 1}]` : '';
        this.addLog(`${this.p1.name} vs ${this.p2.name} dimulai${this.equalized ? ' (Stat Setara)' : ''}${boTag}!`);
      } else {
        this.addLog(`${this._getRoundLabel()} dimulai! (Skor ${this.roundWins.p1}–${this.roundWins.p2})`);
      }

      if (this.roundIntroTimer > 0) {
        const isFinal = this.roundIntroLabel === 'FINAL ROUND';
        this.playSfx('countdown', { pitch: isFinal ? 1.18 : 0.88 });
        if (this.onCountdown) {
          this.onCountdown({
            text: this.roundIntroLabel,
            sub: `SKOR ${this.roundWins.p1} – ${this.roundWins.p2}`,
            cls: isFinal ? 'round final' : 'round'
          });
        }
      } else if (this.countdownTimer > 0) {
        this._tickCountdown(0);
      } else {
        this.playSfx('start');
        if (this.onCountdown) this.onCountdown(null);
      }

      if (isFirst && this.isMiniDuel && this.onMiniDuelChange) {
        this.onMiniDuelChange(this.p1, this.p2);
      }

      this._emitHud(true);
    }

    stop() {
      this.running = false;
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
      if (!this.isMiniDuel && AH.Audio && AH.Audio.stopArenaAmbient) AH.Audio.stopArenaAmbient(false);
    }

    destroy() {
      this.stop();
      if (this.fx) this.fx.reset();
      this.projectiles.length = 0;
      if (this.sorcery) this.sorcery.reset();
      if (this.weapons) this.weapons.reset();
      this.beamStruggle = null;
    }

    _updateSpeedRatios() {
      if (!this.p1 || !this.p2) return;
      if (this.equalized) {
        this.p1.spdRatio = 1;
        this.p2.spdRatio = 1;
        this.p1.projSpeedMul = 1;
        this.p2.projSpeedMul = 1;
        return;
      }
      const r1 = clamp(this.p1.speedRating / Math.max(1, this.p2.speedRating), 0.48, 2.35);
      const r2 = clamp(this.p2.speedRating / Math.max(1, this.p1.speedRating), 0.48, 2.35);
      this.p1.spdRatio = r1;
      this.p2.spdRatio = r2;
      this.p1.projSpeedMul = clamp(Math.pow(r1, 0.24), 0.76, 1.55);
      this.p2.projSpeedMul = clamp(Math.pow(r2, 0.24), 0.76, 1.55);
    }

    _odMults() {
      if (this.overdrive >= 2) {
        return { dmg: 4.0, spd: 1.46, en: 2.5, cd: 1.42, heal: 0.16, ls: 0.14 };
      }
      if (this.overdrive === 1) {
        return { dmg: 2.0, spd: 1.26, en: 1.9, cd: 1.24, heal: 0.42, ls: 0.34 };
      }
      return { dmg: 1.0, spd: 1.0, en: 1.0, cd: 1.0, heal: 1.0, ls: 1.0 };
    }

    _loop(ts) {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(this._boundLoop);

      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (!this.paused) {
        // V7.2.1: Hitungan mundur 3-2-1 FIGHT + jeda 2 detik setelah tulisan FIGHT hilang (waktu asli)
        if (this.isCountdown()) {
          this._tickCountdown(rawDt);
          if (this.p1 && this.p2) {
            this._updatePose(this.p1, this.p2, rawDt);
            this._updatePose(this.p2, this.p1, rawDt);
          }
          if (this.fx) {
            this.fx.update(rawDt, this.floorY);
            const impulses = this.fx.consumeImpulses();
            if (this.bg && impulses) this.bg.applyImpulses(impulses);
          }
          if (this.bg) this.bg.update(rawDt);
        } else {
          const speedMul = this.mode === 'calc' ? this.simSpeed : 1;
          // V6.5: Skalakan hitstop terhadap simSpeed agar 2x/4x tetap mulus (tidak patah-patah)
          const hitstopDt = rawDt * Math.max(1, speedMul);
          const frozen = (this.fx && !this.isMiniDuel) ? this.fx.tickHitstop(hitstopDt) : false;

          if (!frozen) {
            const totalDt = rawDt * speedMul;
            const fixed = 1 / 60;
            let acc = totalDt;
            let guard = 0;
            while (acc > 0.0001 && guard < 12) {
              const step = Math.min(fixed, acc);
              this.step(step);
              acc -= step;
              guard++;
            }

            if (this.fx) {
              this.fx.update(rawDt, this.floorY);
              const impulses = this.fx.consumeImpulses();
              if (this.bg && impulses) this.bg.applyImpulses(impulses);
            }
            if (this.bg) this.bg.update(rawDt);
          }
        }

        if (this.cam && this.p1 && this.p2) {
          this.cam.update(rawDt, this.p1, this.p2, this.vw, this.vh);
        }

        this.hudTimer += rawDt;
        if (this.hudTimer >= 0.06) {
          this.hudTimer = 0;
          this._emitHud(false);
        }
      }

      this.render();
    }

    _tickCountdown(dt) {
      for (const k of Object.keys(this.input.queued)) this.input.queued[k] = 0;

      const triggerFight = (withPreShow) => {
        this.countdownStage = 0;
        this.fightBannerTimer = withPreShow ? 0.80 : 0.72;
        this.postFightTimer = withPreShow ? 2.0 : 0;
        this.playSfx('fight');
        if (this.fx && this.p1 && this.p2) {
          this.fx.addShake(9);
          this.fx.addFlash('#ffffff', 0.24, false);
          this.fx.spawnRing({ x: this.p1.x, y: this.p1.y - 40, r0: 10, r1: 110, color: this.p1.aura, lw: 4, life: 0.34 });
          this.fx.spawnRing({ x: this.p2.x, y: this.p2.y - 40, r0: 10, r1: 110, color: this.p2.aura, lw: 4, life: 0.34 });
        }
        if (this.onCountdown) {
          this.onCountdown(this.roundNum === 1 ? 'FIGHT' : { text: 'FIGHT!', cls: 'fight', startBgm: false });
        }
      };

      if (this.roundIntroTimer > 0) {
        this.roundIntroTimer = Math.max(0, this.roundIntroTimer - dt);
        if (this.roundIntroTimer <= 0) {
          if (this.countdownTimer > 0) {
            this._tickCountdown(0);
          } else if (this.countdownStage === -1) {
            triggerFight(false);
          }
        }
      } else if (this.countdownTimer > 0) {
        this.countdownTimer = Math.max(0, this.countdownTimer - dt);
        if (this.countdownTimer > 0) {
          const nextStage = Math.min(3, Math.ceil(this.countdownTimer / 0.9));
          if (nextStage !== this.countdownStage) {
            this.countdownStage = nextStage;
            const pitch = nextStage === 3 ? 0.96 : (nextStage === 2 ? 1.12 : 1.28);
            this.playSfx('countdown', { pitch });
            if (this.fx) this.fx.addShake(3);
            if (this.onCountdown) this.onCountdown(nextStage);
          }
        } else if (this.countdownStage !== 0) {
          triggerFight(true);
        }
      } else if (this.fightBannerTimer > 0) {
        this.fightBannerTimer = Math.max(0, this.fightBannerTimer - dt);
        if (this.fightBannerTimer <= 0) {
          if (this.onCountdown) this.onCountdown(null);
          if (this.postFightTimer > 0) this._initPreFightShow();
        }
      } else if (this.postFightTimer > 0) {
        this.postFightTimer = Math.max(0, this.postFightTimer - dt);
        this._updatePreFightShow(dt);
        if (this.postFightTimer <= 0) this._endPreFightShow();
      }
    }

    // V12.5.1: Jeda 2 detik setelah tulisan FIGHT hilang — 5 variasi minimalis di tempat
    // 1) shadow_kick  : 2 tendangan pemanasan ringan
    // 2) shadow_punch : kombinasi jab-cross ringan di tempat
    // 3) weapon_spin  : putar senjata halus (atau pemanasan pergelangan bila tanpa senjata)
    // 4) stance_breath: fokus kuda-kuda & denyut aura tipis
    // 5) guard_check  : cek tangkisan / guard tenang
    _initPreFightShow() {
      const POOL = ['shadow_kick', 'shadow_punch', 'weapon_spin', 'stance_breath', 'guard_check'];
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const k1 = pick(POOL);
      const k2 = pick(POOL.filter((k) => k !== k1));
      const setup = (f, other, kind) => {
        if (!f) return;
        f.preFightAct = {
          anchorX: f.x,
          t: 0,
          dur: Math.max(1.2, this.postFightTimer || 2.0),
          kind,
          sfxMark: 0
        };
        f.preFightPose = null;
        f.preFightSpinAngle = null;
        f.preFightBlend = 13;
        f.vx = 0;
        f.vy = 0;
        f.y = this.floorY;
        f.grounded = true;
        if (other) f.facing = other.x >= f.x ? 1 : -1;
      };
      setup(this.p1, this.p2, k1);
      setup(this.p2, this.p1, k2);
    }

    _updatePreFightShow(dt) {
      const SPIN_WEAPONS = ['hammer', 'sword', 'dual_sword', 'double_blade', 'dagger', 'spear', 'star_staff', 'scythe', 'batarang'];
      const TAU = Math.PI * 2;
      const easeInOut = (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

      const stepOne = (f, opp) => {
        if (!f || !f.preFightAct) return;
        const act = f.preFightAct;
        act.t += dt;
        const t = act.t;

        // Kunci posisi di tempat: tanpa lompat, tanpa maju
        f.x = act.anchorX;
        f.y = this.floorY;
        f.vx = 0;
        f.vy = 0;
        f.grounded = true;
        if (opp) f.facing = opp.x >= f.x ? 1 : -1;

        const hasWpn = f.weapon && f.weapon !== 'none' && f.weapon !== 'web';
        const baseIdle = (AH.Poses && AH.Poses.getIdlePose) ? AH.Poses.getIdlePose(f) : (hasWpn ? 'idle_weapon' : (isHeavyHero(f) ? 'idle_heavy' : 'idle'));
        f.preFightSpinAngle = null;
        f.preFightBlend = 13;

        if (t >= act.dur - 0.24) {
          f.preFightPose = null;
          return;
        }

        if (act.kind === 'shadow_kick') {
          f.preFightBlend = 17;
          if (t < 0.22) f.preFightPose = baseIdle;
          else if (t < 0.44) f.preFightPose = 'kick_windup';
          else if (t < 0.64) {
            f.preFightPose = 'kick';
            if (act.sfxMark < 1) { act.sfxMark = 1; this.playSfx('whoosh', { vol: 0.24, pitch: 1.08 }); }
          } else if (t < 0.82) f.preFightPose = 'kick_windup';
          else if (t < 1.06) f.preFightPose = baseIdle;
          else if (t < 1.28) f.preFightPose = 'kick_windup';
          else if (t < 1.48) {
            f.preFightPose = 'kick';
            if (act.sfxMark < 2) { act.sfxMark = 2; this.playSfx('whoosh', { vol: 0.24, pitch: 1.15 }); }
          } else if (t < 1.68) f.preFightPose = 'kick_windup';
          else f.preFightPose = baseIdle;
        } else if (act.kind === 'shadow_punch') {
          f.preFightBlend = 18;
          if (t < 0.20) f.preFightPose = baseIdle;
          else if (t < 0.36) f.preFightPose = 'jab_windup';
          else if (t < 0.54) {
            f.preFightPose = 'jab';
            if (act.sfxMark < 1) { act.sfxMark = 1; this.playSfx('whoosh', { vol: 0.20, pitch: 1.18 }); }
          } else if (t < 0.72) f.preFightPose = 'cross_windup';
          else if (t < 0.92) {
            f.preFightPose = 'cross';
            if (act.sfxMark < 2) { act.sfxMark = 2; this.playSfx('whoosh', { vol: 0.22, pitch: 1.00 }); }
          } else if (t < 1.20) f.preFightPose = 'guard';
          else if (t < 1.38) f.preFightPose = 'jab_windup';
          else if (t < 1.56) {
            f.preFightPose = 'jab';
            if (act.sfxMark < 3) { act.sfxMark = 3; this.playSfx('whoosh', { vol: 0.20, pitch: 1.14 }); }
          } else f.preFightPose = baseIdle;
        } else if (act.kind === 'weapon_spin') {
          f.preFightBlend = 12;
          if (SPIN_WEAPONS.includes(f.weapon)) {
            f.preFightPose = 'idle_weapon';
            if (t >= 0.18 && t < 1.58) {
              const u = clamp((t - 0.18) / 1.40, 0, 1);
              f.preFightSpinAngle = TAU * 2 * easeInOut(u);
              if (act.sfxMark < 1 && t >= 0.22) {
                act.sfxMark = 1;
                this.playSfx('whoosh', { vol: 0.20, pitch: 1.25 });
              }
              if (act.sfxMark < 2 && t >= 0.90) {
                act.sfxMark = 2;
                this.playSfx('whoosh', { vol: 0.18, pitch: 1.32 });
              }
            }
          } else if (f.weapon === 'shield') {
            if (t >= 0.28 && t < 1.18) {
              f.preFightPose = 'guard';
              if (act.sfxMark < 1 && t >= 0.56) {
                act.sfxMark = 1;
                if (this.fx && !this.headless && f.skel && f.skel.shieldPos) {
                  this.fx.spawnRing({ x: f.skel.shieldPos.x, y: f.skel.shieldPos.y, r0: 6, r1: 30, color: '#fde68a', lw: 2.0, life: 0.28 });
                }
                this.playSfx('parry_blade', { vol: 0.15, pitch: 1.35 });
              }
            } else {
              f.preFightPose = baseIdle;
            }
          } else {
            // Hero tangan kosong / cakar / cincin / jaring: pemanasan tangan minimalis
            if (t < 0.28) f.preFightPose = baseIdle;
            else if (t < 0.72) f.preFightPose = 'jab_windup';
            else if (t < 1.16) f.preFightPose = 'cross_windup';
            else if (t < 1.54) f.preFightPose = 'guard';
            else f.preFightPose = baseIdle;
            if ((f.weapon === 'rings' || f.weapon === 'claws') && act.sfxMark < 1 && t >= 0.76) {
              act.sfxMark = 1;
              if (this.fx && !this.headless && f.skel && f.skel.handF) {
                this.fx.spawnRing({ x: f.skel.handF.x, y: f.skel.handF.y, r0: 4, r1: 22, color: f.aura, lw: 1.8, life: 0.24 });
              }
            }
          }
        } else if (act.kind === 'stance_breath') {
          f.preFightBlend = 10;
          if (t >= 0.24 && t < 1.36) {
            f.preFightPose = 'charge';
            if (act.sfxMark < 1 && t >= 0.36) {
              act.sfxMark = 1;
              this.playSfx('charge', { vol: 0.18, pitch: 1.0 });
              if (this.fx && !this.headless) {
                this.fx.spawnRing({ x: f.x, y: f.y - 40 * (f.scale || 1), r0: 12, r1: 52 * (f.scale || 1), color: f.aura, lw: 2.0, life: 0.36 });
              }
            }
            if (act.sfxMark < 2 && t >= 0.96) {
              act.sfxMark = 2;
              if (this.fx && !this.headless) {
                this.fx.spawnRing({ x: f.x, y: f.y - 40 * (f.scale || 1), r0: 10, r1: 44 * (f.scale || 1), color: f.accent || f.aura, lw: 1.6, life: 0.30 });
              }
            }
          } else {
            f.preFightPose = baseIdle;
          }
        } else {
          // guard_check
          f.preFightBlend = 12;
          if (t < 0.25) f.preFightPose = baseIdle;
          else if (t < 0.85) f.preFightPose = 'guard';
          else if (t < 1.18) f.preFightPose = baseIdle;
          else if (t < 1.62) f.preFightPose = 'guard';
          else f.preFightPose = baseIdle;
        }
      };
      stepOne(this.p1, this.p2);
      stepOne(this.p2, this.p1);
    }

    _endPreFightShow() {
      [this.p1, this.p2].forEach((f) => {
        if (!f) return;
        if (f.preFightAct) {
          f.x = f.preFightAct.anchorX;
        }
        f.vx = 0;
        f.vy = 0;
        f.y = this.floorY;
        f.grounded = true;
        f.preFightAct = null;
        f.preFightPose = null;
        f.preFightSpinAngle = null;
        f.preFightBlend = 0;
      });
    }

    step(dt) {
      if (!this.p1 || !this.p2) return;

      if (this.isMiniDuel && this.finished) {
        this._updatePostFinishPhysics(dt);
        this.miniRestartTimer -= dt;
        if (this.miniRestartTimer <= 0 && AH.Roster) {
          const pair = AH.Roster.getRandomPair();
          this.startMatch({
            p1: pair[0].char,
            p2: pair[1].char,
            mode: 'calc',
            equalized: true,
            theme: this.themeId
          });
        }
        return;
      }

      if (this.roundBreakTimer > 0) {
        this._updatePostFinishPhysics(dt);
        this.roundBreakTimer -= dt;
        if (this.roundBreakTimer <= 0) {
          this.roundBreakTimer = 0;
          this.roundNum += 1;
          this._startRound(false);
        }
        return;
      }

      if (this.finished) {
        this._updatePostFinishPhysics(dt);
        this.finishDelay -= dt;
        if (this.finishDelay <= 0 && this.finishPayload) {
          const payload = this.finishPayload;
          this.finishPayload = null;
          this.stop();
          if (this.onFinish) this.onFinish(payload);
        }
        return;
      }

      this.time += dt;

      // Overdrive checks (01:00 = 2x, 02:00 = 4x)
      if (!this.isMiniDuel) {
        if (this.overdrive === 0 && this.time >= 60) {
          this.overdrive = 1;
          if (this.bg && this.bg.setOverdrive) this.bg.setOverdrive(1);
          if (AH.Audio && AH.Audio.setArenaAmbientOverdrive) AH.Audio.setArenaAmbientOverdrive(1);
          this.playSfx('overdrive');
          this.addLog('OVERDRIVE 2x! Damage & Speed meningkat, Heal melemah!');
          if (this.fx) {
            const mx = (this.p1.x + this.p2.x) * 0.5;
            const my = Math.min(this.p1.y, this.p2.y) - 110;
            this.fx.addShake(11);
            this.fx.addFlash('#f97316', 0.28, false);
            this.fx.spawnText(mx, my, 'OVERDRIVE 2x!', '#fdba74', { size: 24, life: 1.3 });
          }
        } else if (this.overdrive === 1 && this.time >= 120) {
          this.overdrive = 2;
          if (this.bg && this.bg.setOverdrive) this.bg.setOverdrive(2);
          if (AH.Audio && AH.Audio.setArenaAmbientOverdrive) AH.Audio.setArenaAmbientOverdrive(2);
          this.playSfx('overdrive', { pitch: 1.25 });
          this.addLog('OVERDRIVE 4x! Puncak kehancuran!');
          if (this.fx) {
            const mx = (this.p1.x + this.p2.x) * 0.5;
            const my = Math.min(this.p1.y, this.p2.y) - 110;
            this.fx.addShake(15);
            this.fx.addFlash('#ef4444', 0.36, false);
            this.fx.spawnText(mx, my, 'OVERDRIVE 4x!', '#fca5a5', { size: 26, life: 1.4 });
          }
        }
        if (this.time >= 240) {
          const r1 = this.p1.hp / Math.max(1, this.p1.maxHp);
          const r2 = this.p2.hp / Math.max(1, this.p2.maxHp);
          // Seri persentase HP: bandingkan total damage, lalu undi
          const d1 = this.p1.stats.dmg;
          const d2 = this.p2.stats.dmg;
          const p1Menang = r1 !== r2 ? r1 > r2 : (d1 !== d2 ? d1 > d2 : Math.random() < 0.5);
          this._declareWinner(p1Menang ? this.p1 : this.p2, p1Menang ? this.p2 : this.p1,
            r1 !== r2 ? 'Batas waktu — unggul persentase HP' : 'Batas waktu — HP seri, penentuan tambahan');
          return;
        }
      }

      for (const k of Object.keys(this.input.queued)) {
        if (this.input.queued[k] > 0) this.input.queued[k] = Math.max(0, this.input.queued[k] - dt);
      }

      if (this.beamStruggle) {
        this._updateBeamStruggle(dt);
        this._updatePose(this.p1, this.p2, dt);
        this._updatePose(this.p2, this.p1, dt);
        return;
      }

      this._updateFighter(this.p1, this.p2, dt);
      this._updateFighter(this.p2, this.p1, dt);

      if (this.finished) return;

      this._resolveBodySeparation(this.p1, this.p2);
      this._updateProjectiles(dt);
      if (this.sorcery) this.sorcery.update(this, dt);
      if (this.interactiveArena) this._updateArenaProps(dt);
      if (this.weapons) this.weapons.update(this, dt);
      this._updateOrbitWeapons(this.p1, this.p2);
      this._updateOrbitWeapons(this.p2, this.p1);
      this._updatePose(this.p1, this.p2, dt);
      this._updatePose(this.p2, this.p1, dt);
    }

    _updatePostFinishPhysics(dt) {
      if (this.weapons) this.weapons.update(this, dt);
      [this.p1, this.p2].forEach((f) => {
        if (!f) return;
        const opp = f === this.p1 ? this.p2 : this.p1;
        f.hitFlash = Math.max(0, f.hitFlash - dt * 5);
        if (f.dead) {
          f.flying = false;
          f.onWall = false;
          f.webTarget = null;
          f.vy += (f.vy > 0 ? GRAVITY_DOWN : GRAVITY_UP) * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.tumble && Number.isFinite(f.tumbleAngle)) {
            f.tumbleAngle += f.tumbleAngVel * dt;
            f.tumbleAngVel *= Math.pow(0.18, dt);
          }
          if (f.y >= this.floorY) {
            if (!f.grounded && f.vy > 320 && f.bounceCount < 1) {
              f.bounceCount += 1;
              this.playSfx('thud', { vol: 0.75 });
              if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, 1.3);
              f.vy = -f.vy * 0.28;
              f.vx *= 0.55;
            } else {
              f.y = this.floorY;
              f.vy = 0;
              f.grounded = true;
              f.tumble = false;
              f.tumbleAngle = null;
              f.vx *= Math.pow(0.01, dt);
            }
          }
          f.x = clamp(f.x, WALL_PAD, this.worldW - WALL_PAD);
        } else {
          f.vx *= Math.pow(0.02, dt);
          if (!f.flying && !f.grounded) {
            f.vy += (f.vy > 0 ? GRAVITY_DOWN : GRAVITY_UP) * dt;
            f.y += f.vy * dt;
            if (f.y >= this.floorY) {
              f.y = this.floorY;
              f.vy = 0;
              f.grounded = true;
            }
          } else if (f.flying) {
            f.vy *= Math.pow(0.05, dt);
          }
          f.x = clamp(f.x + f.vx * dt, WALL_PAD, this.worldW - WALL_PAD);
        }
        this._updatePose(f, opp, dt);
      });
    }

    // ==================== UPDATE FIGHTER ====================
    _updateFighter(f, opp, dt) {
      if (f.dead) return;
      if (this._updateSpecial(f, opp, dt)) {
        // V9.0.1: Tetap jalankan timer/cooldown dasar agar invulnTimer & hitFlash tidak membeku;
        // _updatePose tidak dipanggil ganda karena step() memanggilnya di akhir frame.
        const odS = this._odMults();
        const cdRateS = clamp(Math.pow(f.spdRatio, 0.28), 0.74, 1.72) * odS.cd;
        f.cd.basic = Math.max(0, f.cd.basic - dt * cdRateS);
        f.cd.sig = Math.max(0, f.cd.sig - dt * odS.cd);
        f.cd.ult = Math.max(0, f.cd.ult - dt * odS.cd);
        f.cd.dash = Math.max(0, f.cd.dash - dt * cdRateS);
        f.cd.vanish = Math.max(0, f.cd.vanish - dt * cdRateS);
        f.cd.jump = Math.max(0, f.cd.jump - dt);
        f.cd.superJump = Math.max(0, f.cd.superJump - dt);
        f.cd.webZip = Math.max(0, f.cd.webZip - dt * cdRateS);
        f.cd.diveSlam = Math.max(0, (f.cd.diveSlam || 0) - dt);
        f.cd.tackle = Math.max(0, (f.cd.tackle || 0) - dt);
        f.cd.weaponMaster = Math.max(0, (f.cd.weaponMaster || 0) - dt);
        if (f.standupGrace > 0) f.standupGrace = Math.max(0, f.standupGrace - dt);
        if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 6.5);
        if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
        if (f.dodgeCd > 0) f.dodgeCd = Math.max(0, f.dodgeCd - dt);
        if (f.parryT > 0) f.parryT = Math.max(0, f.parryT - dt);
        if (f.parryCd > 0) f.parryCd = Math.max(0, f.parryCd - dt);
        if (f.flightLockTimer > 0) f.flightLockTimer = Math.max(0, f.flightLockTimer - dt);
        if (f.rootTimer > 0) f.rootTimer = Math.max(0, f.rootTimer - dt);
        if (f.ccImmuneTimer > 0) f.ccImmuneTimer = Math.max(0, f.ccImmuneTimer - dt);
        if (f.lastBeamUlt) {
          f.lastBeamUlt.timer -= dt;
          if (f.lastBeamUlt.timer <= 0) f.lastBeamUlt = null;
        }
        f.orbitAngle += dt * (4.8 + f.speed * 0.02) * (f.side === 'p1' ? 1 : -1);
        return;
      }
      const od = this._odMults();
      const cdRate = clamp(Math.pow(f.spdRatio, 0.28), 0.74, 1.72) * od.cd;
      const attrs = f.attributes;
      const traits = f.traits;
      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);

      // Cooldowns
      f.cd.basic = Math.max(0, f.cd.basic - dt * cdRate);
      f.cd.sig = Math.max(0, f.cd.sig - dt * od.cd);
      f.cd.ult = Math.max(0, f.cd.ult - dt * od.cd);
      f.cd.dash = Math.max(0, f.cd.dash - dt * cdRate * (attrs.includes('wings') ? 1.25 : 1));
      f.cd.vanish = Math.max(0, f.cd.vanish - dt * cdRate);
      f.cd.jump = Math.max(0, f.cd.jump - dt);
      f.cd.superJump = Math.max(0, f.cd.superJump - dt);
      f.cd.webZip = Math.max(0, f.cd.webZip - dt * cdRate);
      f.cd.diveSlam = Math.max(0, (f.cd.diveSlam || 0) - dt);
      f.cd.tackle = Math.max(0, (f.cd.tackle || 0) - dt);
      f.cd.weaponMaster = Math.max(0, (f.cd.weaponMaster || 0) - dt);
      if (f.standupGrace > 0) f.standupGrace = Math.max(0, f.standupGrace - dt);

      // Timers
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 6.5);
      if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      if (f.dodgeCd > 0) f.dodgeCd = Math.max(0, f.dodgeCd - dt);
      if (f.parryT > 0) f.parryT = Math.max(0, f.parryT - dt);
      if (f.parryCd > 0) f.parryCd = Math.max(0, f.parryCd - dt);
      if (f.orbitHitCd > 0) f.orbitHitCd = Math.max(0, f.orbitHitCd - dt);
      if (f.wingGustCd > 0) f.wingGustCd = Math.max(0, f.wingGustCd - dt);
      if (f.castHoldTimer > 0) f.castHoldTimer = Math.max(0, f.castHoldTimer - dt);
      if (f.recoverTimer > 0) f.recoverTimer = Math.max(0, f.recoverTimer - dt);
      if (f.flightLockTimer > 0) f.flightLockTimer = Math.max(0, f.flightLockTimer - dt);
      if (f.wallAttachCd > 0) f.wallAttachCd = Math.max(0, f.wallAttachCd - dt);
      if (f.guardTimer > 0) f.guardTimer = Math.max(0, f.guardTimer - dt);
      if (f.skidTimer > 0) f.skidTimer = Math.max(0, f.skidTimer - dt);

      if (f.hitstunTimer > 0) f.hitstunTimer = Math.max(0, f.hitstunTimer - dt);
      if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
      if (f.shockTimer > 0) f.shockTimer = Math.max(0, f.shockTimer - dt);
      if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
      if (f.blindTimer > 0) f.blindTimer = Math.max(0, f.blindTimer - dt);
      if (f.rootTimer > 0) f.rootTimer = Math.max(0, f.rootTimer - dt);
      if (f.ccImmuneTimer > 0) f.ccImmuneTimer = Math.max(0, f.ccImmuneTimer - dt);
      f.isBraking = false;

      if (f.comboResetTimer > 0) {
        f.comboResetTimer -= dt;
        if (f.comboResetTimer <= 0) {
          f.comboStep = 0;
          f.comboCount = 0;
        }
      }
      if (f.comboTakenTimer > 0) {
        f.comboTakenTimer -= dt;
        if (f.comboTakenTimer <= 0) f.comboTaken = 0;
      }

      if (f.lastBeamUlt) {
        f.lastBeamUlt.timer -= dt;
        if (f.lastBeamUlt.timer <= 0) f.lastBeamUlt = null;
      }

      f.orbitAngle += dt * (4.8 + f.speed * 0.02) * (f.side === 'p1' ? 1 : -1);

      // Passive energy regen (+ Bingkai Tech)
      const techEn = attrs.includes('tech_frame') ? 2.1 : 0;
      f.en = Math.min(f.maxEn, f.en + (f.enRegen * 0.42 + techEn) * od.en * dt);

      // Trait: Regenerasi (V6.5: 0,45%/dtk agar tidak abadi di HP tebal)
      if (traits.includes('regen') && f.hp < f.maxHp) {
        f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.0045 * od.heal * dt);
      }

      // Status: Burn
      if (f.burnTimer > 0) {
        f.burnTimer -= dt;
        f.burnTick += dt;
        if (f.burnTick >= 0.35) {
          f.burnTick = 0;
          this._applyRawDamage(opp, f, f.burnDps * 0.35, 'burn', 'fire');
          if (this.finished) return;
        }
      }

      // Status: Bleed
      if (f.bleedTimer > 0) {
        f.bleedTimer -= dt;
        f.bleedTick += dt;
        if (f.bleedTick >= 0.4) {
          f.bleedTick = 0;
          const spd = Math.hypot(f.vx || 0, f.vy || 0);
          this._applyRawDamage(opp, f, f.bleedDps * 0.4 * (spd > 220 ? 1.35 : 1), 'bleed', 'slash');
          if (this.fx && Math.random() < 0.65) {
            this.fx.spawnBurst(fc.x, fc.y, '#ff4da6', '#ffe4f2', 3, { spdMin: 25, spdMax: 95, sizeMax: 2.8, shape: 'dot' });
          }
          if (this.finished) return;
        }
      }

      // Atribut: Wings gust push jika musuh terlalu menempel
      if (attrs.includes('wings') && f.wingGustCd <= 0 && !opp.dead) {
        if (Math.hypot(oc.x - fc.x, oc.y - fc.y) < 62) {
          f.wingGustCd = 3.0;
          const dir = oc.x >= fc.x ? 1 : -1;
          const kb = opp.attributes.includes('cape') ? 210 : 340;
          opp.vx += dir * kb;
          opp.vy -= 120;
          if (this.fx) {
            this.fx.spawnRing({ x: fc.x, y: fc.y, r0: 20, r1: 88, color: f.aura, lw: 2.6, life: 0.25 });
          }
        }
      }

      // Atribut: Crown hapus peluru basic musuh di bawah Tier
      if (attrs.includes('crown') && !this.equalized) {
        const cr = 78 * f.scale;
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const p = this.projectiles[i];
          if (p.ownerSide === f.side || p.tier !== 'basic' || p.isBoomerang) continue;
          if (p.ownerTier > f.tier && Math.hypot(p.x - fc.x, p.y - fc.y) <= cr + p.r) {
            if (this.fx) this.fx.spawnBurst(p.x, p.y, '#ffe58f', '#ffffff', 5, { spdMax: 140, sizeMax: 3 });
            this.projectiles.splice(i, 1);
          }
        }
      }

      // Wall-Splat freeze di dinding
      if (f.wallSplatTimer > 0) {
        f.wallSplatTimer -= dt;
        f.vx = 0;
        f.vy = 22;
        f.y = Math.min(this.floorY, f.y + f.vy * dt);
        f.guarding = false;
        f.charging = false;
        if (f.wallSplatTimer <= 0) {
          f.vx = (f.x < this.worldW * 0.5 ? 1 : -1) * 180;
          f.vy = -120;
          f.tumble = false;
          f.tumbleAngle = null;
        }
        return;
      }

      // Air Recovery (Tech Flip) singkat
      if (f.techFlipTimer > 0) {
        f.techFlipTimer -= dt;
        f.guarding = false;
        f.charging = false;
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Knockdown singkat di lantai
      if (f.knockdownTimer > 0) {
        f.knockdownTimer -= dt;
        f.guarding = false;
        f.charging = false;
        f.vx *= Math.pow(0.015, dt);
        if (f.knockdownTimer <= 0) {
          f.knockdownTimer = 0;
          f.standupGrace = Math.max(f.standupGrace || 0, 0.45);
        }
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Terikat jaring (diam maks. 0,8 dtk — tetap terkena gravitasi & bisa diserang)
      if (f.rootTimer > 0) {
        f.vx = 0;
        f.dashing = false;
        f.charging = false;
        f.attack = null;
        f.flying = false;
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Hitstun / Stun / Tumble
      if (f.tumble || f.hitstunTimer > 0 || f.stunTimer > 0) {
        f.guarding = false;
        f.charging = false;
        f.attack = null;
        f.diving = false;
        f.webTarget = null;
        f.dashing = false;
        f.flying = false;

        if (f.tumble) {
          if (Number.isFinite(f.tumbleAngle)) {
            f.tumbleAngle += f.tumbleAngVel * dt;
            f.tumbleAngVel *= Math.pow(0.16, dt);
          }
          // V6.5: Air Recovery (Tech Flip) otomatis saat hitstun habis di udara
          if (f.hitstunTimer <= 0 && f.stunTimer <= 0 && !f.grounded) {
            f.tumble = false;
            f.tumbleAngle = null;
            f.tumbleAngVel = 0;
            f.techFlipTimer = 0.28;
            f.bounceCount = 0;
            f.invulnTimer = Math.max(f.invulnTimer, 0.22);
            f.vx *= 0.42;
            f.vy = clamp(f.vy * 0.25 - 140, -280, 120);
            f.facing = oc.x >= fc.x ? 1 : -1;
            this.playSfx('dodge', { vol: 0.45, pitch: 1.32 });
            if (this.fx) {
              this.fx.spawnRing({ x: fc.x, y: fc.y, r0: 6, r1: 42, color: '#ffffff', lw: 2.2, life: 0.18 });
            }
            this._integratePhysics(f, opp, dt, 0, 0);
            return;
          }
        }

        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Tahan pose singkat saat laser / beam sedang menyala (fix Iron Man & Superman!)
      if (f.castHoldTimer <= 0 && f.castPattern && f.castTimer <= 0) {
        f.castPattern = null;
      }
      if (f.castHoldTimer > 0) {
        f.charging = false;
        f.guarding = false;
        f.vx *= Math.pow(0.01, dt);
        if (f.flying || f.onWall) f.vy *= Math.pow(0.01, dt);
        else f.vy = Math.min(f.vy, 90);
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Cast telegraph (Signature / Ultimate)
      if (f.castTimer > 0) {
        f.charging = false;
        f.guarding = false;
        f.facing = oc.x >= fc.x ? 1 : -1;
        f.castAngle = lerpAngle(f.castAngle, Math.atan2(oc.y - fc.y, oc.x - fc.x), dt * 7);
        f.aimAngle = f.castAngle;
        f.vx *= Math.pow(0.015, dt);
        if (f.flying || f.onWall) f.vy *= Math.pow(0.015, dt);
        else f.vy = Math.min(f.vy, 110);
        f.castTimer -= dt;
        if (f.castTimer <= 0) {
          const cTier = f.castTier;
          const cElem = f.castElem;
          const cAng = f.castAngle;
          f.castTier = null;
          f.castElem = null;
          f.castMax = 0;
          f.lastCastTier = cTier;
          f.castHoldTimer = cTier === 'ult' ? 0.34 : 0.16;
          f.recoverTimer = cTier === 'ult' ? 0.46 : 0.24;
          f.lastRecoverMax = f.recoverTimer;
          this._executeSkill(f, opp, cTier, cElem, cAng);
        }
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Dive Slam (menukik tajam dari udara)
      if (f.diving) {
        f.charging = false;
        f.guarding = false;
        f.afterTimer -= dt;
        if (f.afterTimer <= 0 && this.fx && f.skel) {
          f.afterTimer = 0.025;
          this.fx.spawnAfterimage(f.skel, f.aura, { life: 0.18 });
        }
        if (!opp.dead && !f.diveHitDone && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= bodyRadius(f) + bodyRadius(opp) + 34) {
          f.diveHitDone = true;
          const elem = f.diveElem || f.elements[0] || 'wave';
          const ang = Math.atan2(oc.y - fc.y, oc.x - fc.x);
          this.playSfx('slam', { vol: 0.9 });
          if (this.fx) {
            this.fx.spawnSmear(fc.x, fc.y, ang - 1.1, ang + 1.1, 74 * f.scale, f.aura, '#ffffff', { thickness: 26, life: 0.18 });
          }
          this._dealDamage(f, opp, f.atk * 1.18, {
            tier: 'heavy', elem, isMelee: true, angle: Math.PI * 0.5,
            kbX: f.facing * 240, kbY: 1180, hitstun: 0.58, hitstop: 0.075,
            impact: true, breakFlight: 1.4, triggersTumble: true
          });
        }
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Web-Zip aktif (Spider-Man menarik diri dengan jaring)
      if (f.webTarget) {
        f.webTimer -= dt;
        f.charging = false;
        f.guarding = false;
        const tx = !opp.dead ? oc.x : f.webTarget.x;
        const ty = !opp.dead ? oc.y : f.webTarget.y;
        f.webTarget.x = tx;
        f.webTarget.y = ty;
        const dx = tx - fc.x;
        const dy = ty - fc.y;
        const d = Math.hypot(dx, dy);
        f.facing = dx >= 0 ? 1 : -1;
        f.aimAngle = Math.atan2(dy, dx);
        const spd = 940;
        if (d > 1) {
          f.vx = (dx / d) * spd;
          f.vy = (dy / d) * spd;
        }
        f.afterTimer -= dt;
        if (f.afterTimer <= 0 && this.fx && f.skel) {
          f.afterTimer = 0.03;
          this.fx.spawnAfterimage(f.skel, f.aura, { life: 0.16 });
        }
        if (d <= meleeReachOf(f) + 12 || f.webTimer <= 0) {
          f.webTarget = null;
          f.vx *= 0.45;
          f.vy = Math.min(f.vy * 0.35, -140);
          if (d <= meleeReachOf(f) + 34 && !opp.dead && !f.attack) {
            this._startClipAttack(f, opp, (f.mastery || 0) >= 2 ? 'roundhouse' : 'cross');
          }
        }
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // Serangan Melee 3 fase aktif
      if (f.attack) {
        this._updateMeleeAttack(f, opp, dt);
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      const ctrl = this._gatherControl(f, opp, dt);

      if (!f.onWall) {
        f.facing = oc.x >= fc.x ? 1 : -1;
      } else {
        f.facing = -f.wallSide;
      }
      f.aimAngle = lerpAngle(f.aimAngle, ctrl.aimAngle, dt * 18);

      // 1. Vanish Counter
      if (ctrl.wantVanish && f.cd.vanish <= 0 && f.en >= COSTS.vanish) {
        this._doVanish(f, opp);
        this._consumeP1(f, 'vanish');
        return;
      }

      // 2. Web-Zip (Spider-Man — AI & Manual!)
      if (ctrl.wantWebZip && f.cd.webZip <= 0 && isSpiderHero(f)) {
        this._startWebZip(f, opp);
        this._consumeP1(f, 'throw');
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // 2b. Akrobatik fungsional dari AI (hindari proyektil / keluar pojok)
      if (ctrl.wantAcro && ACRO[ctrl.wantAcro] && !(f.acroCd > 0) && this._isFree(f) && (f.mastery || 0) >= ACRO[ctrl.wantAcro][0]) {
        this._startAcro(f, opp, ctrl.wantAcro);
        f.acroCd = 3.2;
        return;
      }

      // 2c. Tekel luncur (menjatuhkan lawan yang berdiri di tanah)
      if (ctrl.wantTackle && f.grounded && !f.onWall && f.cd.basic <= 0 && (f.cd.tackle || 0) <= 0 && !f.dashing && (f.mastery || 0) >= 1) {
        f.cd.tackle = BASE_CD.tackle;
        this._startClipAttack(f, opp, 'tackle', ctrl.aimAngle);
        if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, 0.9);
        this.playSfx('whoosh', { pitch: 0.92, vol: 0.85 });
        return;
      }

      // 3. Dash / Air-Dash / Fly-Dash
      if (ctrl.wantDash && f.cd.dash <= 0 && f.en >= COSTS.dash && !f.dashing) {
        const canDash = f.grounded || f.flying || f.onWall || f.airDashesLeft > 0;
        if (canDash) {
          if (!f.grounded && !f.flying && !f.onWall) f.airDashesLeft = Math.max(0, f.airDashesLeft - 1);
          this._startDash(f, ctrl.dashAngle);
          this._consumeP1(f, 'dash');
        }
      }

      // 4. Ultimate / Signature
      if (ctrl.wantUlt && f.cd.ult <= 0 && f.en >= COSTS.ult) {
        this._beginCast(f, 'ult', ctrl.aimAngle);
        this._consumeP1(f, 'ult');
        return;
      }
      if (ctrl.wantSig && f.cd.sig <= 0 && f.en >= COSTS.sig) {
        this._beginCast(f, 'sig', ctrl.aimAngle);
        this._consumeP1(f, 'sig');
        return;
      }

      // 5. Dive Slam / Throw / Launcher / Heavy / Basic
      if (ctrl.wantDiveSlam && !f.grounded && !f.onWall && f.cd.basic <= 0 && (f.cd.diveSlam || 0) <= 0 && !f.dashing) {
        this._startDiveSlam(f, opp);
        this._consumeP1(f, 'basic');
        this._consumeP1(f, 'heavy');
        return;
      }
      if ((ctrl.wantPickup || (this.mode === 'action' && ctrl.wantThrow)) && this.weapons && this.weapons.tryPickup(this, f)) {
        this._consumeP1(f, 'throw');
        return;
      }
      if (ctrl.wantThrow && f.cd.basic <= 0 && !f.dashing) {
        // V6.5: Cegah Thor/Cap/Thanos melempar batu saat senjata fisiknya masih terbang
        if (!(f.throwable && f.weapon !== 'none' && f.weaponThrown)) {
          this._startMeleeAttack(f, opp, 'throw', ctrl.aimAngle);
          this._consumeP1(f, 'throw');
          this._consumeP1(f, 'basic');
          return;
        }
        this._consumeP1(f, 'throw');
      }
      if (ctrl.wantLauncher && f.cd.basic <= 0 && !f.dashing) {
        let cid = null;
        if (AH.Weapons && AH.Weapons.getFamilyId(f)) {
          cid = AH.Weapons.chooseMove(f, opp, 2, { preferLauncher: true });
        }
        if (!cid) {
          const cat = getWeaponCat(f);
          const lv = f.mastery === undefined ? 1 : f.mastery;
          cid = cat === 'blade' ? 'overhead_cleave' : (cat === 'heavy' ? 'hammer_swing' : (lv >= 2 ? 'uppercut' : 'cross'));
        }
        this._startClipAttack(f, opp, cid, ctrl.aimAngle);
        this._consumeP1(f, 'basic');
        this._consumeP1(f, 'heavy');
        return;
      }
      if (ctrl.wantHeavy && f.cd.basic <= 0 && !f.dashing) {
        let cid = null;
        if (AH.Weapons && AH.Weapons.getFamilyId(f)) {
          // Mode Aksi: tombol I memilih Jurus Master bila cooldown 10 dtk siap
          cid = AH.Weapons.chooseMove(f, opp, 2, { wantMaster: true, preferHeavy: true });
        }
        if (!cid) {
          const cat = getWeaponCat(f);
          const lv = f.mastery === undefined ? 1 : f.mastery;
          cid = 'hammer_slam';
          if (cat === 'blade') cid = 'overhead_cleave';
          else if (cat === 'unarmed') {
            if (isHeavyHero(f)) cid = 'hammer_slam';
            else if (lv >= 3) cid = 'superman_punch';
            else if (lv >= 2) cid = 'roundhouse';
            else cid = 'cross';
          }
        }
        this._startClipAttack(f, opp, cid, ctrl.aimAngle);
        this._consumeP1(f, 'heavy');
        return;
      }
      if (ctrl.wantWeaponRanged && f.cd.basic <= 0 && !f.dashing && AH.Weapons && AH.Weapons.getFamilyId(f)) {
        const cid = AH.Weapons.chooseMove(f, opp, 1, { preferRanged: true, wantMaster: Boolean(ctrl.wantMasterRanged) });
        if (cid) {
          this._startClipAttack(f, opp, cid, ctrl.aimAngle);
          return;
        }
      }
      if (ctrl.wantBasic && f.cd.basic <= 0 && !f.dashing) {
        const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
        if (!f.onWall && dist <= meleeReachOf(f) + 22) {
          this._doBasicMeleeChain(f, opp, ctrl.aimAngle);
        } else if (f.onWall || isRangedBasicHero(f) || (f.y - opp.y) > 120 || (this.mode !== 'calc' && dist < 340)) {
          this._doBasicRanged(f, opp, ctrl.aimAngle);
        } else {
          this._doBasicMeleeChain(f, opp, ctrl.aimAngle);
        }
        this._consumeP1(f, 'basic');
      }

      // 6. Active Dash
      if (f.dashing) {
        f.charging = false;
        f.guarding = false;
        f.dashTimer -= dt;
        f.afterTimer -= dt;
        if (f.afterTimer <= 0 && this.fx && f.skel) {
          f.afterTimer = f.isBlitz ? 0.018 : 0.032;
          this.fx.spawnAfterimage(f.skel, f.aura, { life: 0.2 });
        }
        if (f.dashTimer <= 0) {
          f.dashing = false;
          f.vx *= 0.48;
          f.vy *= 0.44;
        }
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }

      // 7. Guard (tetap izinkan Super-Jump via GRD + JMP sebelum mengunci gerak!)
      if (ctrl.wantGuard && !ctrl.wantSuperJump && !ctrl.wantJump && (f.grounded || f.flying)) {
        f.guarding = true;
        f.charging = false;
        f.vx *= Math.pow(0.02, dt);
        if (f.flying) f.vy *= Math.pow(0.02, dt);
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }
      f.guarding = false;

      // 8. Charge energi
      if (ctrl.wantCharge && f.en < f.maxEn && (f.grounded || f.flying)) {
        f.charging = true;
        const capeBonus = attrs.includes('cape') ? 1.38 : 1.0;
        f.en = Math.min(f.maxEn, f.en + 30 * capeBonus * od.en * dt);
        f.vx *= Math.pow(0.015, dt);
        if (f.flying) f.vy *= Math.pow(0.015, dt);
        f.chargeFxTimer -= dt;
        if (f.chargeFxTimer <= 0) {
          f.chargeFxTimer = 0.065;
          if (this.fx) this.fx.spawnCharge(fc.x, fc.y, f.aura, 42 * f.scale, f.grounded);
          this.playSfx('charge', { pitch: 0.9 + (f.en / f.maxEn) * 0.35, vol: 0.7 });
        }
        this._integratePhysics(f, opp, dt, 0, 0);
        return;
      }
      f.charging = false;

      // 9. Lepas tembok
      if (f.onWall && ctrl.wantReleaseWall) {
        this._detachWall(f);
      }

      // 10. Toggle / Kontrol Flight
      if (f.mobility === 'flight' && f.flightLockTimer <= 0) {
        if (ctrl.wantFly === true && !f.flying) {
          f.flying = true;
          f.grounded = false;
          if (f.onWall) this._detachWall(f);
          f.vy = Math.min(f.vy, -240);
          if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, 0.8);
          this.playSfx('jump', { pitch: 1.2, vol: 0.7 });
        } else if (ctrl.wantFly === false && f.flying) {
          f.flying = false;
        }
      }

      // 11. Super-Jump & Jump / Double Jump / Wall-Jump (dikalibrasi ke GRAVITY_UP = 2100)
      if (ctrl.wantSuperJump && f.grounded && f.cd.superJump <= 0) {
        const jv = clamp(990 * Math.pow(f.jumpPower, 0.78), 960, 1440);
        f.vy = -jv;
        f.vx += (ctrl.moveX || f.facing) * 200;
        f.grounded = false;
        f.cd.superJump = BASE_CD.superJump;
        f.cd.jump = BASE_CD.jump;
        f.jumpsLeft = Math.max(0, f.maxJumps - 1);
        this.playSfx('super_jump');
        if (this.fx) {
          this.fx.spawnLandingDust(f.x, this.floorY, 1.55);
          this.fx.spawnCrater(f.x, this.floorY, 44 * f.scale);
          this.fx.spawnDebris(f.x, this.floorY, 7, { spdMin: 140, spdMax: 380, sizeMax: 9 });
        }
        this._consumeP1(f, 'jump');
      } else if (ctrl.wantJump && f.cd.jump <= 0) {
        if (f.onWall) {
          const outDir = -f.wallSide;
          this._detachWall(f);
          f.vx = outDir * 540;
          f.vy = -730 * Math.pow(f.jumpPower, 0.55);
          f.facing = outDir;
          f.cd.jump = BASE_CD.jump;
          f.jumpsLeft = Math.max(1, f.maxJumps - 1);
          this.playSfx('jump', { pitch: 1.15 });
          if (this.fx) this.fx.spawnDashDust(f.x, f.y - 35, outDir, -0.5, 0.9);
          this._consumeP1(f, 'jump');
        } else if (f.grounded) {
          f.vy = -680 * Math.pow(f.jumpPower, 0.65);
          f.grounded = false;
          f.cd.jump = BASE_CD.jump;
          f.jumpsLeft = Math.max(0, f.maxJumps - 1);
          this.playSfx('jump');
          if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, 0.72);
          this._consumeP1(f, 'jump');
        } else if (f.mobility === 'flight' && f.flightLockTimer <= 0 && !f.flying) {
          f.flying = true;
          f.vy = Math.min(f.vy, -260);
          f.cd.jump = BASE_CD.jump;
          this.playSfx('jump', { pitch: 1.25, vol: 0.7 });
          this._consumeP1(f, 'jump');
        } else if (f.jumpsLeft > 0) {
          f.vy = -620 * Math.pow(f.jumpPower, 0.58);
          f.jumpsLeft -= 1;
          f.cd.jump = BASE_CD.jump;
          this.playSfx('jump', { pitch: 1.18 });
          if (this.fx) {
            this.fx.spawnRing({ x: f.x, y: f.y, r0: 6, r1: 38, color: '#ffffff', lw: 2.2, life: 0.22 });
          }
          this._consumeP1(f, 'jump');
        } else {
          const nearL = f.x <= WALL_PAD + 14;
          const nearR = f.x >= this.worldW - WALL_PAD - 14;
          if ((nearL || nearR) && f.wallAttachCd <= 0) {
            const outDir = nearL ? 1 : -1;
            f.vx = outDir * 500;
            f.vy = -680;
            f.wallAttachCd = 0.25;
            f.cd.jump = BASE_CD.jump;
            this.playSfx('jump', { pitch: 1.2 });
            if (this.fx) this.fx.spawnDashDust(f.x, f.y - 35, outDir, -0.5, 0.85);
            this._consumeP1(f, 'jump');
          }
        }
      }

      // 12. Gerak normal (Wall / Flight / Grounded-Air)
      const wingBonus = attrs.includes('wings') ? 1.12 : 1.0;
      const slowMul = f.slowTimer > 0 ? 0.56 : 1.0;
      const enemyCrown = opp.attributes.includes('crown') && Math.hypot(oc.x - fc.x, oc.y - fc.y) < 78 * opp.scale;
      const crownMul = enemyCrown ? 0.78 : 1.0;
      const moveSpd = clamp(235 * (0.72 + f.speed * 0.0052) * Math.pow(f.spdRatio, 0.2), 155, 390)
        * od.spd * wingBonus * slowMul * crownMul;

      if (f.onWall) {
        const climbSpd = moveSpd * 0.72;
        f.vx = 0;
        f.vy += (ctrl.moveY * climbSpd - f.vy) * Math.min(1, dt * 16);
      } else if (f.flying) {
        const flySpd = moveSpd * 1.06;
        f.vx += (ctrl.moveX * flySpd - f.vx) * Math.min(1, dt * 10);
        f.vy += (ctrl.moveY * flySpd - f.vy) * Math.min(1, dt * 10);
        if (Math.hypot(f.vx, f.vy) > 90) {
          f.flyAngle = Math.atan2(f.vy, f.vx);
        }
      } else {
        const reversing = f.grounded && Math.abs(f.vx) > 250 && (ctrl.moveX * f.vx < -0.25);
        f.isBraking = reversing;
        const accel = f.grounded ? (reversing ? 18 : 14) : 7.5;
        f.vx += (ctrl.moveX * moveSpd - f.vx) * Math.min(1, dt * accel);
        if (!f.grounded && ctrl.moveY > 0.6 && f.vy > -100) {
          f.vy += GRAVITY_DOWN * 0.65 * dt;
        }
      }

      if (f.spdRatio >= 1.45 && Math.hypot(f.vx, f.vy) > 460 && this.fx && f.skel) {
        f.afterTimer -= dt;
        if (f.afterTimer <= 0) {
          f.afterTimer = 0.06;
          this.fx.spawnAfterimage(f.skel, f.aura, { life: 0.16, alpha: 0.3 });
        }
      }

      this._integratePhysics(f, opp, dt, ctrl.moveX, ctrl.moveY);
    }

    _consumeP1(f, key) {
      if (f.side === 'p1' && this.input.queued[key] !== undefined) {
        this.input.queued[key] = 0;
      }
    }

    _gatherControl(f, opp, dt) {
      const world = {
        w: this.worldW,
        h: this.worldH,
        floorY: this.floorY,
        time: this.time,
        projectiles: this.projectiles,
        sorceryZones: this.sorcery ? this.sorcery.zones : null,
        groundWeapons: this.weapons ? this.weapons.getGroundItems() : null,
        arenaProps: (this.interactiveArena && this.arenaProps) ? this.arenaProps : null,
        anyWallClimb: this.anyWallClimb
      };
      const isP1 = f.side === 'p1';
      const isAction = isP1 && this.mode === 'action';
      const isTactical = isP1 && this.mode === 'tactical';
      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);
      const autoAim = Math.atan2(oc.y - fc.y, oc.x - fc.x);
      const spider = isSpiderHero(f);

      if (isAction) {
        const mx = this.input.moveX;
        const my = this.input.moveY;
        const upEdge = my < -0.58 && this.input.prevMoveY >= -0.58;
        this.input.prevMoveY = my;

        const hasDir = Math.hypot(mx, my) > 0.18;
        const holdingDown = my > 0.58;
        const holdingUp = my < -0.58;
        const holdingGuard = this.input.guarding;
        const wantJump = this.input.queued.jump > 0 || (upEdge && !f.flying && !f.onWall);
        // V6.5: Pisahkan Super-Jump dari lompat biasa (tahan Bawah atau GRD + JMP)
        const wantSuperJump = wantJump && f.grounded && (holdingDown || holdingGuard);
        const wantFly = f.mobility === 'flight'
          ? (f.flying ? (holdingDown && f.y > this.floorY - 26 ? false : true) : ((holdingUp && !f.grounded) ? true : null))
          : null;

        const wantReleaseWall = f.onWall && (mx * f.wallSide < -0.68 || wantJump);
        const wantBasicQ = this.input.queued.basic > 0;
        const wantHeavyQ = this.input.queued.heavy > 0;
        const wantThrowQ = this.input.queued.throw > 0;

        return {
          moveX: mx,
          moveY: my,
          aimAngle: autoAim,
          dashAngle: hasDir ? Math.atan2(my, mx) : autoAim,
          wantJump: wantJump && !wantSuperJump,
          wantSuperJump,
          wantFly,
          wantBasic: wantBasicQ && !(holdingDown && !f.grounded) && !(holdingUp && f.grounded),
          wantHeavy: wantHeavyQ && !(holdingDown && !f.grounded) && !(holdingUp && f.grounded),
          wantLauncher: (wantBasicQ || wantHeavyQ) && holdingUp && f.grounded,
          wantDiveSlam: (wantBasicQ || wantHeavyQ) && holdingDown && !f.grounded && !f.onWall,
          // V6.5: Spider-Man memakai tombol THW (U) untuk Web-Zip manual!
          wantThrow: wantThrowQ && !spider,
          wantWebZip: wantThrowQ && spider,
          wantSig: this.input.queued.sig > 0,
          wantUlt: this.input.queued.ult > 0,
          wantDash: this.input.queued.dash > 0,
          wantVanish: this.input.queued.vanish > 0,
          wantGuard: holdingGuard || this.input.queued.guard > 0,
          wantCharge: this.input.charging,
          wantReleaseWall
        };
      }

      if (isTactical) {
        f.charging = this.input.charging;
        const ai = AH.AI.decide(f, opp, world, dt, 'tactical');
        const wantThrowQ = this.input.queued.throw > 0;
        return Object.assign({}, ai, {
          moveX: this.input.charging ? 0 : ai.moveX,
          moveY: this.input.charging ? 0 : ai.moveY,
          wantBasic: this.input.queued.basic > 0,
          wantHeavy: this.input.queued.heavy > 0 && f.grounded,
          wantDiveSlam: this.input.queued.heavy > 0 && !f.grounded && !f.onWall,
          wantLauncher: false,
          wantThrow: wantThrowQ && !spider,
          wantWebZip: wantThrowQ && spider,
          wantSig: this.input.queued.sig > 0,
          wantUlt: this.input.queued.ult > 0,
          wantDash: this.input.queued.dash > 0 || ai.wantDash,
          wantVanish: this.input.queued.vanish > 0 || ai.wantVanish,
          wantGuard: this.input.guarding || this.input.queued.guard > 0 || ai.wantGuard,
          wantCharge: this.input.charging
        });
      }

      return AH.AI.decide(f, opp, world, dt, 'calc');
    }

    _detachWall(f) {
      f.onWall = false;
      f.wallSide = 0;
      f.wallAttachCd = 0.28;
    }

    // ==================== FISIKA, LANTAI, BOUNCE & WALL-SPLAT ====================
    _integratePhysics(f, opp, dt, moveX, moveY) {
      if (f.dropThroughTimer > 0) f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
      if (this.interactiveArena && f.grounded && f.y < this.floorY - 4) {
        const supported = this.arenaProps.platforms.some((pl) => pl.alive && Math.abs(f.x - pl.x) <= pl.w * 0.5 + 12 && Math.abs(f.y - pl.y) <= 8);
        // V16.5: AI mengendalikan turun platform lewat moveY > 0.65 agar bisa menjaga high ground secara sadar
        const wantDrop = moveY > 0.65;
        if (!supported || wantDrop) {
          f.grounded = false;
          if (wantDrop) f.dropThroughTimer = 0.26;
        }
      }
      const noGrav = f.flying || f.onWall || Boolean(f.webTarget) || f.dashing;
      if (!noGrav && !f.grounded) {
        const isFalling = f.vy > 0;
        const baseG = isFalling ? (f.tumble ? GRAVITY_TUMBLE_DOWN : GRAVITY_DOWN) : GRAVITY_UP;
        const gMul = (f.castTimer > 0 || f.castHoldTimer > 0)
          ? 0.12
          : (f.attack && !f.diving ? 0.34 : (f.techFlipTimer > 0 ? 0.65 : 1.0));
        f.vy += baseG * gMul * dt;

        // Air drag horizontal saat melayang/tumble agar tidak meluncur kebablasan
        if (f.tumble || f.hitstunTimer > 0) {
          f.vx *= Math.pow(0.42, dt);
        } else if (Math.abs(moveX || 0) < 0.05 && !f.diving) {
          f.vx *= Math.pow(0.55, dt);
        }
      }

      const dx = safeNum(f.vx, 0) * dt;
      const dy = safeNum(f.vy, 0) * dt;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.min(8, Math.ceil(dist / 22)));
      const sx = dx / steps;
      const sy = dy / steps;
      const canClimb = Boolean(f.wallClimb || this.anyWallClimb);

      for (let i = 0; i < steps; i++) {
        const prevY = f.y;
        f.x += sx;
        f.y += sy;

        if (f.x <= WALL_PAD) {
          f.x = WALL_PAD;
          this._onHitWall(f, opp, -1, canClimb, moveX);
          break;
        } else if (f.x >= this.worldW - WALL_PAD) {
          f.x = this.worldW - WALL_PAD;
          this._onHitWall(f, opp, 1, canClimb, moveX);
          break;
        }

        const topMin = CEIL_Y + 92 * f.scale;
        if (f.y < topMin) {
          f.y = topMin;
          if (f.vy < 0) f.vy = f.tumble ? -f.vy * 0.3 : 0;
        }

        if (this.interactiveArena && !f.flying && f.vy >= 0 && !(f.dropThroughTimer > 0)) {
          let landedPlat = false;
          for (const pl of this.arenaProps.platforms) {
            if (!pl.alive) continue;
            if (prevY <= pl.y + 6 && f.y >= pl.y && Math.abs(f.x - pl.x) <= pl.w * 0.5 + 12) {
              if (f.diving || (f.tumble && f.vy > 480)) {
                this._damagePlatform(pl, f.diving ? 105 : 60, f.x, pl.y);
                if (!pl.alive) {
                  if (this.fx) { this.fx.addHitstop(0.04); this.fx.addShake(8); }
                  f.vy *= 0.72;
                  continue;
                }
              }
              f.y = pl.y;
              this._onHitFloor(f, opp, true);
              landedPlat = true;
              break;
            }
          }
          if (landedPlat) break;
        }

        if (f.y >= this.floorY) {
          f.y = this.floorY;
          this._onHitFloor(f, opp, false);
          break;
        }
      }

      if (f.y < this.floorY - 1.5) {
        f.grounded = false;
      }

      if (f.grounded && Math.abs(f.vx) > 360 && (f.hitstunTimer > 0 || f.tumble || f.knockdownTimer > 0)) {
        f.skidTimer -= dt;
        if (f.skidTimer <= 0) {
          f.skidTimer = 0.045;
          if (this.fx) {
            this.fx.spawnSkid(f.lastSkidX, f.x, this.floorY, 5.5);
            this.fx.spawnDustPuff({ x: f.x, y: this.floorY - 4, vx: -f.vx * 0.2, vy: -45, r0: 6, r1: 24, life: 0.32 });
          }
          this.playSfx('skid', { vol: 0.55 });
          f.lastSkidX = f.x;
        }
      } else {
        f.lastSkidX = f.x;
      }
    }

    _onHitWall(f, opp, side, canClimb, moveX) {
      const impactVx = Math.abs(f.vx);
      const sideName = side === -1 ? 'left' : 'right';

      if ((f.tumble || f.hitstunTimer > 0) && impactVx > 480) {
        const sc = clamp(impactVx / 680, 0.75, 1.85);
        f.wallSplatTimer = 0.38;
        f.vx = 0;
        f.vy = 0;
        f.flying = false;
        this.playSfx(this.themeId === 'city' ? 'glass_break' : 'wall_splat', { x: f.x });
        if (this.fx) {
          this.fx.spawnWallSplat(f.x, f.y - 42 * f.scale, sideName, sc, opp ? opp.aura : '#ffffff');
          this.fx.spawnText(f.x - side * 52, f.y - 68, 'WALL SPLAT!', '#fca5a5', { size: 15, life: 0.6 });
        }
        if (opp && f.hp > 2) {
          this._applyRawDamage(opp, f, Math.min(f.hp - 1, f.maxHp * 0.008 * sc), 'wall', 'wave');
        }
        return;
      }

      if (canClimb && !f.grounded && !f.flying && !f.tumble && f.hitstunTimer <= 0 && f.wallAttachCd <= 0 && !f.diving && !f.webTarget) {
        if (moveX * side > 0.25 || f.vy > -180) {
          f.onWall = true;
          f.wallSide = side;
          f.facing = -side;
          f.vx = 0;
          f.vy = 0;
          f.dashing = false;
          f.techFlipTimer = 0;
          f.jumpsLeft = f.maxJumps;
          f.airDashesLeft = f.maxAirDashes;
          this.playSfx('land', { pitch: 1.4, vol: 0.55 });
          return;
        }
      }

      if (f.vx * side > 0) f.vx *= -0.18;
    }

    _onHitFloor(f, opp, isPlatform) {
      const impactVy = f.vy;
      const surfY = isPlatform ? f.y : this.floorY;

      if (f.onWall) this._detachWall(f);

      if (f.diving) {
        f.diving = false;
        f.grounded = true;
        f.vy = 0;
        f.vx *= 0.35;
        f.jumpsLeft = f.maxJumps;
        f.airDashesLeft = f.maxAirDashes;
        const elem = f.diveElem || f.elements[0] || 'wave';
        const sc = isHeavyHero(f) ? 1.55 : 1.18;
        this.playSfx('slam');
        this.playSfx('crumble');
        if (this.fx) {
          if (isPlatform) {
            this.fx.spawnLandingDust(f.x, surfY, sc * 1.2);
            this.fx.spawnRing({ x: f.x, y: surfY, r0: 10, r1: 96 * sc, color: f.aura, lw: 3.5, life: 0.28 });
          } else {
            this.fx.spawnGroundSlam(f.x, this.floorY, sc, f.aura);
          }
          this.fx.spawnText(f.x, surfY - 90, 'SLAM!', '#ffe58f', { size: 17, life: 0.55 });
        }
        if (this.cam) this.cam.pulseZoom(1.16, 0.22, { x: f.x, y: this.floorY - 50 });

        if (!opp.dead && !f.diveHitDone && Math.abs(opp.x - f.x) <= 170 * sc && opp.y >= this.floorY - 95) {
          this._dealDamage(f, opp, f.atk * 1.15, {
            tier: 'heavy', elem, isMelee: true, angle: -Math.PI * 0.5,
            kbX: (opp.x >= f.x ? 1 : -1) * 320, kbY: -560, hitstop: 0.065,
            breakFlight: 1.0, triggersTumble: true
          });
        }
        f.recoverTimer = 0.22;
        return;
      }

      // V6.5: Ground Bounce dibatasi 1 kali dengan pantulan lebih rendah & berat (0.32x)
      if (f.tumble && impactVy > 460 && f.bounceCount < 1) {
        const sc = clamp(impactVy / 760, 0.7, 2.0);
        f.bounceCount += 1;
        f.vy = -impactVy * 0.32;
        f.vx *= 0.65;
        f.grounded = false;
        f.hitstunTimer = Math.max(f.hitstunTimer, 0.22);
        this.playSfx(sc >= 1.1 ? 'slam' : 'thud');
        if (sc >= 1.15) this.playSfx('crumble', { vol: 0.8 });
        if (this.fx) {
          if (isPlatform) {
            this.fx.spawnLandingDust(f.x, surfY, sc * 1.1);
            this.fx.spawnDebris(f.x, surfY, 5, { spdMin: 120, spdMax: 320 });
          } else if (sc >= 1.05) {
            this.fx.spawnGroundSlam(f.x, this.floorY, sc, opp ? opp.aura : '#ffffff');
          } else {
            this.fx.spawnCrater(f.x, this.floorY, 48 * sc);
            this.fx.spawnLandingDust(f.x, this.floorY, sc * 1.2);
            this.fx.spawnDebris(f.x, this.floorY, 6, { spdMin: 140, spdMax: 380 });
          }
        }
        if (opp && f.hp > 2) {
          this._applyRawDamage(opp, f, Math.min(f.hp - 1, f.maxHp * 0.006 * sc), 'slam', 'wave');
        }
        return;
      }

      const wasAir = !f.grounded;
      f.grounded = true;
      f.vy = 0;
      f.techFlipTimer = 0;
      f.bounceCount = 0;
      f.jumpsLeft = f.maxJumps;
      f.airDashesLeft = f.maxAirDashes;
      if (f.flying && this.mode === 'action' && this.input.moveY > 0.65 && f.side === 'p1') {
        f.flying = false;
      }

      if (f.tumble) {
        f.tumble = false;
        f.tumbleAngle = null;
        f.tumbleAngVel = 0;
        f.knockdownTimer = 0.36;
        f.downT = f.mastery >= 2 ? 0.55 : 0.85;
        f.canGroundFinish = true;
        f.vx *= 0.68;
        this.playSfx('thud', { vol: 0.75 });
        if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, 1.15);
      } else if (wasAir && impactVy > 400) {
        const sc = clamp(impactVy / 820, 0.55, 1.4) * f.scale;
        this.playSfx('land', { vol: clamp(sc * 0.8, 0.4, 1) });
        if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, sc);
      }
    }

    _resolveBodySeparation(a, b) {
      if (a.special || b.special) return;
      if (a.dead || b.dead || a.onWall || b.onWall) return;
      const ac = bodyCenter(a);
      const bc = bodyCenter(b);
      const dx = bc.x - ac.x;
      const dy = bc.y - ac.y;
      if (Math.abs(dy) > 68) return;
      const minX = (bodyRadius(a) + bodyRadius(b)) * 0.72;
      const absDx = Math.abs(dx);
      if (absDx >= minX) return;
      const dir = dx >= 0 ? 1 : -1;
      const push = (minX - absDx) * 0.5;
      a.x = clamp(a.x - dir * push, WALL_PAD, this.worldW - WALL_PAD);
      b.x = clamp(b.x + dir * push, WALL_PAD, this.worldW - WALL_PAD);
    }

    // ==================== AKSI, KOMBO 3 FASE & JURUS ====================
    _nextElement(f) {
      const el = f.elements[f.elemCursor % f.elements.length] || 'energy';
      f.elemCursor = (f.elemCursor + 1) % f.elements.length;
      return el;
    }

    _startDash(f, angle) {
      f.en = Math.max(0, f.en - COSTS.dash);
      f.cd.dash = BASE_CD.dash;
      if (f.onWall) this._detachWall(f);
      f.dashing = true;
      f.charging = false;
      f.guarding = false;
      f.isBlitz = f.spdRatio >= 1.38 || f.flying || (f.archetype === 'assassin' && f.speed >= 88);
      f.dashTimer = f.isBlitz ? 0.14 : 0.17;
      f.invulnTimer = Math.max(f.invulnTimer, f.isBlitz ? 0.19 : 0.15);

      let a = angle;
      if (f.grounded && Math.sin(a) > 0.15) a = Math.cos(a) >= 0 ? 0 : Math.PI;
      if (Math.sin(a) < -0.25) f.grounded = false;

      const dashSpd = (f.isBlitz ? 820 : 640) * clamp(Math.pow(f.spdRatio, 0.16), 0.9, 1.25);
      f.dashDirX = Math.cos(a);
      f.dashDirY = Math.sin(a);
      f.vx = f.dashDirX * dashSpd;
      f.vy = f.dashDirY * dashSpd;
      f.flyAngle = a;
      f.facing = f.dashDirX >= 0 ? 1 : -1;
      f.afterTimer = 0;

      const fc = bodyCenter(f);
      this.playSfx(f.isBlitz && f.flying ? 'sonic_boom' : (f.isBlitz ? 'blitz' : 'dash'));
      if (this.fx) {
        if (f.skel) this.fx.spawnAfterimage(f.skel, f.aura, { life: 0.22 });
        if (f.isBlitz) this.fx.spawnSonicBoom(fc.x, fc.y, a, f.aura, 0.9 * f.scale);
        this.fx.spawnDashDust(f.x, f.y - 12, f.dashDirX, f.dashDirY, 0.95);
      }
    }

    _doVanish(f, opp) {
      f.en = Math.max(0, f.en - COSTS.vanish);
      f.cd.vanish = BASE_CD.vanish;
      if (f.onWall) this._detachWall(f);
      const oldC = bodyCenter(f);
      if (this.fx) this.fx.spawnVanish(oldC.x, oldC.y, f.aura, f.skel);

      const behindX = opp.x - (opp.facing || 1) * 92;
      f.x = clamp(behindX, WALL_PAD + 16, this.worldW - WALL_PAD - 16);
      f.y = clamp(opp.y, CEIL_Y + 90, this.floorY);
      f.vx = 0;
      f.vy = 0;
      f.grounded = f.y >= this.floorY - 1;
      f.facing = opp.x >= f.x ? 1 : -1;
      f.aimAngle = f.facing === 1 ? 0 : Math.PI;
      f.invulnTimer = Math.max(f.invulnTimer, 0.25);
      f.charging = false;
      f.guarding = false;
      f.dashing = false;
      f.stats.dodges += 1;
      if (f.mobility === 'flight' && !f.grounded) f.flying = true;
      if (AH.Poses) f.skel = AH.Poses.computeSkeleton(f);

      const newC = bodyCenter(f);
      this.playSfx('vanish');
      if (this.fx) {
        this.fx.spawnVanish(newC.x, newC.y, f.aura, f.skel);
        this.fx.spawnText(newC.x, newC.y - 54, 'VANISH!', '#5ce1ff', { size: 13, life: 0.55 });
      }
    }

    _startWebZip(f, opp) {
      f.cd.webZip = BASE_CD.webZip;
      if (f.onWall) this._detachWall(f);
      const oc = bodyCenter(opp);
      f.webTarget = { x: oc.x, y: oc.y };
      f.webTimer = 0.42;
      f.grounded = false;
      f.charging = false;
      f.guarding = false;
      this.playSfx('web');
      if (this.fx) {
        const fc = bodyCenter(f);
        this.fx.spawnWebLine(fc.x, fc.y, oc.x, oc.y, 0.22);
        this.fx.spawnText(f.x, f.y - 86, 'WEB ZIP!', '#ffffff', { size: 12, life: 0.45 });
      }
    }

    _startDiveSlam(f, opp) {
      f.cd.basic = BASE_CD.basic;
      f.cd.diveSlam = BASE_CD.diveSlam;
      f.diving = true;
      f.diveHitDone = false;
      f.diveElem = this._nextElement(f);
      f.flying = false;
      f.charging = false;
      f.guarding = false;
      const dir = opp.x >= f.x ? 1 : -1;
      f.facing = dir;
      f.vx = dir * 320;
      f.vy = 1480;
      this.playSfx('whoosh', { pitch: 0.8 });
      if (this.fx) {
        const fc = bodyCenter(f);
        this.fx.spawnSonicBoom(fc.x, fc.y, Math.PI * 0.5, f.aura, 0.85);
      }
    }

    // V7.4: pilih teknik tanpa mengulang yang terakhir
    _pickTech(f, list) {
      const pool = list.filter((t) => t !== f.lastTech);
      const t = pool[Math.floor(Math.random() * pool.length)] || list[0];
      f.lastTech = t;
      return t;
    }

    _doBasicMeleeChain(f, opp, aimAngle) {
      // Jangan lancarkan jurus berdiri ke lawan yang sedang rebahan di mode calc
      if (this.mode === 'calc' && ((opp.downT || 0) > 0 || (opp.knockdownTimer || 0) > 0)) {
        f.cd.basic = Math.max(f.cd.basic, 0.14);
        return;
      }
      // Saat lawan sedang menyerang di mode calc, tahan sebentar agar sempat tangkis/parry
      if (this.mode === 'calc' && opp.attack && opp.attack.phase !== 'recovery' && Math.random() < 0.8) {
        f.cd.basic = Math.max(f.cd.basic, 0.09);
        return;
      }
      const step = Math.min(2, f.comboStep);
      const clipId = this._chooseClip(f, opp, step);
      f.comboStep = (f.comboStep + 1) % 3;
      f.comboResetTimer = 1.35;
      f.en = Math.min(f.maxEn, f.en + EN_GAIN_BASIC_SWING);
      this._startClipAttack(f, opp, clipId, aimAngle);
      if (step < 2) f.cd.basic *= 0.72;
      if (step === 2) f.cd.basic += 0.34;
    }

    // V10.0: Pilih klip sesuai kategori senjata (tangan kosong / bilah / palu), grade, dan situasi
    _chooseClip(f, opp, step) {
      if (AH.Weapons && AH.Weapons.getFamilyId(f)) {
        const wid = AH.Weapons.chooseMove(f, opp, step, { wantMaster: false });
        if (wid) return wid;
      }
      const cat = getWeaponCat(f);
      const lv = f.mastery === undefined ? 1 : f.mastery;
      const oppAir = !opp.grounded && opp.y < f.y - 45;

      if (cat === 'heavy') {
        if (oppAir) return 'hammer_swing';
        if (opp.guarding && Math.random() < 0.65) return 'hammer_slam';
        if (step === 2) return this._pickTech(f, ['hammer_slam', 'hammer_swing']);
        return 'hammer_swing';
      }

      if (cat === 'blade') {
        if (oppAir) return 'slash_mid';
        if (opp.guarding && lv >= 2 && Math.random() < 0.65) return 'overhead_cleave';
        if (lv === 0) return 'slash_mid';
        if (lv === 1) return this._pickTech(f, ['slash_mid', 'thrust']);
        if (step === 0) return this._pickTech(f, ['slash_mid', 'thrust']);
        if (step === 1) return this._pickTech(f, ['thrust', 'slash_mid']);
        return this._pickTech(f, ['overhead_cleave', 'slash_mid', 'thrust']);
      }

      // Unarmed (8 gerakan inti incl. tackle) — jaga step 0-1 tetap membumi agar tidak melayang sia-sia
      const grounded = f.grounded !== false;
      if (oppAir && lv >= 2) {
        return grounded ? 'uppercut' : this._pickTech(f, ['roundhouse', 'cross']);
      }
      if (opp.guarding && lv >= 2 && Math.random() < 0.6) {
        return this._pickTech(f, grounded ? ['sweep', 'tackle', 'roundhouse'] : ['roundhouse']);
      }
      if (lv <= 1) {
        if (step === 0) return 'jab';
        if (step === 1) return 'cross';
        return isHeavyHero(f) ? 'hammer_slam' : this._pickTech(f, ['cross', 'jab']);
      }
      if (lv === 2) {
        if (step === 0) return this._pickTech(f, ['jab', 'cross']);
        if (step === 1) return this._pickTech(f, grounded ? ['cross', 'sweep', 'jab'] : ['cross', 'roundhouse']);
        return this._pickTech(f, grounded ? ['roundhouse', 'sweep', 'uppercut'] : ['roundhouse', 'cross']);
      }
      // Grade A (3) & S (4) — hanya pakai superman_punch / tornado_kick sebagai finisher dari tanah
      if (step === 0) return this._pickTech(f, ['jab', 'cross']);
      if (step === 1) return this._pickTech(f, grounded ? ['cross', 'roundhouse', 'sweep'] : ['cross', 'roundhouse']);
      if (!grounded) return this._pickTech(f, ['roundhouse', 'cross']);
      return this._pickTech(f, lv >= 4
        ? ['roundhouse', 'sweep', 'superman_punch', 'tornado_kick']
        : ['roundhouse', 'sweep', 'superman_punch', 'uppercut']);
    }

    _startClipAttack(f, opp, clipId, aimAngle) {
      const clips = AH.Poses && AH.Poses.CLIP_V2;
      const clip = clips && clips[clipId];
      if (!clip || !clip.keys) {
        this._startMeleeAttack(f, opp, clipId === 'throw' ? 'throw' : 'jab', aimAngle);
        return;
      }
      const spdScale = clamp(Math.pow(f.spdRatio, -0.22), 0.72, 1.25);
      const elem = this._nextElement(f);
      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);
      const ang = Number.isFinite(aimAngle) ? aimAngle : Math.atan2(oc.y - fc.y, oc.x - fc.x);
      if (!f.onWall) f.facing = oc.x >= fc.x ? 1 : -1;
      f.aimAngle = ang;
      f.charging = false;
      f.guarding = false;

      const dur = Math.max(0.18, clip.dur * spdScale);
      f.cd.basic = (clip.cd || clip.dur * 0.85) * spdScale;
      if (clip.isMaster) {
        f.castSeq = (f.castSeq || 0) + 1;
        f.cd.weaponMaster = (AH.Weapons && AH.Weapons.getMasterCooldown) ? AH.Weapons.getMasterCooldown() : BASE_CD.weaponMaster;
      }

      let hitCount = 0;
      for (let i = 0; i < clip.keys.length; i++) {
        if (clip.keys[i].hit) hitCount += 1;
      }
      const totalHits = Math.max(1, hitCount);
      const rawDmg = clip.dmg || 0.85;
      const dmgPerHit = clip.splitDmg ? (rawDmg / totalHits) : rawDmg;

      f.attack = {
        clipId,
        kind: clip.kind || 'jab',
        tech: clipId,
        phase: 'windup',
        elapsed: 0,
        dur,
        timer: dur,
        firedKeys: new Set(),
        hitActive: false,
        hitDone: false,
        elem,
        angle: ang,
        dmgMul: dmgPerHit,
        kbX: clip.kbX || 180,
        kbY: clip.kbY || -80,
        isHeavy: clip.weight === 'heavy',
        isMaster: Boolean(clip.isMaster),
        castId: f.castSeq || 0,
        isLauncher: Boolean(clip.launch),
        triggersTumble: Boolean(clip.tumble),
        isSweep: Boolean(clip.sweep),
        isTackle: Boolean(clip.tackle),
        isAirClip: Boolean(clip.air),
        groundCrater: Boolean(clip.groundCrater),
        reachBonus: clip.reachBonus || 0,
        guardActive: false,
        countered: false,
        curKey: null,
        hitLevel: clip.hitLevel || 'mid',
        totalHits
      };

      if (clip.weight === 'heavy') {
        this.playSfx('windup', { pitch: clip.isMaster ? 0.72 : (clip.launch ? 1.15 : 0.85) });
      }
      // Label halus untuk jurus khas (Jurus Master tampil lebih menonjol)
      if (clip.name && clipId !== 'jab' && clipId !== 'cross' && this.fx && !this.headless) {
        const displayLabel = (clipId === 'hammer_slam' && getWeaponCat(f) === 'unarmed')
          ? (f.id === 'hulk' ? 'Hulk Smash' : 'Hantaman Ganda')
          : (clip.isMaster ? clip.name.toUpperCase() + '!' : clip.name);
        this.fx.spawnText(f.x, f.y - (clip.isMaster ? 108 : 98) * f.scale, displayLabel, clip.isMaster ? '#fde68a' : f.aura, {
          size: clip.isMaster ? 15 : 11.5,
          life: clip.isMaster ? 0.9 : 0.5
        });
      }
    }

    _startMeleeAttack(f, opp, kind, aimAngle) {
      // Tetap dipakai untuk throw & fallback non-clip
      if (kind !== 'throw' && AH.Poses && AH.Poses.CLIP_V2 && AH.Poses.CLIP_V2[kind] && AH.Poses.CLIP_V2[kind].keys) {
        this._startClipAttack(f, opp, kind, aimAngle);
        return;
      }
      const spdScale = clamp(Math.pow(f.spdRatio, -0.28), 0.65, 1.3);
      const elem = this._nextElement(f);
      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);
      const ang = Number.isFinite(aimAngle) ? aimAngle : Math.atan2(oc.y - fc.y, oc.x - fc.x);
      if (!f.onWall) f.facing = oc.x >= fc.x ? 1 : -1;
      f.aimAngle = ang;
      f.charging = false;
      f.guarding = false;

      const pr = { w: 0.16, a: 0.08, r: 0.18, dmg: 0.85, kbX: 220, kbY: -90, heavy: false, launch: false, tumble: false, cd: 0.42 };
      f.cd.basic = pr.cd * spdScale;
      f.attack = {
        kind: kind || 'throw',
        tech: kind || 'throw',
        phase: 'windup',
        timer: pr.w * spdScale,
        windup: pr.w * spdScale,
        active: pr.a,
        recovery: pr.r * spdScale,
        hitDone: false,
        elem,
        angle: ang,
        dmgMul: pr.dmg,
        kbX: pr.kbX,
        kbY: pr.kbY,
        isHeavy: pr.heavy,
        isLauncher: pr.launch,
        triggersTumble: pr.tumble,
        totalHits: 1
      };
    }

    _updateMeleeAttack(f, opp, dt) {
      const atk = f.attack;
      if (!atk) return;

      // V10.0: Jalur tunggal CLIP_V2
      if (atk.clipId) {
        const clip = AH.Poses && AH.Poses.CLIP_V2 && AH.Poses.CLIP_V2[atk.clipId];
        if (!clip || !clip.keys) {
          f.attack = null;
          return;
        }
        atk.elapsed += dt;
        const u = clamp(atk.elapsed / atk.dur, 0, 1);
        atk.timer = Math.max(0, atk.dur - atk.elapsed);

        const fricX = atk.isAirClip ? 0.36 : 0.06;
        f.vx *= Math.pow(fricX, dt);
        if (f.flying) f.vy *= Math.pow(0.18, dt);

        const spdMul = clamp(Math.pow(f.spdRatio, 0.14), 0.88, 1.2);
        for (let i = 0; i < clip.keys.length; i++) {
          const k = clip.keys[i];
          if (!atk.firedKeys.has(i) && u >= k.t) {
            atk.firedKeys.add(i);
            if (Number.isFinite(k.vx) && k.vx !== 0) {
              f.vx = f.facing * k.vx * spdMul;
            }
            if (Number.isFinite(k.vy) && k.vy !== 0) {
              f.vy = k.vy;
              if (k.vy < -40) f.grounded = false;
            }
            if (k.wpnFx && AH.Weapons && AH.Weapons.onKeyEvent) {
              AH.Weapons.onKeyEvent(this, f, opp, atk, k);
            }
            if (k.hit) {
              atk.hitDone = false;
              atk.curKey = k;
              atk.phase = 'active';
              atk.hitActive = true;
              this._onClipHitFrame(f, opp, atk, k);
            }
            if (k.hitEnd) {
              atk.hitActive = false;
              atk.phase = 'recovery';
            }
          }
        }

        if (atk.hitActive && !atk.hitDone) {
          this._checkMeleeHit(f, opp, atk);
        }
        if (atk.elapsed >= atk.dur) {
          if (atk.guardActive) f.guarding = false;
          f.attack = null;
        }
        return;
      }

      // Jalur legacy untuk throw & ranged
      atk.timer -= dt;
      f.vx *= Math.pow(0.04, dt);
      if (f.flying || !f.grounded) f.vy *= Math.pow(0.18, dt);

      if (atk.phase === 'windup') {
        if (atk.timer <= 0) {
          atk.phase = 'active';
          atk.timer = atk.active;
          this._onMeleeActive(f, opp, atk);
        }
        return;
      }
      if (atk.phase === 'active') {
        if (!atk.hitDone && atk.kind !== 'throw') {
          this._checkMeleeHit(f, opp, atk);
        }
        if (atk.timer <= 0) {
          atk.phase = 'recovery';
          atk.timer = atk.recovery;
        }
        return;
      }
      if (atk.phase === 'recovery' && atk.timer <= 0) {
        f.attack = null;
      }
    }

    _onClipHitFrame(f, opp, atk, k) {
      const fc = bodyCenter(f);
      const el = AH.Roster.getElement(atk.elem);
      const s = f.scale;
      const cat = getWeaponCat(f);
      const isBlade = cat === 'blade';
      const isHeavyWpn = cat === 'heavy';

      this.playSfx(atk.isHeavy ? 'whoosh' : (isBlade ? 'slash' : 'basic'), {
        pitch: atk.isLauncher ? 1.2 : (isHeavyWpn ? 0.72 : (atk.isHeavy ? 0.85 : 1.0)),
        mat: isBlade ? 'blade' : (f.weapon === 'claws' ? 'claw' : (isHeavyWpn ? 'blunt' : null))
      });

      if (this.fx) {
        const reach = meleeReachOf(f) * 0.9;
        const isWpnHeld = AH.Weapons && AH.Weapons.isCombatWeapon && AH.Weapons.isCombatWeapon(f.weapon) && !f.weaponThrown;
        const wCol = isWpnHeld ? AH.Weapons.getTrailColor(f) : null;
        if (k.smear) {
          const mid = f.facing === 1 ? k.smear.mid : (Math.PI - k.smear.mid);
          const sp = k.smear.spread;
          this.fx.spawnSmear(
            fc.x, fc.y - 4 * s,
            f.facing === 1 ? mid - sp : mid + sp,
            f.facing === 1 ? mid + sp : mid - sp,
            reach * (k.smear.r || 1),
            wCol ? wCol.color : (isBlade ? el.color : f.aura),
            wCol ? wCol.sec : el.sec,
            { thickness: (k.smear.thick || 20) * s, life: atk.isHeavy ? 0.19 : 0.13 }
          );
        }
        if (atk.groundCrater && f.grounded) {
          const gx = f.x + f.facing * 64 * s;
          this.fx.spawnCrater(gx, this.floorY, 52 * s, { glowColor: wCol ? wCol.color : el.color });
          this.fx.spawnDebris(gx, this.floorY, 8, { spdMin: 160, spdMax: 440 });
          this.fx.spawnLandingDust(gx, this.floorY, 1.25);
          this.playSfx('slam', { vol: 0.76 });
        }
      }
    }

    _onMeleeActive(f, opp, atk) {
      const fc = bodyCenter(f);
      const el = AH.Roster.getElement(atk.elem);
      const s = f.scale;

      if (atk.kind === 'throw') {
        this._spawnThrownWeapon(f, opp, atk.angle);
        atk.hitDone = true;
        return;
      }

      const lunge = atk.kind === 'heavy' ? 320 : (atk.kind === 'kick' || atk.kind === 'slash' ? 240 : 170);
      f.vx += f.facing * lunge;
      if (atk.isLauncher && f.grounded) {
        f.vy = -380;
        f.grounded = false;
      }

      const isBlade = BLADE_WEAPONS.includes(f.weapon) && !f.weaponThrown;
      this.playSfx(atk.kind === 'heavy' ? 'whoosh' : (isBlade ? 'slash' : 'basic'), {
        pitch: atk.kind === 'heavy' ? 0.78 : (atk.kind === 'uppercut' ? 1.2 : 1.0),
        mat: isBlade ? 'blade' : (f.weapon === 'claws' ? 'claw' : null)
      });

      if (this.fx) {
        const reach = meleeReachOf(f) * 0.88;
        if (atk.kind === 'heavy') {
          const sa = f.facing === 1 ? -2.2 : -0.94;
          const ea = f.facing === 1 ? 0.95 : -4.1;
          this.fx.spawnSmear(fc.x, fc.y - 8 * s, sa, ea, reach * 1.15, el.color, el.sec, { thickness: 32 * s, life: 0.2 });
          if (f.grounded && isHeavyHero(f)) {
            const gx = f.x + f.facing * 68 * s;
            this.fx.spawnCrater(gx, this.floorY, 56 * s, { glowColor: el.color });
            this.fx.spawnDebris(gx, this.floorY, 9, { spdMin: 180, spdMax: 480 });
            this.fx.spawnLandingDust(gx, this.floorY, 1.3);
            this.playSfx('slam', { vol: 0.78 });
          }
        } else if (atk.isLauncher) {
          const sa = f.facing === 1 ? 1.1 : 2.04;
          const ea = f.facing === 1 ? -1.45 : 4.58;
          this.fx.spawnSmear(fc.x, fc.y, sa, ea, reach, el.color, '#ffffff', { thickness: 24 * s, life: 0.17 });
        } else {
          const mid = f.facing === 1 ? 0 : Math.PI;
          const spread = atk.kind === 'slash' ? 1.35 : 0.85;
          this.fx.spawnSmear(fc.x, fc.y, mid - spread, mid + spread, reach, isBlade ? el.color : f.aura, el.sec, {
            thickness: (atk.kind === 'slash' ? 24 : 16) * s, life: 0.13
          });
        }
      }
    }

    _tryParry(f, opp, atk) {
      const busy = opp.attack || opp.tumble || opp.dashing || opp.parryCd > 0
        || opp.hitstunTimer > 0.1 || opp.stunTimer > 0 || opp.castTimer > 0 || opp.castHoldTimer > 0;
      const facing = (f.x - opp.x) * opp.facing >= -10;
      if (busy || !facing) return false;
      const lv = opp.mastery === undefined ? 1 : opp.mastery;
      const armed = isArmed(opp);
      let chance = [0, 0.14, 0.22, 0.28, 0.34][lv] * (armed ? 1.15 : 1);
      if (atk.isHeavy || atk.isTackle) chance *= 0.35;
      if (Math.random() >= chance) return false;

      const high = opp.hitLevel === 'high';
      const low = opp.hitLevel === 'low';
      const kick = /kick|sweep|knee/.test(atk.tech || atk.kind);
      const pool = [low ? 'low_block' : 'high_block', 'backstep'];
      if (high) pool.push('duck');
      if (lv >= 2) {
        pool.push('parry', 'parry');
        if (!low) pool.push('slip');
        if (high) pool.push('weave');
        if (kick && !high) pool.push('check', 'check');
      }
      if (lv >= 3) pool.push(low ? 'reversal_sweep' : 'counter');
      const def = pool[Math.floor(Math.random() * pool.length)];
      const label = {
        high_block: 'Tangkis Atas', low_block: 'Tangkis Bawah', backstep: 'Mundur', duck: 'Merunduk', parry: 'TANGKIS!',
        slip: 'Slip', weave: 'Weave', check: 'Check', counter: 'COUNTER!', reversal_sweep: 'Sapuan Balasan'
      }[def];
      const evade = def === 'backstep' || def === 'duck' || def === 'slip' || def === 'weave';
      const block = def === 'high_block' || def === 'low_block';

      atk.hitDone = true;
      atk.extra = 0;
      opp.defType = def;
      opp.parryT = 0.3;
      opp.parryCd = 1.55;
      atk.hitActive = false;
      atk.phase = 'recovery';
      if (atk.clipId) {
        atk.elapsed = Math.max(atk.elapsed, atk.dur * 0.72);
      } else {
        atk.timer = (atk.recovery || 0.16) * (evade || block ? 1.1 : 1.5);
      }
      if (evade) {
        opp.stats.dodges += 1;
        opp.vx = (def === 'backstep' ? -opp.facing * 330 : 0);
        this.playSfx('dodge');
      } else {
        if (block) {
          opp.stats.blocks += 1;
          const wMulChip = (AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1;
          const chipDmg = f.atk * atk.dmgMul * wMulChip * 0.32 * this._odMults().dmg;
          this._applyRawDamage(f, opp, chipDmg, 'block', atk.elem || 'wave');
          opp.vx = -opp.facing * 120;
        } else {
          opp.stats.clashes += 1;
          f.vx = -f.facing * 240;
        }
        this.playSfx(armed || isArmed(f) ? 'parry_blade' : (block ? 'block' : 'parry'));
      }
      if (!block) opp.cd.basic = 0;
      opp.en = Math.min(opp.maxEn, opp.en + EN_GAIN_BASIC_CLASH);

      if (this.fx && !this.headless) {
        const oc = bodyCenter(opp);
        if (!evade) this.fx.spawnClash(oc.x + opp.facing * 24 * opp.scale, oc.y - 8, f.aura, opp.aura);
        this.fx.spawnText(oc.x, oc.y - 56, label, '#fde68a', { size: 12, life: 0.55 });
      }
      // V12.3: Tangkisan sempurna ('parry' / 'counter') berpeluang melepas senjata penyerang
      if ((def === 'parry' || def === 'counter') && this.weapons && !f.dead) {
        this.weapons.tryDrop(this, f, opp, 'parry');
      }
      // Tingkat Master ke atas: langsung membalas sesuai kategori senjata
      if ((def === 'counter' || def === 'reversal_sweep') && !this.finished && !opp.dead) {
        const cat = getWeaponCat(opp);
        let cid = def === 'reversal_sweep' ? 'sweep' : 'cross';
        const oFam = AH.Weapons && AH.Weapons.getFamilyId(opp);
        if (oFam === 'shield') {
          cid = (AH.Weapons.getEffectiveLv(opp) >= 2) ? 'shield_edge' : 'shield_push';
        } else if (oFam === 'dagger') {
          cid = def === 'reversal_sweep' ? 'dagger_rend' : 'dagger_stab';
        } else if (oFam === 'polearm') {
          cid = def === 'reversal_sweep' ? 'pole_sweep' : 'pole_thrust';
        } else if (oFam === 'thrown') {
          cid = 'thrown_close';
        } else if (cat === 'blade') {
          cid = def === 'reversal_sweep' ? 'slash_mid' : 'thrust';
        } else if (cat === 'heavy') {
          cid = 'hammer_swing';
        }
        this._startClipAttack(opp, f, cid);
        opp.parryT = 0;
      }
      return true;
    }

    _checkMeleeHit(f, opp, atk) {
      if (opp.dead) return;
      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);
      const dx = oc.x - fc.x;
      const dy = oc.y - fc.y;
      if (atk.isTackle && !opp.grounded && opp.y < this.floorY - 36) return;
      const reach = meleeReachOf(f) + bodyRadius(opp) + (atk.reachBonus || 0) + (atk.isTackle ? 24 : (atk.isHeavy ? 22 : 10));
      if (dx * f.facing < -28) return;
      if (Math.abs(dx) > reach || Math.abs(dy) > 92 * Math.max(f.scale, opp.scale)) return;

      if (opp.attack && opp.attack.phase === 'active' && !opp.attack.hitDone && opp.attack.kind !== 'throw') {
        atk.hitDone = true;
        opp.attack.hitDone = true;
        const mx = (fc.x + oc.x) * 0.5;
        const my = (fc.y + oc.y) * 0.5;
        this.playSfx(isArmed(f) || isArmed(opp) ? 'parry_blade' : 'clash');
        if (this.fx) this.fx.spawnClash(mx, my, f.aura, opp.aura);
        f.parryT = opp.parryT = 0.22;
        f.vx = -f.facing * 320;
        opp.vx = -opp.facing * 320;
        f.en = Math.min(f.maxEn, f.en + EN_GAIN_BASIC_CLASH);
        opp.en = Math.min(opp.maxEn, opp.en + EN_GAIN_BASIC_CLASH);
        f.stats.clashes += 1;
        opp.stats.clashes += 1;
        return;
      }

      opp.hitLevel = atk.hitLevel || (['jab', 'uppercut', 'roundhouse', 'superman_punch', 'tornado_kick', 'overhead_cleave', 'hammer_slam'].includes(atk.tech || atk.kind) ? 'high'
        : (atk.isSweep || atk.tech === 'sweep' ? 'low' : 'mid'));
      // V12.1: Tangkis-Balas aktif milik Tameng (shield_counter)
      if (opp.attack && opp.attack.guardActive && !opp.attack.countered && dx * opp.facing <= 28) {
        atk.hitDone = true;
        atk.hitActive = false;
        atk.phase = 'recovery';
        opp.attack.countered = true;
        opp.attack.guardActive = false;
        opp.guarding = false;
        if (opp.attack.clipId === 'shield_counter') {
          opp.attack.elapsed = Math.max(opp.attack.elapsed, opp.attack.dur * 0.42);
        }
        opp.stats.clashes += 1;
        f.vx = -f.facing * 260;
        this.playSfx('parry_blade', { vol: 1.05 });
        if (this.fx && !this.headless) {
          this.fx.spawnClash((fc.x + oc.x) * 0.5, (fc.y + oc.y) * 0.5, f.aura, opp.aura);
          this.fx.spawnText(oc.x, oc.y - 60, 'TANGKIS-BALAS!', '#fde68a', { size: 12, life: 0.6 });
        }
        return;
      }

      // V7.5: tangkisan aktif lalu peluang serangan balasan
      if (this._tryParry(f, opp, atk)) return;

      atk.hitDone = true;
      const ck = atk.curKey || {};
      const kbXVal = Number.isFinite(ck.kbX) ? ck.kbX : atk.kbX;
      const kbYVal = Number.isFinite(ck.kbY) ? ck.kbY : atk.kbY;
      const doTumble = ck.tumble !== undefined ? Boolean(ck.tumble) : Boolean(atk.triggersTumble && atk.totalHits <= 1);
      const wMulHit = (AH.Roster && AH.Roster.getWeaponDmgMul) ? AH.Roster.getWeaponDmgMul(f) : 1;
      const dmgFinal = f.atk * atk.dmgMul * wMulHit * (atk.countered ? 1.32 : 1.0);
      const isFinalMulti = atk.totalHits <= 1 || doTumble || kbXVal >= 450;
      const hit = this._dealDamage(f, opp, dmgFinal, {
        tier: atk.isHeavy ? 'heavy' : 'basic',
        elem: atk.elem,
        isMelee: true, totalHits: atk.totalHits || 1,
        weight: atk.isHeavy || atk.kind === 'uppercut' || (atk.kind === 'kick' && atk.tech !== 'push_kick') ? 'heavy' : 'light',
        angle: Math.atan2(dy, dx),
        kbX: f.facing * kbXVal,
        kbY: kbYVal,
        hitstun: atk.isLauncher ? 0.34 : (isFinalMulti && atk.kind === 'heavy' ? 0.42 : (atk.kind === 'kick' ? 0.24 : 0.14)),
        hitstop: isFinalMulti && (atk.kind === 'heavy' || atk.isMaster) ? 0.08 : (atk.isLauncher ? 0.055 : 0.025),
        impact: isFinalMulti && (atk.kind === 'heavy' || atk.isMaster),
        breakFlight: isFinalMulti && (atk.isHeavy || atk.isLauncher) ? 1.25 : 0,
        triggersTumble: doTumble
      });

      if (hit) {
        f.comboCount += 1;
        f.comboResetTimer = 1.1;
        const hitsN = atk.totalHits || 1;
        const enGain = hitsN > 1 ? Math.max(2, Math.round(EN_GAIN_BASIC_HIT / hitsN)) : EN_GAIN_BASIC_HIT;
        f.en = Math.min(f.maxEn, f.en + enGain);
        // Sapuan / tekel menjatuhkan lawan yang menapak agar membuka peluang ground finisher / flip get-up
        if (!opp.dead && !opp.guarding && !opp.tumble && opp.grounded
          && (atk.isSweep || atk.isTackle || atk.tech === 'sweep' || atk.tech === 'tackle')) {
          opp.downT = Math.max(opp.downT || 0, opp.mastery >= 2 ? 0.62 : 0.94);
          opp.canGroundFinish = true;
          if (atk.isTackle) {
            opp.vx += f.facing * 190;
            this.playSfx('thud', { vol: 0.85 });
            if (this.fx) {
              this.fx.spawnLandingDust(opp.x, this.floorY, 1.15);
              this.fx.spawnText(opp.x, opp.y - 68, 'JATUH!', '#fde68a', { size: 12, life: 0.5 });
            }
          }
        }
        if (this.fx) {
          this.fx.spawnText(f.x, f.y - 96 * f.scale, `+${enGain} EN`, '#c084fc', { size: 10, life: 0.42 });
          if (atk.kind === 'heavy') {
            this.fx.triggerSpeedLines({ mode: 'dir', angle: f.facing === 1 ? 0 : Math.PI, alpha: 0.6, hold: 0.24, color: '#ffffff' });
          }
        }
        if (!f.grounded && !f.flying) {
          f.vy = Math.min(f.vy, -200);
        }
      }
    }

    _spawnThrownWeapon(f, opp, angle) {
      const org = AH.Poses && f.skel ? AH.Poses.getBeamOrigin(f.skel, 'hand', false) : bodyCenter(f);
      const elem = f.elements[0] || 'wave';
      const el = AH.Roster.getElement(elem);

      // Jika hero punya senjata fisik throwable: lempar boomerang; jangan fallback ke batu saat sedang terbang!
      if (f.throwable && f.weapon !== 'none') {
        if (f.weaponThrown) return;
        const wOwner = this.weapons ? this.weapons.markThrown(this, f) : f.side;
        if (!wOwner) return;
        if (!this.weapons) f.weaponThrown = true;
        const wTc = AH.Weapons && AH.Weapons.getTrailColor ? AH.Weapons.getTrailColor(f) : null;
        this.playSfx('throw');
        this._spawnProj(f, {
          x: org.x, y: org.y, angle,
          speed: 780 * f.projSpeedMul,
          r: f.weapon === 'double_blade' ? 20 : (f.weapon === 'batarang' ? 12 : 16),
          dmg: f.atk * 0.92,
          power: 2.2,
          tier: 'sig',
          elem,
          color: wTc ? wTc.color : el.color,
          sec: wTc ? wTc.sec : el.sec,
          weaponType: f.weapon,
          weaponOwnerSide: wOwner,
          isBoomerang: true,
          returnTimer: 0.56,
          returning: false,
          pierce: true,
          kb: 320,
          life: 2.6,
          enOnHit: EN_GAIN_BASIC_HIT
        });
        return;
      }

      // Brawler murni (mis. Hulk) lempar bongkahan batu anti-air
      this.playSfx('throw', { pitch: 0.72 });
      if (this.fx && f.grounded) {
        this.fx.spawnDebris(f.x + f.facing * 26, this.floorY, 5, { spdMin: 100, spdMax: 260, sizeMax: 7 });
      }
      this._spawnProj(f, {
        x: org.x, y: org.y, angle,
        speed: 680 * f.projSpeedMul,
        r: 14 * f.scale,
        dmg: f.atk * 0.78,
        power: 1.6,
        tier: 'basic',
        elem: 'wave',
        weaponType: 'rock',
        color: '#64748b',
        sec: '#cbd5e1',
        gravity: 560,
        kb: 280,
        life: 2.1,
        enOnHit: EN_GAIN_BASIC_HIT
      });
      if (this.fx) {
        this.fx.spawnRing({ x: org.x, y: org.y, r0: 4, r1: 28, color: el.color, lw: 2, life: 0.16 });
      }
    }

    _doBasicRanged(f, opp, angle) {
      const hasGadgetRanged = Array.isArray(f.gadgets) && (f.gadgets.includes('tech') || f.gadgets.includes('webbing'));
      const allowedLv1Ranged = isRangedBasicHero(f) || hasGadgetRanged || f.id === 'ultron';
      if ((f.sorcery || 1) <= 1 && !allowedLv1Ranged) {
        if (!(f.throwable && f.weapon !== 'none' && f.weaponThrown)) {
          this._startMeleeAttack(f, opp, 'throw', angle);
        }
        return;
      }
      f.cd.basic = BASE_CD.basic * (f.archetype === 'zoner' ? 0.98 : 1.2);
      f.en = Math.min(f.maxEn, f.en + EN_GAIN_BASIC_SWING);
      const elemId = this._nextElement(f);
      const isWeb = f.weapon === 'web';
      const origType = resolveCastOriginType(f, 'basic');
      const org = AH.Poses && f.skel ? AH.Poses.getBeamOrigin(f.skel, origType, f.weaponThrown) : bodyCenter(f);
      const fireAngle = f.blindTimer > 0 ? angle + (Math.random() - 0.5) * 0.52 : angle;

      f.attack = {
        kind: 'ranged',
        phase: 'recovery',
        timer: 0.16,
        windup: 0,
        active: 0,
        recovery: 0.16,
        hitDone: true,
        elem: elemId,
        angle: fireAngle
      };

      const spd = (isWeb ? 560 : (elemId === 'light' || elemId === 'lightning' ? 580 : 470)) * f.projSpeedMul;
      const homing = f.attributes.includes('tech_frame') ? 1.5 : 0;
      this.playSfx(isWeb ? 'web' : (elemId === 'slash' ? 'slash' : 'basic'), { pitch: 1.08 });

      const customCol = (f.id === 'superman' && (f.sorcery || 1) <= 1) ? '#ef4444' : (f.id === 'ultron' ? '#ef4444' : undefined);
      const customSec = (f.id === 'superman' && (f.sorcery || 1) <= 1) ? '#fef08a' : (f.id === 'ultron' ? '#fecaca' : undefined);
      this._spawnProj(f, {
        x: org.x,
        y: org.y,
        angle: fireAngle,
        speed: spd,
        r: 8,
        dmg: f.atk * 0.66,
        power: 1,
        tier: 'basic',
        elem: (f.sorcery || 1) <= 1 && f.id === 'deadpool' ? 'tech' : elemId,
        color: customCol,
        sec: customSec,
        weaponType: isWeb ? 'web' : (f.weapon === 'batarang' ? 'batarang' : null),
        homing,
        kb: 180,
        life: 2.0,
        enOnHit: EN_GAIN_BASIC_HIT
      });
    }

    _beginCast(f, tier, angle) {
      f.en = Math.max(0, f.en - COSTS[tier]);
      f.cd[tier] = BASE_CD[tier];
      f.charging = false;
      f.guarding = false;

      const castScale = clamp(Math.pow(f.spdRatio, -0.3), 0.6, 1.32);
      const baseDur = tier === 'ult' ? 0.52 : 0.25;
      const elemId = this._nextElement(f);

      f.castTimer = baseDur * castScale;
      f.castMax = f.castTimer;
      f.castTier = tier;
      f.castElem = elemId;
      f.castAngle = angle;
      f.castPattern = null;
      const isTechSig = elemId === 'tech' && (f.id === 'iron_man' || f.id === 'ultron' || (f.sorcery || 1) >= 2 || (Array.isArray(f.gadgets) && f.gadgets.includes('tech') && !['deadpool', 'batman'].includes(f.id)));
      const isWebSig = elemId === 'webbing' || ((f.sorcery || 1) <= 1 && (f.id === 'spider_man' || (Array.isArray(f.gadgets) && f.gadgets.includes('webbing'))));
      if (tier === 'sig' && elemId === 'telekinesis' && (f.sorcery || 1) >= 2) {
        f.castPattern = 'TK_GRIP';
      } else if (tier === 'sig' && isWebSig) {
        f.castPattern = 'W_SHOT';
      } else if (tier === 'sig' && AH.Sorcery && AH.Sorcery.supports(elemId) && ((f.sorcery || 1) >= 2 || isTechSig)) {
        const opp = f.side === 'p1' ? this.p2 : this.p1;
        f.castPattern = AH.Sorcery.choosePattern(f, opp, elemId === 'tech' ? 5 : f.sorcery, null, this.floorY);
      }

      if (tier === 'ult') f.stats.ults += 1;
      else f.stats.sigs += 1;

      const isLv1Phys = (f.sorcery || 1) <= 1 && !isTechSig && f.id !== 'superman';
      this.playSfx(isLv1Phys ? 'windup' : 'cast', { pitch: tier === 'ult' ? 0.8 : 1.15 });
      if (this.fx) {
        if (isLv1Phys) {
          const fc = bodyCenter(f);
          this.fx.spawnRing({ x: fc.x, y: fc.y, r0: 44 * f.scale, r1: 12 * f.scale, color: f.aura, lw: 3, life: 0.24 });
          if (f.grounded) this.fx.spawnLandingDust(f.x, this.floorY, 0.9);
        } else {
          const origType = resolveCastOriginType(f, tier);
          const org = AH.Poses && f.skel ? AH.Poses.getBeamOrigin(f.skel, origType, f.weaponThrown) : bodyCenter(f);
          this.fx.spawnCast(org.x, org.y, elemId, tier, 34 * f.scale);
        }
      }
      if (tier === 'ult' && this.cam && !this.isMiniDuel) {
        this.cam.pulseZoom(1.22, 0.36, bodyCenter(f));
      }
    }

    _getSkillLabel(f, tier, elemId) {
      if (f.skillNames && f.skillNames.length) {
        if (tier === 'ult' && f.skillNames[2]) return f.skillNames[2];
        if (tier === 'sig' && f.skillNames[1]) return f.skillNames[1];
        if (f.skillNames[0]) return f.skillNames[0];
      }
      const el = AH.Roster.getElement(elemId);
      return tier === 'ult' ? `${el.name.toUpperCase()} ULTIMATE!` : `${el.name.toUpperCase()}!`;
    }

    // ==================== 12 POLA JURUS UNIK (NORMALISASI V6.5) ====================
    _executeSkill(f, opp, tier, elemId, angle) {
      f.castSeq = (f.castSeq || 0) + 1;
      const isUlt = tier === 'ult';
      const el = AH.Roster.getElement(elemId);
      const label = this._getSkillLabel(f, tier, elemId);
      const pMul = f.projSpeedMul || 1;
      const techHom = f.attributes.includes('tech_frame') ? 1.6 : 0;
      const sLvMul = ((f.sorcery || 1) >= 2 && AH.Roster && AH.Roster.getSorceryDmgMul) ? AH.Roster.getSorceryDmgMul(f) : 1;
      const baseDmg = f.atk * (isUlt ? 2.65 : 1.48) * sLvMul;

      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);
      const origType = resolveCastOriginType(f, tier);
      const org = AH.Poses && f.skel ? AH.Poses.getBeamOrigin(f.skel, origType, f.weaponThrown) : fc;

      const showBanner = (txt, col) => {
        if (!this.fx || !txt) return;
        this.fx.spawnText(f.x, f.y - 108 * f.scale, txt, col || el.sec || el.color, {
          size: isUlt ? 18 : 13,
          life: isUlt ? 1.1 : 0.75
        });
      };

      if (isUlt && this.fx) {
        this.fx.addShake(this.isMiniDuel ? 4 : 13);
        this.fx.addFlash((f.sorcery || 1) <= 1 ? f.aura : el.color, 0.30, true);
        this.fx.addImpulse(org.x, org.y, 320, 340);
      }

      if (f.blindTimer > 0) {
        angle += (Math.random() - 0.5) * (isUlt ? 0.34 : 0.44);
      }

      const canBeamStruggle = (actor, eId) => {
        if (!actor) return false;
        if ((actor.sorcery || 1) <= 1) {
          return AH.Sorcery && AH.Sorcery.isLevelOneBeamHero(actor);
        }
        return BEAM_ELEMENTS.includes(eId);
      };

      // Beam Struggle (Ultimate vs Ultimate beam — tetap aktif untuk Iron Man, Ultron & Superman!)
      if (isUlt && canBeamStruggle(f, elemId) && !opp.dead) {
        const myBeamElem = (f.sorcery || 1) <= 1 ? (f.id === 'superman' ? 'light' : 'tech') : elemId;
        if (opp.lastBeamUlt && opp.lastBeamUlt.timer > 0) {
          this._startBeamStruggle(f, opp, myBeamElem, baseDmg, opp.lastBeamUlt);
          return;
        }
        if (opp.castTimer > 0 && opp.castTier === 'ult' && canBeamStruggle(opp, opp.castElem)) {
          const oppBeamElem = (opp.sorcery || 1) <= 1 ? (opp.id === 'superman' ? 'light' : 'tech') : opp.castElem;
          const oppEl = AH.Roster.getElement(oppBeamElem);
          const oppDmg = opp.atk * 2.65;
          opp.castTimer = 0;
          opp.castMax = 0;
          opp.castTier = null;
          opp.castElem = null;
          opp.lastCastTier = 'ult';
          opp.castHoldTimer = 0.34;
          opp.recoverTimer = 0.46;
          this._startBeamStruggle(f, opp, myBeamElem, baseDmg, {
            dmg: oppDmg, elem: oppEl.id, color: opp.id === 'superman' || opp.id === 'ultron' ? '#ef4444' : oppEl.color, sec: oppEl.sec, width: 32
          });
          return;
        }
      }

      // V11.2 Tahap 3: Level I (Tanpa Sihir) — 100% Signature & Ultimate fisik/alat (nol sihir!)
      if ((f.sorcery || 1) <= 1 && this.sorcery && AH.Sorcery) {
        if (isUlt) this.playSfx('ult', { vol: 0.85 });
        const customLabel = this.sorcery.executeLevelOne(this, f, opp, isUlt, angle, baseDmg, f.castSeq);
        showBanner(customLabel || label, f.accent || f.aura);
        if (isUlt) this.addLog(`${f.name} melepas ${customLabel || label}!`);
        return;
      }

      if (!isUlt && f.throwable && !f.weaponThrown && (f.weapon === 'hammer' || f.weapon === 'shield' || f.weapon === 'double_blade')) {
        this._spawnThrownWeapon(f, opp, angle);
      }

      // V11.3 Tahap 4: Telekinesis Ultimate & Webbing Ultimate
      if (isUlt && this.sorcery && elemId === 'telekinesis') {
        this.playSfx('ult', { vol: 0.95 });
        const tkLabel = this.sorcery.castTelekinesisUlt(this, f, opp, angle, baseDmg, f.castSeq);
        showBanner(tkLabel || label, el.sec || el.color);
        this.addLog(`${f.name} melepas ${tkLabel || label}!`);
        return;
      }
      if (isUlt && this.sorcery && elemId === 'webbing') {
        this.playSfx('ult', { vol: 0.85 });
        const wRes = this.sorcery.castWebbing(this, f, opp, angle, baseDmg, f.castSeq, true);
        showBanner((wRes && wRes.label) || label, '#f8fafc');
        this.addLog(`${f.name} melepas ${(wRes && wRes.label) || label}!`);
        return;
      }

      // V11.3: Mesin sihir 7 pola + Telekinesis + Webbing + Tech (Signature)
      if (!isUlt && this.sorcery && AH.Sorcery && AH.Sorcery.supports(elemId)) {
        const castRes = this.sorcery.castSignature(this, f, opp, elemId, angle, baseDmg, f.castSeq);
        showBanner((castRes && castRes.label) || label, el.sec || el.color);
        return;
      }

      this.playSfx(isUlt ? 'ult' : 'sig', { elem: elemId, x: f.x });
      showBanner(label, el.sec || el.color);
      if (isUlt) this.addLog(`${f.name} melepas ${label}!`);

      switch (elemId) {
        case 'fire': {
          const count = isUlt ? 5 : 3;
          const each = (baseDmg * 1.12) / count;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * (isUlt ? 0.22 : 0.26);
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: (isUlt ? 620 : 560) * pMul,
              r: isUlt ? 16 : 11, dmg: each, power: isUlt ? 3 : 2,
              tier, elem: 'fire', homing: techHom, kb: isUlt ? 480 : 280, life: 2.4
            });
          }
          break;
        }

        case 'lightning': {
          const strikes = isUlt ? 3 : 1;
          const each = (baseDmg * (isUlt ? 1.12 : 1.0)) / strikes;
          for (let i = 0; i < strikes; i++) {
            const spread = i === 0 ? 0 : (Math.random() - 0.5) * 0.24;
            const blindOff = f.blindTimer > 0 ? (Math.random() - 0.5) * 0.4 : 0;
            const a = Math.atan2(oc.y - org.y, oc.x - org.x) + spread + blindOff;
            this._fireBeam(f, opp, org, a, isUlt ? 24 : 14, each, tier, 'lightning', true);
          }
          break;
        }

        case 'ice': {
          const count = isUlt ? 7 : 4;
          const each = (baseDmg * 1.15) / count;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * (isUlt ? 0.16 : 0.2);
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: 680 * pMul,
              r: isUlt ? 12 : 9, dmg: each, power: isUlt ? 2.5 : 1.5,
              tier, elem: 'ice', kind: 'shard', homing: techHom, kb: 240, life: 2.2
            });
          }
          break;
        }

        case 'slash': {
          const count = isUlt ? 5 : 3;
          const each = (baseDmg * 1.15) / count;
          f.vx += Math.cos(angle) * (isUlt ? 440 : 280);
          if (this.fx) {
            this.fx.spawnSmear(fc.x, fc.y, angle - 1.4, angle + 1.4, isUlt ? 108 : 74, el.color, el.sec, { thickness: isUlt ? 30 : 20, life: 0.24 });
          }
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.2;
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: 740 * pMul,
              r: isUlt ? 16 : 11, dmg: each, power: isUlt ? 3 : 2,
              tier, elem: 'slash', kind: 'wave', kb: 320, life: 1.9
            });
          }
          break;
        }

        case 'void': {
          this._spawnProj(f, {
            x: org.x, y: org.y, angle, speed: (isUlt ? 360 : 420) * pMul,
            r: isUlt ? 30 : 18, dmg: isUlt ? baseDmg * 0.55 : baseDmg, power: isUlt ? 5 : 3,
            tier, elem: 'void', kind: 'vortex', homing: 1.9 + techHom,
            pull: isUlt ? 460 : 280, pierce: isUlt, kb: -220, life: isUlt ? 3.2 : 2.4
          });
          break;
        }

        case 'water': {
          const count = isUlt ? 5 : 3;
          const each = (baseDmg * 1.1) / count;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * (isUlt ? 0.18 : 0.22);
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: 620 * pMul,
              r: isUlt ? 16 : 12, dmg: each, power: isUlt ? 3 : 2,
              tier, elem: 'water', kind: 'wave', homing: techHom, kb: isUlt ? 520 : 340, life: 2.2
            });
          }
          break;
        }

        case 'telekinesis': {
          const count = isUlt ? 6 : 3;
          const each = (baseDmg * 1.12) / count;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.48;
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: 540 * pMul,
              r: isUlt ? 13 : 10, dmg: each, power: isUlt ? 2.5 : 1.6,
              tier, elem: 'telekinesis', homing: 5.0, kb: 260, life: 2.6
            });
          }
          break;
        }

        case 'light': {
          this._fireBeam(f, opp, org, angle, isUlt ? 38 : 18, baseDmg * (isUlt ? 0.72 : 1.0), tier, 'light', false);
          if (isUlt) {
            this._fireBeam(f, opp, org, angle - 0.14, 14, baseDmg * 0.2, 'sig', 'light', false);
            this._fireBeam(f, opp, org, angle + 0.14, 14, baseDmg * 0.2, 'sig', 'light', false);
          }
          break;
        }

        case 'tech': {
          if (isUlt) this._fireBeam(f, opp, org, angle, 30, baseDmg * 0.5, tier, 'tech', false);
          const count = isUlt ? 5 : 4;
          const each = (baseDmg * (isUlt ? 0.62 : 1.12)) / count;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.42;
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: 580 * pMul,
              r: 9, dmg: each, power: 1.5,
              tier, elem: 'tech', homing: 4.0, kb: 220, life: 2.5
            });
          }
          break;
        }

        case 'wave': {
          const blastR = isUlt ? 280 : 175;
          if (this.fx) {
            this.fx.spawnRing({ x: fc.x, y: fc.y, r0: 24, r1: blastR, color: el.color, lw: isUlt ? 7 : 4.5, life: 0.36 });
            this.fx.spawnRing({ x: fc.x, y: fc.y, r0: 14, r1: blastR * 0.72, color: el.sec, lw: 3, life: 0.28 });
            if (f.grounded) this.fx.spawnCrater(f.x, this.floorY, isUlt ? 120 : 72, { glowColor: el.color });
          }
          if (Math.hypot(oc.x - fc.x, oc.y - fc.y) <= blastR + bodyRadius(opp)) {
            this._dealDamage(f, opp, baseDmg * 0.62, {
              tier, elem: 'wave', isMelee: false, angle: Math.atan2(oc.y - fc.y, oc.x - fc.x),
              kbX: (oc.x >= fc.x ? 1 : -1) * (isUlt ? 860 : 520), kbY: isUlt ? -420 : -260,
              hitstop: isUlt ? 0.08 : 0.045, breakFlight: isUlt ? 1.4 : 0.8, triggersTumble: isUlt
            });
          }
          const count = isUlt ? 3 : 1;
          const each = isUlt ? (baseDmg * 0.5) / count : baseDmg * 0.45;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.24;
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + off, speed: 660 * pMul,
              r: isUlt ? 18 : 13, dmg: each, power: isUlt ? 3 : 2,
              tier, elem: 'wave', kind: 'wave', kb: 440, life: 2.1
            });
          }
          break;
        }

        case 'cosmic': {
          const count = isUlt ? 8 : 4;
          if (isUlt) this._fireBeam(f, opp, org, angle, 28, baseDmg * 0.48, tier, 'cosmic', false);
          const each = (baseDmg * (isUlt ? 0.68 : 1.12)) / count;
          for (let i = 0; i < count; i++) {
            const a = isUlt ? angle + (i / count) * Math.PI * 2 : angle + (i - (count - 1) / 2) * 0.24;
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: a, speed: 600 * pMul, r: isUlt ? 14 : 11,
              dmg: each, power: isUlt ? 2.8 : 2,
              tier, elem: 'cosmic', homing: isUlt ? 2.4 : techHom, kb: 300, life: 2.4
            });
          }
          break;
        }

        case 'shadow': {
          let nOrg = bodyCenter(f);
          if (Math.hypot(oc.x - fc.x, oc.y - fc.y) > 150) {
            if (this.fx) this.fx.spawnVanish(fc.x, fc.y, el.color, f.skel);
            f.x = clamp(opp.x - (opp.facing || 1) * 105, WALL_PAD + 14, this.worldW - WALL_PAD - 14);
            f.y = clamp(opp.y, CEIL_Y + 90, this.floorY);
            f.facing = opp.x >= f.x ? 1 : -1;
            nOrg = { x: f.x, y: f.y - 45 * (f.scale || 1) };
            angle = Math.atan2(oc.y - nOrg.y, oc.x - nOrg.x);
          }
          const count = isUlt ? 4 : 2;
          const each = (baseDmg * 1.12) / count;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) / 2) * 0.2;
            this._spawnProj(f, {
              x: nOrg.x, y: nOrg.y, angle: angle + off, speed: 720 * pMul, r: isUlt ? 15 : 11,
              dmg: each, power: isUlt ? 3 : 2,
              tier, elem: 'shadow', kind: 'wave', kb: 300, life: 1.8
            });
          }
          break;
        }

        default: { // energy
          if (isUlt) {
            this._fireBeam(f, opp, org, angle, 34, baseDmg * 1.05, tier, 'energy', false);
          } else {
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle - 0.08, speed: 640 * pMul,
              r: 13, dmg: baseDmg * 0.56, power: 2.2, tier, elem: 'energy', homing: techHom, kb: 300, life: 2.2
            });
            this._spawnProj(f, {
              x: org.x, y: org.y, angle: angle + 0.08, speed: 640 * pMul,
              r: 13, dmg: baseDmg * 0.56, power: 2.2, tier, elem: 'energy', homing: techHom, kb: 300, life: 2.2
            });
          }
          break;
        }
      }
    }

    _fireBeam(f, opp, org, angle, width, dmg, tier, elemId, asBolt, opts) {
      const o = opts || {};
      const el = AH.Roster.getElement(elemId);
      const bCol = o.color || el.color;
      const bSec = o.sec || el.sec;
      const maxLen = this.worldW + 200;
      const x1 = org.x;
      const y1 = org.y;
      const x2 = x1 + Math.cos(angle) * maxLen;
      const y2 = y1 + Math.sin(angle) * maxLen;

      if (tier === 'ult') {
        f.lastBeamUlt = { timer: 0.55, dmg, elem: elemId, color: bCol, sec: bSec, width };
      }

      const oc = bodyCenter(opp);
      const d = pointToSegDist(oc.x, oc.y, x1, y1, x2, y2);
      const isHit = d <= bodyRadius(opp) + width * 0.58;

      this.playSfx('beam', { pitch: asBolt ? 1.3 : 1.0, vol: tier === 'ult' ? 1 : 0.75, elem: elemId, x: (x1 + x2) * 0.5 });
      if (this.fx) {
        if (asBolt) {
          this.fx.spawnBolt(x1, y1, isHit ? oc.x : x2, isHit ? oc.y : y2, bCol, bSec, {
            lw: width * 0.24, branches: tier === 'ult' ? 4 : 2, life: 0.28
          });
        } else {
          this.fx.spawnBeam(x1, y1, x2, y2, width, bCol, bSec, tier === 'ult' ? 0.42 : 0.26);
        }
      }

      if (this.interactiveArena) this._hitBeamArenaProps(f, x1, y1, x2, y2, width, tier);
      if (isHit) {
        const kb = tier === 'ult' ? 760 : 380;
        this._dealDamage(f, opp, dmg, {
          tier, elem: elemId, castId: o.castId, status: o.status, isMelee: false, isBeam: true, angle,
          kbX: Math.cos(angle) * kb, kbY: Math.sin(angle) * kb - (tier === 'ult' ? 180 : 60),
          hitstop: tier === 'ult' ? 0.08 : 0.035,
          impact: tier === 'ult',
          breakFlight: tier === 'ult' ? 1.35 : 0.5,
          triggersTumble: tier === 'ult'
        });
      }
    }

    // ==================== BEAM STRUGGLE (ADU LASER) ====================
    _startBeamStruggle(f1, f2, elem1, dmg1, oppBeam) {
      const p1 = f1.side === 'p1' ? f1 : f2;
      const p2 = f1.side === 'p1' ? f2 : f1;
      const p1IsNew = f1.side === 'p1';
      const e1 = AH.Roster.getElement(p1IsNew ? elem1 : oppBeam.elem);
      const e2 = AH.Roster.getElement(p1IsNew ? oppBeam.elem : elem1);
      // V9.1: Jika terlalu menempel saat adu laser, dorong sedikit terpisah agar berkas sinar terlihat jelas
      const bsGap = Math.abs(p2.x - p1.x);
      if (bsGap < 260) {
        const midX = (p1.x + p2.x) * 0.5;
        const p1Left = p1.x <= p2.x;
        p1.x = clamp(midX + (p1Left ? -135 : 135), WALL_PAD + 20, this.worldW - WALL_PAD - 20);
        p2.x = clamp(midX + (p1Left ? 135 : -135), WALL_PAD + 20, this.worldW - WALL_PAD - 20);
        p1.facing = p2.x >= p1.x ? 1 : -1;
        p2.facing = p1.x >= p2.x ? 1 : -1;
        if (AH.Poses) {
          p1.skel = AH.Poses.computeSkeleton(p1, 0);
          p2.skel = AH.Poses.computeSkeleton(p2, 0);
        }
      }
      const o1 = AH.Poses && p1.skel ? AH.Poses.getBeamOrigin(p1.skel, resolveCastOriginType(p1, 'ult'), p1.weaponThrown) : bodyCenter(p1);
      const o2 = AH.Poses && p2.skel ? AH.Poses.getBeamOrigin(p2.skel, resolveCastOriginType(p2, 'ult'), p2.weaponThrown) : bodyCenter(p2);

      p1.lastBeamUlt = null;
      p2.lastBeamUlt = null;
      p1.tumble = false;
      p2.tumble = false;
      p1.hitstunTimer = 0;
      p2.hitstunTimer = 0;
      p1.stats.clashes += 1;
      p2.stats.clashes += 1;
      p1.vx = 0; p1.vy = 0;
      p2.vx = 0; p2.vy = 0;

      this.beamStruggle = {
        timer: 1.35,
        sfxTick: 0,
        push: 0.5,
        p1Power: p1.atk * (1 + p1.energy * 0.005),
        p2Power: p2.atk * (1 + p2.energy * 0.005),
        p1Mash: 0,
        x1: o1.x, y1: o1.y,
        x2: o2.x, y2: o2.y,
        cx: (o1.x + o2.x) * 0.5,
        cy: (o1.y + o2.y) * 0.5,
        w1: p1IsNew ? 34 : (oppBeam.width || 30),
        w2: p1IsNew ? (oppBeam.width || 30) : 34,
        col1: e1.color, sec1: e1.sec,
        col2: e2.color, sec2: e2.sec,
        dmg1: p1IsNew ? dmg1 : oppBeam.dmg,
        dmg2: p1IsNew ? oppBeam.dmg : dmg1,
        elem1: e1.id, elem2: e2.id
      };

      this.playSfx('clash', { vol: 1.1 });
      this.addLog('BEAM STRUGGLE! Dua Ultimate bertabrakan!');
      if (this.fx) {
        this.fx.spawnText(this.beamStruggle.cx, this.beamStruggle.cy - 64, 'BEAM STRUGGLE!', '#ffe58f', { size: 22, life: 1.2 });
        this.fx.triggerDim(0.45, 1.3);
        this.fx.triggerSpeedLines({ mode: 'radial', alpha: 0.65, hold: 1.2, color: '#ffffff' });
      }
      if (this.cam && !this.isMiniDuel) this.cam.pulseZoom(1.12, 1.2, { x: this.beamStruggle.cx, y: this.beamStruggle.cy });
    }

    _updateBeamStruggle(dt) {
      const bs = this.beamStruggle;
      if (!bs) return;
      bs.timer -= dt;
      bs.sfxTick -= dt;
      if (bs.sfxTick <= 0) {
        bs.sfxTick = 0.16;
        this.playSfx('struggle');
      }

      const ratio = bs.p1Power / Math.max(1, bs.p1Power + bs.p2Power);
      const mashBonus = (bs.p1Mash || 0) * 0.025;
      bs.p1Mash = 0;
      const jitter = (Math.random() - 0.5) * 0.35;
      bs.push = clamp(bs.push + ((ratio - 0.5) * 1.15 + jitter) * dt + mashBonus, 0.12, 0.88);
      bs.cx = bs.x1 + (bs.x2 - bs.x1) * bs.push;
      bs.cy = bs.y1 + (bs.y2 - bs.y1) * bs.push;

      if (this.fx) {
        this.fx.addShake(this.isMiniDuel ? 3 : 8);
        if (Math.random() < 0.7) {
          this.fx.spawnBurst(bs.cx, bs.cy, bs.col1, bs.col2, 6, { spdMin: 180, spdMax: 520, shape: 'spark', sizeMax: 5 });
        }
      }

      if (bs.timer <= 0 || bs.push <= 0.14 || bs.push >= 0.86) {
        const p1Wins = bs.push >= 0.5;
        const winner = p1Wins ? this.p1 : this.p2;
        const loser = p1Wins ? this.p2 : this.p1;
        const winDmg = (p1Wins ? bs.dmg1 : bs.dmg2) * 1.25;
        const winElem = p1Wins ? bs.elem1 : bs.elem2;
        const winCol = p1Wins ? bs.col1 : bs.col2;
        const cx = bs.cx;
        const cy = bs.cy;
        this.beamStruggle = null;

        if (this.fx) {
          this.fx.spawnClash(cx, cy, bs.col1, bs.col2);
          this.fx.spawnRing({ x: cx, y: cy, r0: 14, r1: 220, color: winCol, lw: 6, life: 0.45 });
        }
        const dir = loser.x >= winner.x ? 1 : -1;
        this._dealDamage(winner, loser, winDmg, {
          tier: 'ult', elem: winElem, isMelee: false, isBeam: true,
          angle: dir === 1 ? 0 : Math.PI,
          kbX: dir * 960, kbY: -420, hitstop: 0.11, impact: true,
          breakFlight: 1.6, triggersTumble: true
        });
      }
    }

    // ==================== PROYEKTIL & BOOMERANG ====================
    _spawnProj(owner, o) {
      if (o.castId === undefined) o.castId = owner.castSeq;
      if (this.projectiles.length > 96) {
        const dropped = this.projectiles.shift();
        if (dropped && dropped.isBoomerang) { if (this.weapons) this.weapons.onProjectileEnd(this, dropped); else if (dropped.owner) dropped.owner.weaponThrown = false; }
      }
      const el = AH.Roster.getElement(o.elem);
      this.projectiles.push({
        ownerSide: owner.side,
        ownerTier: owner.tier,
        owner,
        castId: o.castId,
        x: o.x,
        y: o.y,
        vx: Math.cos(o.angle) * o.speed,
        vy: Math.sin(o.angle) * o.speed,
        speed: o.speed,
        angle: o.angle,
        r: o.r || 8,
        dmg: o.dmg || owner.atk,
        power: o.power || 1,
        tier: o.tier || 'basic',
        elem: o.elem || 'energy',
        kind: o.kind || null,
        weaponType: o.weaponType || null,
        weaponOwnerSide: o.weaponOwnerSide || null,
        isBoomerang: Boolean(o.isBoomerang),
        returnTimer: o.returnTimer || 0,
        returning: false,
        bouncesLeft: o.bouncesLeft || 0,
        homingBounce: Boolean(o.homingBounce),
        gravity: o.gravity || 0,
        color: o.color || el.color,
        sec: o.sec || el.sec,
        homing: o.homing || 0,
        curve: o.curve || 0,
        holdTimer: o.holdTimer || 0,
        snapSfx: Boolean(o.snapSfx),
        pull: o.pull || 0,
        pierce: Boolean(o.pierce),
        pierceCd: 0,
        kb: o.kb !== undefined ? o.kb : 200,
        life: o.life || 2.2,
        enOnHit: o.enOnHit || 0,
        onHitEffect: o.onHitEffect || null,
        bigBoom: Boolean(o.bigBoom),
        trail: []
      });
    }

    _removeProj(idx) {
      const p = this.projectiles[idx];
      this.projectiles.splice(idx, 1);
      if (p && p.isBoomerang) {
        if (this.weapons) this.weapons.onProjectileEnd(this, p);
        else if (p.owner) p.owner.weaponThrown = false;
      }
    }

    _updateProjectiles(dt) {
      const list = this.projectiles;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life -= dt;
        if (p.life <= 0) {
          this._removeProj(i);
          continue;
        }
        if (p.pierceCd > 0) p.pierceCd -= dt;

        const target = p.ownerSide === 'p1' ? this.p2 : this.p1;
        const attacker = p.ownerSide === 'p1' ? this.p1 : this.p2;
        const tc = target ? bodyCenter(target) : null;

        if (p.holdTimer > 0) {
          p.holdTimer -= dt;
          if (target && !target.dead && tc) {
            p.angle = Math.atan2(tc.y - p.y, tc.x - p.x);
          }
          if (p.holdTimer <= 0) {
            p.vx = Math.cos(p.angle) * p.speed;
            p.vy = Math.sin(p.angle) * p.speed;
            if (p.snapSfx) this.playSfx('blitz', { pitch: 1.25, vol: 0.9 });
          }
          continue;
        }

        if (p.isBoomerang) {
          p.returnTimer -= dt;
          const hitWall = p.x < 40 || p.x > this.worldW - 40;
          const hitFloor = p.y >= this.floorY - 10;
          const hitCeil = p.y <= 34;
          if (!p.returning && p.bouncesLeft > 0 && (hitWall || hitFloor || hitCeil)) {
            p.bouncesLeft -= 1;
            p.x = clamp(p.x, 42, this.worldW - 42);
            p.y = clamp(p.y, 36, this.floorY - 12);
            this.playSfx('parry_blade', { pitch: 1.2 + (3 - p.bouncesLeft) * 0.08, vol: 0.85 });
            if (this.fx) this.fx.spawnRing({ x: p.x, y: p.y, r0: 6, r1: 38, color: p.color, lw: 3, life: 0.2 });
            if (p.homingBounce && target && !target.dead && tc) {
              const a = Math.atan2(tc.y - p.y, tc.x - p.x);
              p.angle = a;
              p.vx = Math.cos(a) * p.speed;
              p.vy = Math.sin(a) * p.speed;
            } else {
              if (hitWall) p.vx = -p.vx;
              if (hitFloor || hitCeil) p.vy = -p.vy;
              p.angle = Math.atan2(p.vy, p.vx);
            }
          } else if (p.returnTimer <= 0 || hitWall) {
            p.returning = true;
          }
          if (p.returning && (!p.owner || p.owner.dead)) {
            this._removeProj(i);
            continue;
          }
          if (p.returning && p.owner && !p.owner.dead) {
            const oc = bodyCenter(p.owner);
            const dx = oc.x - p.x;
            const dy = oc.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d <= 48) {
              this.playSfx('catch');
              this._removeProj(i);
              continue;
            }
            const retSpd = p.speed * 1.18;
            p.vx = (dx / Math.max(1, d)) * retSpd;
            p.vy = (dy / Math.max(1, d)) * retSpd;
            p.angle = Math.atan2(p.vy, p.vx);
          }
        } else {
          if (p.gravity > 0) {
            p.vy += p.gravity * dt;
            p.angle = Math.atan2(p.vy, p.vx);
          }
          if (p.curve) {
            p.angle += p.curve * dt;
            p.curve *= Math.pow(0.22, dt);
            p.vx = Math.cos(p.angle) * p.speed;
            p.vy = Math.sin(p.angle) * p.speed;
          }
          if (p.homing > 0 && target && !target.dead && tc) {
            const desired = Math.atan2(tc.y - p.y, tc.x - p.x);
            p.angle = lerpAngle(p.angle, desired, dt * p.homing);
            p.vx = Math.cos(p.angle) * p.speed;
            p.vy = Math.sin(p.angle) * p.speed;
          }
        }

        if (p.pull > 0 && target && !target.dead && tc) {
          const dx = p.x - tc.x;
          const dy = p.y - tc.y;
          const d = Math.hypot(dx, dy);
          if (d > 14 && d < 220) {
            const f = (1 - d / 220) * p.pull * dt;
            target.vx += (dx / d) * f;
            target.vy += (dy / d) * f;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (!this.headless) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > (p.tier === 'ult' ? 10 : 6)) p.trail.shift();
        }

        if (this.interactiveArena && !p.isBoomerang && this._checkProjArenaProps(p)) {
          if (p.tier !== 'ult') {
            this._removeProj(i);
            continue;
          }
        }

        if (!p.isBoomerang && p.y >= this.floorY) {
          if (this.fx) {
            this.fx.spawnElementHit(p.x, this.floorY - 2, p.elem, p.tier === 'ult' ? 1.65 : 0.85, -Math.PI * 0.5);
            if (p.weaponType === 'rock' || p.tier === 'ult' || p.bigBoom) {
              this.fx.spawnCrater(p.x, this.floorY, (p.tier === 'ult' || p.bigBoom) ? 92 : 34, { glowColor: p.color });
            }
          }
          if (this.sorcery && this.sorcery.handleProjectileImpact) {
            this.sorcery.handleProjectileImpact(this, p, target, false, true);
          }
          this._removeProj(i);
          continue;
        }

        if (!p.isBoomerang && (p.x < -80 || p.x > this.worldW + 80 || p.y < -120)) {
          this._removeProj(i);
          continue;
        }

        if (target && !target.dead && tc) {
          const dist = Math.hypot(tc.x - p.x, tc.y - p.y);
          if (dist <= bodyRadius(target) + p.r) {
            const hasShield = (target.weapon === 'shield' && !target.weaponThrown) || target.attributes.includes('shield');
            const fromFront = (p.x - tc.x) * target.facing >= -12;
            let alreadyGuarded = false;

            if (target.guarding && fromFront) {
              target.stats.blocks += 1;
              this.playSfx('block');
              const inc = Math.atan2(p.y - tc.y, p.x - tc.x);
              if (this.fx) this.fx.spawnShieldCrack(tc.x, tc.y, inc, 26 * target.scale, target.aura);
              if (hasShield && p.tier === 'basic' && !p.isBoomerang) {
                p.owner = target;
                p.ownerSide = target.side;
                p.ownerTier = target.tier;
                p.angle = inc;
                p.vx = Math.cos(inc) * p.speed * 1.18;
                p.vy = Math.sin(inc) * p.speed * 1.18;
                p.life = 1.6;
                if (this.fx) this.fx.spawnText(tc.x, tc.y - 46, 'REFLECT!', '#5ce1ff', { size: 12, life: 0.55 });
                continue;
              }
              p.dmg *= hasShield ? 0.3 : 0.52;
              alreadyGuarded = true;
              if (this.fx) this.fx.spawnText(tc.x, tc.y - 46, 'BLOCK', '#93c5fd', { size: 11, life: 0.45 });
            }

            if (!p.pierce || p.pierceCd <= 0) {
              const hit = this._dealDamage(attacker, target, p.dmg, {
                tier: p.tier, elem: p.elem, isMelee: false, castId: p.castId, angle: p.angle,
                kbX: Math.cos(p.angle) * p.kb, kbY: Math.sin(p.angle) * p.kb - 60,
                hitstop: p.tier === 'ult' ? 0.065 : (p.tier === 'sig' ? 0.03 : 0),
                impact: p.tier === 'ult',
                breakFlight: p.tier === 'ult' ? 1.2 : 0,
                triggersTumble: p.tier === 'ult',
                alreadyGuarded
              });
              if (this.sorcery && this.sorcery.handleProjectileImpact) {
                this.sorcery.handleProjectileImpact(this, p, target, hit, false);
              }
              if (hit && p.enOnHit > 0) {
                attacker.en = Math.min(attacker.maxEn, attacker.en + p.enOnHit);
              }
              if (p.isBoomerang) {
                if (!p.returning && p.bouncesLeft > 0) {
                  p.bouncesLeft -= 1;
                  p.pierceCd = 0.22;
                  const toLeft = p.x < this.worldW * 0.5;
                  const wallX = toLeft ? 42 : this.worldW - 42;
                  const wallY = clamp(p.y + (Math.random() - 0.5) * 200, 140, this.floorY - 90);
                  const ba = Math.atan2(wallY - p.y, wallX - p.x);
                  p.angle = ba;
                  p.vx = Math.cos(ba) * p.speed;
                  p.vy = Math.sin(ba) * p.speed;
                  this.playSfx('parry_blade', { pitch: 1.3, vol: 0.9 });
                } else {
                  p.returning = true;
                  p.pierceCd = 0.35;
                }
              } else if (p.pierce) {
                p.pierceCd = 0.25;
              } else {
                this._removeProj(i);
                continue;
              }
            }
          }
        }

        // Projectile vs Projectile Clash
        for (let j = i - 1; j >= 0; j--) {
          const q = list[j];
          if (!q || q.ownerSide === p.ownerSide) continue;
          if (Math.hypot(p.x - q.x, p.y - q.y) <= p.r + q.r) {
            const mx = (p.x + q.x) * 0.5;
            const my = (p.y + q.y) * 0.5;
            this.playSfx('clash');
            if (this.fx && (p.tier !== 'basic' || q.tier !== 'basic')) {
              this.fx.spawnClash(mx, my, p.color, q.color);
            } else if (this.fx) {
              this.fx.spawnBurst(mx, my, p.color, q.color, 6, { spdMax: 180, sizeMax: 3 });
            }
            if (p.owner) p.owner.en = Math.min(p.owner.maxEn, p.owner.en + EN_GAIN_BASIC_CLASH);
            if (q.owner) q.owner.en = Math.min(q.owner.maxEn, q.owner.en + EN_GAIN_BASIC_CLASH);

            if (p.power > q.power * 1.35) {
              if (p.owner) p.owner.stats.clashes += 1;
              p.power -= q.power * 0.6;
              if (!q.isBoomerang) { this._removeProj(j); i--; }
            } else if (q.power > p.power * 1.35) {
              if (q.owner) q.owner.stats.clashes += 1;
              q.power -= p.power * 0.6;
              if (!p.isBoomerang) { this._removeProj(i); break; }
            } else {
              if (p.owner) p.owner.stats.clashes += 1;
              if (q.owner) q.owner.stats.clashes += 1;
              if (!p.isBoomerang) this._removeProj(i);
              if (!q.isBoomerang) { this._removeProj(j); i--; }
              break;
            }
          }
        }
      }
    }

    _updateOrbitWeapons(f, opp) {
      if (!f.attributes.includes('orbit_weapon') || f.dead) return;
      if (f.ownWeapon === 'rings' && (f.weapon !== 'rings' || f.weaponThrown)) return;
      const fc = bodyCenter(f);
      const oc = bodyCenter(opp);
      const rx = 48 * f.scale;
      const ry = 24 * f.scale;
      for (let i = 0; i < 2; i++) {
        const a = f.orbitAngle + i * Math.PI;
        const bx = fc.x + Math.cos(a) * rx;
        const by = fc.y + Math.sin(a) * ry;

        if (f.orbitHitCd <= 0 && !opp.dead && Math.hypot(oc.x - bx, oc.y - by) <= bodyRadius(opp) + 12) {
          f.orbitHitCd = 0.58;
          this._dealDamage(f, opp, f.atk * 0.4, {
            tier: 'basic', elem: f.elements[0] || 'slash', isMelee: true,
            angle: a, kbX: (oc.x >= fc.x ? 1 : -1) * 140, kbY: -60
          });
        }

        for (let j = this.projectiles.length - 1; j >= 0; j--) {
          const p = this.projectiles[j];
          if (p.ownerSide === f.side || p.tier !== 'basic' || p.isBoomerang) continue;
          if (Math.hypot(p.x - bx, p.y - by) <= p.r + 12) {
            if (this.fx) this.fx.spawnBurst(p.x, p.y, '#ffffff', f.aura, 5, { spdMax: 160, sizeMax: 3 });
            this._removeProj(j);
          }
        }
      }
    }

    // ==================== DAMAGE, COMBO SCALING, GUARD & KO ====================
    _setupMastery(cfg) {
      const a = this.p1;
      const b = this.p2;
      a.mastery = AH.Roster.getMastery(cfg.p1);
      b.mastery = AH.Roster.getMastery(cfg.p2);
      if (AH.Roster.getWeaponLv) {
        a.weaponLv = AH.Roster.getWeaponLv(cfg.p1);
        b.weaponLv = AH.Roster.getWeaponLv(cfg.p2);
        a.weaponAll = AH.Roster.getWeaponAll(cfg.p1);
        b.weaponAll = AH.Roster.getWeaponAll(cfg.p2);
      }
      this.gap = null;
      this.bonusScale = !this.equalized && Math.abs(Number(cfg.p1.tier) - Number(cfg.p2.tier)) === 1 ? BALANCE.gapOneBonus : 1;
      for (const f of [a, b]) {
        f.grabCd = 1.5;
        f.finisherCd = 0;
        f.acroCd = 0;
        f.canGroundFinish = false;
        f.downT = 0;
        f.standupGrace = 0;
        f.rootTimer = 0;
        f.ccImmuneTimer = 0;
        f.special = null;
      }
      for (const f of [a, b]) {
        f.castSeq = 0;
        f.castTaken = Object.create(null);
        f.dotKey = null;
      }
      if (this.equalized) return;
      const ta = Number(cfg.p1.tier);
      const tb = Number(cfg.p2.tier);
      const under = ta > tb ? a : b; // angka tier lebih besar = lebih lemah
      const over = under === a ? b : a;
      const tierGap = Math.abs(ta - tb);
      const diff = under.mastery - over.mastery;
      if (tierGap >= 1 && tierGap <= BALANCE.maxTierGap && diff >= 1) {
        const k = BALANCE.tune[Math.min(3, diff)][tierGap - 1];
        this.gap = { under, over, diff, tierGap, s: BALANCE.strength[diff], k };
      }
    }

    // Faktor kekurangan damage untuk pihak yang lebih terlatih
    _trainedGuard(target, attacker) {
      const other = attacker && attacker !== target ? attacker : (target === this.p1 ? this.p2 : this.p1);
      const d = (target.mastery || 0) - (other.mastery || 0);
      return d > 0 ? Math.pow(BALANCE.damageTaken, d * this.bonusScale) : 1;
    }

    // Batas total damage satu jurus tier tinggi terhadap underdog
    _capDamage(target, dmg, key) {
      const g = this.gap;
      if (!g || target !== g.under || !(BALANCE.cap > 0) || !(g.k > 0)) return dmg;
      const limit = target.maxHp * (BALANCE.cap / g.s) / g.k;
      if (!key) return Math.min(dmg, limit);
      const used = target.castTaken[key] || 0;
      const out = Math.max(0, Math.min(dmg, limit - used));
      target.castTaken[key] = used + out;
      return out;
    }

    _dealDamage(attacker, target, rawDmg, opts) {
      if (!target || target.dead || this.finished) return false;
      const o = opts || {};
      const od = this._odMults();
      const tc = bodyCenter(target);

      if (target.invulnTimer > 0) {
        target.stats.dodges += 1;
        this.playSfx('dodge', { vol: 0.7 });
        if (this.fx) this.fx.spawnText(tc.x, tc.y - 46, 'DODGE!', '#5ce1ff', { size: 12, life: 0.5 });
        return false;
      }

      // V6.5: Guard & tameng menahan melee, beam, DAN ledakan wave AoE (bukan hanya melee)
      let guardMul = 1.0;
      const wasGuarded = Boolean(o.alreadyGuarded);
      if (!wasGuarded && target.guarding && attacker) {
        const fromFront = (attacker.x - target.x) * target.facing >= -14;
        if (fromFront) {
          const hasShield = (target.weapon === 'shield' && !target.weaponThrown) || target.attributes.includes('shield');
          guardMul = hasShield ? (o.isBeam ? 0.34 : 0.28) : (o.isBeam ? 0.58 : 0.48);
          target.stats.blocks += 1;
          this.playSfx('guard');
          if (this.fx) {
            this.fx.spawnShieldCrack(tc.x, tc.y, target.facing === 1 ? 0 : Math.PI, 26 * target.scale, target.aura);
            this.fx.spawnText(tc.x, tc.y - 48, 'GUARD', '#93c5fd', { size: 11, life: 0.45 });
          }
          target.vx += (o.kbX || 0) * 0.32;
        }
      }

      const cleanHit = guardMul === 1 && !wasGuarded;

      // Dodge refleks (Ultra Instinct / rasio speed)
      if (cleanHit && target.dodgeCd <= 0 && o.tier !== 'ult' && !target.tumble) {
        const uiBonus = target.traits.includes('ui') ? 0.10 : 0;
        const spdBonus = target.spdRatio > 1.15 ? Math.min(0.14, (target.spdRatio - 1.15) * 0.16) : 0;
        const skillBonus = (target.skill || 70) * 0.0007;
        const g = this.gap;
        const under = g && g.under === target;
        const dodgeChance = clamp(uiBonus + spdBonus + skillBonus + (under ? BALANCE.dodgeBonus * g.s : 0),
          0, under ? 0.42 : 0.28);
        if (Math.random() < dodgeChance) {
          target.dodgeCd = 1.25;
          target.stats.dodges += 1;
          this.playSfx('dodge');
          target.vx += (target.x >= (attacker ? attacker.x : target.x) ? 1 : -1) * 300;
          if (this.fx) {
            if (target.skel) this.fx.spawnAfterimage(target.skel, target.aura, { life: 0.2 });
            this.fx.spawnText(tc.x, tc.y - 46, 'DODGE!', '#5ce1ff', { size: 12, life: 0.5 });
          }
          return false;
        }
      }

      // V6.5: Double-dipping Tier dihapus — murni memakai kurva HP/ATK dari roster.js
      let dmg = safeNum(rawDmg, 1) * od.dmg * guardMul;

      // V6.5: Combo scaling (tiap hit beruntun turun 8%, lantai 45%)
      if (cleanHit) {
        const comboScale = clamp(1 - target.comboTaken * 0.08, 0.45, 1.0);
        dmg *= comboScale;
        target.comboTaken += 1;
        target.comboTakenTimer = 1.25;
      }

      if (attacker) {
        if (attacker.traits.includes('berserk')) {
          // V16.8: Berserk bertahap (+0 / +8 / +16 / +26 / +36%)
          const hpPct = (attacker.hp / Math.max(1, attacker.maxHp)) * 100;
          const bBonus = hpPct <= 10 ? 0.36 : (hpPct <= 25 ? 0.26 : (hpPct <= 50 ? 0.16 : (hpPct <= 70 ? 0.08 : 0)));
          if (bBonus > 0) dmg *= 1 + bBonus;
        }
        if (attacker.traits.includes('adapt')) {
          dmg *= 1 + Math.min(0.35, (this.time / 3) * 0.01);
        }
        if (attacker.traits.includes('demon') && target && target.tier <= 1) {
          // V16.9.5: +45% vs T1, +55% vs T0; jika pemakai T1/T0: +20% vs T1, +35% vs T0
          const isHigh = attacker.tier <= 1;
          dmg *= target.tier === 0 ? (isHigh ? 1.35 : 1.55) : (isHigh ? 1.20 : 1.45);
        }
      }

      const critChance = 0.08 + (attacker && attacker.traits.includes('crit') ? 0.18 : 0) + (o.elem === 'slash' ? 0.06 : 0);
      const isCrit = cleanHit && Math.random() < critChance;
      if (isCrit && attacker) {
        dmg *= attacker.traits.includes('crit') ? 1.85 : 1.5;
        attacker.stats.crits += 1;
      }

      if (target.traits.includes('armor')) dmg *= 0.82;
      if (target.traits.includes('adapt')) dmg *= 1 - Math.min(0.22, (this.time / 3) * 0.006);

      dmg *= 0.94 + Math.random() * 0.12;
      dmg = Math.max(1, safeNum(dmg, 1));
      // Mini Duel: sedikit lebih cepat agar pasangan latar berganti dinamis
      if (this.isMiniDuel) dmg *= 1.15;

      // Panduan 3: pengali lama -> bonus selisih level -> lantai titik lemah / batas hantaman
      let castKey = null;
      if (attacker) {
        const d = (attacker.mastery || 0) - (target.mastery || 0);
        if (d > 0 && o.isMelee) dmg *= Math.pow(BALANCE.meleeBonus, d * this.bonusScale);
        const ds = (attacker.sorcery || 1) - (target.sorcery || 1);
        if (ds > 0 && !o.isMelee && BALANCE.sorceryBonus) dmg *= Math.pow(BALANCE.sorceryBonus, ds * this.bonusScale);
        dmg *= this._trainedGuard(target, attacker);
        if (o.tier === 'sig' || o.tier === 'ult') castKey = attacker.side + (o.castId || attacker.castSeq);
        const g = this.gap;
        if (g && g.k > 0 && attacker === g.under && o.isMelee && cleanHit) {
          const weight = o.weight || (o.tier === 'heavy' ? 'heavy' : 'light');
          const fPct = BALANCE.floor[weight] || 0;
          if (fPct > 0) {
            const floor = (g.over.maxHp * fPct * g.s * g.k / Math.max(1, o.totalHits || 1))
              * clamp(1 - (target.comboTaken - 1) * 0.08, 0.45, 1) * od.dmg;
            dmg = Math.max(dmg, floor);
          }
        }
      }
      dmg = this._capDamage(target, dmg, castKey);

      const el = AH.Roster.getElement(o.elem);

      if (cleanHit) {
        if (o.tier === 'sig' || o.tier === 'ult' || o.tier === 'heavy') {
          target.charging = false;
          if (target.onWall) this._detachWall(target);
        }

        // V6.5: Batalkan cast jurus jika kena heavy hit, ult, atau shock/stun!
        const interruptible = o.tier === 'heavy' || o.tier === 'ult' || o.breakFlight > 0 || (el.status === 'shock' && o.tier === 'sig');
        if (interruptible && (target.castTimer > 0 || (target.castHoldTimer > 0 && target.castPattern))) {
          target.castTimer = 0;
          target.castMax = 0;
          target.castTier = null;
          target.castElem = null;
          target.castHoldTimer = 0;
          target.castPattern = null;
          if (this.sorcery) this.sorcery.cancelByOwner(target.side);
          if (this.fx) this.fx.spawnText(tc.x, tc.y - 68, 'INTERRUPT!', '#fb923c', { size: 12, life: 0.55 });
        }

        const kbMul = target.attributes.includes('cape') ? 0.68 : 1.0;
        const kx = (o.kbX || 0) * kbMul;
        const ky = (o.kbY || 0) * kbMul;
        if (kx || ky) {
          target.vx = target.vx * 0.25 + kx;
          target.vy = target.vy * 0.25 + ky;
          if (ky < -60) target.grounded = false;
        }

        // V12.3: Pukulan berat berpeluang melepas senjata lawan
        if (this.weapons && !target.dead && (o.tier === 'heavy' || o.weight === 'heavy') && (!o.totalHits || o.totalHits <= 1 || o.impact || o.triggersTumble)) {
          this.weapons.tryDrop(this, target, attacker, 'heavy');
        }
        if (o.breakFlight > 0) {
          target.flying = false;
          target.flightLockTimer = Math.max(target.flightLockTimer, o.breakFlight);
        }

        const kbMag = Math.hypot(kx, ky);
        const shouldTumble = Boolean(o.triggersTumble) || o.tier === 'ult' || kbMag > 740;
        if (shouldTumble) {
          target.tumble = true;
          target.bounceCount = 0;
          target.hitstunTimer = Math.max(target.hitstunTimer, o.hitstun || 0.42);
          target.attack = null;
          target.diving = false;
          target.webTarget = null;
          target.flying = false;
          // Rotasi tumble realistis: miring ke belakang lalu melambat alami (bukan gasing)
          const dirSign = kx !== 0 ? Math.sign(kx) : -target.facing;
          target.tumbleAngle = dirSign * 1.15;
          target.tumbleAngVel = dirSign * clamp(Math.abs(kx) / 280, 1.4, 3.8);
          if (kbMag > 780 && this.fx) {
            this.fx.triggerSpeedLines({ mode: 'dir', angle: Math.atan2(ky, kx), alpha: 0.62, hold: 0.24, color: '#ffffff' });
          }
        } else if (o.tier === 'heavy' || o.tier === 'sig' || kbMag > 320 || (o.hitstun || 0) >= 0.16) {
          target.hitstunTimer = Math.max(target.hitstunTimer, o.hitstun || 0.22);
          target.attack = null;
        }
      }

      // Element status effects (mendukung override o.status untuk bleed/EMP fisik)
      const effStatus = o.status !== undefined ? o.status : el.status;
      if (cleanHit && attacker && effStatus !== 'none') {
        if (effStatus === 'burn') {
          target.dotKey = castKey;
          target.burnTimer = Math.max(target.burnTimer, o.tier === 'ult' ? 3.2 : 1.8);
          target.burnDps = Math.max(target.burnDps, attacker.atk * 0.25 * od.dmg);
        } else if (effStatus === 'slow') {
          target.slowTimer = Math.max(target.slowTimer, o.tier === 'ult' ? 2.6 : 1.3);
        } else if (effStatus === 'shock' && (o.tier === 'sig' || o.tier === 'ult')) {
          target.stunTimer = Math.max(target.stunTimer, o.tier === 'ult' ? 0.65 : 0.28);
          target.shockTimer = 0.7;
          target.flying = false;
          target.flightLockTimer = Math.max(target.flightLockTimer, 0.9);
        } else if (effStatus === 'bleed') {
          target.dotKey = castKey;
          const dur = o.tier === 'ult' ? 3.6 : (o.tier === 'sig' ? 2.4 : 1.2);
          if (target.bleedTimer <= 0 && o.tier !== 'basic' && this.fx) {
            this.fx.spawnText(tc.x, tc.y - 58, 'BLEED!', '#ff8bc4', { size: 11, life: 0.55 });
          }
          target.bleedTimer = Math.max(target.bleedTimer, dur);
          target.bleedDps = Math.max(target.bleedDps, attacker.atk * 0.22 * od.dmg);
        } else if (effStatus === 'blind' && (o.tier === 'sig' || o.tier === 'ult')) {
          const dur = o.tier === 'ult' ? 2.2 : 1.35;
          if (target.blindTimer <= 0 && this.fx) {
            this.fx.spawnText(tc.x, tc.y - 58, 'BLIND!', '#ffe58f', { size: 11, life: 0.6 });
          }
          target.blindTimer = Math.max(target.blindTimer, dur);
        }
      }

      if (attacker) {
        if (attacker.traits.includes('drain')) {
          const stolen = Math.min(target.en, o.tier === 'basic' ? 3.5 : 8);
          target.en -= stolen;
          attacker.en = Math.min(attacker.maxEn, attacker.en + stolen);
        }
        // V6.5: Lifesteal disesuaikan ke 12% agar selaras dengan HP tebal
        if (attacker.traits.includes('lifesteal') && !attacker.dead) {
          const heal = dmg * 0.12 * od.ls;
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          attacker.stats.lifesteal += heal;
        }
        attacker.stats.hits += 1;
      }

      target.en = Math.min(target.maxEn, target.en + (o.tier === 'ult' ? 11 : (o.tier === 'sig' ? 5.5 : 2.2)));

      const scale = o.tier === 'ult' ? 1.85 : (o.tier === 'heavy' ? 1.45 : (o.tier === 'sig' ? 1.25 : 0.88));
      // V7.2: suara benturan sesuai senjata dan elemen
      let mat = null;
      if (o.isMelee && attacker) {
        const w = attacker.weaponThrown ? 'none' : attacker.weapon;
        mat = w === 'claws' ? 'claw' : (BLADE_WEAPONS.includes(w) ? 'blade' : (w === 'hammer' || w === 'shield' ? 'blunt' : 'fist'));
      }
      this.playSfx(isCrit ? 'crit' : (o.tier === 'ult' || o.tier === 'heavy' ? 'heavy' : 'hit'), { mat, status: el.status, elem: o.elem, x: tc.x });
      if (this.brutalFx && scale >= 1.2) this.playSfx('splatter', { vol: 0.65 });

      if (this.fx) {
        this.fx.spawnElementHit(tc.x, tc.y, o.elem || 'energy', scale, o.angle);
        if (!this.isMiniDuel) {
          if (o.hitstop > 0) this.fx.addHitstop(o.hitstop + (isCrit ? 0.02 : 0));
          if (o.impact || (isCrit && o.tier !== 'basic')) this.fx.triggerImpactFrame(0.052, true);
          if (isCrit || o.tier === 'ult' || o.tier === 'heavy') {
            this.fx.addShake(o.tier === 'ult' ? 15 : 9, o.kbX || 0, o.kbY || 0);
          }
        }
        const txt = (isCrit ? 'CRIT ' : '') + AH.Roster.formatNum(dmg);
        const col = isCrit ? '#ffe58f' : (o.tier === 'ult' || o.tier === 'heavy' ? el.sec : '#ffffff');
        this.fx.spawnText(tc.x, tc.y - 38, txt, col, { size: isCrit || o.tier === 'ult' ? 17 : 12, life: 0.62 });
      }

      this._applyRawDamage(attacker, target, dmg, o.tier, o.elem);
      if (this.interactiveArena && (o.tier === 'ult' || o.tier === 'heavy')) this._damageArenaPropsInRadius(tc.x, tc.y, o.tier === 'ult' ? 140 : 88, o.tier === 'ult' ? 95 : 42, attacker);

      if (o.isMelee && cleanHit && target.traits.includes('thorns') && attacker && !attacker.dead && !this.finished) {
        this._applyRawDamage(target, attacker, dmg * 0.14, 'thorns', 'slash');
      }
      return true;
    }

    _applyRawDamage(attacker, target, dmg, source, elemId, customReason) {
      let amount = Math.max(0.5, safeNum(dmg, 0));
      // Damage efek (burn, bleed, thorns, benturan, chip block) juga mengikuti penyeimbang
      if (['burn', 'bleed', 'thorns', 'wall', 'slam', 'block'].includes(source)) {
        amount *= this._trainedGuard(target, attacker);
        if (source === 'burn' || source === 'bleed') amount = this._capDamage(target, amount, target.dotKey);
        else if (source === 'block') amount = this._capDamage(target, amount, null);
      }
      target.hp -= amount;
      target.hitFlash = 0.85;
      if (attacker && attacker !== target) attacker.stats.dmg += amount;

      if (target.hp <= 0) {
        if (target.traits.includes('totem') && target.totemChance > 0) {
          if (Math.random() * 100 < target.totemChance) {
            target.stats.totemUsed += 1;
            target.hp = Math.round(target.maxHp * 0.35);
            target.invulnTimer = 1.2;
            target.tumble = false;
            target.tumbleAngle = null;
            target.hitstunTimer = 0;
            target.stunTimer = 0;
            const prev = target.totemChance;
            target.totemChance = prev <= 12 ? 0 : Math.max(0, Math.round(prev * 0.6 - 4));
            const tc = bodyCenter(target);
            this.playSfx('totem');
            this.addLog(`${target.name} bangkit dengan Nafas Surga! (Totem: ${prev}% → ${target.totemChance}%)`);
            if (this.fx) {
              this.fx.spawnRing({ x: tc.x, y: tc.y, r0: 10, r1: 140, color: '#34d399', lw: 5, life: 0.48 });
              this.fx.spawnBurst(tc.x, tc.y, '#34d399', '#ffe58f', 26, { spdMax: 360, shape: 'star' });
              this.fx.spawnText(tc.x, tc.y - 60, 'NAFAS SURGA!', '#6ee7b7', { size: 19, life: 1.15 });
            }
            if (attacker && attacker !== target) {
              attacker.vx += (attacker.x >= target.x ? 1 : -1) * 520;
              attacker.vy -= 260;
            }
            return;
          }
          target.totemChance = 0;
        }

        target.hp = 0;
        target.dead = true;
        if (this.weapons) this.weapons.onFighterKO(this, target);
        target.flying = false;
        target.onWall = false;
        target.webTarget = null;
        target.attack = null;
        target.special = null;
        target.downT = 0;
        target.canGroundFinish = false;
        target.tumble = true;
        target.bounceCount = 0;
        if (attacker) {
          const dir = target.x >= attacker.x ? 1 : -1;
          target.vx = dir * 640;
          target.vy = -440;
          target.tumbleAngle = dir * 1.15;
          target.tumbleAngVel = dir * 3.0;
        }

        const reason = customReason || (source === 'burn'
          ? 'Tumbang oleh efek terbakar'
          : (source === 'bleed'
            ? 'Tumbang oleh pendarahan (Bleed)'
            : (source === 'ult'
              ? `KO telak oleh Ultimate ${AH.Roster.getElement(elemId).name}`
              : (source === 'heavy'
                ? 'KO telak oleh hantaman berat'
                : (source === 'throw'
                  ? 'KO telak oleh bantingan'
                  : (source === 'block'
                    ? 'Tumbang menembus pertahanan'
                    : (source === 'thorns'
                      ? 'Tumbang oleh pantulan damage (Thorns)'
                      : 'KO melalui adu jurus')))))));
        this._declareWinner(attacker, target, reason);
      }
    }

    _declareWinner(winner, loser, reason) {
      if (this.finished) return;
      this.finished = true;
      this.beamStruggle = null;
      this.playSfx('ko');

      if (this.isMiniDuel) {
        if (this.fx && loser) {
          const lc = bodyCenter(loser);
          this.fx.spawnKO(lc.x, lc.y, winner ? winner.aura : '#f5b841');
          this.fx.spawnText(lc.x, lc.y - 90, `${(winner ? winner.name : 'DRAW').toUpperCase()} WINS!`, '#ffe58f', { size: 28, life: 1.5 });
        }
        this.miniRestartTimer = 1.65;
        return;
      }

      // V16.7: Akumulasi statistik lintas ronde & hitung kemenangan ronde
      const addStats = (dst, src) => {
        if (!dst || !src) return;
        for (const k of Object.keys(dst)) {
          dst[k] = (dst[k] || 0) + (Number(src[k]) || 0);
        }
      };
      addStats(this.accStats.p1, this.p1 && this.p1.stats);
      addStats(this.accStats.p2, this.p2 && this.p2.stats);
      this.totalTime += this.time;
      this.maxOverdrive = Math.max(this.maxOverdrive, this.overdrive);

      const wSide = (winner && winner.side === 'p2') ? 'p2' : 'p1';
      this.roundWins[wSide] = (this.roundWins[wSide] || 0) + 1;
      const matchWon = this.roundWins[wSide] >= this.roundsToWin;

      if (this.fx && loser) {
        const lc = bodyCenter(loser);
        this.fx.spawnKO(lc.x, lc.y, winner ? winner.aura : '#f5b841');
        const popTxt = matchWon
          ? `${(winner ? winner.name : 'DRAW').toUpperCase()} WINS!`
          : `ROUND ${this.roundNum} — ${(winner ? winner.name : 'DRAW').toUpperCase()}!`;
        this.fx.spawnText(lc.x, lc.y - 90, popTxt, '#ffe58f', { size: matchWon ? 28 : 22, life: 1.5 });
      }
      if (this.cam && (winner || loser)) {
        this.cam.pulseZoom(matchWon ? 1.32 : 1.24, 1.15, bodyCenter(winner || loser));
      }

      if (!matchWon) {
        this.addLog(`Ronde ${this.roundNum}: ${winner.name} menang! (Skor ${this.roundWins.p1}–${this.roundWins.p2}) • ${reason}`);
        this._emitHud(true);
        if (!this.headless && this.onCountdown) {
          this.onCountdown({
            text: 'K.O.',
            sub: `${winner.name.toUpperCase()}  •  ${this.roundWins.p1} – ${this.roundWins.p2}`,
            cls: 'ko'
          });
        }
        this.roundBreakTimer = this.headless ? 0.001 : 1.65;
        return;
      }

      const scoreStr = this.roundsToWin > 1 ? ` [${this.roundWins.p1}–${this.roundWins.p2}]` : '';
      this.addLog(`${winner.name} MENANG${scoreStr}! (${reason})`);
      this._emitHud(true);

      this.finishPayload = {
        winner: winner.sourceChar,
        loser: loser.sourceChar,
        winnerSide: winner.side,
        winnerFighter: winner,
        loserFighter: loser,
        p1: this.p1.sourceChar,
        p2: this.p2.sourceChar,
        duration: this.totalTime,
        overdrive: this.maxOverdrive,
        roundWins: Object.assign({}, this.roundWins),
        roundsToWin: this.roundsToWin,
        roundNum: this.roundNum,
        reason,
        stats: {
          p1: Object.assign({}, this.accStats.p1, {
            hpLeft: Math.round(this.p1.hp),
            maxHp: Math.round(this.p1.maxHp),
            totemLeft: this.p1.totemChance,
            hasTotem: this.p1.traits.includes('totem')
          }),
          p2: Object.assign({}, this.accStats.p2, {
            hpLeft: Math.round(this.p2.hp),
            maxHp: Math.round(this.p2.maxHp),
            totemLeft: this.p2.totemChance,
            hasTotem: this.p2.traits.includes('totem')
          })
        },
        log: this.log.slice()
      };
      this.finishDelay = this.headless ? 0 : 1.25;
    }

    // ==================== POSE & SKELETON UPDATE (V6.5) ====================
    _updatePose(f, opp, dt) {
      if (!AH.Poses || !f || !f.pose) return;
      let target = 'idle';
      let blendSpeed = 18;
      let phaseRate = 1;
      let snap = false;

      if (f.dead) {
        target = f.grounded ? 'ko' : 'tumble';
        blendSpeed = 12;
      } else if (f.preFightPose) {
        target = f.preFightPose;
        blendSpeed = f.preFightBlend || 13;
      } else if (this.finished && opp && opp.dead) {
        target = f.flying ? 'hover' : 'victory';
        blendSpeed = 10;
      } else if (f.wallSplatTimer > 0) {
        target = 'wall_splat';
        snap = true;
      } else if (f.techFlipTimer > 0) {
        target = 'tech_flip';
        blendSpeed = 24;
      } else if (f.knockdownTimer > 0) {
        target = f.knockdownTimer > 0.14 ? 'ko' : 'kneel';
        blendSpeed = 16;
      } else if (f.tumble) {
        target = 'tumble';
        blendSpeed = 22;
      } else if (f.hitstunTimer > 0 || f.stunTimer > 0) {
        target = f.hitstunTimer > 0.2 ? 'hit_heavy' : 'hit';
        blendSpeed = 24;
      } else if (this.beamStruggle) {
        target = castPoseFor(f, 'ult');
        blendSpeed = 20;
      } else if (f.castHoldTimer > 0) {
        // Tahan pose menembak selama beam / sihir aktif
        target = (f.castPattern && AH.Sorcery) ? AH.Sorcery.getPatternPose(f.castPattern) : castPoseFor(f, f.lastCastTier || 'sig');
        blendSpeed = 24;
      } else if (f.castTimer > 0) {
        const activePose = (f.castPattern && AH.Sorcery) ? AH.Sorcery.getPatternPose(f.castPattern) : castPoseFor(f, f.castTier);
        target = f.castTimer > f.castMax * 0.48 ? 'cast_windup' : activePose;
        blendSpeed = 20;
      } else if (f.attack && f.attack.clipId) {
        const hasWeap = f.weapon && f.weapon !== 'none' && f.weapon !== 'web' && !f.weaponThrown;
        target = f.flying ? 'hover' : ((AH.Poses && AH.Poses.getIdlePose) ? AH.Poses.getIdlePose(f) : (hasWeap ? 'idle_weapon' : (isHeavyHero(f) ? 'idle_heavy' : 'idle')));
        blendSpeed = 12;
      } else if (f.attack) {
        const k = f.attack.kind;
        const ph = f.attack.phase;
        if (k === 'ranged') {
          target = castPoseFor(f, 'basic');
        } else if (k === 'heavy') {
          target = ph === 'windup' ? 'heavy_windup' : (ph === 'recovery' ? 'heavy_recover' : 'heavy_slam');
        } else if (k === 'uppercut') {
          target = ph === 'windup' ? 'uppercut_windup' : 'uppercut';
        } else if (k === 'slash') {
          target = ph === 'windup' ? 'slash_windup' : (ph === 'recovery' ? 'slash_recover' : 'slash');
        } else if (k === 'throw') {
          target = ph === 'windup' ? 'throw_windup' : 'throw';
        } else if (k === 'kick') {
          target = ph === 'windup' ? 'kick_windup' : 'kick';
        } else if (k === 'cross') {
          target = ph === 'windup' ? 'cross_windup' : 'cross';
        } else {
          target = ph === 'windup' ? 'jab_windup' : 'jab';
        }
        blendSpeed = ph === 'active' ? 28 : 20;
        // V7.1.1: pertahankan heavy_recover; kembalikan serangan lain ke stance yang sesuai
        if (ph === 'recovery' && k !== 'heavy' && k !== 'slash' && k !== 'throw' && k !== 'ranged') {
          const hasWeap = f.weapon && f.weapon !== 'none' && f.weapon !== 'web' && !f.weaponThrown;
          target = f.flying ? 'hover' : ((AH.Poses && AH.Poses.getIdlePose) ? AH.Poses.getIdlePose(f) : (hasWeap ? 'idle_weapon' : (isHeavyHero(f) ? 'idle_heavy' : 'idle')));
        }
      } else if (f.recoverTimer > 0 && f.lastCastTier) {
        target = 'cast_recoil';
        blendSpeed = 18;
      } else if (f.diving) {
        target = 'dive_slam';
        blendSpeed = 24;
      } else if (f.webTarget) {
        target = 'web_zip';
        blendSpeed = 24;
      } else if (f.guarding) {
        target = 'guard';
        blendSpeed = 22;
      } else if (f.charging) {
        target = 'charge';
        blendSpeed = 16;
      } else if (f.onWall) {
        target = Math.abs(f.vy) > 35 ? 'wall_climb' : 'wall_cling';
        blendSpeed = 20;
      } else if (f.dashing) {
        target = (f.flying || !f.grounded) ? 'fly_dash' : 'run';
        blendSpeed = 26;
      } else if (f.flying) {
        const spd = Math.hypot(f.vx, f.vy);
        target = spd > 380 ? 'fly_dash' : 'hover';
        blendSpeed = 13;
      } else if (!f.grounded) {
        target = f.vy < -820 ? 'super_jump' : (f.vy < -60 ? 'jump' : 'fall');
        blendSpeed = 16;
      } else {
        const absVx = Math.abs(f.vx);
        if (f.isBraking) {
          target = 'brake';
          blendSpeed = 22;
        } else if (absVx > 190) {
          target = 'run';
          phaseRate = clamp(absVx / 320, 0.72, 1.85);
          blendSpeed = 19;
        } else if (absVx > 28) {
          target = 'walk';
          phaseRate = clamp(absVx / 135, 0.65, 1.45);
          blendSpeed = 15;
        } else {
          const hasWeap = f.weapon && f.weapon !== 'none' && f.weapon !== 'web' && !f.weaponThrown;
          target = (AH.Poses && AH.Poses.getIdlePose) ? AH.Poses.getIdlePose(f) : (hasWeap ? 'idle_weapon' : (isHeavyHero(f) ? 'idle_heavy' : 'idle'));
          blendSpeed = 14;
        }
      }

      AH.Poses.stepPose(f.pose, target, dt, { blendSpeed, phaseRate, snap });
      f.poseName = f.pose.name;
      f.posePhase = f.pose.phase;
      f.skel = AH.Poses.computeSkeleton(f, dt);
    }

    // ==================== SKIP & HUD ====================
    skipToEnd() {
      if (this.isCountdown()) {
        this.roundIntroTimer = 0;
        this.countdownTimer = 0;
        this.countdownStage = 0;
        this.fightBannerTimer = 0;
        if (this.postFightTimer > 0) this._endPreFightShow();
        this.postFightTimer = 0;
        if (this.onCountdown) this.onCountdown(null);
      }
      if (!this.p1 || !this.p2 || (this.finished && !(this.roundBreakTimer > 0))) {
        if (this.finishPayload) {
          this.finishDelay = 0;
          const p = this.finishPayload;
          this.finishPayload = null;
          this.stop();
          if (this.onFinish) this.onFinish(p);
        }
        return;
      }
      const prevHeadless = this.headless;
      const prevMode = this.mode;
      this.headless = true;
      this.mode = 'calc';
      if (this.roundBreakTimer > 0) this.roundBreakTimer = 0.001;
      const maxSteps = Math.max(18000, (this.roundsToWin * 2 - 1) * 18000);
      let guard = 0;
      while ((!this.finished || this.roundBreakTimer > 0) && guard < maxSteps) {
        this.step(1 / 30);
        guard++;
      }
      this.headless = prevHeadless;
      this.mode = prevMode;
      this._emitHud(true);
      if (this.finishPayload) {
        const p = this.finishPayload;
        this.finishPayload = null;
        this.stop();
        if (this.onFinish) this.onFinish(p);
      }
    }

    _emitHud(force) {
      if (!this.onHud || !this.p1 || !this.p2) return;
      const pack = (f) => {
        const statuses = [];
        if (f.burnTimer > 0.05) statuses.push({ id: 'burn', label: 'BAKAR', sec: Math.ceil(f.burnTimer) });
        if (f.slowTimer > 0.05) statuses.push({ id: 'slow', label: 'LAMBAT', sec: Math.ceil(f.slowTimer) });
        if (f.bleedTimer > 0.05) statuses.push({ id: 'bleed', label: 'DARAH', sec: Math.ceil(f.bleedTimer) });
        if (f.blindTimer > 0.05) statuses.push({ id: 'blind', label: 'BUTA', sec: Math.ceil(f.blindTimer) });
        if (f.stunTimer > 0.05) statuses.push({ id: 'stun', label: 'STUN', sec: 0 });
        return {
          hp: Math.round(f.hp),
          maxHp: f.maxHp,
          en: Math.round(f.en),
          maxEn: f.maxEn,
          cd: Object.assign({}, f.cd),
          totem: f.totemChance,
          hasTotem: f.traits.includes('totem'),
          flying: f.flying,
          onWall: f.onWall,
          weaponThrown: f.weaponThrown,
          comboCount: f.comboCount,
          statuses
        };
      };
      this.onHud({
        time: this.time,
        timeText: formatTime(this.time),
        overdrive: this.overdrive,
        simSpeed: this.simSpeed,
        paused: this.paused,
        roundNum: this.roundNum,
        roundsToWin: this.roundsToWin,
        roundWins: { p1: this.roundWins.p1, p2: this.roundWins.p2 },
        p1: pack(this.p1),
        p2: pack(this.p2),
        force: Boolean(force)
      });
    }

    // ==================== V15.6.1: ARENA INTERAKTIF (BATU, PESAWAT, MICRO-PROPS) ====================
    _initArenaProps() {
      const ap = this.arenaProps;
      ap.platforms = [];
      ap.vehicles = [];
      ap.microProps = [];
      ap.waters = [];
      ap.nextVehicleT = 10 + Math.random() * 6;
      if (!this.interactiveArena) return;

      const W = this.worldW;
      const fy = this.floorY;
      // 3 platform batu one-way (hancur permanen sampai akhir duel)
      ap.platforms.push(
        { x: W * 0.25, y: fy - 142, w: 225, h: 28, hp: 260, maxHp: 260, alive: true, shakeT: 0 },
        { x: W * 0.50, y: fy - 228, w: 205, h: 28, hp: 300, maxHp: 300, alive: true, shakeT: 0 },
        { x: W * 0.75, y: fy - 142, w: 225, h: 28, hp: 260, maxHp: 260, alive: true, shakeT: 0 }
      );

      // 6 micro-props lantai sesuai tema (aman dari titik spawn P1/P2)
      const tid = this.themeId || 'galaxy';
      const xs = [260, 430, 680, 1520, 1770, 1940];
      const carCols = ['#dc2626', '#2563eb', '#eab308', '#f8fafc'];
      xs.forEach((mx, i) => {
        let kind = 'pillar';
        if (tid === 'city') kind = (i % 3 === 0) ? 'car' : ((i % 3 === 1) ? 'lamp' : 'hydrant');
        else if (tid === 'galaxy' || tid === 'crimson') kind = 'crystal';
        ap.microProps.push({
          x: mx, y: fy, kind,
          tint: carCols[i % carCols.length],
          alive: true, debrisT: 0, dvx: 0, dvy: 0, drot: 0, dvrot: 0
        });
      });
    }

    _damagePlatform(pl, dmg, hitX, hitY) {
      if (!pl || !pl.alive) return;
      const prevRatio = pl.hp / pl.maxHp;
      pl.hp = Math.max(0, pl.hp - Math.max(1, dmg));
      pl.shakeT = 0.18;
      const newRatio = pl.hp / pl.maxHp;
      const hx = Number.isFinite(hitX) ? hitX : pl.x;
      const hy = Number.isFinite(hitY) ? hitY : pl.y + 8;

      if (this.fx && (pl.hp <= 0 || dmg >= 10 || Math.random() < 0.20)) {
        this.fx.spawnDebris(hx, hy, pl.hp <= 0 ? 14 : 3, { spdMin: 120, spdMax: pl.hp <= 0 ? 460 : 240, sizeMin: 4, sizeMax: pl.hp <= 0 ? 12 : 7 });
        this.fx.spawnDustPuff({ x: hx, y: hy, vx: (Math.random() - 0.5) * 60, vy: -30, r0: 8, r1: pl.hp <= 0 ? 42 : 22, life: 0.35 });
      }
      if (pl.hp <= 0) {
        pl.alive = false;
        this.playSfx('rock_break', { x: pl.x, vol: 0.92 });
        if (this.fx) {
          this.fx.spawnRing({ x: pl.x, y: pl.y + 10, r0: 12, r1: pl.w * 0.65, color: '#e2e8f0', lw: 3, life: 0.30 });
          this.fx.addShake(7);
          this.fx.addImpulse(pl.x, pl.y, 180, 180);
        }
        [this.p1, this.p2].forEach((fg) => {
          if (fg && fg.grounded && Math.abs(fg.y - pl.y) <= 10 && Math.abs(fg.x - pl.x) <= pl.w * 0.5 + 16) {
            fg.grounded = false;
          }
        });
      } else if ((prevRatio > 0.66 && newRatio <= 0.66) || (prevRatio > 0.33 && newRatio <= 0.33)) {
        this.playSfx('rock_crack', { x: hx, vol: 0.78 });
      }
    }

    _breakMicroProp(m, dirX, force) {
      if (!m || !m.alive) return;
      m.alive = false;
      m.debrisT = 0.85;
      const d = dirX >= 0 ? 1 : -1;
      const f = Math.min(900, Math.max(120, Math.abs(force || 320)));
      m.dvx = d * (190 + f * 0.38);
      m.dvy = -250 - Math.random() * 140;
      m.dvrot = d * (7 + Math.random() * 7);
      const sfxName = m.kind === 'hydrant' ? 'hydrant' : (m.kind === 'car' ? 'clash' : 'rock_break');
      this.playSfx(sfxName, { x: m.x, vol: 0.62, pitch: m.kind === 'car' ? 0.78 : 1.1 });
      if (this.fx) {
        this.fx.spawnDebris(m.x, m.y - 12, m.kind === 'car' ? 8 : 5, { spdMin: 120, spdMax: 340, sizeMin: 3, sizeMax: 8 });
        this.fx.spawnDustPuff({ x: m.x, y: m.y - 8, vx: d * 40, vy: -25, r0: 6, r1: 24, life: 0.32 });
      }
      if (m.kind === 'hydrant') {
        this.arenaProps.waters.push({ x: m.x, y: this.floorY, life: 4.5, maxLife: 4.5, emitT: 0 });
      }
    }

    _hitVehicle(v, attacker, dmg, hitX, hitY) {
      if (!v || v.state !== 'flying') return;
      v.hp -= Math.max(8, dmg || 20);
      if (this.fx) {
        this.fx.spawnBurst(hitX || v.x, hitY || v.y, '#f97316', '#ffffff', 8, { spdMin: 80, spdMax: 260, shape: 'spark' });
      }
      if (v.hp <= 0) {
        v.state = 'crashing';
        v.attacker = attacker || null;
        v.vy = 110;
        v.vx *= 0.72;
        v.smokeT = 0;
        this.playSfx('jet_explode', { x: v.x, vol: 0.92 });
        if (this.fx) {
          this.fx.spawnRing({ x: v.x, y: v.y, r0: 16, r1: 165, color: '#f97316', lw: 5.5, life: 0.40 });
          this.fx.spawnBurst(v.x, v.y, '#ff4500', '#ffd166', 18, { spdMin: 80, spdMax: 360, shape: 'flame', sizeMin: 8, sizeMax: 18 });
          this.fx.spawnDebris(v.x, v.y, 14, { spdMin: 160, spdMax: 480, sizeMin: 5, sizeMax: 12 });
          this.fx.addShake(9);
        }
      }
    }

    _damageArenaPropsInRadius(cx, cy, radius, dmg, attacker) {
      const ap = this.arenaProps;
      for (const pl of ap.platforms) {
        if (pl.alive && Math.abs(cx - pl.x) <= pl.w * 0.5 + radius * 0.6 && Math.abs(cy - pl.y) <= radius) {
          this._damagePlatform(pl, dmg, cx, pl.y);
        }
      }
      for (const m of ap.microProps) {
        if (m.alive && Math.hypot(m.x - cx, (m.y - 16) - cy) <= radius) {
          this._breakMicroProp(m, m.x >= cx ? 1 : -1, 460);
        }
      }
      for (const v of ap.vehicles) {
        if (v.state === 'flying' && Math.hypot(v.x - cx, v.y - cy) <= radius + 82) {
          this._hitVehicle(v, attacker, dmg, cx, cy);
        }
      }
    }

    _checkProjArenaProps(p) {
      const ap = this.arenaProps;
      for (const v of ap.vehicles) {
        if (v.state === 'flying' && Math.abs(p.x - v.x) <= 98 + (p.r || 8) && Math.abs(p.y - v.y) <= 44 + (p.r || 8)) {
          this._hitVehicle(v, p.owner, p.tier === 'ult' ? 100 : 28, p.x, p.y);
          return true;
        }
      }
      for (const pl of ap.platforms) {
        if (pl.alive && Math.abs(p.x - pl.x) <= pl.w * 0.5 && p.y >= pl.y - 4 && p.y <= pl.y + pl.h + 4) {
          this._damagePlatform(pl, p.tier === 'ult' ? 95 : 18, p.x, p.y);
          if (this.fx) this.fx.spawnElementHit(p.x, p.y, p.elem || 'energy', 0.6, -Math.PI * 0.5);
          return true;
        }
      }
      for (const m of ap.microProps) {
        if (m.alive && Math.abs(p.x - m.x) <= 26 && p.y >= m.y - 54 && p.y <= m.y) {
          this._breakMicroProp(m, p.vx >= 0 ? 1 : -1, 380);
        }
      }
      return false;
    }

    _hitBeamArenaProps(attacker, x1, y1, x2, y2, width, tier) {
      const ap = this.arenaProps;
      const bw = (width || 24) * 0.6;
      for (const v of ap.vehicles) {
        if (v.state === 'flying' && pointToSegDist(v.x, v.y, x1, y1, x2, y2) <= 68 + bw) {
          this._hitVehicle(v, attacker, 100, v.x, v.y);
        }
      }
      for (const pl of ap.platforms) {
        if (pl.alive && pointToSegDist(pl.x, pl.y + 10, x1, y1, x2, y2) <= pl.w * 0.38 + bw) {
          this._damagePlatform(pl, tier === 'ult' ? 135 : 55, pl.x, pl.y);
        }
      }
      for (const m of ap.microProps) {
        if (m.alive && pointToSegDist(m.x, m.y - 18, x1, y1, x2, y2) <= 28 + bw) {
          this._breakMicroProp(m, x2 >= x1 ? 1 : -1, 680);
        }
      }
    }

    _updateArenaProps(dt) {
      const ap = this.arenaProps;
      const fy = this.floorY;
      const W = this.worldW;

      for (const pl of ap.platforms) {
        if (pl.shakeT > 0) pl.shakeT = Math.max(0, pl.shakeT - dt);
      }

      for (const m of ap.microProps) {
        if (!m.alive && m.debrisT > 0) {
          m.debrisT = Math.max(0, m.debrisT - dt);
          m.dvy += 980 * dt;
          m.x += m.dvx * dt;
          m.y += m.dvy * dt;
          m.drot += m.dvrot * dt;
        }
      }

      // Hydrant water sprays
      for (let i = ap.waters.length - 1; i >= 0; i--) {
        const wt = ap.waters[i];
        wt.life -= dt;
        wt.emitT -= dt;
        if (wt.emitT <= 0 && this.fx) {
          wt.emitT = 0.045;
          this.fx.spawnBurst(wt.x, wt.y - 6, '#38bdf8', '#ffffff', 3, {
            angle: -Math.PI * 0.5, spread: 0.42, spdMin: 260, spdMax: 420, ay: 680,
            sizeMin: 2.5, sizeMax: 5.5, lifeMax: 0.65, shape: 'drop'
          });
        }
        if (wt.life <= 0) ap.waters.splice(i, 1);
      }

      // Fighter interactions with micro-props & flying vehicles
      [this.p1, this.p2].forEach((fg) => {
        if (!fg || fg.dead) return;
        const fast = fg.dashing || fg.tumble || Math.abs(fg.vx) > 290 || Boolean(fg.attack);
        if (fast && fg.y >= fy - 42) {
          for (const m of ap.microProps) {
            if (m.alive && Math.abs(fg.x - m.x) <= 38) {
              this._breakMicroProp(m, fg.vx >= 0 ? 1 : -1, Math.abs(fg.vx) || 350);
            }
          }
        }
        if ((fg.flying || fg.dashing || fg.attack) && fg.y < fy - 240) {
          const fc = bodyCenter(fg);
          for (const v of ap.vehicles) {
            if (v.state === 'flying' && Math.hypot(fc.x - v.x, fc.y - v.y) <= 92) {
              this._hitVehicle(v, fg, 60, fc.x, fc.y);
            }
          }
        }
      });

      // Active sorcery zones damaging props
      if (this.sorcery && this.sorcery.zones) {
        for (const z of this.sorcery.zones) {
          if (z.phase !== 'active') continue;
          const zr = z.r || 68;
          if (z.kind === 'G1' || z.kind === 'G2' || z.kind === 'L1' || z.kind === 'L2') {
            for (const pl of ap.platforms) {
              if (pl.alive && Math.abs(z.x - pl.x) <= pl.w * 0.5 + zr * 0.5) {
                this._damagePlatform(pl, 95 * dt, z.x, pl.y);
              }
            }
            for (const m of ap.microProps) {
              if (m.alive && Math.abs(z.x - m.x) <= zr) {
                this._breakMicroProp(m, m.x >= z.x ? 1 : -1, 520);
              }
            }
          }
        }
      }

      // Spawn overhead plane / vehicle periodically
      ap.nextVehicleT -= dt;
      if (ap.nextVehicleT <= 0 && ap.vehicles.length < 1) {
        ap.nextVehicleT = 15 + Math.random() * 8;
        const dir = Math.random() < 0.5 ? 1 : -1;
        ap.vehicles.push({
          x: dir === 1 ? -240 : W + 240,
          y: 205 + Math.random() * 195,
          vx: dir * (285 + Math.random() * 95),
          vy: 0,
          dir,
          hp: 48,
          state: 'flying',
          attacker: null,
          smokeT: 0
        });
        this.playSfx('jet_flyby', { dir, dur: 2.3, vol: 0.55 });
      }

      // Update flying & crashing vehicles
      for (let i = ap.vehicles.length - 1; i >= 0; i--) {
        const v = ap.vehicles[i];
        if (v.state === 'flying') {
          v.x += v.vx * dt;
          v.y += Math.sin(this.time * 2.4 + i) * 18 * dt;
          if (v.x < -380 || v.x > W + 380) {
            ap.vehicles.splice(i, 1);
          }
        } else {
          v.vy += 680 * dt;
          v.x += v.vx * dt;
          v.y += v.vy * dt;
          v.smokeT -= dt;
          if (v.smokeT <= 0 && this.fx) {
            v.smokeT = 0.035;
            this.fx.spawnDustPuff({ x: v.x, y: v.y, vx: -v.vx * 0.2, vy: -45, r0: 14, r1: 46, color: '#272030', life: 0.52, alpha: 0.76 });
            this.fx.spawnParticle({ x: v.x, y: v.y, vx: (Math.random() - 0.5) * 80, vy: -70, size: 11, sizeEnd: 0, color: '#f97316', sec: '#fde047', life: 0.26, shape: 'flame' });
          }
          // Tabrak platform saat jatuh -> hancurkan platform!
          for (const pl of ap.platforms) {
            if (pl.alive && Math.abs(v.x - pl.x) <= pl.w * 0.5 + 56 && Math.abs(v.y - pl.y) <= 44) {
              this._damagePlatform(pl, 350, v.x, pl.y);
            }
          }
          // Menghantam lantai -> ledakan besar + damage area saja (tanpa bonus EN!)
          if (v.y >= fy - 22) {
            this.playSfx('jet_explode', { x: v.x, vol: 1.05, pitch: 0.85 });
            if (this.fx) {
              this.fx.spawnCrater(v.x, fy, 118, { glowColor: '#f97316' });
              this.fx.spawnLandingDust(v.x, fy, 2.2);
              this.fx.spawnDebris(v.x, fy, 22, { spdMin: 200, spdMax: 640, sizeMin: 6, sizeMax: 15 });
              this.fx.spawnRing({ x: v.x, y: fy - 10, r0: 18, r1: 255, color: '#f97316', lw: 7, life: 0.48 });
              this.fx.spawnBurst(v.x, fy - 14, '#ff4500', '#ffd166', 24, { spdMin: 90, spdMax: 420, shape: 'flame', sizeMin: 9, sizeMax: 20 });
              this.fx.addShake(18, 0, 320);
              this.fx.addFlash('#f97316', 0.24, false);
              this.fx.addImpulse(v.x, fy, 420, 380);
            }
            const blastR = 235;
            [this.p1, this.p2].forEach((tg) => {
              if (!tg || tg.dead || this.finished) return;
              const tc = bodyCenter(tg);
              const dist = Math.hypot(tc.x - v.x, tc.y - fy);
              if (dist <= blastR) {
                const fall = 1 - dist / (blastR + 40);
                const dmg = tg.maxHp * 0.06 * fall;
                const credit = (v.attacker && v.attacker !== tg) ? v.attacker : (tg === this.p1 ? this.p2 : this.p1);
                this._applyRawDamage(credit, tg, dmg, 'slam', 'fire', 'Ledakan pesawat arena');
                tg.vx += (tc.x >= v.x ? 1 : -1) * 320 * fall;
                tg.vy = Math.min(tg.vy, -240 * fall);
                tg.grounded = false;
                if (this.fx) {
                  this.fx.spawnText(tc.x, tc.y - 44, AH.Roster.formatNum(dmg), '#fdba74', { size: 15, life: 0.65 });
                }
              }
            });
            ap.vehicles.splice(i, 1);
          }
        }
      }
    }

    // ==================== RENDER (WORLD + CAMERA + IMPACT FRAME) ====================
    render() {
      if (this.headless || !this.ctx) return;
      const ctx = this.ctx;
      const vw = this.vw;
      const vh = this.vh;
      const impactMode = this.fx ? this.fx.getImpactMode() : null;

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const theme = this.bg
        ? this.bg.drawSky(ctx, vw, vh, this.cam, this.isMiniDuel ? 0 : this.overdrive, impactMode)
        : { isLight: false };
      const isLight = Boolean(theme && theme.isLight);

      const sx = (this.fx && !this.isMiniDuel) ? this.fx.shakeX : 0;
      const sy = (this.fx && !this.isMiniDuel) ? this.fx.shakeY : 0;
      if (this.cam) {
        this.cam.applyTransform(ctx, this.dpr, vw, vh, sx, sy);
      } else {
        ctx.translate(sx, sy);
      }

      if (this.bg) this.bg.drawWorld(ctx, this.cam, impactMode);

      if (this.fx && !impactMode) {
        this.fx.drawUnderlay(ctx, isLight, theme);
      }
      if (this.sorcery && !impactMode) {
        this.sorcery.drawUnderlay(ctx, isLight, this.floorY);
      }
      if (this.interactiveArena && AH.Render && AH.Render.drawArenaProps) {
        AH.Render.drawArenaProps(ctx, this.arenaProps, theme, this.time, isLight, impactMode);
      }
      if (this.weapons && !impactMode) {
        this.weapons.drawGround(ctx, isLight, this.floorY);
      }

      if (!impactMode) {
        for (let i = 0; i < this.projectiles.length; i++) {
          AH.Render.drawProjectile(ctx, this.projectiles[i], this.time, isLight);
        }
      }

      const fOpts = {
        showSideRing: !this.isMiniDuel && !impactMode,
        isLight,
        impactMode,
        floorY: this.floorY,
        lod: this.isMiniDuel ? 0 : (this.cam && this.cam.zoom < 0.46 ? 0 : 1)
      };
      const fOptsFor = (fg) => (fg && fg.grounded && fg.y < this.floorY - 6) ? Object.assign({}, fOpts, { floorY: fg.y }) : fOpts;
      if (this.p1) AH.Render.drawFighter(ctx, this.p1, this.time, fOptsFor(this.p1));
      if (this.p2) AH.Render.drawFighter(ctx, this.p2, this.time, fOptsFor(this.p2));

      if (this.beamStruggle) {
        AH.Render.drawBeamStruggle(ctx, this.beamStruggle, this.time, isLight);
      }

      if (this.sorcery && !impactMode) {
        this.sorcery.drawOverlay(ctx, isLight, this.floorY, this.p1, this.p2);
      }
      if (this.fx) {
        this.fx.drawOverlay(ctx, isLight || impactMode === 'light', theme);
      }

      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.bg && this.bg.drawForeground && !this.isMiniDuel) {
        this.bg.drawForeground(ctx, vw, vh, this.cam, impactMode);
      }
      if (this.fx) {
        this.fx.drawScreenFX(ctx, vw, vh);
      }

      ctx.restore();
    }
  }

  function simulateQuick(c1, c2, opts) {
    let result = null;
    const eng = new BattleEngine(null, {
      headless: true,
      width: 640,
      height: 480,
      onFinish: (r) => { result = r; }
    });
    eng.startMatch({
      p1: c1,
      p2: c2,
      mode: 'calc',
      equalized: Boolean(opts && opts.equalized),
      equalNoPassives: Boolean(opts && opts.equalNoPassives),
      roundsToWin: opts && opts.roundsToWin ? opts.roundsToWin : 2
    });
    eng.skipToEnd();
    return result;
  }

  // ===== TAHAP 4 & 5: AKROBATIK, BANTINGAN, KUNCIAN =====
  // [tingkat, durasi, laju, tinggi, putaran, pose, nama]
  const ACRO = {
    slide: [2, 0.45, 430, 0, -55, 'slide', 'Slide'],
    diving_roll: [2, 0.5, 330, 24, 360, 'tuck', 'Guling'],
    kip_up: [2, 0.44, 115, 68, 450, 'tuck', 'Flip Get-up'],
    kip_up_back: [2, 0.44, -155, 68, -270, 'tuck', 'Backflip Get-up'],
    technical_standup: [2, 0.38, -110, 0, 0, 'stand', 'Bangkit Teknik'],
    front_flip: [3, 0.55, 300, 80, 360, 'tuck', 'Salto Depan'],
    backflip: [3, 0.55, -300, 80, -360, 'tuck', 'Backflip'],
    cartwheel: [3, 0.6, 290, 18, 360, 'star', 'Cartwheel'],
    wall_run: [3, 0.5, 120, 110, -35, 'run', 'Wall Run'],
    wall_flip: [3, 0.65, 430, 120, -360, 'tuck', 'Wall Flip'],
    side_flip: [4, 0.5, 320, 85, 360, 'tuck', 'Side Flip'],
    aerial: [4, 0.55, 340, 60, 360, 'star', 'Aerial'],
    butterfly_twist: [4, 0.6, 290, 70, 360, 'fly', 'Butterfly Twist'],
    aerial_twist: [4, 0.55, 280, 90, 720, 'tuck', 'Aerial Twist'],
    front_handspring: [4, 0.5, 370, 40, 360, 'star', 'Handspring'],
    back_handspring: [4, 0.5, -370, 40, -360, 'star', 'Back Handspring'],
    somersault: [4, 0.5, 250, 95, 720, 'tuck', 'Somersault']
  };
  // V10.0: 3 Bantingan/Rebahan Inti dengan jarak baca yang jelas
  const GRAB = {
    body_slam: {
      lv: 0, dur: 1.02, impact: 0.76, mul: 1.65, name: 'Body Slam',
      pose: ['reach', 'crouch', 'lift', 'smash'],
      path: [[0, 48, 0, 0], [0.26, 42, 0, -10], [0.56, 18, 86, 110], [0.76, 62, 0, 90]]
    },
    suplex: {
      lv: 4, dur: 1.12, impact: 0.78, mul: 2.05, name: 'Suplex',
      pose: ['reach', 'crouch', 'lift', 'bridge'],
      path: [[0, 46, 0, 0], [0.30, 34, 24, -35], [0.56, 4, 92, -165], [0.78, -62, 0, -90]]
    },
    ground_pound: {
      lv: 3, dur: 0.78, impact: 0.54, mul: 1.20, down: true, name: 'Ground Pound',
      pose: ['crouch', 'lift', 'smash'],
      path: [[0, 44, 0, 90], [1, 44, 0, 90]]
    }
  };

  const SPECIAL = {
    _isFree(f) {
      return !f.dead && !f.special && !f.attack && !f.tumble && !f.dashing && !f.charging && !f.onWall && f.grounded
        && !(f.hitstunTimer > 0) && !(f.stunTimer > 0) && !(f.castTimer > 0) && !(f.castHoldTimer > 0) && !(f.downT > 0);
    },

    _label(f, text) {
      if (this.fx && !this.headless) this.fx.spawnText(f.x, f.y - 100 * f.scale, text, f.aura, { size: 12, life: 0.6 });
    },

    _startAcro(f, opp, id) {
      const m = ACRO[id];
      const isWallMove = id === 'wall_flip' || id === 'wall_run';
      const dir = isWallMove ? (f.x < this.worldW * 0.5 ? 1 : -1) : (opp.x >= f.x ? 1 : -1);
      f.facing = dir;
      const isKip = id === 'kip_up' || id === 'kip_up_back';
      const startRot = isKip ? -90 : 0;
      f.special = { type: 'acro', id, t: 0, dur: m[1], dir, pose: m[5], rot: startRot, startRot, spin: isKip || Math.abs(m[4]) >= 360 };
      f.attack = null;
      f.dashing = false;
      f.dashTimer = 0;
      f.wasDashing = false;
      f.charging = false;
      f.guarding = false;
      f.gaitW = 0;
      f.vx = 0;
      f.vy = 0;
      if (f.mastery >= 4) f.invulnTimer = Math.max(f.invulnTimer || 0, 0.15);
      this.playSfx('whoosh');
      this._label(f, m[6]);
    },

    _startGrab(a, b, id) {
      // Grandmaster bisa membalik bantingan berdiri
      if (!GRAB[id].down && b.mastery >= 4 && a.mastery < 4 && Math.random() < 0.3) {
        const t = a;
        a = b;
        b = t;
        id = 'suplex';
        this._label(a, 'Throw Reversal!');
      }
      const g = GRAB[id];
      const clearState = (x) => {
        x.attack = null;
        x.castTimer = 0;
        x.castMax = 0;
        x.castTier = null;
        x.castElem = null;
        x.castHoldTimer = 0;
        x.dashing = false;
        x.dashTimer = 0;
        x.wasDashing = false;
        x.diving = false;
        x.webTarget = null;
        x.charging = false;
        x.guarding = false;
        x.downT = 0;
        x.knockdownTimer = 0;
        x.tumble = false;
        x.tumbleAngle = null;
        x.canGroundFinish = false;
        x.gaitW = 0;
        x.vx = 0;
        x.vy = 0;
      };
      clearState(a);
      clearState(b);
      a.facing = b.x >= a.x ? 1 : -1;
      b.facing = -a.facing;
      if (g.down) {
        a.finisherCd = 5.0;
      } else {
        a.grabCd = 4.0;
      }
      a.special = {
        type: 'grab', id, t: 0, dur: g.dur, foe: b, hit: false,
        isFinisher: Boolean(g.down), pose: g.pose[0], poseNext: g.pose[1] || g.pose[0],
        poseT: 0, rot: 0, grabTarget: null, bStartX: b.x, bStartY: b.y
      };
      b.special = { type: 'held', t: 0, dur: g.dur, foe: a, pose: g.down ? 'down' : 'limp', rot: g.down ? -90 : 0 };
      this.playSfx('catch');
      this._label(a, g.name);
    },

    _endSpecial(f, downed, allowFinisher) {
      f.special = null;
      f.y = this.floorY;
      f.grounded = true;
      f.gaitW = 0;
      if (downed) {
        f.downT = f.mastery >= 2 ? 0.65 : 1.05;
        f.canGroundFinish = Boolean(allowFinisher);
      } else {
        f.canGroundFinish = false;
      }
    },

    _updateSpecial(f, opp, dt) {
      if (f.grabCd > 0) f.grabCd -= dt;
      if (f.finisherCd > 0) f.finisherCd -= dt;
      if (f.acroCd > 0) f.acroCd -= dt;
      if (f.grabImmune > 0) f.grabImmune -= dt;
      const sp = f.special;

      if (sp && sp.type === 'held') {
        if (!sp.foe.special || sp.foe.special.foe !== f) this._endSpecial(f, false);
        return !!f.special;
      }
      if (sp && (sp.type === 'tk_held' || sp.type === 'web_cocoon' || sp.type === 'web_swing')) {
        if (sp.ttl !== undefined) {
          sp.ttl -= dt;
          if (sp.ttl <= 0) {
            f.special = null;
            if (sp.type !== 'web_swing') f.ccImmuneTimer = Math.max(f.ccImmuneTimer || 0, 3.0);
            return false;
          }
        }
        return true;
      }

      if (sp && sp.type === 'acro') {
        const m = ACRO[sp.id];
        sp.t += dt;
        const u = clamp(sp.t / sp.dur, 0, 1);
        f.x = clamp(f.x + m[2] * sp.dir * dt, WALL_PAD, this.worldW - WALL_PAD);
        f.y = this.floorY - Math.sin(Math.PI * u) * m[3];
        f.grounded = false;
        if (sp.id === 'kip_up' || sp.id === 'kip_up_back') {
          // Dari berbaring (-90°) salto melenting penuh tepat mendarat tegak (360° / -360° ≡ 0°)
          const ease = 1 - Math.pow(1 - u, 2.2);
          sp.rot = (sp.startRot || -90) + m[4] * ease;
        } else {
          sp.rot = Math.abs(m[4]) >= 360 ? m[4] * u : m[4] * Math.sin(Math.PI * u);
        }
        if (u >= 1) {
          if (sp.id === 'kip_up' || sp.id === 'kip_up_back' || sp.id === 'technical_standup') {
            f.standupGrace = Math.max(f.standupGrace || 0, 0.45);
          }
          this._endSpecial(f, false);
          f.facing = opp.x >= f.x ? 1 : -1;
        }
        return true;
      }

      if (sp && sp.type === 'grab') {
        const g = GRAB[sp.id];
        const b = sp.foe;
        sp.t += dt;
        const u = clamp(sp.t / sp.dur, 0, 1);
        // Ancang-ancang bisa dipotong serangan
        if ((!sp.hit && u < 0.3 && f.hitstunTimer > 0) || b.dead || !b.special) {
          this._endSpecial(f, false);
          if (b.special) this._endSpecial(b, false);
          return false;
        }
        // V9.1: Interpolasi pose kontinu sepanjang timeline bantingan (bukan lompat 3 frame kaku)
        const posesArr = g.pose;
        const times = posesArr.length === 4
          ? [0, 0.24, g.impact - 0.14, g.impact]
          : [0, g.impact - 0.14, g.impact];
        if (u <= times[0]) {
          sp.pose = posesArr[0]; sp.poseNext = posesArr[1] || posesArr[0]; sp.poseT = 0;
        } else if (u >= times[times.length - 1]) {
          sp.pose = posesArr[posesArr.length - 1]; sp.poseNext = sp.pose; sp.poseT = 1;
        } else {
          let pi = 0;
          while (pi < times.length - 2 && u > times[pi + 1]) pi++;
          const pt = clamp((u - times[pi]) / Math.max(0.01, times[pi + 1] - times[pi]), 0, 1);
          const isSlamSeg = pi === times.length - 2;
          sp.pose = posesArr[pi];
          sp.poseNext = posesArr[pi + 1];
          // Angkat halus (easeInOutCubic), banting menghujam cepat (easeInQuad)
          sp.poseT = isSlamSeg ? pt * pt : (pt < 0.5 ? 4 * pt * pt * pt : 1 - Math.pow(-2 * pt + 2, 3) / 2);
        }

        let i = 0;
        while (i < g.path.length - 2 && u > g.path[i + 1][0]) i++;
        const p0 = g.path[i];
        const p1 = g.path[i + 1];
        const k = clamp((u - p0[0]) / Math.max(0.01, p1[0] - p0[0]), 0, 1);
        const isDrop = p1[2] < p0[2] - 10;
        const e = isDrop ? k * k * (1.25 - 0.25 * k) : k * k * (3 - 2 * k);
        const lerp = (j) => p0[j] + (p1[j] - p0[j]) * e;
        const targetBx = clamp(f.x + lerp(1) * f.facing * f.scale, WALL_PAD, this.worldW - WALL_PAD);
        const targetBy = this.floorY - lerp(2) * f.scale;
        // Blend posisi awal korban selama 0.16 pertama agar tidak teleport instan
        const latch = clamp(u / 0.16, 0, 1);
        const latchE = latch * (2 - latch);
        b.x = (sp.bStartX !== undefined ? sp.bStartX : targetBx) * (1 - latchE) + targetBx * latchE;
        b.y = (sp.bStartY !== undefined ? sp.bStartY : targetBy) * (1 - latchE) + targetBy * latchE;
        b.grounded = lerp(2) <= 1;
        b.special.rot = -lerp(3);

        // V9.1: Kirim target IK tangan pembanting agar tangan menempel ke tubuh korban (kecuali ground pound saat mengayun)
        const ikW = g.down
          ? (u < g.impact - 0.08 ? 0 : clamp((u - (g.impact - 0.08)) / 0.08, 0, 1) * clamp((1 - u) / 0.2, 0, 1))
          : (u < g.impact + 0.06 ? clamp(u / 0.1, 0.25, 1) : clamp((1 - u) / 0.18, 0, 1));
        const bc = bodyCenter(b);
        sp.grabTarget = { x: bc.x, y: bc.y, w: ikW * 0.9 };

        if (!sp.hit && u >= g.impact) {
          sp.hit = true;
          const od = this._odMults();
          const d = (f.mastery || 0) - (b.mastery || 0);
          let dmg = f.atk * g.mul * od.dmg * this._trainedGuard(b, f);
          if (d > 0) dmg *= Math.pow(BALANCE.meleeBonus, d * this.bonusScale);
          if (f.traits && f.traits.includes('demon') && b && b.tier <= 1) dmg *= b.tier === 0 ? (f.tier <= 1 ? 1.35 : 1.55) : (f.tier <= 1 ? 1.20 : 1.45);
          const gp = this.gap;
          if (gp && f === gp.under) dmg = Math.max(dmg, gp.over.maxHp * BALANCE.floor.throw * gp.s * gp.k * od.dmg);
          dmg = Math.max(1, this._capDamage(b, dmg, null));
          f.stats.hits += 1;
          if (f.traits && f.traits.includes('lifesteal') && !f.dead) {
            const heal = dmg * 0.12 * od.ls;
            f.hp = Math.min(f.maxHp, f.hp + heal);
            f.stats.lifesteal += heal;
          }
          this.playSfx('slam');
          if (this.fx && !this.headless) {
            this.fx.spawnClash(b.x, b.y - 10, f.aura, b.aura);
            this.fx.spawnLandingDust(b.x, this.floorY, 1.35 * f.scale);
            this.fx.spawnCrater(b.x, this.floorY, (g.mul >= 1.6 ? 52 : 34) * f.scale, { glowColor: f.aura });
            if (!this.isMiniDuel) this.fx.addShake(g.mul >= 1.6 ? 11 : 7, 0, 260);
            this.fx.spawnText(b.x, b.y - 46, AH.Roster.formatNum(dmg), '#fde68a', { size: 15, life: 0.65 });
          }
          this._applyRawDamage(f, b, dmg, 'throw', 'wave', `KO telak oleh ${g.name}`);
          if (this.weapons && !b.dead) this.weapons.tryDrop(this, b, f, 'grab');
        }
        if (u >= 1 || this.finished) {
          const wasFinisher = Boolean(sp.isFinisher);
          this._endSpecial(f, false, false);
          if (!b.dead) {
            this._endSpecial(b, true, !wasFinisher);
          } else {
            b.special = null;
            b.canGroundFinish = false;
          }
          b.grabImmune = 3.0;
        }
        return true;
      }

      // Terjatuh: berbaring lalu bangkit sesuai tingkat
      if (f.downT > 0) {
        f.downT -= dt;
        f.vx = 0;
        if (f.downT <= 0 && !f.dead) {
          f.downT = 0;
          f.knockdownTimer = 0;
          f.canGroundFinish = false;
          f.standupGrace = Math.max(f.standupGrace || 0, 0.50);
          if ((f.mastery || 0) >= 2) {
            const closeOpp = Math.abs(opp.x - f.x) < 105;
            this._startAcro(f, opp, closeOpp ? 'kip_up_back' : 'kip_up');
            f.invulnTimer = Math.max(f.invulnTimer || 0, 0.22);
            if (this.fx) this.fx.spawnLandingDust(f.x, this.floorY, 0.8);
          }
        }
        return f.downT > 0 || !!f.special;
      }

      f.wasDashing = f.dashing;
      const lv = f.mastery || 0;
      if (this.finished) return false;
      const pick = (list) => list[Math.floor(Math.random() * list.length)];
      const dist = Math.abs(opp.x - f.x);
      // V10.1: Hapus auto-salto acak saat dash (akrobatik kini hanya dipicu fungsional oleh AI/bangun)
      if (!this._isFree(f)) return false;
      const roll = (rate) => Math.random() < rate * dt;
      const sameHeight = Math.abs(opp.y - f.y) < 24;

      const canGrabTarget = !opp.dead && !opp.special && !opp.tumble
        && !(opp.invulnTimer > 0) && !(opp.castTimer > 0) && !(opp.castHoldTimer > 0)
        && sameHeight && dist < 110 * f.scale;
      if (canGrabTarget) {
        let list = null;
        // Ground finisher (1x per jatuh via canGroundFinish)
        const oppLying = (opp.downT || 0) > 0 || (opp.knockdownTimer || 0) > 0;
        if (opp.canGroundFinish && oppLying && !(f.finisherCd > 0) && lv >= 3) {
          if (roll(4.8)) list = ['ground_pound'];
        } else if (f.grabCd <= 0 && !(opp.grabImmune > 0) && opp.grounded && !opp.attack
          && !oppLying && !(opp.standupGrace > 0)
          && roll((opp.guarding ? 2.2 : 1) * [1.1, 0, 0.9, 1.5, 2.0][lv])) {
          list = ['body_slam'];
          if (lv >= 4) list.push('suplex', 'suplex');
        }
        if (list) {
          this._startGrab(f, opp, pick(list));
          return true;
        }
      }

      if (!(f.acroCd > 0)) {
        // V10.1: Hanya sisakan wall_flip darurat saat benar-benar terpojok di sudut arena
        const cornered = (f.x < 130 || f.x > this.worldW - 130) && dist < 180;
        if (lv >= 3 && cornered && roll(1.2)) {
          this._startAcro(f, opp, 'wall_flip');
          f.acroCd = 3.2;
          return true;
        }
      }
      return false;
    }
  };

  Object.assign(BattleEngine.prototype, SPECIAL);

  AH.Engine = {
    BALANCE,
    WORLD_W,
    WORLD_H,
    FLOOR_Y,
    GRAVITY_UP,
    GRAVITY_DOWN,
    COSTS,
    BASE_CD,
    BattleEngine,
    formatTime,
    create(canvas, opts) {
      return new BattleEngine(canvas, opts);
    },
    simulateQuick
  };
})();
