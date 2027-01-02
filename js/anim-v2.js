/**
 * js/anim-v2.js — Aether Hero: Origin
 * Pemutar & interpolator klip animasi format OriginClip, easing suite,
 * event dispatcher, dan kontrak awal RigAdapter (jembatan untuk logika tempur).
 *
 * Tanpa bundler/framework. 0 shadowBlur. Global namespace: window.AHO.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const Skel = AHO.SkeletonV2;

  const EASE = Object.freeze({
    linear: (t) => t,
    easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeOutExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    easeInBack: (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return c3 * t * t * t - c1 * t * t;
    }
  });

  const ANGLE_KEYS = Object.freeze([
    'spineLower',
    'spineMid',
    'spineUpper',
    'neck',
    'head',
    'clavicleF',
    'shoulderF',
    'elbowF',
    'wristF',
    'clavicleB',
    'shoulderB',
    'elbowB',
    'wristB',
    'thighF',
    'shinF',
    'ankleF',
    'toeF',
    'thighB',
    'shinB',
    'ankleB',
    'toeB'
  ]);

  const _clips = Object.create(null);

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getEaseFn(name) {
    return (name && EASE[name]) || EASE.easeInOutSine;
  }

  function registerClip(clip) {
    if (!clip || !clip.id || !Array.isArray(clip.keys) || clip.keys.length === 0) {
      throw new Error('OriginClip tidak valid: wajib memiliki id dan keys[].');
    }
    const sortedKeys = clip.keys.slice().sort((a, b) => a.t - b.t);
    const normalized = {
      id: clip.id,
      label: clip.label || clip.id,
      duration: Math.max(0.05, Number(clip.duration) || 0.8),
      loop: Boolean(clip.loop),
      roll: Array.isArray(clip.roll) ? clip.roll.slice() : null,
      // Durasi cross-fade masuk: serangan/reaksi lebih singkat agar tetap tajam
      blend: clip.blend || (/knockdown|hit_|guard|parry/.test(clip.id) || (clip.events || []).some((e) => e.type === 'hitOn') ? 0.085 : 0.11),
      phases: {
        anticipationEnd: clip.phases && clip.phases.anticipationEnd != null ? clip.phases.anticipationEnd : 0.25,
        activeEnd: clip.phases && clip.phases.activeEnd != null ? clip.phases.activeEnd : 0.45
      },
      meta: clip.meta && typeof clip.meta === 'object' ? Object.assign({}, clip.meta) : null,
      keys: sortedKeys,
      events: Array.isArray(clip.events)
        ? clip.events.slice().sort((a, b) => a.t - b.t)
        : []
    };
    _clips[normalized.id] = normalized;
    return normalized;
  }

  function getClip(clipId) {
    return _clips[clipId] || null;
  }

  function listClips() {
    return Object.keys(_clips).map((id) => _clips[id]);
  }

  function resolveAngle(key, propName) {
    if (key.angles && key.angles[propName] != null) return key.angles[propName];
    return Skel.DEFAULT_ANGLES[propName] != null ? Skel.DEFAULT_ANGLES[propName] : 0;
  }

  /* 4 objek scratch statis untuk resolveIK (0 alokasi). Pemanggil tidak boleh
     menyimpan referensi lintas panggilan; sampleClip langsung menyalin nilainya.
     Butuh objek sendiri? Kirim `out` sebagai argumen ke-3. */
  const _ikScratch = [
    { w: 1, x: 0, y: 0, roll: 0 },
    { w: 1, x: 0, y: 0, roll: 0 },
    { w: 1, x: 0, y: 0, roll: 0 },
    { w: 1, x: 0, y: 0, roll: 0 }
  ];
  let _ikScratchIdx = 0;

  function resolveIK(key, side, out) {
    const dst = out || _ikScratch[_ikScratchIdx++ & 3];
    const ik = key[side];
    const defX = side === 'ikF' ? 0.065 : -0.075;
    if (!ik) {
      dst.w = 1;
      dst.x = defX;
      dst.y = 0;
      dst.roll = 0;
      return dst;
    }
    dst.w = ik.w != null ? ik.w : 1;
    dst.x = ik.x != null ? ik.x : defX;
    dst.y = ik.y != null ? ik.y : 0;
    dst.roll = ik.roll != null ? ik.roll : 0;
    return dst;
  }

  /**
   * Samples an OriginClip at normalized time tNorm in [0, 1] into `outPose`.
   * Note: `k1.ease` controls the interpolation curve going from `k0 -> k1`
   * (or falls back to `k0.ease` when `k1.ease` is omitted).
   */
  function sampleClip(clip, tNorm, outPose) {
    const pose = outPose || Skel.createEmptyPose();
    if (!clip || !clip.keys || clip.keys.length === 0) return pose;

    const keys = clip.keys;
    const t = clamp(tNorm, 0, 1);

    if (keys.length === 1) {
      const k = keys[0];
      pose.hip.x = (k.hip && k.hip.x) || 0;
      pose.hip.y = (k.hip && k.hip.y) || 0;
      pose.hip.rot = (k.hip && k.hip.rot) || 0;
      for (let i = 0; i < ANGLE_KEYS.length; i++) {
        const name = ANGLE_KEYS[i];
        pose.angles[name] = resolveAngle(k, name);
      }
      const fIK = resolveIK(k, 'ikF');
      const bIK = resolveIK(k, 'ikB');
      Object.assign(pose.ikF, fIK);
      Object.assign(pose.ikB, bIK);
      pose.hands.F = (k.hands && k.hands.F) || 'fist';
      pose.hands.B = (k.hands && k.hands.B) || 'fist';
      pose.expr = k.expr || 'calm';
      pose.spinYaw = Number.isFinite(k.spinYaw) ? k.spinYaw : 0;
      return pose;
    }

    let k0 = keys[0];
    let k1 = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (t >= keys[i].t && t <= keys[i + 1].t) {
        k0 = keys[i];
        k1 = keys[i + 1];
        break;
      }
    }
    if (t <= keys[0].t) {
      k0 = keys[0];
      k1 = keys[0];
    } else if (t >= keys[keys.length - 1].t) {
      k0 = keys[keys.length - 1];
      k1 = keys[keys.length - 1];
    }

    const span = k1.t - k0.t;
    const rawU = span > 1e-6 ? clamp((t - k0.t) / span, 0, 1) : 0;
    const easeFn = getEaseFn(k1.ease || k0.ease);
    const u = easeFn(rawU);

    // Hip
    const h0 = k0.hip || {};
    const h1 = k1.hip || {};
    pose.hip.x = lerp(h0.x || 0, h1.x || 0, u);
    pose.hip.y = lerp(h0.y || 0, h1.y || 0, u);
    pose.hip.rot = lerp(h0.rot || 0, h1.rot || 0, u);

    // Angles (all optional -> defaults cleanly)
    for (let i = 0; i < ANGLE_KEYS.length; i++) {
      const name = ANGLE_KEYS[i];
      pose.angles[name] = lerp(resolveAngle(k0, name), resolveAngle(k1, name), u);
    }

    // IK Legs
    const ikF0 = resolveIK(k0, 'ikF');
    const ikF1 = resolveIK(k1, 'ikF');
    pose.ikF.w = clamp(lerp(ikF0.w, ikF1.w, u), 0, 1);
    pose.ikF.x = lerp(ikF0.x, ikF1.x, u);
    pose.ikF.y = lerp(ikF0.y, ikF1.y, u);
    pose.ikF.roll = clamp(lerp(ikF0.roll, ikF1.roll, u), -0.5, 1.0);

    const ikB0 = resolveIK(k0, 'ikB');
    const ikB1 = resolveIK(k1, 'ikB');
    pose.ikB.w = clamp(lerp(ikB0.w, ikB1.w, u), 0, 1);
    pose.ikB.x = lerp(ikB0.x, ikB1.x, u);
    pose.ikB.y = lerp(ikB0.y, ikB1.y, u);
    pose.ikB.roll = clamp(lerp(ikB0.roll, ikB1.roll, u), -0.5, 1.0);

    // Hands & Expression (stepped at midpoint)
    const srcHand = rawU < 0.5 ? k0 : k1;
    pose.hands.F = (srcHand.hands && srcHand.hands.F) || (k0.hands && k0.hands.F) || 'fist';
    pose.hands.B = (srcHand.hands && srcHand.hands.B) || (k0.hands && k0.hands.B) || 'fist';
    pose.expr = srcHand.expr || k0.expr || 'calm';
    pose.spinYaw = lerp(Number.isFinite(k0.spinYaw) ? k0.spinYaw : 0, Number.isFinite(k1.spinYaw) ? k1.spinYaw : 0, u);

    return pose;
  }

  /**
   * Collects events whose timestamp t falls inside (prevT, nextT] (loop-aware).
   */
  function collectEvents(clip, prevT, nextT, wrapped, onEvent) {
    if (!clip || !clip.events || !clip.events.length || typeof onEvent !== 'function') return;
    const evs = clip.events;
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      const hit = wrapped
        ? ev.t > prevT || ev.t <= nextT
        : ev.t > prevT && ev.t <= nextT;
      if (hit) {
        onEvent(ev, clip);
      }
    }
  }

  const _blendScratch = Skel.createEmptyPose();
  const _clipProbe = Skel.createEmptyPose(); // sampel awal klip baru (carry hip.y)

  function copyPose(src, dst) {
    if (!src || !dst) return dst;
    dst.hip.x = src.hip.x;
    dst.hip.y = src.hip.y;
    dst.hip.rot = src.hip.rot;
    for (let i = 0; i < ANGLE_KEYS.length; i++) {
      const name = ANGLE_KEYS[i];
      dst.angles[name] = src.angles[name];
    }
    dst.ikF.w = src.ikF.w;
    dst.ikF.x = src.ikF.x;
    dst.ikF.y = src.ikF.y;
    dst.ikF.roll = src.ikF.roll;
    dst.ikB.w = src.ikB.w;
    dst.ikB.x = src.ikB.x;
    dst.ikB.y = src.ikB.y;
    dst.ikB.roll = src.ikB.roll;
    dst.hands.F = src.hands.F;
    dst.hands.B = src.hands.B;
    dst.expr = src.expr;
    dst.spinYaw = Number.isFinite(src.spinYaw) ? src.spinYaw : 0;
    return dst;
  }

  function blendPose(fromPose, toPose, alpha, outPose) {
    const u = clamp(alpha, 0, 1);
    const dst = outPose || Skel.createEmptyPose();
    dst.hip.x = lerp(fromPose.hip.x, toPose.hip.x, u);
    dst.hip.y = lerp(fromPose.hip.y, toPose.hip.y, u);
    dst.hip.rot = lerp(fromPose.hip.rot, toPose.hip.rot, u);
    for (let i = 0; i < ANGLE_KEYS.length; i++) {
      const name = ANGLE_KEYS[i];
      dst.angles[name] = lerp(fromPose.angles[name] || 0, toPose.angles[name] || 0, u);
    }
    dst.ikF.w = clamp(lerp(fromPose.ikF.w, toPose.ikF.w, u), 0, 1);
    dst.ikF.x = lerp(fromPose.ikF.x, toPose.ikF.x, u);
    dst.ikF.y = lerp(fromPose.ikF.y, toPose.ikF.y, u);
    dst.ikF.roll = clamp(lerp(fromPose.ikF.roll, toPose.ikF.roll, u), -0.5, 1.0);
    dst.ikB.w = clamp(lerp(fromPose.ikB.w, toPose.ikB.w, u), 0, 1);
    dst.ikB.x = lerp(fromPose.ikB.x, toPose.ikB.x, u);
    dst.ikB.y = lerp(fromPose.ikB.y, toPose.ikB.y, u);
    dst.ikB.roll = clamp(lerp(fromPose.ikB.roll, toPose.ikB.roll, u), -0.5, 1.0);
    dst.hands.F = u < 0.45 ? fromPose.hands.F : toPose.hands.F;
    dst.hands.B = u < 0.45 ? fromPose.hands.B : toPose.hands.B;
    dst.expr = u < 0.45 ? fromPose.expr : toPose.expr;
    dst.spinYaw = lerp(Number.isFinite(fromPose.spinYaw) ? fromPose.spinYaw : 0, Number.isFinite(toPose.spinYaw) ? toPose.spinYaw : 0, u);
    return dst;
  }

  /**
   * Lightweight playback state for any actor or sandbox.
   */
  function createPlayer(initialClipId) {
    return {
      clipId: initialClipId || null,
      t: 0, // normalized [0, 1]
      speed: 1.0,
      paused: false,
      loopOverride: null, // null = follow clip.loop
      pose: Skel.createEmptyPose(),
      blendFromPose: Skel.createEmptyPose(),
      blendEnabled: true,
      blendDuration: 0.12,
      blendTime: 0,
      isBlending: false,
      lastEvent: null,
      lastEventAge: 99,
      rollCarry: 0, // sisa rotasi saat salto terputus
      rollCarryTime: 0,
      hipYCarry: 0, // sisa tinggi pinggul saat salto terputus
      hipYCarryTime: 0
    };
  }

  function setPlayerClip(player, clipId, resetTime, blendOpts) {
    const clip = typeof clipId === 'string' ? getClip(clipId) : clipId;
    if (!clip) return null;

    const prevId = player.clipId;
    let hipDstY = 0;
    let hipCarried = false;
    // Salto yang terputus: simpan sudut putar (jalur terpendek) agar dilepas bertahap.
    if (prevId !== clip.id) {
      let carry = currentRoll(player);
      if (carry > Math.PI) carry -= Math.PI * 2;
      player.rollCarry = carry;
      player.rollCarryTime = carry ? ROLL_RELEASE : 0;
      // Tinggi pinggul (hip.y) ikut dilepas halus hanya saat memotong klip berputar (salto).
      if (carry) {
        sampleClip(clip, resetTime !== false ? 0 : player.t, _clipProbe);
        hipDstY = _clipProbe.hip.y;
        const hipCarry = player.pose.hip.y - hipDstY;
        player.hipYCarry = Math.abs(hipCarry) > 1e-4 ? hipCarry : 0;
        player.hipYCarryTime = player.hipYCarry ? ROLL_RELEASE : 0;
        hipCarried = player.hipYCarry !== 0;
      } else {
        player.hipYCarry = 0;
        player.hipYCarryTime = 0;
      }
    }
    const explicitBlend = blendOpts && blendOpts.blend != null ? Boolean(blendOpts.blend) : null;
    const wantBlend =
      prevId &&
      prevId !== clip.id &&
      !player.paused &&
      (explicitBlend != null ? explicitBlend : player.blendEnabled);

    if (wantBlend) {
      copyPose(player.pose, player.blendFromPose);
      if (hipCarried) player.blendFromPose.hip.y = hipDstY; // hip.y dipegang carry, bukan blend pose
      const dur = (blendOpts && blendOpts.duration != null) ? Number(blendOpts.duration) : clip.blend;
      // Transisi dari salto: samakan tempo pelepasan roll/hip dengan blend pose.
      const durEff = player.rollCarryTime > 0 && !(blendOpts && blendOpts.duration != null)
        ? Math.max(dur || 0.12, ROLL_RELEASE)
        : dur;
      player.blendDuration = Math.max(0.02, durEff || 0.12);
      player.blendTime = 0;
      player.isBlending = true;
    } else {
      player.isBlending = false;
      player.blendTime = 0;
    }

    player.clipId = clip.id;
    if (resetTime !== false) {
      player.t = 0;
    }

    if (!player.isBlending) {
      sampleClip(clip, player.t, player.pose);
    }
    return clip;
  }

  function stepPlayer(player, dt, opts) {
    const clip = getClip(player.clipId);
    if (!clip) return null;

    const onEvent = opts && opts.onEvent;
    const overrides = opts && opts.overrides;
    const shouldLoop = player.loopOverride != null ? player.loopOverride : clip.loop;
    const safeDt = Math.max(0, Number(dt) || 0);
    player.lastEventAge += safeDt;

    if (opts && opts.scrubbing) {
      player.isBlending = false;
    }

    if (!player.paused && safeDt > 0) {
      const prevT = player.t;
      const deltaNorm = (safeDt * (player.speed || 1)) / clip.duration;
      let nextT = prevT + deltaNorm;
      let wrapped = false;

      if (nextT >= 1) {
        if (shouldLoop) {
          nextT = nextT % 1;
          wrapped = true;
        } else {
          nextT = 1;
        }
      } else if (nextT < 0) {
        nextT = 0;
      }

      player.t = nextT;
      player.rollCarryTime = Math.max(0, player.rollCarryTime - safeDt);
      player.hipYCarryTime = Math.max(0, player.hipYCarryTime - safeDt);
      collectEvents(clip, prevT, nextT, wrapped, (ev, c) => {
        player.lastEvent = ev;
        player.lastEventAge = 0;
        if (onEvent) onEvent(ev, c);
      });

      if (player.isBlending) {
        // Respect slow-mo lightly so blend transitions can be inspected at 0.25x
        const bScale = Math.min(1, Math.max(0.25, player.speed || 1));
        player.blendTime += safeDt * bScale;
        if (player.blendTime >= player.blendDuration) {
          player.isBlending = false;
        }
      }
    }

    if (player.isBlending) {
      sampleClip(clip, player.t, _blendScratch);
      const rawA = clamp(player.blendTime / player.blendDuration, 0, 1);
      // Saat sisa salto sedang dilepas: kurva S agar pose ikut mulus (tanpa loncatan).
      const alpha = player.rollCarryTime > 0 ? rawA * rawA * (3 - 2 * rawA) : EASE.easeOutCubic(rawA);
      blendPose(player.blendFromPose, _blendScratch, alpha, player.pose);
    } else {
      sampleClip(clip, player.t, player.pose);
    }

    // Sisa carry hip.y (salto terpotong) dilepas bertahap mengikuti roll carry.
    if (player.hipYCarryTime > 0) {
      const hw = player.hipYCarryTime / ROLL_RELEASE;
      player.pose.hip.y += player.hipYCarry * hw * hw * (3 - 2 * hw);
    }

    if (overrides) {
      applyOverrides(player.pose, overrides);
    }

    return player.pose;
  }

  function applyOverrides(pose, ov) {
    if (!ov) return pose;
    if (ov.hipY != null && Number.isFinite(ov.hipY)) pose.hip.y += ov.hipY;
    if (ov.hipX != null && Number.isFinite(ov.hipX)) pose.hip.x += ov.hipX;
    if (ov.hipRot != null && Number.isFinite(ov.hipRot)) pose.hip.rot += ov.hipRot;
    if (ov.spineMid != null && Number.isFinite(ov.spineMid)) pose.angles.spineMid += ov.spineMid;
    if (ov.ikFRoll != null && Number.isFinite(ov.ikFRoll)) pose.ikF.roll = clamp(ov.ikFRoll, -0.5, 1.0);
    if (ov.ikBRoll != null && Number.isFinite(ov.ikBRoll)) pose.ikB.roll = clamp(ov.ikBRoll, -0.5, 1.0);
    if (ov.ikFW != null && Number.isFinite(ov.ikFW)) pose.ikF.w = clamp(ov.ikFW, 0, 1);
    if (ov.ikBW != null && Number.isFinite(ov.ikBW)) pose.ikB.w = clamp(ov.ikBW, 0, 1);
    return pose;
  }

  function getPhaseAt(clip, tNorm) {
    if (!clip || !clip.phases) return 'recovery';
    if (tNorm < clip.phases.anticipationEnd) return 'anticipation';
    if (tNorm <= clip.phases.activeEnd) return 'active';
    return 'recovery';
  }

  const ROLL_POINTS = Object.freeze([
    'waist', 'chest', 'neck', 'head', 'headTop', 'eyes', 'center', 'shieldPos',
    'clavicleF', 'shoulderF', 'elbowF', 'wristF', 'handF', 'hipF', 'kneeF', 'ankleF', 'ballF', 'toeF',
    'clavicleB', 'shoulderB', 'elbowB', 'wristB', 'handB', 'hipB', 'kneeB', 'ankleB', 'ballB', 'toeB',
    'weaponGripF', 'weaponGripB', 'weaponTipF', 'weaponTipB'
  ]);

  const ROLL_RELEASE = 0.22;

  function clipRoll(clip, t) {
    if (!clip || !clip.roll) return 0;
    const u = clamp((t - clip.roll[0]) / (clip.roll[1] - clip.roll[0]), 0, 1);
    return u <= 0 || u >= 1 ? 0 : Math.PI * 2 * u * u * (3 - 2 * u);
  }

  /* Total sudut putar yang sedang tampak (tanpa arah hadap). */
  function currentRoll(player) {
    const w = player.rollCarryTime / ROLL_RELEASE;
    return clipRoll(getClip(player.clipId), player.t) + (w > 0 ? player.rollCarry * w * w * (3 - 2 * w) : 0);
  }

  /* Salto: putar seluruh skeleton mengelilingi pinggul, sehingga hitbox, trail,
     dan kedua renderer membaca pose yang sama. */
  function applyRoll(skel, clip, t, player) {
    const angle = player ? currentRoll(player) : clipRoll(clip, t);
    if (!angle) return;
    const r = angle * skel.facing;
    const c = Math.cos(r);
    const s = Math.sin(r);
    const ox = skel.pelvis.x;
    const oy = skel.pelvis.y;
    let low = -Infinity;
    for (let i = 0; i < ROLL_POINTS.length; i++) {
      const p = skel[ROLL_POINTS[i]];
      if (!p) continue;
      const dx = p.x - ox;
      const dy = p.y - oy;
      p.x = ox + c * dx - s * dy;
      p.y = oy + s * dx + c * dy;
      if (p.y > low && i < ROLL_POINTS.length - 4) low = p.y; // tanpa titik senjata
    }
    // Rotasi sisa pada pose rendah tidak boleh menembus lantai.
    const sink = player && player.rollCarryTime > 0 && skel.root ? low - skel.root.y : 0;
    if (sink > 0) {
      skel.pelvis.y -= sink;
      for (let i = 0; i < ROLL_POINTS.length; i++) {
        const p = skel[ROLL_POINTS[i]];
        if (p) p.y -= sink;
      }
    }
    skel.weaponAngleF += r;
    skel.weaponAngleB += r;
  }

  /**
   * RigAdapter — Single Source of Truth untuk seluruh logika tempur (Tahap 4).
   * Kontrak 5 metode sesuai docs/SKELETON_V2_BLUEPRINT.md.
   */
  const RigAdapter = {
    getAnchor(f, name) {
      const sk = f && f.skel;
      // Badan yang terbang (f.hoverY) digambar lebih tinggi; anchor ikut naik
      // supaya hitbox melee, tumbukan sorcery, dan efek membaca tinggi yang sama.
      const hov = (f && Number.isFinite(f.hoverY)) ? f.hoverY : 0;
      if (!sk) {
        return { x: (f && f.x) || 0, y: ((f && f.y) || 0) - hov };
      }
      if (name === 'hip') return { x: sk.pelvis.x, y: sk.pelvis.y - hov };
      if (name === 'weaponTip') return { x: sk.weaponTipF.x, y: sk.weaponTipF.y - hov };
      const pt = sk[name];
      if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') {
        return { x: pt.x, y: pt.y - hov };
      }
      return { x: sk.center.x, y: sk.center.y - hov };
    },

    getBounds(f) {
      const bodyType = (f && f.bodyType) === 'female' ? 'female' : 'male';
      const prop = Skel.getProportions(bodyType);
      const scale = (f && f.scale != null) ? f.scale : prop.defaultScale;
      // Skala hitbox visual (rig beast Genderuwo = 1.24); hero lain = 1.
      const hitScale = (f && Number.isFinite(f.hitScale) && f.hitScale > 0) ? f.hitScale : 1;
      const height = ((f && f.baseHeight) || Skel.BASE_HEIGHT) * scale * hitScale;
      const radius = Math.round(height * prop.bodyRadiusRatio);
      // 'none' berarti tanpa senjata (tidak dapat bonus jangkauan 0.16).
      const weap = (f && f.weapon && f.weapon !== 'none') ? f.weapon : '';
      const weaponBonus =
        weap === 'star_staff' || weap === 'spear' ? 0.31 :
        weap === 'scythe' || weap === 'polearm' ? 0.28 :
        weap ? 0.16 : 0;
      const meleeReach = Math.round(height * (0.66 + weaponBonus));
      return { radius, height, meleeReach };
    },

    getBeamOrigin(f, originType) {
      const sk = f && f.skel;
      const facing = (f && f.facing === -1) ? -1 : 1;
      const defaultAngle = facing === 1 ? 0 : Math.PI;
      if (!sk) {
        return { x: ((f && f.x) || 0) + facing * 34, y: ((f && f.y) || 0) - 60, angle: defaultAngle };
      }
      if (originType === 'eyes') {
        const ang = Math.atan2(sk.eyes.y - sk.head.y, sk.eyes.x - sk.head.x);
        return { x: sk.eyes.x, y: sk.eyes.y, angle: ang };
      }
      if (originType === 'hands' || originType === 'hand') {
        const mx = (sk.handF.x + sk.handB.x) * 0.5;
        const my = (sk.handF.y + sk.handB.y) * 0.5;
        const ang = Math.atan2(sk.handF.y - sk.elbowF.y, sk.handF.x - sk.elbowF.x);
        return { x: mx, y: my, angle: ang };
      }
      if (originType === 'weapon' && f && f.weapon && f.weapon !== 'none' && !f.weaponThrown) {
        const tip = (sk.weaponTip && Number.isFinite(sk.weaponTip.x)) ? sk.weaponTip : sk.weaponTipF;
        if (tip && Number.isFinite(tip.x) && Number.isFinite(tip.y)) {
          return { x: tip.x, y: tip.y, angle: sk.weaponAngleF };
        }
      }
      const wf = (sk.wristF && Number.isFinite(sk.wristF.x)) ? sk.wristF : sk.handF;
      return { x: wf.x, y: wf.y, angle: defaultAngle };
    },

    getSnapshotPose(f) {
      if (!f || !f.skel) return null;
      return Skel.snapshotSkeleton(f.skel);
    },

    stepPose(f, clipOrState, dt, opts) {
      if (!f.animPlayer) {
        f.animPlayer = createPlayer(typeof clipOrState === 'string' ? clipOrState : null);
      }
      if (!f.skel) {
        f.skel = Skel.createSkeletonState();
      }
      if (typeof clipOrState === 'string' && f.animPlayer.clipId !== clipOrState) {
        setPlayerClip(f.animPlayer, clipOrState, true);
      } else if (clipOrState && clipOrState.id && f.animPlayer.clipId !== clipOrState.id) {
        if (!_clips[clipOrState.id]) registerClip(clipOrState);
        setPlayerClip(f.animPlayer, clipOrState.id, true);
      }
      if (AHO.WeaponsV2 && typeof AHO.WeaponsV2.getWeaponLen === 'function') {
        f.weaponLen = AHO.WeaponsV2.getWeaponLen(f.weapon);
      }
      const pose = stepPlayer(f.animPlayer, dt, opts);
      const activePose = pose || f.animPlayer.pose;
      f.spinYaw = (activePose && Number.isFinite(activePose.spinYaw)) ? activePose.spinYaw : 0;
      Skel.computeSkeletonV2(f, activePose, f.skel);
      f.skel.spinYaw = f.spinYaw;
      applyRoll(f.skel, getClip(f.animPlayer.clipId), f.animPlayer.t, f.animPlayer);
      return f.skel;
    },

    getClipMeta(clipId) {
      const clip = getClip(clipId);
      if (!clip) return null;
      return {
        id: clip.id,
        label: clip.label,
        duration: clip.duration,
        loop: clip.loop,
        phases: { ...clip.phases },
        meta: clip.meta ? Object.assign({}, clip.meta) : null,
        events: clip.events.map((e) => (
          e && e.data && typeof e.data === 'object'
            ? { ...e, data: { ...e.data } }
            : { ...e }
        ))
      };
    }
  };

  AHO.AnimV2 = {
    EASE,
    ANGLE_KEYS,
    registerClip,
    getClip,
    applyRoll,
    listClips,
    sampleClip,
    copyPose,
    blendPose,
    collectEvents,
    createPlayer,
    setPlayerClip,
    stepPlayer,
    applyOverrides,
    getPhaseAt
  };

  AHO.RigAdapter = RigAdapter;
})(window);
