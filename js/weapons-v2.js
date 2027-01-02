/**
 * js/weapons-v2.js — Aether Hero: Origin (Fase 3)
 * 6 Keluarga Senjata AH1 (36 variasi), Jurus Bela Diri per Mastery (D-S),
 * panjang senjata ternormalisasi, lepas/curi senjata, & event wpnFx sinematik.
 * 100% headless — aman di Node VM (tanpa DOM, Set, maupun Map).
 *
 * Global namespace: window.AHO.WeaponsV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const MASTER_COOLDOWN = 10.0;
  const MASTER_COST = 0;
  const DROP_BASE_CHANCE = 0.25;
  const DROP_LV_MUL = Object.freeze([1.0, 1.0, 0.6, 0.3]);
  const DROP_IMMUNE_DUR = 8.0;
  const DROP_GROUND_DUR = 6.0;
  const STEAL_DUR = 8.0;

  const WEAPON_TO_FAMILY = Object.freeze({
    cyan_sword: 'sword',
    sword: 'sword',
    dual_sword: 'sword',
    double_blade: 'sword',
    star_staff: 'polearm',
    scythe: 'polearm',
    crescent_staff: 'polearm',
    spear: 'polearm',
    polearm: 'polearm',
    hammer: 'hammer',
    shield: 'shield',
    dagger: 'dagger',
    claws: 'dagger',
    batarang: 'thrown',
    rings: 'thrown'
  });

  // Panjang efektif ternormalisasi terhadap worldHeight SkeletonV2
  const WEAPON_LEN = Object.freeze({
    none: 0.12,
    web: 0.12,
    cyan_sword: 0.50,
    sword: 0.50,
    dual_sword: 0.44,
    double_blade: 0.56,
    star_staff: 0.64,
    crescent_staff: 0.62,
    scythe: 0.58,
    spear: 0.66,
    polearm: 0.62,
    hammer: 0.42,
    shield: 0.26,
    dagger: 0.28,
    claws: 0.24,
    batarang: 0.20,
    rings: 0.22
  });

  const FAMILY_MOVES = Object.freeze({
    hammer: Object.freeze({
      1: Object.freeze(['hammer_swing', 'hammer_slam']),
      2: Object.freeze(['hammer_throw', 'hammer_spin']),
      3: Object.freeze(['hammer_quake', 'hammer_storm'])
    }),
    shield: Object.freeze({
      1: Object.freeze(['shield_push', 'shield_edge']),
      2: Object.freeze(['shield_bounce', 'shield_counter']),
      3: Object.freeze(['shield_ricochet', 'shield_fortress'])
    }),
    sword: Object.freeze({
      1: Object.freeze(['slash_mid', 'thrust', 'overhead_cleave']),
      2: Object.freeze(['sword_cross', 'sword_rising']),
      3: Object.freeze(['sword_iai', 'sword_storm'])
    }),
    dagger: Object.freeze({
      1: Object.freeze(['dagger_stab', 'dagger_rend']),
      2: Object.freeze(['dagger_lunge', 'dagger_spin']),
      3: Object.freeze(['dagger_shadow', 'dagger_frenzy'])
    }),
    polearm: Object.freeze({
      1: Object.freeze(['pole_thrust', 'pole_sweep']),
      2: Object.freeze(['pole_hook', 'pole_vault']),
      3: Object.freeze(['pole_windmill', 'pole_dive'])
    }),
    thrown: Object.freeze({
      1: Object.freeze(['thrown_straight', 'thrown_close']),
      2: Object.freeze(['thrown_curve', 'thrown_triple']),
      3: Object.freeze(['thrown_surround', 'thrown_chain'])
    })
  });

  // Gerakan tangan kosong yang terbuka sesuai tingkat Mastery (D=0 .. S=4)
  const UNARMED_BY_MASTERY = Object.freeze({
    0: Object.freeze(['jab', 'cross']),
    1: Object.freeze(['tackle']),
    2: Object.freeze(['uppercut', 'sweep', 'roundhouse']),
    3: Object.freeze(['superman_punch', 'tornado_kick']),
    4: Object.freeze(['suplex'])
  });

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function isCombatWeapon(wid) {
    return Boolean(wid && wid !== 'none' && wid !== 'web');
  }

  function canDropWeapon(wid) {
    return isCombatWeapon(wid) && wid !== 'claws';
  }

  function canStealWeapon(wid, ownerSide, pickerSide) {
    if (ownerSide === pickerSide) return true;
    return isCombatWeapon(wid) && wid !== 'hammer';
  }

  function getFamilyId(fOrWeapon) {
    const w = typeof fOrWeapon === 'string'
      ? fOrWeapon
      : (fOrWeapon && !fOrWeapon.weaponThrown ? fOrWeapon.weapon : null);
    if (!isCombatWeapon(w)) return null;
    return WEAPON_TO_FAMILY[w] || null;
  }

  function getWeaponLen(weaponId) {
    if (!weaponId || weaponId === 'none') return WEAPON_LEN.none;
    return WEAPON_LEN[weaponId] || 0.42;
  }

  function getEffectiveLv(f) {
    if (!f || f.weaponThrown || !isCombatWeapon(f.weapon)) return 0;
    if (f.weaponStolen) return 1;
    return clamp(Math.round(Number(f.weaponLv) || 1), 1, 3);
  }

  function isMasterReady(f) {
    return Boolean(f && !f.dead && getEffectiveLv(f) >= 3 && (f.masterCd || 0) <= 0);
  }

  function hasClip(id) {
    return Boolean(id && AHO.AnimV2 && typeof AHO.AnimV2.getClip === 'function' && AHO.AnimV2.getClip(id));
  }

  function pickWeighted(items, lastId, rng) {
    if (!items.length) return null;
    const rFn = typeof rng === 'function' ? rng : Math.random;
    let sum = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].id === lastId && items.length > 1) items[i].w *= 0.25;
      sum += items[i].w;
    }
    let r = rFn() * sum;
    for (let i = 0; i < items.length; i++) {
      r -= items[i].w;
      if (r <= 0) return items[i].id;
    }
    return items[items.length - 1].id;
  }

  function chooseWeaponMove(f, opp, step, opts, rng) {
    const fam = getFamilyId(f);
    if (!fam) return null;
    const table = FAMILY_MOVES[fam];
    if (!table) return null;
    const lv = getEffectiveLv(f);
    const o = opts || {};
    const dist = opp ? Math.abs(opp.x - f.x) : 140;

    if (o.wantMaster && isMasterReady(f) && table[3] && table[3].length) {
      const mItems = [];
      for (let i = 0; i < table[3].length; i++) {
        if (hasClip(table[3][i])) mItems.push({ id: table[3][i], w: 1 });
      }
      if (mItems.length) return pickWeighted(mItems, f.lastWeaponMove, rng);
    }

    const pool = [];
    const maxLv = Math.min(2, lv);
    for (let l = 1; l <= maxLv; l++) {
      const list = table[l] || [];
      for (let i = 0; i < list.length; i++) {
        const id = list[i];
        if (!hasClip(id)) continue;
        let w = l === 2 ? 1.45 : 1.0;
        if (step === 2 && (id.indexOf('overhead') !== -1 || id.indexOf('slam') !== -1 || id.indexOf('rising') !== -1 || id.indexOf('vault') !== -1 || id.indexOf('spin') !== -1)) {
          w *= 1.9;
        }
        if (dist > 160 && (id.indexOf('thrust') !== -1 || id.indexOf('lunge') !== -1 || id.indexOf('hook') !== -1 || id.indexOf('throw') !== -1)) {
          w *= 1.6;
        }
        pool.push({ id, w });
      }
    }
    if (!pool.length) return null;
    return pickWeighted(pool, f.lastWeaponMove, rng);
  }

  function chooseUnarmedMove(f, opp, step, opts, rng) {
    const mLv = clamp(Math.round(Number(f && f.mastery) || 0), 0, 4);
    const o = opts || {};
    const dist = opp ? Math.abs(opp.x - f.x) : 110;
    const oppDown = Boolean(opp && (opp.state === 'knockdown' || opp.state === 'getup'));

    if (oppDown && mLv >= 3 && dist < 110 && hasClip('ground_pound')) {
      return 'ground_pound';
    }
    if (o.wantGrab && dist < 115 && !oppDown) {
      if (mLv >= 4 && hasClip('suplex') && (typeof rng === 'function' ? rng() : Math.random()) < 0.55) return 'suplex';
      if (hasClip('body_slam')) return 'body_slam';
    }

    const pool = [];
    for (let l = 0; l <= mLv; l++) {
      const list = UNARMED_BY_MASTERY[l] || [];
      for (let i = 0; i < list.length; i++) {
        const id = list[i];
        if (id === 'suplex' || id === 'tackle') continue;
        if (!hasClip(id)) continue;
        let w = 1.0 + l * 0.2;
        if (step === 0 && (id === 'jab' || id === 'cross')) w *= 2.0;
        if (step === 1 && (id === 'cross' || id === 'roundhouse' || id === 'sweep')) w *= 1.8;
        if (step >= 2 && (id === 'uppercut' || id === 'superman_punch' || id === 'tornado_kick')) w *= 2.4;
        pool.push({ id, w });
      }
    }
    if (!pool.length) return null;
    return pickWeighted(pool, f.lastUnarmedMove, rng);
  }

  function chooseGrabMove(f, rng) {
    const mLv = clamp(Math.round(Number(f && f.mastery) || 0), 0, 4);
    const rFn = typeof rng === 'function' ? rng : Math.random;
    if (mLv >= 4 && hasClip('suplex') && rFn() < 0.58) return 'suplex';
    return hasClip('body_slam') ? 'body_slam' : null;
  }

  function handleWpnFx(data, f, opp, engine) {
    if (!data || !f || !engine) return;
    const type = typeof data === 'string' ? data : data.type;
    if (!type) return;
    const Rig = AHO.RigAdapter;
    const fc = Rig ? Rig.getAnchor(f, 'center') : { x: f.x, y: f.y - 60 };
    const col = f.aura || '#38bdf8';
    const floorY = (AHO.EngineV2 && AHO.EngineV2.FLOOR_Y) || 900;
    const worldW = (AHO.EngineV2 && AHO.EngineV2.WORLD_W) || 2200;
    const pad = (AHO.EngineV2 && AHO.EngineV2.WALL_PAD) || 24;

    if (type === 'master_windup' || type === 'iai_glint' || type === 'counter_glint') {
      engine._emit('sorcRing', { x: fc.x, y: fc.y, r0: 8, r1: 58, color: '#ffffff', sec: col, lw: 3, life: 0.22 });
      engine._emit('clipSfx', { name: 'parry', side: f.side });
      return;
    }
    if (type === 'iai_dash' && opp && !opp.dead) {
      const startX = f.x;
      const targetX = clamp(opp.x + (f.facing || 1) * 110, pad + 30, worldW - pad - 30);
      f.x = targetX;
      f.invulnTimer = Math.max(f.invulnTimer || 0, 0.24);
      engine._emit('sorcBolt', { x1: startX, y1: fc.y, x2: targetX, y2: fc.y, color: col, sec: '#ffffff', lw: 6, branches: 2, life: 0.22 });
      engine._emit('sorcExplosion', { x: opp.x, y: fc.y, r: 96, color: col, sec: '#ffffff', shake: 9, impact: true });
      engine._emit('clipSfx', { name: 'dash', side: f.side });
      return;
    }
    if ((type === 'shadow_blink_behind' || type === 'shadow_blink_front') && opp && !opp.dead) {
      const sign = type === 'shadow_blink_behind' ? -(opp.facing || 1) : (opp.facing || 1);
      f.x = clamp(opp.x + sign * 86, pad + 30, worldW - pad - 30);
      f.facing = opp.x >= f.x ? 1 : -1;
      f.invulnTimer = Math.max(f.invulnTimer || 0, 0.20);
      engine._emit('sorcRing', { x: f.x, y: fc.y, r0: 6, r1: 52, color: col, sec: '#ffffff', lw: 2.5, life: 0.18 });
      return;
    }
    if (type === 'pole_leap') {
      f.vy = -520;
      f.vx = (f.facing || 1) * 280;
      f.grounded = false;
      engine._emit('sorcDust', { x: f.x, y: floorY, scale: 0.9 });
      return;
    }
    if (type === 'pole_sky_dive' && opp && !opp.dead) {
      f.x = clamp(opp.x - (f.facing || 1) * 64, pad + 30, worldW - pad - 30);
      f.y = Math.min(f.y, floorY - 12);
      f.vy = 0;
      engine._emit('sorcGroundSlam', { x: opp.x, y: floorY, scale: 1.5, color: col });
      return;
    }
    if (type === 'hammer_quake' || type === 'fortress_boom' || type === 'storm_finish') {
      engine._emit('sorcGroundSlam', { x: f.x + (f.facing || 1) * 44, y: floorY, scale: type === 'hammer_quake' ? 1.65 : 1.25, color: col });
      return;
    }
    if (type === 'storm_ring' || type === 'flurry_spark' || type === 'lunge_trail' || type === 'hook_reach') {
      engine._emit('sorcBurst', { x: fc.x + (f.facing || 1) * 32, y: fc.y, color: col, sec: '#ffffff', count: 10, spdMin: 120, spdMax: 320, elem: 'energy' });
      return;
    }
    if (type === 'guard_on') {
      f.guarding = true;
      return;
    }
    if (type === 'guard_off') {
      f.guarding = false;
      return;
    }
    if (type.indexOf('throw_') === 0 && AHO.SorceryV2 && typeof AHO.SorceryV2.spawnBasicRanged === 'function' && engine.sorceryState) {
      const cnt = (type === 'throw_triple' || type === 'throw_surround') ? 3 : 1;
      for (let i = 0; i < cnt; i++) {
        AHO.SorceryV2.spawnBasicRanged(engine.sorceryState, f, opp, { elem: 'energy' }, engine);
      }
    }
  }

  function rollDropChance(f) {
    if (!f || f.noDisarm || f.weaponThrown || !canDropWeapon(f.weapon)) return 0;
    if ((f.weaponDropImmune || 0) > 0) return 0;
    const lv = getEffectiveLv(f);
    return DROP_BASE_CHANCE * (DROP_LV_MUL[lv] || 1.0);
  }

  AHO.WeaponsV2 = {
    MASTER_COOLDOWN,
    MASTER_COST,
    DROP_BASE_CHANCE,
    DROP_LV_MUL,
    DROP_IMMUNE_DUR,
    DROP_GROUND_DUR,
    STEAL_DUR,
    WEAPON_TO_FAMILY,
    WEAPON_LEN,
    FAMILY_MOVES,
    UNARMED_BY_MASTERY,
    isCombatWeapon,
    canDropWeapon,
    canStealWeapon,
    getFamilyId,
    getWeaponLen,
    getEffectiveLv,
    isMasterReady,
    chooseWeaponMove,
    chooseUnarmedMove,
    chooseGrabMove,
    handleWpnFx,
    rollDropChance
  };
})(window);
