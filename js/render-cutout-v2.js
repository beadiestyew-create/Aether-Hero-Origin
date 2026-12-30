/**
 * js/render-cutout-v2.js — Aether Hero: Origin
 * Renderer cut-out universal berbasis atlas WebP + skema aho-cutout-v1.
 *
 * Fitur:
 *  - Pre-bake offscreen SEKALI saat decode gambar: normal, far (farBrightness), shadow (#0b0d14).
 *  - 0 shadowBlur, 0 createLinearGradient, 0 ctx.filter di dalam render loop.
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
  const SHADOW_FAR_ALPHA = 0.74;

  // Cache profil gambar & offscreen canvas pre-baked
  const _cache = Object.create(null);

  // Scratch state pra-alokasi agar 0 alokasi objek/array per frame pada bind() & render()
  const _ptA = { x: 0, y: 0 };
  const _ptB = { x: 0, y: 0 };
  const _root = { x: 0, y: 0 };
  const _neck = { x: 0, y: 0 };
  const _head = { x: 0, y: 0 };
  const _headTop = { x: 0, y: 0 };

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
    pelvisAngle: 0,
    hasPelvisAngle: false,
    hasHeadTop: false,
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
  const _locSh = { x: 0, y: 0 };
  const _locEl = { x: 0, y: 0 };
  const _locWr = { x: 0, y: 0 };
  const _locHd = { x: 0, y: 0 };
  const _locHp = { x: 0, y: 0 };
  const _locKn = { x: 0, y: 0 };
  const _locAn = { x: 0, y: 0 };
  const _locBl = { x: 0, y: 0 };
  const _locTo = { x: 0, y: 0 };

  // Scratch untuk gambar kaki
  const _footAnchor = { x: 0, y: 0 };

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
   * Pre-bake 3 variasi atlas SEKALI saat gambar selesai decode:
   *  - normal: atlas asli
   *  - far: penggelapan brightness menggunakan source-atop rgba(0,0,0, 1 - b) (0 ctx.filter!)
   *  - shadow: siluet padat #0b0d14 menggunakan source-in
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

    entry.normal = normalCanvas;
    entry.far = farCanvas;
    entry.shadow = shadowCanvas;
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
   * Catatan penting: root atlas aho-cutout-v1 berada di pelvis/pangkal tulang belakang
   * (jarak pelvis -> neck terhadap Math.hypot(5, 109)), bukan di lantai.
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

    // Dimensi kaki dari SkeletonV2 (bila tersedia) untuk sudut & kontak lantai akurat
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

  function drawTwoPointLimb(ctx, img, box, widthScaleBase, ax, ay, bx, by, rigScale, alpha) {
    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = box[3];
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
    if (alpha < 0.999) ctx.globalAlpha *= alpha;
    ctx.translate(ax, ay);
    ctx.rotate(wAng);
    ctx.scale(lenScale, widthScale);
    ctx.rotate(-aAng);
    ctx.drawImage(img, sx, sy, sw, sh, sx - px, sy - py, sw, sh);
    ctx.restore();
  }

  function drawSinglePart(ctx, img, box, scaleArr, x, y, rot, shearX, rigScale, alpha) {
    const sx = box[0];
    const sy = box[1];
    const sw = box[2];
    const sh = box[3];
    const px = box[4];
    const py = box[5];
    const scX = (typeof scaleArr === 'number' ? scaleArr : scaleArr[0]) * rigScale;
    const scY = (typeof scaleArr === 'number' ? scaleArr : scaleArr[1]) * rigScale;

    ctx.save();
    if (alpha < 0.999) ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    if (rot !== 0) ctx.rotate(rot);
    if (shearX !== 0) ctx.transform(1, 0, shearX, 1, 0, 0);
    ctx.scale(scX, scY);
    ctx.drawImage(img, sx, sy, sw, sh, sx - px, sy - py, sw, sh);
    ctx.restore();
  }

  function drawFootPart(ctx, img, profile, anPt, blPt, hasBall, toPt, hasToe, ankleHPx, footBallPx, rigScale, alpha) {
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

    // Hitung sudut telapak kaki dari sendi SkeletonV2 (flat, heel-strike, tiptoe footRoll, & FK kick)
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
    }

    // Normalisasi ke [-PI, PI]
    while (footRot > Math.PI) footRot -= Math.PI * 2;
    while (footRot < -Math.PI) footRot += Math.PI * 2;

    // Geser pivot kaki ke atas sejajar sumbu kaki berdasarkan toeAtlas dari CutoutDataV2:
    //  - Silinder pergelangan kaki tetap menyatu koaksial dengan ujung betis di anPt (tidak terlepas).
    //  - Sol bawah menapak pas di garis lantai saat berdiri datar (tanpa tenggelam).
    //  - Potong ujung atas silinder betis berlebih via source-rect drawImage (0 ctx.clip, 0 alokasi)
    //    agar tidak mencuat keluar saat betis menekuk tajam (idle/crouch/kick/knockdown).
    const soleBelowPiv = toeAtlas ? (toeAtlas[1] - py) * scY : 0;
    const cuffSlide = (soleBelowPiv > 0 && ankleHPx > 0.1) ? Math.max(0, soleBelowPiv - ankleHPx) : 0;
    const cutAtlasY = (toeAtlas && scY > 0.001 && ankleHPx > 0.1)
      ? Math.max(0, Math.min(sh - 4, Math.round((toeAtlas[1] - sy) - (ankleHPx / scY) * 1.28)))
      : 0;
    const effSy = sy + cutAtlasY;
    const effSh = sh - cutAtlasY;

    ctx.save();
    if (alpha < 0.999) ctx.globalAlpha *= alpha;
    ctx.translate(anPt.x, anPt.y);
    if (footRot !== 0) ctx.rotate(footRot);
    if (cuffSlide > 0.01) ctx.translate(0, -cuffSlide);
    ctx.scale(scX, scY);
    ctx.drawImage(img, sx, effSy, sw, effSh, sx - px, effSy - py, sw, effSh);
    ctx.restore();
  }

  function drawHandPart(ctx, img, profile, elPt, wrPt, hdPt, hasHand, rigScale, alpha) {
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

    drawSinglePart(ctx, img, box, sc, wrPt.x, wrPt.y, ang, 0, rigScale, alpha);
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

    // Titik sendi jauh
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

    // Titik sendi tulang belakang & dekat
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
      // Picu preload otomatis bila belum pernah dimuat
      if (!entry && canUseCanvas()) loadProfile(profileId);
      return false;
    }

    const root = joints.root;
    const neck = joints.neck;
    if (!isValidPoint(root) || !isValidPoint(neck)) return false;
    if (!joints.near || !joints.far) return false;

    const spineDist = Math.hypot(neck.x - root.x, neck.y - root.y);
    if (!Number.isFinite(spineDist) || spineDist <= 1) return false;

    const rigScale = spineDist / BASE_SPINE_LEN;
    if (!Number.isFinite(rigScale) || rigScale <= 0.01) return false;

    const facing = (opt && opt.facing === -1) ? -1 : ((joints.facing === -1) ? -1 : 1);
    const mode = opt && opt.mode === 'shadow' ? 'shadow' : 'normal';
    const isShadow = mode === 'shadow';
    const debug = Boolean(opt && opt.debug);
    const globalAlpha = opt && opt.alpha != null ? opt.alpha : 1;

    const imgNear = isShadow ? entry.shadow : entry.normal;
    const imgFar = isShadow ? entry.shadow : entry.far;
    const farAlpha = isShadow ? SHADOW_FAR_ALPHA : 1;

    const rootX = root.x;
    const rootY = root.y;

    // Konversi sendi torso/kepala ke ruang lokal root-facing (+X kanan)
    toLocal(_locNeck, neck, rootX, rootY, facing);
    if (isValidPoint(joints.head)) {
      toLocal(_locHead, joints.head, rootX, rootY, facing);
    } else {
      _locHead.x = _locNeck.x;
      _locHead.y = _locNeck.y - 30 * rigScale;
    }
    const hasHeadTop = isValidPoint(joints.headTop);
    if (hasHeadTop) {
      toLocal(_locHeadTop, joints.headTop, rootX, rootY, facing);
    }

    // Sudut torso dari garis root -> neck (upright = -PI/2)
    const torsoRot = Math.atan2(_locNeck.y, _locNeck.x) + Math.PI * 0.5;
    const cosT = Math.cos(torsoRot);
    const sinT = Math.sin(torsoRot);

    // Sudut pelvis (gunakan pelvisAngle SkeletonV2 bila tersedia)
    let pelvisRot = torsoRot * 0.45;
    if (joints.hasPelvisAngle && Number.isFinite(joints.pelvisAngle)) {
      pelvisRot = joints.pelvisAngle * facing;
    } else if (Number.isFinite(joints.pelvisAngle)) {
      pelvisRot = joints.pelvisAngle * facing;
    }

    // Sudut kepala
    let headRot = torsoRot;
    if (hasHeadTop) {
      headRot = Math.atan2(_locHeadTop.y - _locNeck.y, _locHeadTop.x - _locNeck.x) + Math.PI * 0.5;
    } else if (isValidPoint(joints.head)) {
      headRot = Math.atan2(_locHead.y - _locNeck.y, _locHead.x - _locNeck.x) + Math.PI * 0.5;
    }

    const offsets = profile.offset;
    const torsoOffX = offsets && offsets.torso ? offsets.torso[0] * rigScale : 0;
    const torsoOffY = offsets && offsets.torso ? offsets.torso[1] * rigScale : 0;
    const pelvisOffX = offsets && offsets.pelvis ? offsets.pelvis[0] * rigScale : 0;
    const pelvisOffY = offsets && offsets.pelvis ? offsets.pelvis[1] * rigScale : 0;
    const neckOffX = offsets && offsets.neck ? offsets.neck[0] * rigScale : 0;
    const neckOffY = offsets && offsets.neck ? offsets.neck[1] * rigScale : 0;
    const torsoShear = profile.torsoShear || 0;

    // Posisi dasar anggota sisi dekat & jauh
    const nJ = joints.near;
    const fJ = joints.far;
    if (!isValidPoint(nJ.shoulder) || !isValidPoint(nJ.elbow) || !isValidPoint(nJ.wrist) ||
        !isValidPoint(nJ.hip) || !isValidPoint(nJ.knee) || !isValidPoint(nJ.ankle) ||
        !isValidPoint(fJ.shoulder) || !isValidPoint(fJ.elbow) || !isValidPoint(fJ.wrist) ||
        !isValidPoint(fJ.hip) || !isValidPoint(fJ.knee) || !isValidPoint(fJ.ankle)) {
      return false;
    }

    const ankleHPx = joints.ankleHeightPx || 0;
    const footBallPx = joints.footBallPx || 0;

    const order = profile.drawOrder || DEFAULT_DRAW_ORDER;
    const parts = profile.parts;
    const scales = profile.scale;

    ctx.save();
    if (globalAlpha < 0.999) ctx.globalAlpha *= globalAlpha;
    ctx.translate(rootX, rootY);
    if (facing === -1) ctx.scale(-1, 1);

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
        drawTwoPointLimb(ctx, imgFar, parts.thigh, scales.thigh, _locHp.x, _locHp.y, _locKn.x, _locKn.y, rigScale, farAlpha);
        drawFootPart(ctx, imgFar, profile, _locAn, _locBl, fHasBall, _locTo, fHasToe, ankleHPx, footBallPx, rigScale, farAlpha);
        drawTwoPointLimb(ctx, imgFar, parts.calf, scales.calf, _locKn.x, _locKn.y, _locAn.x, _locAn.y, rigScale, farAlpha);
      } else if (layer === 'farArm') {
        toLocal(_locSh, fJ.shoulder, rootX, rootY, facing);
        toLocal(_locEl, fJ.elbow, rootX, rootY, facing);
        toLocal(_locWr, fJ.wrist, rootX, rootY, facing);
        const fHasHand = isValidPoint(fJ.hand);
        if (fHasHand) toLocal(_locHd, fJ.hand, rootX, rootY, facing);
        drawTwoPointLimb(ctx, imgFar, parts.upper, scales.upper, _locSh.x, _locSh.y, _locEl.x, _locEl.y, rigScale, farAlpha);
        drawTwoPointLimb(ctx, imgFar, parts.lower, scales.lower, _locEl.x, _locEl.y, _locWr.x, _locWr.y, rigScale, farAlpha);
        drawHandPart(ctx, imgFar, profile, _locEl, _locWr, _locHd, fHasHand, rigScale, farAlpha);
      } else if (layer === 'pelvis') {
        const cp = Math.cos(pelvisRot);
        const sp = Math.sin(pelvisRot);
        const px = pelvisOffX * cp - pelvisOffY * sp;
        const py = pelvisOffX * sp + pelvisOffY * cp;
        drawSinglePart(ctx, imgNear, parts.pelvis, scales.pelvis, px, py, pelvisRot, 0, rigScale, 1);
      } else if (layer === 'nearLeg') {
        toLocal(_locHp, nJ.hip, rootX, rootY, facing);
        toLocal(_locKn, nJ.knee, rootX, rootY, facing);
        toLocal(_locAn, nJ.ankle, rootX, rootY, facing);
        const nHasBall = isValidPoint(nJ.ball);
        const nHasToe = isValidPoint(nJ.toe);
        if (nHasBall) toLocal(_locBl, nJ.ball, rootX, rootY, facing);
        if (nHasToe) toLocal(_locTo, nJ.toe, rootX, rootY, facing);
        drawTwoPointLimb(ctx, imgNear, parts.thigh, scales.thigh, _locHp.x, _locHp.y, _locKn.x, _locKn.y, rigScale, 1);
        drawFootPart(ctx, imgNear, profile, _locAn, _locBl, nHasBall, _locTo, nHasToe, ankleHPx, footBallPx, rigScale, 1);
        drawTwoPointLimb(ctx, imgNear, parts.calf, scales.calf, _locKn.x, _locKn.y, _locAn.x, _locAn.y, rigScale, 1);
      } else if (layer === 'head') {
        const hx = _locNeck.x + (neckOffX * cosT - neckOffY * sinT);
        const hy = _locNeck.y + (neckOffX * sinT + neckOffY * cosT);
        drawSinglePart(ctx, imgNear, parts.head, scales.head, hx, hy, headRot, 0, rigScale, 1);
      } else if (layer === 'torso') {
        const tx = torsoOffX * cosT - torsoOffY * sinT;
        const ty = torsoOffX * sinT + torsoOffY * cosT;
        drawSinglePart(ctx, imgNear, parts.torso, scales.torso, tx, ty, torsoRot, torsoShear, rigScale, 1);
      } else if (layer === 'nearArm') {
        toLocal(_locSh, nJ.shoulder, rootX, rootY, facing);
        toLocal(_locEl, nJ.elbow, rootX, rootY, facing);
        toLocal(_locWr, nJ.wrist, rootX, rootY, facing);
        const nHasHand = isValidPoint(nJ.hand);
        if (nHasHand) toLocal(_locHd, nJ.hand, rootX, rootY, facing);
        drawTwoPointLimb(ctx, imgNear, parts.upper, scales.upper, _locSh.x, _locSh.y, _locEl.x, _locEl.y, rigScale, 1);
        drawTwoPointLimb(ctx, imgNear, parts.lower, scales.lower, _locEl.x, _locEl.y, _locWr.x, _locWr.y, rigScale, 1);
        drawHandPart(ctx, imgNear, profile, _locEl, _locWr, _locHd, nHasHand, rigScale, 1);
      }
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
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 16, 0.48)';
      ctx.beginPath();
      ctx.ellipse(skel.pelvis.x, floorY + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    return bind(ctx, profileId, mapped, opt);
  }

  AHO.RenderCutoutV2 = {
    BASE_SPINE_LEN,
    loadProfile,
    isReady,
    getStatus,
    mapSkeletonToJoints,
    bind,
    render
  };
})(typeof window !== 'undefined' ? window : globalThis);
