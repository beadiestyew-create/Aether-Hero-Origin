/**
 * js/render-cutout-v2.js — Aether Hero: Origin
 * Renderer cut-out universal berbasis atlas WebP + skema aho-cutout-v1.
 * Mendukung profil kind: 'mannequin' (male/female) dan kind: 'hero' (andre/yaya_killer).
 *
 * Fitur:
 *  - Pre-bake offscreen SEKALI saat decode gambar:
 *      normal    : atlas asli
 *      far       : brightness * farBrightness via source-atop (0 ctx.filter)
 *      shadow    : siluet solid #0b0d14 via source-in (sisi dekat)
 *      shadowFar : siluet solid #222836 via source-in (sisi jauh, alpha 1.0, tanpa double-alpha!)
 *  - 0 shadowBlur, 0 createLinearGradient, 0 ctx.filter, 0 ctx.clip().
 *  - 0 alokasi objek/array per frame pada jalur bind() & render().
 *  - Keseimbangan ctx.save() / ctx.restore() 1:1 di semua jalur.
 *  - Fallback aman (mengembalikan false) bila atlas belum siap / Node VM / input invalid.
 *
 * Global namespace: window.AHO.RenderCutoutV2
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const BASE_SPINE_LEN = Math.hypot(5, 109);
  const DEFAULT_DRAW_ORDER = Object.freeze([
    'farLeg',
    'farArm',
    'pelvis',
    'nearLeg',
    'head',
    'torso',
    'nearArm'
  ]);
  const SHADOW_COLOR = '#0b0d14';
  const SHADOW_FAR_COLOR = '#222836';

  // Cache profil gambar & offscreen canvas pre-baked
  const _cache = Object.create(null);

  // Scratch state pra-alokasi agar 0 alokasi objek/array per frame pada bind() & render()
  const _ptA = { x: 0, y: 0 };
  const _ptB = { x: 0, y: 0 };
  const _root = { x: 0, y: 0 };
  const _neck = { x: 0, y: 0 };
  const _head = { x: 0, y: 0 };
  const _headTop = { x: 0, y: 0 };
  const _weaponGrip = { x: 0, y: 0 };
  const _weaponTip = { x: 0, y: 0 };

  const _near = {
    shoulder: { x: 0, y: 0 },
    elbow: { x: 0, y: 0 },
    wrist: { x: 0, y: 0 },
    hand: { x: 0, y: 0 },
    hip: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    ankle: { x: 0, y: 0 },
    ball: { x: 0, y: 0 },
    toe: { x: 0, y: 0 }
  };

  const _far = {
    shoulder: { x: 0, y: 0 },
    elbow: { x: 0, y: 0 },
    wrist: { x: 0, y: 0 },
    hand: { x: 0, y: 0 },
    hip: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    ankle: { x: 0, y: 0 },
    ball: { x: 0, y: 0 },
    toe: { x: 0, y: 0 }
  };

  const _mappedJoints = {
    facing: 1,
    root: _root,
    neck: _neck,
    head: _head,
    headTop: _headTop,
    weaponGrip: _weaponGrip,
    weaponTip: _weaponTip,
    pelvisAngle: 0,
    hasPelvisAngle: false,
    hasHeadTop: false,
    hasWeaponGrip: false,
    hasWeaponTip: false,
    hasNearHand: false,
    hasFarHand: false,
    hasNearBall: false,
    hasFarBall: false,
    hasNearToe: false,
    hasFarToe: false,
    near: _near,
    far: _far,
    ankleHeightPx: 0,
    footBallPx: 0,
    footToePx: 0
  };

  // Scratch lokal dalam ruang root-facing (+X kanan, root di (0,0))
  const _locNeck = { x: 0, y: 0 };
  const _locHead = { x: 0, y: 0 };
  const _locHeadTop = { x: 0, y: 0 };
  const _locWGrip = { x: 0, y: 0 };
  const _locWTip = { x: 0, y: 0 };
  const _locSh = { x: 0, y: 0 };
  const _locEl = { x: 0, y: 0 };
  const _locWr = { x: 0, y: 0 };
  const _locHd = { x: 0, y: 0 };
  const _locHp = { x: 0, y: 0 };
  const _locKn = { x: 0, y: 0 };
  const _locAn = { x: 0, y: 0 };
  const _locBl = { x: 0, y: 0 };
  const _locTo = { x: 0, y: 0 };

  function getDataModule() {
    return AHO.CutoutDataV2 || null;
  }

  function getProfile(profileId) {
    const data = getDataModule();
    if (!data || !profileId) return null;
    return data.getProfile(profileId);
  }

  function canUseCanvas() {
    return typeof document !== 'undefined' && typeof Image !== 'undefined';
  }

  function createOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  /**
   * Menggelapkan warna hex #rrggbb sebesar factor (sekali saat pre-bake, 0 alokasi per frame).
   */
  function darkenHex(hex, factor) {
    if (!hex || hex.charAt(0) !== '#' || hex.length !== 7) return hex || SHADOW_COLOR;
    const f = Math.max(0, Math.min(1, factor));
    const r = Math.round(parseInt(hex.slice(1, 3), 16) * f);
    const g = Math.round(parseInt(hex.slice(3, 5), 16) * f);
    const b = Math.round(parseInt(hex.slice(5, 7), 16) * f);
    const hr = r < 16 ? '0' + r.toString(16) : r.toString(16);
    const hg = g < 16 ? '0' + g.toString(16) : g.toString(16);
    const hb = b < 16 ? '0' + b.toString(16) : b.toString(16);
    return '#' + hr + hg + hb;
  }

  /**
   * Cari piksel bawah sol kaki (relatif terhadap pivot py) sekali saat pre-bake.
   * Dipakai untuk boot hero yang tidak memiliki field toeAtlas.
   */
  function measureFootSoleRelY(ctx, box) {
    if (!box) return 0;
    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = box[3];
    const py = box[5];
    try {
      const data = ctx.getImageData(sx, sy, sw, sh).data;
      for (let y = sh - 1; y >= 0; y--) {
        const rowOff = y * sw * 4;
        for (let x = 0; x < sw; x++) {
          if (data[rowOff + x * 4 + 3] > 28) {
            return (sy + y) - py;
          }
        }
      }
    } catch (err) {
      // Fallback aman bila kanvas tainted (mis. file://)
    }
    return (sy + sh - 12) - py;
  }

  /**
   * Pre-bake 4 variasi atlas SEKALI saat gambar selesai decode:
   *  - normal    : atlas asli
   *  - far       : penggelapan brightness menggunakan source-atop rgba(0,0,0, 1 - b)
   *  - shadow    : siluet solid #0b0d14 menggunakan source-in (sisi dekat)
   *  - shadowFar : siluet solid #222836 menggunakan source-in (sisi jauh, tanpa double-alpha)
   */
  function prebakeEntry(entry, img, profile) {
    const w = img.naturalWidth || img.width || (profile.atlasSize ? profile.atlasSize[0] : 0);
    const h = img.naturalHeight || img.height || (profile.atlasSize ? profile.atlasSize[1] : 0);
    if (!w || !h) {
      entry.status = 'error';
      return;
    }

    const normalCanvas = createOffscreen(w, h);
    const nCtx = normalCanvas.getContext('2d');
    nCtx.drawImage(img, 0, 0, w, h);

    const b = profile.farBrightness != null ? profile.farBrightness : 0.86;
    const shadeAlpha = b < 1 ? Math.max(0, Math.min(1, 1 - b)) : 0;

    const farCanvas = createOffscreen(w, h);
    const fCtx = farCanvas.getContext('2d');
    fCtx.drawImage(normalCanvas, 0, 0);
    if (shadeAlpha > 0.001) {
      fCtx.globalCompositeOperation = 'source-atop';
      fCtx.fillStyle = 'rgba(0,0,0,' + shadeAlpha.toFixed(4) + ')';
      fCtx.fillRect(0, 0, w, h);
      fCtx.globalCompositeOperation = 'source-over';
    }

    const shadowCanvas = createOffscreen(w, h);
    const sCtx = shadowCanvas.getContext('2d');
    sCtx.drawImage(normalCanvas, 0, 0);
    sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = SHADOW_COLOR;
    sCtx.fillRect(0, 0, w, h);
    sCtx.globalCompositeOperation = 'source-over';

    const shadowFarCanvas = createOffscreen(w, h);
    const sfCtx = shadowFarCanvas.getContext('2d');
    sfCtx.drawImage(normalCanvas, 0, 0);
    sfCtx.globalCompositeOperation = 'source-in';
    sfCtx.fillStyle = SHADOW_FAR_COLOR;
    sfCtx.fillRect(0, 0, w, h);
    sfCtx.globalCompositeOperation = 'source-over';

    // Pre-compute warna joint caps (near/far/shadow) agar 0 alokasi string per frame
    const caps = profile.caps;
    let capsColors = null;
    if (caps) {
      const shBase = caps.shoulderColor || caps.color || null;
      const elBase = caps.elbowColor || caps.color || null;
      const knBase = caps.kneeColor || caps.color || null;
      capsColors = {
        shoulderNear: shBase,
        shoulderFar: shBase ? darkenHex(shBase, b) : null,
        elbowNear: elBase,
        elbowFar: elBase ? darkenHex(elBase, b) : null,
        kneeNear: knBase,
        kneeFar: knBase ? darkenHex(knBase, b) : null
      };
    }

    // Ukur dasar sol kaki sekali untuk alignment lantai presisi (khusus boot tanpa toeAtlas)
    entry.footSoleRelY = profile.toeAtlas
      ? (profile.toeAtlas[1] - profile.parts.foot[5])
      : measureFootSoleRelY(nCtx, profile.parts.foot);

    entry.normal = normalCanvas;
    entry.far = farCanvas;
    entry.shadow = shadowCanvas;
    entry.shadowFar = shadowFarCanvas;
    entry.capsColors = capsColors;
    entry.width = w;
    entry.height = h;
    entry.status = 'ready';
  }

  /**
   * Muat dan cache atlas profil cut-out (aman dipanggil berulang).
   */
  function loadProfile(profileId, onReady) {
    const profile = getProfile(profileId);
    if (!profile) return null;

    let entry = _cache[profileId];
    if (entry) {
      if (entry.status === 'ready' && typeof onReady === 'function') {
        onReady(profileId, entry);
      } else if (entry.status === 'loading' && typeof onReady === 'function') {
        entry.listeners.push(onReady);
      }
      return entry;
    }

    entry = {
      id: profileId,
      status: canUseCanvas() ? 'loading' : 'unavailable',
      normal: null,
      far: null,
      shadow: null,
      shadowFar: null,
      capsColors: null,
      footSoleRelY: 0,
      width: 0,
      height: 0,
      listeners: typeof onReady === 'function' ? [onReady] : []
    };
    _cache[profileId] = entry;

    if (!canUseCanvas()) return entry;

    const img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      try {
        prebakeEntry(entry, img, profile);
      } catch (err) {
        entry.status = 'error';
      }
      const list = entry.listeners;
      entry.listeners = [];
      for (let i = 0; i < list.length; i++) {
        list[i](profileId, entry);
      }
    };
    img.onerror = function () {
      entry.status = 'error';
      entry.listeners = [];
    };
    img.src = profile.image;
    return entry;
  }

  function isReady(profileId) {
    const entry = _cache[profileId];
    return Boolean(entry && entry.status === 'ready' && entry.normal);
  }

  function getStatus(profileId) {
    const entry = _cache[profileId];
    return entry ? entry.status : 'idle';
  }

  function isValidPoint(p) {
    return p != null && Number.isFinite(p.x) && Number.isFinite(p.y);
  }

  function copyPoint(dst, src) {
    dst.x = src.x;
    dst.y = src.y;
  }

  function toLocal(dst, pt, rootX, rootY, facing) {
    dst.x = (pt.x - rootX) * facing;
    dst.y = pt.y - rootY;
  }

  /**
   * Petakan state SkeletonV2 ke struktur sendi bind() tanpa alokasi baru.
   * Root atlas aho-cutout-v1 berada di pelvis/pangkal tulang belakang (jarak pelvis -> neck
   * terhadap Math.hypot(5, 109)), bukan di garis lantai.
   */
  function mapSkeletonToJoints(skel, out) {
    if (!skel || !isValidPoint(skel.pelvis) || !isValidPoint(skel.neck)) return null;
    if (!isValidPoint(skel.shoulderF) || !isValidPoint(skel.elbowF) || !isValidPoint(skel.wristF) ||
        !isValidPoint(skel.hipF) || !isValidPoint(skel.kneeF) || !isValidPoint(skel.ankleF) ||
        !isValidPoint(skel.shoulderB) || !isValidPoint(skel.elbowB) || !isValidPoint(skel.wristB) ||
        !isValidPoint(skel.hipB) || !isValidPoint(skel.kneeB) || !isValidPoint(skel.ankleB)) {
      return null;
    }
    const target = out || _mappedJoints;
    target.facing = skel.facing === -1 ? -1 : 1;

    copyPoint(target.root, skel.pelvis);
    copyPoint(target.neck, skel.neck);
    if (isValidPoint(skel.head)) {
      copyPoint(target.head, skel.head);
    } else {
      copyPoint(target.head, skel.neck);
    }

    target.hasHeadTop = isValidPoint(skel.headTop);
    if (target.hasHeadTop) copyPoint(target.headTop, skel.headTop);

    target.hasWeaponGrip = isValidPoint(skel.weaponGripF);
    if (target.hasWeaponGrip) copyPoint(target.weaponGrip, skel.weaponGripF);
    target.hasWeaponTip = isValidPoint(skel.weaponTipF);
    if (target.hasWeaponTip) copyPoint(target.weaponTip, skel.weaponTipF);

    target.hasPelvisAngle = Number.isFinite(skel.pelvisAngle);
    target.pelvisAngle = target.hasPelvisAngle ? skel.pelvisAngle : 0;

    // Sisi depan (F -> near)
    copyPoint(target.near.shoulder, skel.shoulderF);
    copyPoint(target.near.elbow, skel.elbowF);
    copyPoint(target.near.wrist, skel.wristF);
    target.hasNearHand = isValidPoint(skel.handF);
    if (target.hasNearHand) copyPoint(target.near.hand, skel.handF);
    copyPoint(target.near.hip, skel.hipF);
    copyPoint(target.near.knee, skel.kneeF);
    copyPoint(target.near.ankle, skel.ankleF);
    target.hasNearBall = isValidPoint(skel.ballF);
    if (target.hasNearBall) copyPoint(target.near.ball, skel.ballF);
    target.hasNearToe = isValidPoint(skel.toeF);
    if (target.hasNearToe) copyPoint(target.near.toe, skel.toeF);

    // Sisi belakang (B -> far)
    copyPoint(target.far.shoulder, skel.shoulderB);
    copyPoint(target.far.elbow, skel.elbowB);
    copyPoint(target.far.wrist, skel.wristB);
    target.hasFarHand = isValidPoint(skel.handB);
    if (target.hasFarHand) copyPoint(target.far.hand, skel.handB);
    copyPoint(target.far.hip, skel.hipB);
    copyPoint(target.far.knee, skel.kneeB);
    copyPoint(target.far.ankle, skel.ankleB);
    target.hasFarBall = isValidPoint(skel.ballB);
    if (target.hasFarBall) copyPoint(target.far.ball, skel.ballB);
    target.hasFarToe = isValidPoint(skel.toeB);
    if (target.hasFarToe) copyPoint(target.far.toe, skel.toeB);

    const skelMod = AHO.SkeletonV2;
    if (skelMod && skel.worldHeight > 0) {
      const prop = skelMod.getProportions(skel.bodyType);
      target.ankleHeightPx = prop.ankleHeight * skel.worldHeight;
      target.footBallPx = prop.footBall * skel.worldHeight;
      target.footToePx = prop.footToe * skel.worldHeight;
    } else {
      target.ankleHeightPx = 0;
      target.footBallPx = 0;
      target.footToePx = 0;
    }

    return target;
  }

  function drawTwoPointLimb(ctx, img, box, widthScaleBase, ax, ay, bx, by, rigScale, trimBottomPx) {
    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = trimBottomPx > 0 ? Math.max(4, box[3] - trimBottomPx) : box[3];
    const px = box[4];
    const py = box[5];
    const ex = box[6];
    const ey = box[7];

    const adx = ex - px;
    const ady = ey - py;
    const alen = Math.hypot(adx, ady);
    const wdx = bx - ax;
    const wdy = by - ay;
    const wlen = Math.hypot(wdx, wdy);
    if (alen < 0.001 || wlen < 0.001) return;

    const aAng = Math.atan2(ady, adx);
    const wAng = Math.atan2(wdy, wdx);
    const lenScale = wlen / alen;
    const widthScale = widthScaleBase * rigScale;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(wAng);
    ctx.scale(lenScale, widthScale);
    ctx.rotate(-aAng);
    ctx.drawImage(img, sx, sy, sw, sh, sx - px, sy - py, sw, sh);
    ctx.restore();
  }

  function drawSinglePart(ctx, img, box, scaleArr, x, y, rot, shearX, rigScale) {
    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = box[3];
    const px = box[4];
    const py = box[5];
    const scX = (typeof scaleArr === 'number' ? scaleArr : scaleArr[0]) * rigScale;
    const scY = (typeof scaleArr === 'number' ? scaleArr : scaleArr[1]) * rigScale;

    ctx.save();
    ctx.translate(x, y);
    if (rot !== 0) ctx.rotate(rot);
    if (shearX !== 0) ctx.transform(1, 0, shearX, 1, 0, 0);
    ctx.scale(scX, scY);
    ctx.drawImage(img, sx, sy, sw, sh, sx - px, sy - py, sw, sh);
    ctx.restore();
  }

  function drawJointCap(ctx, x, y, r, color) {
    if (!color || r <= 0.1) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function resolveCapColor(baseNear, baseFar, isFar, isShadow) {
    if (isShadow) return isFar ? SHADOW_FAR_COLOR : SHADOW_COLOR;
    return isFar ? baseFar : baseNear;
  }

  function drawFootPart(ctx, img, profile, entry, anPt, blPt, hasBall, toPt, hasToe, ankleHPx, footBallPx, rigScale) {
    const box = profile.parts.foot;
    const sc = profile.scale.foot;
    const toeAtlas = profile.toeAtlas;
    if (!box || !sc) return;

    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = box[3];
    const px = box[4];
    const py = box[5];
    const scX = (typeof sc === 'number' ? sc : sc[0]) * rigScale;
    const scY = (typeof sc === 'number' ? sc : sc[1]) * rigScale;

    let footRot = 0;
    if (hasBall && ankleHPx > 0.1 && footBallPx > 0.1) {
      const neutralAng = Math.atan2(ankleHPx, footBallPx);
      const curAng = Math.atan2(blPt.y - anPt.y, blPt.x - anPt.x);
      footRot = curAng - neutralAng;
    } else if (hasToe && toeAtlas) {
      const tdx = (toeAtlas[0] - px) * scX;
      const tdy = (toeAtlas[1] - py) * scY;
      const neutralToeAng = Math.atan2(tdy, tdx);
      const curToeAng = Math.atan2(toPt.y - anPt.y, toPt.x - anPt.x);
      footRot = curToeAng - neutralToeAng;
    } else if (hasToe) {
      const dx = toPt.x - anPt.x;
      const dy = toPt.y - anPt.y;
      if (Math.hypot(dx, dy) > 0.1) {
        const neutralAng = ankleHPx > 0.1 ? Math.atan2(ankleHPx, Math.max(10, Math.abs(dx))) : 0;
        footRot = Math.atan2(dy, dx) - neutralAng;
      }
    }

    while (footRot > Math.PI) footRot -= Math.PI * 2;
    while (footRot < -Math.PI) footRot += Math.PI * 2;

    // Geser pivot kaki ke atas agar sol bawah menapak rata di lantai & pergelangan tetap koaksial.
    const soleRelY = toeAtlas ? (toeAtlas[1] - py) : entry.footSoleRelY;
    const soleBelowPiv = soleRelY * scY;
    const cuffSlide = (soleBelowPiv > 0 && ankleHPx > 0.1) ? Math.max(0, soleBelowPiv - ankleHPx) : 0;

    // Hanya potong silinder betis berlebih untuk manekin polos (yang punya toeAtlas).
    // Boot hero (Andre & Yaya) sudah berbentuk sepatu pendek jadi jangan potong tali/kerah boot.
    let effSy = sy;
    let effSh = sh;
    if (toeAtlas && scY > 0.001 && ankleHPx > 0.1) {
      const cutAtlasY = Math.max(0, Math.min(sh - 4, Math.round((toeAtlas[1] - sy) - (ankleHPx / scY) * 1.28)));
      effSy = sy + cutAtlasY;
      effSh = sh - cutAtlasY;
    }

    ctx.save();
    ctx.translate(anPt.x, anPt.y);
    if (footRot !== 0) ctx.rotate(footRot);
    if (cuffSlide > 0.01) ctx.translate(0, -cuffSlide);
    ctx.scale(scX, scY);
    ctx.drawImage(img, sx, effSy, sw, effSh, sx - px, effSy - py, sw, effSh);
    ctx.restore();
  }

  function drawHandPart(ctx, img, profile, elPt, wrPt, hdPt, hasHand, rigScale, trimTopPx) {
    const box = profile.parts.hand;
    const sc = profile.scale.hand;
    if (!box || !sc) return;

    let ang = 0;
    if (hasHand) {
      const dx = hdPt.x - wrPt.x;
      const dy = hdPt.y - wrPt.y;
      if (Math.hypot(dx, dy) > 0.001) {
        ang = Math.atan2(dy, dx) - Math.PI * 0.5;
      }
    } else {
      const dx = wrPt.x - elPt.x;
      const dy = wrPt.y - elPt.y;
      if (Math.hypot(dx, dy) > 0.001) {
        ang = Math.atan2(dy, dx) - Math.PI * 0.5;
      }
    }

    if (trimTopPx > 0) {
      const sx = box[0];
      const sy = box[1];
      const sw = box[2];
      const sh = box[3];
      const px = box[4];
      const py = box[5];
      const cut = Math.min(sh - 4, trimTopPx);
      const effSy = sy + cut;
      const effSh = sh - cut;
      const scX = (typeof sc === 'number' ? sc : sc[0]) * rigScale;
      const scY = (typeof sc === 'number' ? sc : sc[1]) * rigScale;
      ctx.save();
      ctx.translate(wrPt.x, wrPt.y);
      if (ang !== 0) ctx.rotate(ang);
      ctx.scale(scX, scY);
      ctx.drawImage(img, sx, effSy, sw, effSh, sx - px, effSy - py, sw, effSh);
      ctx.restore();
      return;
    }

    drawSinglePart(ctx, img, box, sc, wrPt.x, wrPt.y, ang, 0, rigScale);
  }

  /**
   * Iris cape Andre per `capeSlicePx` dengan gelombang sinus lembut mengikuti fase & batas `capeMaxDrop`.
   * Tanpa ctx.clip() dan tanpa alokasi per frame.
   */
  function drawSlicedCape(ctx, img, profile, x, y, rot, rigScale, time, maxFloorLocalY) {
    const box = profile.parts.cape;
    const sc = profile.scale.cape;
    if (!box || !sc) return;

    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = box[3];
    const px = box[4];
    const py = box[5];
    const scX = sc[0] * rigScale;
    const scY = sc[1] * rigScale;

    const slicePx = profile.capeSlicePx || 18;
    const maxDrop = Math.min(sh, profile.capeMaxDrop || sh);

    // Kurangi rotasi keras saat rebah agar jubah tidak tenggelam menembus lantai
    const capeRot = rot * 0.58;

    ctx.save();
    ctx.translate(x, y);
    if (capeRot !== 0) ctx.rotate(capeRot);
    ctx.scale(scX, scY);

    const hasFloor = Number.isFinite(maxFloorLocalY);
    const cosR = Math.cos(capeRot);
    const sinR = Math.sin(capeRot);
    const amp = 8;

    for (let dy = 0; dy < maxDrop; dy += slicePx) {
      const sliceH = Math.min(slicePx, maxDrop - dy);
      const frac = maxDrop > 1 ? dy / maxDrop : 0;
      const waveX = Math.sin(time * 2.8 - frac * 3.8) * (frac * amp) - frac * 14;
      const drawX = sx - px + waveX;
      const drawY = sy + dy - py;

      // Clamp lembut di atas garis lantai (saat crouch / knockdown)
      if (hasFloor) {
        const worldStripBot = y + (drawX * sinR + (drawY + sliceH) * cosR) * scY;
        if (worldStripBot > maxFloorLocalY) {
          if (dy > slicePx * 2) break;
        }
      }

      // +2px overlap tipis agar tidak muncul garis retak antar irisan pada mode shadow/zoom
      const drawH = sliceH + (dy + sliceH < maxDrop ? 2 : 0);
      ctx.drawImage(img, sx, sy + dy, sw, drawH, drawX, drawY, sw, drawH);
    }

    ctx.restore();
  }

  /**
   * Gambar senjata hero (star_staff / scythe) terkunci pada weaponGripF -> weaponTipF
   * atau fallback farWrist -> farElbow bila anchor senjata tidak tersedia.
   */
  function drawHeroWeapon(ctx, img, profile, partName, gripX, gripY, angRad, rigScale) {
    const box = profile.parts[partName];
    const sc = profile.scale[partName];
    if (!box || !sc) return;
    // Atlas staff/scythe menghadap ke atas (-PI/2), sehingga tambah +PI/2 agar ujung senjata menghadap angRad
    drawSinglePart(ctx, img, box, sc, gripX, gripY, angRad + Math.PI * 0.5, 0, rigScale);
  }

  function resolveHeroWeaponMode(profileId, opt) {
    const w = opt && opt.weapon;
    if (!w || w === 'none') return null;
    if (profileId === 'andre' && (w === 'star_staff' || w === 'staff')) return 'staff';
    if (profileId === 'yaya_killer' && w === 'scythe') return 'scythe';
    return null;
  }

  function drawLegComposite(ctx, img, profile, entry, isFar, isShadow, rigScale, hp, kn, an, bl, hasBall, to, hasToe, ankleHPx, footBallPx) {
    const parts = profile.parts;
    const scales = profile.scale;
    const caps = profile.caps;
    const cc = entry.capsColors;

    drawTwoPointLimb(ctx, img, parts.thigh, scales.thigh, hp.x, hp.y, kn.x, kn.y, rigScale);
    drawFootPart(ctx, img, profile, entry, an, bl, hasBall, to, hasToe, ankleHPx, footBallPx, rigScale);
    const calfTrimBottom = !profile.toeAtlas
      ? Math.max(0, parts.calf[3] - ((parts.calf[7] - parts.calf[1]) + 3))
      : 0;
    drawTwoPointLimb(ctx, img, parts.calf, scales.calf, kn.x, kn.y, an.x, an.y, rigScale, calfTrimBottom);

    if (caps && cc && caps.knee > 0) {
      const col = resolveCapColor(cc.kneeNear, cc.kneeFar, isFar, isShadow);
      if (col) drawJointCap(ctx, kn.x, kn.y, caps.knee * rigScale, col);
    }
  }

  function drawArmComposite(ctx, img, profile, entry, isFar, isShadow, rigScale, sh, el, wr, hd, hasHand, skipHand, handBehindLower) {
    const parts = profile.parts;
    const scales = profile.scale;
    const caps = profile.caps;
    const cc = entry.capsColors;

    drawTwoPointLimb(ctx, img, parts.upper, scales.upper, sh.x, sh.y, el.x, el.y, rigScale);
    if (caps && cc && caps.shoulder > 0) {
      const col = resolveCapColor(cc.shoulderNear, cc.shoulderFar, isFar, isShadow);
      if (col) drawJointCap(ctx, sh.x, sh.y, caps.shoulder * rigScale, col);
    }
    if (!skipHand && handBehindLower) {
      drawHandPart(ctx, img, profile, el, wr, hd, hasHand, rigScale, 0);
    }
    drawTwoPointLimb(ctx, img, parts.lower, scales.lower, el.x, el.y, wr.x, wr.y, rigScale);
    if (caps && cc && caps.elbow > 0) {
      const col = resolveCapColor(cc.elbowNear, cc.elbowFar, isFar, isShadow);
      if (col) drawJointCap(ctx, el.x, el.y, caps.elbow * rigScale, col);
    }
    if (!skipHand && !handBehindLower) {
      drawHandPart(ctx, img, profile, el, wr, hd, hasHand, rigScale, 0);
    }
  }

  function drawBoneLine(ctx, ax, ay, bx, by) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  function drawJointDot(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDebugOverlay(ctx, rootX, rootY, facing, neck, head, nJ, fJ) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Sisi jauh
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.lineWidth = 2;
    toLocal(_ptA, fJ.hip, rootX, rootY, facing);
    toLocal(_ptB, fJ.knee, rootX, rootY, facing);
    drawBoneLine(ctx, _ptA.x, _ptA.y, _ptB.x, _ptB.y);
    toLocal(_ptA, fJ.ankle, rootX, rootY, facing);
    drawBoneLine(ctx, _ptB.x, _ptB.y, _ptA.x, _ptA.y);
    toLocal(_ptA, fJ.shoulder, rootX, rootY, facing);
    toLocal(_ptB, fJ.elbow, rootX, rootY, facing);
    drawBoneLine(ctx, _ptA.x, _ptA.y, _ptB.x, _ptB.y);
    toLocal(_ptA, fJ.wrist, rootX, rootY, facing);
    drawBoneLine(ctx, _ptB.x, _ptB.y, _ptA.x, _ptA.y);

    ctx.fillStyle = '#cbd5e1';
    toLocal(_ptA, fJ.hip, rootX, rootY, facing); drawJointDot(ctx, _ptA.x, _ptA.y, 2.5);
    toLocal(_ptA, fJ.knee, rootX, rootY, facing); drawJointDot(ctx, _ptA.x, _ptA.y, 2.5);
    toLocal(_ptA, fJ.ankle, rootX, rootY, facing); drawJointDot(ctx, _ptA.x, _ptA.y, 2.5);
    toLocal(_ptA, fJ.shoulder, rootX, rootY, facing); drawJointDot(ctx, _ptA.x, _ptA.y, 2.5);
    toLocal(_ptA, fJ.elbow, rootX, rootY, facing); drawJointDot(ctx, _ptA.x, _ptA.y, 2.5);
    toLocal(_ptA, fJ.wrist, rootX, rootY, facing); drawJointDot(ctx, _ptA.x, _ptA.y, 2.3);

    // Tulang belakang & kepala
    ctx.strokeStyle = '#f5c442';
    ctx.lineWidth = 2.4;
    drawBoneLine(ctx, 0, 0, neck.x, neck.y);
    drawBoneLine(ctx, neck.x, neck.y, head.x, head.y);

    // Sisi dekat
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    toLocal(_locHp, nJ.hip, rootX, rootY, facing);
    toLocal(_locKn, nJ.knee, rootX, rootY, facing);
    toLocal(_locAn, nJ.ankle, rootX, rootY, facing);
    drawBoneLine(ctx, _locHp.x, _locHp.y, _locKn.x, _locKn.y);
    drawBoneLine(ctx, _locKn.x, _locKn.y, _locAn.x, _locAn.y);
    if (isValidPoint(nJ.toe)) {
      toLocal(_locTo, nJ.toe, rootX, rootY, facing);
      drawBoneLine(ctx, _locAn.x, _locAn.y, _locTo.x, _locTo.y);
    }
    toLocal(_locSh, nJ.shoulder, rootX, rootY, facing);
    toLocal(_locEl, nJ.elbow, rootX, rootY, facing);
    toLocal(_locWr, nJ.wrist, rootX, rootY, facing);
    drawBoneLine(ctx, _locSh.x, _locSh.y, _locEl.x, _locEl.y);
    drawBoneLine(ctx, _locEl.x, _locEl.y, _locWr.x, _locWr.y);

    ctx.fillStyle = '#f5c442';
    drawJointDot(ctx, 0, 0, 3.6);
    drawJointDot(ctx, neck.x, neck.y, 3.2);
    drawJointDot(ctx, head.x, head.y, 3.0);

    ctx.fillStyle = '#38bdf8';
    drawJointDot(ctx, _locHp.x, _locHp.y, 3.0);
    drawJointDot(ctx, _locKn.x, _locKn.y, 3.0);
    drawJointDot(ctx, _locAn.x, _locAn.y, 3.0);
    drawJointDot(ctx, _locSh.x, _locSh.y, 3.0);
    drawJointDot(ctx, _locEl.x, _locEl.y, 3.0);
    drawJointDot(ctx, _locWr.x, _locWr.y, 2.8);

    ctx.restore();
  }

  function bindMannequin(ctx, profile, entry, joints, opt, imgNear, imgFar, isShadow, rigScale, facing, torsoRot, pelvisRot, headRot) {
    const rootX = joints.root.x;
    const rootY = joints.root.y;
    const nJ = joints.near;
    const fJ = joints.far;
    const offsets = profile.offset;
    const torsoOffX = offsets && offsets.torso ? offsets.torso[0] * rigScale : 0;
    const torsoOffY = offsets && offsets.torso ? offsets.torso[1] * rigScale : 0;
    const pelvisOffX = offsets && offsets.pelvis ? offsets.pelvis[0] * rigScale : 0;
    const pelvisOffY = offsets && offsets.pelvis ? offsets.pelvis[1] * rigScale : 0;
    const neckOffX = offsets && offsets.neck ? offsets.neck[0] * rigScale : 0;
    const neckOffY = offsets && offsets.neck ? offsets.neck[1] * rigScale : 0;
    const torsoShear = profile.torsoShear || 0;
    const ankleHPx = joints.ankleHeightPx || 0;
    const footBallPx = joints.footBallPx || 0;
    const cosT = Math.cos(torsoRot);
    const sinT = Math.sin(torsoRot);

    const order = profile.drawOrder || DEFAULT_DRAW_ORDER;
    const parts = profile.parts;
    const scales = profile.scale;

    for (let i = 0; i < order.length; i++) {
      const layer = order[i];

      if (layer === 'farLeg') {
        toLocal(_locHp, fJ.hip, rootX, rootY, facing);
        toLocal(_locKn, fJ.knee, rootX, rootY, facing);
        toLocal(_locAn, fJ.ankle, rootX, rootY, facing);
        const fHasBall = isValidPoint(fJ.ball);
        const fHasToe = isValidPoint(fJ.toe);
        if (fHasBall) toLocal(_locBl, fJ.ball, rootX, rootY, facing);
        if (fHasToe) toLocal(_locTo, fJ.toe, rootX, rootY, facing);
        drawLegComposite(ctx, imgFar, profile, entry, true, isShadow, rigScale, _locHp, _locKn, _locAn, _locBl, fHasBall, _locTo, fHasToe, ankleHPx, footBallPx);
      } else if (layer === 'farArm') {
        toLocal(_locSh, fJ.shoulder, rootX, rootY, facing);
        toLocal(_locEl, fJ.elbow, rootX, rootY, facing);
        toLocal(_locWr, fJ.wrist, rootX, rootY, facing);
        const fHasHand = isValidPoint(fJ.hand);
        if (fHasHand) toLocal(_locHd, fJ.hand, rootX, rootY, facing);
        drawArmComposite(ctx, imgFar, profile, entry, true, isShadow, rigScale, _locSh, _locEl, _locWr, _locHd, fHasHand, false);
      } else if (layer === 'pelvis') {
        const cp = Math.cos(pelvisRot);
        const sp = Math.sin(pelvisRot);
        drawSinglePart(ctx, imgNear, parts.pelvis, scales.pelvis, pelvisOffX * cp - pelvisOffY * sp, pelvisOffX * sp + pelvisOffY * cp, pelvisRot, 0, rigScale);
      } else if (layer === 'nearLeg') {
        toLocal(_locHp, nJ.hip, rootX, rootY, facing);
        toLocal(_locKn, nJ.knee, rootX, rootY, facing);
        toLocal(_locAn, nJ.ankle, rootX, rootY, facing);
        const nHasBall = isValidPoint(nJ.ball);
        const nHasToe = isValidPoint(nJ.toe);
        if (nHasBall) toLocal(_locBl, nJ.ball, rootX, rootY, facing);
        if (nHasToe) toLocal(_locTo, nJ.toe, rootX, rootY, facing);
        drawLegComposite(ctx, imgNear, profile, entry, false, isShadow, rigScale, _locHp, _locKn, _locAn, _locBl, nHasBall, _locTo, nHasToe, ankleHPx, footBallPx);
      } else if (layer === 'head') {
        drawSinglePart(ctx, imgNear, parts.head, scales.head, _locNeck.x + (neckOffX * cosT - neckOffY * sinT), _locNeck.y + (neckOffX * sinT + neckOffY * cosT), headRot, 0, rigScale);
      } else if (layer === 'torso') {
        drawSinglePart(ctx, imgNear, parts.torso, scales.torso, torsoOffX * cosT - torsoOffY * sinT, torsoOffX * sinT + torsoOffY * cosT, torsoRot, torsoShear, rigScale);
      } else if (layer === 'nearArm') {
        toLocal(_locSh, nJ.shoulder, rootX, rootY, facing);
        toLocal(_locEl, nJ.elbow, rootX, rootY, facing);
        toLocal(_locWr, nJ.wrist, rootX, rootY, facing);
        const nHasHand = isValidPoint(nJ.hand);
        if (nHasHand) toLocal(_locHd, nJ.hand, rootX, rootY, facing);
        drawArmComposite(ctx, imgNear, profile, entry, false, isShadow, rigScale, _locSh, _locEl, _locWr, _locHd, nHasHand, false);
      }
    }
  }

  /**
   * Re-anchor pangkal lengan hero ke shoulderSocket (ikut rotasi torso) lalu
   * hitung 2-bone IK ringan dari socket -> wristTarget memakai scratch buffer
   * (0 alokasi per frame, arah tekuk mengikuti elbow asli, jarak di-clamp aman).
   */
  function solveHeroArmSocketIK(socketArr, cosT, sinT, rigScale, origEl, origWr, outSh, outEl, outWr) {
    const data = getDataModule();
    const lengths = data && data.LENGTHS ? data.LENGTHS : null;
    const L1 = ((lengths && lengths.upper) || 64) * rigScale;
    const L2 = ((lengths && lengths.lower) || 64) * rigScale;

    const sOffX = socketArr[0] * rigScale;
    const sOffY = socketArr[1] * rigScale;
    const shX = sOffX * cosT - sOffY * sinT;
    const shY = sOffX * sinT + sOffY * cosT;

    const wx = origWr.x;
    const wy = origWr.y;
    const dx = wx - shX;
    const dy = wy - shY;
    const rawD = Math.hypot(dx, dy);
    const minD = Math.abs(L1 - L2) + 0.5;
    const maxD = L1 + L2 - 0.5;
    const d = rawD < minD ? minD : (rawD > maxD ? maxD : rawD);

    const baseAng = rawD > 1e-5 ? Math.atan2(dy, dx) : Math.PI * 0.5;
    const denom = 2 * L1 * d;
    let cosA = denom > 1e-5 ? (L1 * L1 + d * d - L2 * L2) / denom : 1;
    if (cosA < -1) cosA = -1;
    else if (cosA > 1) cosA = 1;
    const angA = Math.acos(cosA);

    // Tentukan arah tekuk siku mengikuti cross product (wrist - sh) x (elbow - sh)
    const cross = dx * (origEl.y - shY) - dy * (origEl.x - shX);
    const bendSign = cross >= 0 ? 1 : -1;
    const upperAng = baseAng + bendSign * angA;

    outSh.x = shX;
    outSh.y = shY;
    outEl.x = shX + Math.cos(upperAng) * L1;
    outEl.y = shY + Math.sin(upperAng) * L1;

    if (rawD > 1e-5 && (rawD < minD || rawD > maxD)) {
      const k = d / rawD;
      outWr.x = shX + dx * k;
      outWr.y = shY + dy * k;
    } else {
      outWr.x = wx;
      outWr.y = wy;
    }
  }

  function bindAndre(ctx, profile, entry, joints, opt, imgNear, imgFar, isShadow, rigScale, facing, torsoRot, pelvisRot, headRot) {
    const rootX = joints.root.x;
    const rootY = joints.root.y;
    const nJ = joints.near; // SkeletonV2 F (memegang senjata)
    const fJ = joints.far;  // SkeletonV2 B
    const parts = profile.parts;
    const scales = profile.scale;
    const offsets = profile.offset;
    const sockets = profile.shoulderSocket;
    const time = (opt && opt.time != null) ? opt.time : 0;
    const ankleHPx = joints.ankleHeightPx || 0;
    const footBallPx = joints.footBallPx || 0;
    const maxFloorLocalY = (opt && opt.floorY != null) ? (opt.floorY - rootY - 2) : Infinity;

    const cosT = Math.cos(torsoRot);
    const sinT = Math.sin(torsoRot);
    const cosH = Math.cos(headRot);
    const sinH = Math.sin(headRot);

    // 1. cape (diiris per capeSlicePx dengan gelombang sinus lembut & batas capeMaxDrop)
    const capeOffX = offsets.cape[0] * rigScale;
    const capeOffY = offsets.cape[1] * rigScale;
    drawSlicedCape(
      ctx,
      isShadow ? imgFar : imgNear,
      profile,
      capeOffX * cosT - capeOffY * sinT,
      capeOffX * sinT + capeOffY * cosT,
      torsoRot,
      rigScale,
      time,
      maxFloorLocalY
    );

    // 2. farArm (belakang torso, gelap) <- target lengan F (memegang senjata)
    toLocal(_locEl, nJ.elbow, rootX, rootY, facing);
    toLocal(_locWr, nJ.wrist, rootX, rootY, facing);
    if (sockets && sockets.far) {
      solveHeroArmSocketIK(sockets.far, cosT, sinT, rigScale, _locEl, _locWr, _locSh, _locEl, _locWr);
    } else {
      toLocal(_locSh, nJ.shoulder, rootX, rootY, facing);
    }
    const fHasHand = isValidPoint(nJ.hand);
    if (fHasHand) toLocal(_locHd, nJ.hand, rootX, rootY, facing);
    drawArmComposite(ctx, imgFar, profile, entry, true, isShadow, rigScale, _locSh, _locEl, _locWr, _locHd, fHasHand, false, true);
    // Simpan posisi tangan penggenggam (farHand) di _ptA/_ptB sebelum scratch dipakai layer lain
    _ptA.x = _locEl.x; _ptA.y = _locEl.y;
    _ptB.x = _locWr.x; _ptB.y = _locWr.y;

    // 3. farLeg
    toLocal(_locHp, fJ.hip, rootX, rootY, facing);
    toLocal(_locKn, fJ.knee, rootX, rootY, facing);
    toLocal(_locAn, fJ.ankle, rootX, rootY, facing);
    const fHasBall = isValidPoint(fJ.ball);
    const fHasToe = isValidPoint(fJ.toe);
    if (fHasBall) toLocal(_locBl, fJ.ball, rootX, rootY, facing);
    if (fHasToe) toLocal(_locTo, fJ.toe, rootX, rootY, facing);
    drawLegComposite(ctx, imgFar, profile, entry, true, isShadow, rigScale, _locHp, _locKn, _locAn, _locBl, fHasBall, _locTo, fHasToe, ankleHPx, footBallPx);

    // 4. nearLeg
    toLocal(_locHp, nJ.hip, rootX, rootY, facing);
    toLocal(_locKn, nJ.knee, rootX, rootY, facing);
    toLocal(_locAn, nJ.ankle, rootX, rootY, facing);
    const nHasBall = isValidPoint(nJ.ball);
    const nHasToe = isValidPoint(nJ.toe);
    if (nHasBall) toLocal(_locBl, nJ.ball, rootX, rootY, facing);
    if (nHasToe) toLocal(_locTo, nJ.toe, rootX, rootY, facing);
    drawLegComposite(ctx, imgNear, profile, entry, false, isShadow, rigScale, _locHp, _locKn, _locAn, _locBl, nHasBall, _locTo, nHasToe, ankleHPx, footBallPx);

    // 5. tails (ekor mantel di pangkal pinggul, ikut rotasi campuran pelvis/torso)
    const tailsRot = pelvisRot * 0.68 + torsoRot * 0.32;
    const ct = Math.cos(tailsRot);
    const st = Math.sin(tailsRot);
    const tailsOffX = offsets.tails[0] * rigScale;
    const tailsOffY = offsets.tails[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.tails, scales.tails, tailsOffX * ct - tailsOffY * st, tailsOffX * st + tailsOffY * ct, tailsRot, 0, rigScale);

    // 6. head
    const neckOffX = offsets.neck[0] * rigScale;
    const neckOffY = offsets.neck[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.head, scales.head, _locNeck.x + (neckOffX * cosT - neckOffY * sinT), _locNeck.y + (neckOffX * sinT + neckOffY * cosT), headRot, 0, rigScale);

    // 7. torso
    const torsoOffX = offsets.torso[0] * rigScale;
    const torsoOffY = offsets.torso[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.torso, scales.torso, torsoOffX * cosT - torsoOffY * sinT, torsoOffX * sinT + torsoOffY * cosT, torsoRot, profile.torsoShear || 0, rigScale);

    // 8. crown (melayang tipis di atas neck dengan bobbing sinus halus)
    const bob = Math.sin(time * 3.1) * 2.2 * rigScale;
    const crOffX = offsets.crownAboveNeck[0] * rigScale;
    const crOffY = offsets.crownAboveNeck[1] * rigScale + bob;
    drawSinglePart(ctx, imgNear, parts.crown, scales.crown, _locNeck.x + (crOffX * cosH - crOffY * sinH), _locNeck.y + (crOffX * sinH + crOffY * cosH), headRot, 0, rigScale);

    // 9. staff (weaponGripF -> weaponTipF) + gambar ulang farHand di atas gagang
    const weaponPart = resolveHeroWeaponMode('andre', opt);
    if (weaponPart) {
      const useAnchor = joints.hasWeaponGrip && joints.hasWeaponTip;
      if (useAnchor) {
        toLocal(_locWGrip, joints.weaponGrip, rootX, rootY, facing);
        toLocal(_locWTip, joints.weaponTip, rootX, rootY, facing);
        const wAng = Math.atan2(_locWTip.y - _locWGrip.y, _locWTip.x - _locWGrip.x);
        drawHeroWeapon(ctx, imgNear, profile, weaponPart, _locWGrip.x, _locWGrip.y, wAng, rigScale);
      } else {
        const fbAng = Math.atan2(_ptB.y - _ptA.y, _ptB.x - _ptA.x);
        drawHeroWeapon(ctx, imgFar, profile, weaponPart, _ptB.x, _ptB.y, fbAng, rigScale);
      }
      drawHandPart(ctx, imgFar, profile, _ptA, _ptB, _locHd, fHasHand, rigScale, 34);
    }

    // 10. nearArm (depan torso, terang) <- target lengan B
    toLocal(_locEl, fJ.elbow, rootX, rootY, facing);
    toLocal(_locWr, fJ.wrist, rootX, rootY, facing);
    if (sockets && sockets.near) {
      solveHeroArmSocketIK(sockets.near, cosT, sinT, rigScale, _locEl, _locWr, _locSh, _locEl, _locWr);
    } else {
      toLocal(_locSh, fJ.shoulder, rootX, rootY, facing);
    }
    const nHasHand = isValidPoint(fJ.hand);
    if (nHasHand) toLocal(_locHd, fJ.hand, rootX, rootY, facing);
    drawArmComposite(ctx, imgNear, profile, entry, false, isShadow, rigScale, _locSh, _locEl, _locWr, _locHd, nHasHand, false, true);
  }

  function bindYaya(ctx, profile, entry, joints, opt, imgNear, imgFar, isShadow, rigScale, facing, torsoRot, pelvisRot, headRot) {
    const rootX = joints.root.x;
    const rootY = joints.root.y;
    const nJ = joints.near; // SkeletonV2 F (memegang senjata)
    const fJ = joints.far;  // SkeletonV2 B
    const parts = profile.parts;
    const scales = profile.scale;
    const offsets = profile.offset;
    const sockets = profile.shoulderSocket;
    const time = (opt && opt.time != null) ? opt.time : 0;
    const ankleHPx = joints.ankleHeightPx || 0;
    const footBallPx = joints.footBallPx || 0;

    const cosT = Math.cos(torsoRot);
    const sinT = Math.sin(torsoRot);
    const cosH = Math.cos(headRot);
    const sinH = Math.sin(headRot);

    // 1. wingBack & wingFront (2 lapis memakai part wing bersih, 0 ctx.clip!)
    const wOffX = offsets.wing[0] * rigScale;
    const wOffY = offsets.wing[1] * rigScale;
    const wbDx = offsets.wingBack[0] * rigScale;
    const wbDy = offsets.wingBack[1] * rigScale;
    const baseWingX = wOffX * cosT - wOffY * sinT;
    const baseWingY = wOffX * sinT + wOffY * cosT;
    const flapBack = Math.sin(time * 2.6 + 0.5) * 0.08;
    const flapFront = Math.sin(time * 2.6) * 0.095;

    drawSinglePart(
      ctx,
      imgFar,
      parts.wing,
      scales.wingBack,
      baseWingX + (wbDx * cosT - wbDy * sinT),
      baseWingY + (wbDx * sinT + wbDy * cosT),
      torsoRot + flapBack,
      0,
      rigScale
    );
    drawSinglePart(
      ctx,
      isShadow ? imgFar : imgNear,
      parts.wing,
      scales.wingFront,
      baseWingX,
      baseWingY,
      torsoRot + flapFront,
      0,
      rigScale
    );

    // 2. farArm (belakang torso, gelap) <- target lengan F (memegang senjata)
    toLocal(_locEl, nJ.elbow, rootX, rootY, facing);
    toLocal(_locWr, nJ.wrist, rootX, rootY, facing);
    if (sockets && sockets.far) {
      solveHeroArmSocketIK(sockets.far, cosT, sinT, rigScale, _locEl, _locWr, _locSh, _locEl, _locWr);
    } else {
      toLocal(_locSh, nJ.shoulder, rootX, rootY, facing);
    }
    const fHasHand = isValidPoint(nJ.hand);
    if (fHasHand) toLocal(_locHd, nJ.hand, rootX, rootY, facing);
    drawArmComposite(ctx, imgFar, profile, entry, true, isShadow, rigScale, _locSh, _locEl, _locWr, _locHd, fHasHand, false);
    _ptA.x = _locEl.x; _ptA.y = _locEl.y;
    _ptB.x = _locWr.x; _ptB.y = _locWr.y;

    // 3. farLeg
    toLocal(_locHp, fJ.hip, rootX, rootY, facing);
    toLocal(_locKn, fJ.knee, rootX, rootY, facing);
    toLocal(_locAn, fJ.ankle, rootX, rootY, facing);
    const fHasBall = isValidPoint(fJ.ball);
    const fHasToe = isValidPoint(fJ.toe);
    if (fHasBall) toLocal(_locBl, fJ.ball, rootX, rootY, facing);
    if (fHasToe) toLocal(_locTo, fJ.toe, rootX, rootY, facing);
    drawLegComposite(ctx, imgFar, profile, entry, true, isShadow, rigScale, _locHp, _locKn, _locAn, _locBl, fHasBall, _locTo, fHasToe, ankleHPx, footBallPx);

    // 4. nearLeg
    toLocal(_locHp, nJ.hip, rootX, rootY, facing);
    toLocal(_locKn, nJ.knee, rootX, rootY, facing);
    toLocal(_locAn, nJ.ankle, rootX, rootY, facing);
    const nHasBall = isValidPoint(nJ.ball);
    const nHasToe = isValidPoint(nJ.toe);
    if (nHasBall) toLocal(_locBl, nJ.ball, rootX, rootY, facing);
    if (nHasToe) toLocal(_locTo, nJ.toe, rootX, rootY, facing);
    drawLegComposite(ctx, imgNear, profile, entry, false, isShadow, rigScale, _locHp, _locKn, _locAn, _locBl, nHasBall, _locTo, nHasToe, ankleHPx, footBallPx);

    // 5. skirt
    const skirtRot = pelvisRot * 0.72 + torsoRot * 0.28;
    const cs = Math.cos(skirtRot);
    const ss = Math.sin(skirtRot);
    const skOffX = offsets.skirt[0] * rigScale;
    const skOffY = offsets.skirt[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.skirt, scales.skirt, skOffX * cs - skOffY * ss, skOffX * ss + skOffY * cs, skirtRot, 0, rigScale);

    // 6. ponytail (di belakang kepala, berayun sinus lembut)
    const ptSway = Math.sin(time * 2.9 - 0.5) * 0.075;
    const ptOffX = offsets.ponytail[0] * rigScale;
    const ptOffY = offsets.ponytail[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.ponytail, scales.ponytail, _locNeck.x + (ptOffX * cosH - ptOffY * sinH), _locNeck.y + (ptOffX * sinH + ptOffY * cosH), headRot + ptSway, 0, rigScale);

    // 7. head (di belakang torso agar kerah emas menutup pangkal leher tanpa celah)
    const neckOffX = offsets.neck[0] * rigScale;
    const neckOffY = offsets.neck[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.head, scales.head, _locNeck.x + (neckOffX * cosT - neckOffY * sinT), _locNeck.y + (neckOffX * sinT + neckOffY * cosT), headRot, 0, rigScale);

    // 8. torso
    const torsoOffX = offsets.torso[0] * rigScale;
    const torsoOffY = offsets.torso[1] * rigScale;
    drawSinglePart(ctx, imgNear, parts.torso, scales.torso, torsoOffX * cosT - torsoOffY * sinT, torsoOffX * sinT + torsoOffY * cosT, torsoRot, profile.torsoShear || 0, rigScale);

    // 9. scythe (weaponGripF -> weaponTipF) + gambar ulang farHand di atas gagang
    const weaponPart = resolveHeroWeaponMode('yaya_killer', opt);
    if (weaponPart) {
      const useAnchor = joints.hasWeaponGrip && joints.hasWeaponTip;
      if (useAnchor) {
        toLocal(_locWGrip, joints.weaponGrip, rootX, rootY, facing);
        toLocal(_locWTip, joints.weaponTip, rootX, rootY, facing);
        const wAng = Math.atan2(_locWTip.y - _locWGrip.y, _locWTip.x - _locWGrip.x);
        drawHeroWeapon(ctx, imgNear, profile, weaponPart, _locWGrip.x, _locWGrip.y, wAng, rigScale);
      } else {
        const fbAng = Math.atan2(_ptB.y - _ptA.y, _ptB.x - _ptA.x);
        drawHeroWeapon(ctx, imgFar, profile, weaponPart, _ptB.x, _ptB.y, fbAng, rigScale);
      }
      drawHandPart(ctx, imgFar, profile, _ptA, _ptB, _locHd, fHasHand, rigScale);
    }

    // 10. nearArm (depan torso, terang) <- target lengan B
    toLocal(_locEl, fJ.elbow, rootX, rootY, facing);
    toLocal(_locWr, fJ.wrist, rootX, rootY, facing);
    if (sockets && sockets.near) {
      solveHeroArmSocketIK(sockets.near, cosT, sinT, rigScale, _locEl, _locWr, _locSh, _locEl, _locWr);
    } else {
      toLocal(_locSh, fJ.shoulder, rootX, rootY, facing);
    }
    const nHasHand = isValidPoint(fJ.hand);
    if (nHasHand) toLocal(_locHd, fJ.hand, rootX, rootY, facing);
    drawArmComposite(ctx, imgNear, profile, entry, false, isShadow, rigScale, _locSh, _locEl, _locWr, _locHd, nHasHand, false);
  }

  /**
   * Bind & render profil cut-out pada koordinat sendi akhir.
   * Mengembalikan true bila berhasil menggambar, atau false agar caller fallback ke vektor lama.
   */
  function bind(ctx, profileId, joints, opt) {
    if (!ctx || !joints) return false;
    const profile = getProfile(profileId);
    if (!profile) return false;

    const entry = _cache[profileId];
    if (!entry || entry.status !== 'ready' || !entry.normal) {
      if (!entry && canUseCanvas()) loadProfile(profileId);
      return false;
    }

    const root = joints.root;
    const neck = joints.neck;
    if (!isValidPoint(root) || !isValidPoint(neck)) return false;
    if (!joints.near || !joints.far) return false;

    const nJ = joints.near;
    const fJ = joints.far;
    if (!isValidPoint(nJ.shoulder) || !isValidPoint(nJ.elbow) || !isValidPoint(nJ.wrist) ||
        !isValidPoint(nJ.hip) || !isValidPoint(nJ.knee) || !isValidPoint(nJ.ankle) ||
        !isValidPoint(fJ.shoulder) || !isValidPoint(fJ.elbow) || !isValidPoint(fJ.wrist) ||
        !isValidPoint(fJ.hip) || !isValidPoint(fJ.knee) || !isValidPoint(fJ.ankle)) {
      return false;
    }

    const spineDist = Math.hypot(neck.x - root.x, neck.y - root.y);
    if (!Number.isFinite(spineDist) || spineDist <= 1) return false;

    const rigScale = spineDist / BASE_SPINE_LEN;
    if (!Number.isFinite(rigScale) || rigScale <= 0.01) return false;

    const facing = (opt && opt.facing === -1) ? -1 : ((joints.facing === -1) ? -1 : 1);
    const isShadow = Boolean(opt && opt.mode === 'shadow');
    const debug = Boolean(opt && opt.debug);
    const globalAlpha = opt && opt.alpha != null ? opt.alpha : 1;

    // Pre-baked offscreen: 0 ctx.filter & 0 double-alpha overlap pada mode shadow!
    const imgNear = isShadow ? entry.shadow : entry.normal;
    const imgFar = isShadow ? entry.shadowFar : entry.far;

    const rootX = root.x;
    const rootY = root.y;

    toLocal(_locNeck, neck, rootX, rootY, facing);
    if (isValidPoint(joints.head)) {
      toLocal(_locHead, joints.head, rootX, rootY, facing);
    } else {
      _locHead.x = _locNeck.x;
      _locHead.y = _locNeck.y - 30 * rigScale;
    }
    const hasHeadTop = isValidPoint(joints.headTop);
    if (hasHeadTop) toLocal(_locHeadTop, joints.headTop, rootX, rootY, facing);

    const torsoRot = Math.atan2(_locNeck.y, _locNeck.x) + Math.PI * 0.5;
    let pelvisRot = torsoRot * 0.45;
    if (Number.isFinite(joints.pelvisAngle)) {
      pelvisRot = joints.pelvisAngle * facing;
    }

    let headRot = torsoRot;
    if (hasHeadTop) {
      headRot = Math.atan2(_locHeadTop.y - _locNeck.y, _locHeadTop.x - _locNeck.x) + Math.PI * 0.5;
    } else if (isValidPoint(joints.head)) {
      headRot = Math.atan2(_locHead.y - _locNeck.y, _locHead.x - _locNeck.x) + Math.PI * 0.5;
    }

    let floorLiftY = 0;
    if (profile.kind === 'hero' && opt && opt.floorY != null) {
      const fY = opt.floorY;
      let maxFootY = -Infinity;
      if (isValidPoint(nJ.toe) && nJ.toe.y > maxFootY) maxFootY = nJ.toe.y;
      if (isValidPoint(nJ.ball) && nJ.ball.y > maxFootY) maxFootY = nJ.ball.y;
      if (isValidPoint(fJ.toe) && fJ.toe.y > maxFootY) maxFootY = fJ.toe.y;
      if (isValidPoint(fJ.ball) && fJ.ball.y > maxFootY) maxFootY = fJ.ball.y;
      if (maxFootY === -Infinity) {
        const aH = joints.ankleHeightPx || 0;
        const anMax = nJ.ankle.y > fJ.ankle.y ? nJ.ankle.y : fJ.ankle.y;
        maxFootY = anMax + aH;
      }
      if (maxFootY > fY) {
        floorLiftY = fY - maxFootY;
      }
    }

    ctx.save();
    if (globalAlpha < 0.999) ctx.globalAlpha *= globalAlpha;
    ctx.translate(rootX, rootY + floorLiftY);
    if (facing === -1) ctx.scale(-1, 1);

    if (profileId === 'andre') {
      bindAndre(ctx, profile, entry, joints, opt, imgNear, imgFar, isShadow, rigScale, facing, torsoRot, pelvisRot, headRot);
    } else if (profileId === 'yaya_killer') {
      bindYaya(ctx, profile, entry, joints, opt, imgNear, imgFar, isShadow, rigScale, facing, torsoRot, pelvisRot, headRot);
    } else {
      bindMannequin(ctx, profile, entry, joints, opt, imgNear, imgFar, isShadow, rigScale, facing, torsoRot, pelvisRot, headRot);
    }

    if (debug) {
      drawDebugOverlay(ctx, rootX, rootY, facing, _locNeck, _locHead, nJ, fJ);
    }

    ctx.restore();
    return true;
  }

  /**
   * Wrapper praktis untuk langsung merender dari objek SkeletonV2.
   * Otomatis menggambar bayangan kontak lantai bila opt.drawShadow !== false.
   */
  function render(ctx, profileId, skel, opt) {
    if (!ctx || !skel) return false;
    const mapped = mapSkeletonToJoints(skel, _mappedJoints);
    if (!mapped) return false;

    const drawShadow = !opt || opt.drawShadow !== false;
    if (drawShadow && isReady(profileId)) {
      const floorY = opt && opt.floorY != null ? opt.floorY : (skel.root ? skel.root.y : 0);
      const rx = (skel.worldHeight || 124) * 0.21;
      const ry = Math.max(3, rx * 0.14);
      const isShadowMode = Boolean(opt && opt.mode === 'shadow');
      ctx.save();
      ctx.fillStyle = isShadowMode ? 'rgba(11, 13, 20, 0.24)' : 'rgba(2, 6, 16, 0.48)';
      ctx.beginPath();
      ctx.ellipse(skel.pelvis.x, floorY + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    return bind(ctx, profileId, mapped, opt);
  }

  AHO.RenderCutoutV2 = {
    BASE_SPINE_LEN,
    SHADOW_COLOR,
    SHADOW_FAR_COLOR,
    loadProfile,
    isReady,
    getStatus,
    mapSkeletonToJoints,
    bind,
    render
  };
})(typeof window !== 'undefined' ? window : globalThis);
