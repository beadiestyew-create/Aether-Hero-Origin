/**
 * js/render-body-v2.js — Aether Hero: Origin
 * Renderer Anatomi Manekin V2 (Tahap 2):
 *   - Menggambar langsung dari sendi SkeletonV2 (single source of truth).
 *   - Kontur sculpted bezier organik, torso berkelanjutan 3 ruas (S-curve),
 *     leher & bahu melandai, tangan 5 pose, kaki/sepatu mengikuti foot roll,
 *     dan profil kepala wajah anime 3/4 dengan 4 ekspresi.
 *   - Colored lineart + cel-shading 2 tingkat + rim highlight + AO lipatan.
 *   - 2 palet manekin: 'classic' dan 'shadow'.
 *
 * 0 ctx.shadowBlur. 0 createLinearGradient() langsung (pakai RenderCoreV2 cache).
 * Global namespace: window.AHO.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const RC = AHO.RenderCoreV2;

  const PALETTES = Object.freeze({
    classic: Object.freeze({
      id: 'classic',
      label: 'Klasik',
      skin: '#efd6c6',
      skinShade: '#cfa38f',
      skinDeep: '#b48272',
      skinHighlight: '#fff5ec',
      backSkin: '#cca392',
      backShade: '#ad8070',
      rim: '#fffaf5',
      rimAlpha: 0.72,
      lineart: RC.makeLineart('#efd6c6', 0.56, -0.055, 0.14),
      backLineart: RC.makeLineart('#cca392', 0.54, -0.06, 0.12),
      aoColor: 'rgba(122, 68, 62, 0.30)',
      eyeIris: '#2b395c',
      eyeIrisHi: '#6b8bd6',
      eyeWhite: '#fcfaf8',
      mouthFill: '#7d3a3f',
      mouthLine: '#5c3335',
      hairRibbon: '#b88ca8',
      hairRibbonShade: '#7a526e',
      capeRibbon: '#d2b698',
      capeRibbonShade: '#96765d',
      shadowInner: 'rgba(6, 10, 22, 0.48)',
      shadowOuter: 'rgba(6, 10, 22, 0.20)',
      seamHint: 'rgba(130, 78, 72, 0.32)',
      isShadow: false
    }),
    shadow: Object.freeze({
      id: 'shadow',
      label: 'Shadow',
      skin: '#10182b',
      skinShade: '#080d18',
      skinDeep: '#04070e',
      skinHighlight: '#27385c',
      backSkin: '#090f1d',
      backShade: '#040710',
      rim: '#ffd86b',
      rimAlpha: 0.88,
      lineart: '#1f2e4d',
      backLineart: '#131d33',
      aoColor: 'rgba(0, 0, 0, 0.48)',
      eyeIris: '#ffe27a',
      eyeIrisHi: '#ffffff',
      eyeWhite: '#ffd86b',
      mouthFill: '#ffe27a',
      mouthLine: '#ffd86b',
      hairRibbon: '#223152',
      hairRibbonShade: '#0e1629',
      capeRibbon: '#1a2744',
      capeRibbonShade: '#0a1020',
      shadowInner: 'rgba(0, 0, 0, 0.62)',
      shadowOuter: 'rgba(0, 0, 0, 0.26)',
      seamHint: 'rgba(255, 216, 107, 0.14)',
      isShadow: true
    })
  });

  function getPalette(themeId) {
    return themeId === 'shadow' ? PALETTES.shadow : PALETTES.classic;
  }

  /**
   * Menghitung titik normal unit dengan arah depan karakter.
   */
  function normalTowardFront(dx, dy, facing) {
    const len = Math.hypot(dx, dy) || 1;
    const f = facing === -1 ? -1 : 1;
    return { x: (dy / len) * f, y: (-dx / len) * f, tx: dx / len, ty: dy / len, len };
  }

  /**
   * Menggambar anggota gerak 2 segmen sebagai SATU path sculpted bezier utuh
   * (hip->knee->ankle atau shoulder->elbow->wrist).
   * Tidak terpotong/bolong pada tekukan ekstrem seperti crouch_test & kick_snap.
   */
  function drawContinuousLimb(ctx, A, B, C, spec, pal, isBack, lineW, facing) {
    const f = facing === -1 ? -1 : 1;
    const base = isBack ? pal.backSkin : pal.skin;
    const shade = isBack ? pal.backShade : pal.skinShade;
    const hi = isBack ? pal.backSkin : pal.skinHighlight;
    const ink = isBack ? pal.backLineart : pal.lineart;

    const f1 = RC.segmentFrame(A.x, A.y, B.x, B.y, f);
    const f2 = RC.segmentFrame(B.x, B.y, C.x, C.y, f);

    // Bisector normal at joint B (clamped to prevent miter spikes)
    let bnx = f1.nx + f2.nx;
    let bny = f1.ny + f2.ny;
    const bLen = Math.hypot(bnx, bny);
    if (bLen < 0.18) {
      bnx = f1.nx;
      bny = f1.ny;
    } else {
      bnx /= bLen;
      bny /= bLen;
    }

    // Determine which side is the OUTER cap of the bend
    // Cross-change dot product between bend direction (f2.t - f1.t) and bisector
    const turnX = f2.tx - f1.tx;
    const turnY = f2.ty - f1.ty;
    const frontIsInner = (turnX * bnx + turnY * bny) > 0;
    const bendAmt = Math.min(1, Math.hypot(turnX, turnY) * 0.72);

    const fJoinMul = frontIsInner ? (0.80 + (1 - bendAmt) * 0.18) : (1.06 + bendAmt * 0.14);
    const bJoinMul = frontIsInner ? (1.06 + bendAmt * 0.14) : (0.80 + (1 - bendAmt) * 0.18);

    // Mid control points for upper (A->B) and lower (B->C) muscle curves
    const m1t = spec.m1t;
    const m2t = spec.m2t;
    const m1x = A.x + (B.x - A.x) * m1t;
    const m1y = A.y + (B.y - A.y) * m1t;
    const m2x = B.x + (C.x - B.x) * m2t;
    const m2y = B.y + (C.y - B.y) * m2t;

    const A_fx = A.x + f1.nx * spec.rAF;
    const A_fy = A.y + f1.ny * spec.rAF;
    const M1_fx = m1x + f1.nx * spec.rM1F;
    const M1_fy = m1y + f1.ny * spec.rM1F;
    const B_fx = B.x + bnx * spec.rBF * fJoinMul;
    const B_fy = B.y + bny * spec.rBF * fJoinMul;
    const M2_fx = m2x + f2.nx * spec.rM2F;
    const M2_fy = m2y + f2.ny * spec.rM2F;
    const C_fx = C.x + f2.nx * spec.rCF;
    const C_fy = C.y + f2.ny * spec.rCF;

    const C_bx = C.x - f2.nx * spec.rCB;
    const C_by = C.y - f2.ny * spec.rCB;
    const M2_bx = m2x - f2.nx * spec.rM2B;
    const M2_by = m2y - f2.ny * spec.rM2B;
    const B_bx = B.x - bnx * spec.rBB * bJoinMul;
    const B_by = B.y - bny * spec.rBB * bJoinMul;
    const M1_bx = m1x - f1.nx * spec.rM1B;
    const M1_by = m1y - f1.ny * spec.rM1B;
    const A_bx = A.x - f1.nx * spec.rAB;
    const A_by = A.y - f1.ny * spec.rAB;

    // Slight smooth extension caps at root A and tip C
    const capAx = A.x - f1.tx * Math.min(spec.rAF, spec.rAB) * 0.65;
    const capAy = A.y - f1.ty * Math.min(spec.rAF, spec.rAB) * 0.65;
    const capCx = C.x + f2.tx * Math.min(spec.rCF, spec.rCB) * 0.45;
    const capCy = C.y + f2.ty * Math.min(spec.rCF, spec.rCB) * 0.45;

    // Helper closure to reuse the exact sculpted outline path
    const traceLimbPath = () => {
      ctx.beginPath();
      ctx.moveTo(A_fx, A_fy);
      ctx.quadraticCurveTo(M1_fx, M1_fy, B_fx, B_fy);
      ctx.quadraticCurveTo(M2_fx, M2_fy, C_fx, C_fy);
      ctx.quadraticCurveTo(capCx, capCy, C_bx, C_by);
      ctx.quadraticCurveTo(M2_bx, M2_by, B_bx, B_by);
      ctx.quadraticCurveTo(M1_bx, M1_by, A_bx, A_by);
      ctx.quadraticCurveTo(capAx, capAy, A_fx, A_fy);
      ctx.closePath();
    };

    ctx.save();
    traceLimbPath();

    // Clean 2-tone anime base fill (matches torso & hipBridge seamlessly with zero gradient step)
    ctx.fillStyle = base;
    ctx.fill();

    // Clip internal 2-tone cel shadow strip + rim highlight
    ctx.save();
    traceLimbPath();
    ctx.clip();

    // Crisp cel shadow band along back edge
    ctx.strokeStyle = pal.isShadow ? pal.skinDeep : shade;
    ctx.lineWidth = Math.max(spec.rAB, spec.rM1B, spec.rM2B) * 0.92;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(A_bx, A_by);
    ctx.quadraticCurveTo(M1_bx, M1_by, B_bx, B_by);
    ctx.quadraticCurveTo(M2_bx, M2_by, C_bx, C_by);
    ctx.stroke();

    // Thin rim highlight along lit front edge
    ctx.strokeStyle = isBack ? RC.withAlpha(pal.rim, pal.rimAlpha * 0.28) : RC.withAlpha(pal.rim, pal.rimAlpha);
    ctx.lineWidth = Math.max(1.2, lineW * (pal.isShadow ? 2.25 : 1.35));
    ctx.beginPath();
    ctx.moveTo(A_fx, A_fy);
    ctx.quadraticCurveTo(M1_fx, M1_fy, B_fx, B_fy);
    ctx.quadraticCurveTo(M2_fx, M2_fy, C_fx, C_fy);
    ctx.stroke();

    // Optional soft AO shade right at inner bend crease
    if (bendAmt > 0.25) {
      const creaseX = frontIsInner ? B_fx : B_bx;
      const creaseY = frontIsInner ? B_fy : B_by;
      const inDir = frontIsInner ? -1 : 1;
      ctx.strokeStyle = pal.aoColor;
      ctx.lineWidth = Math.max(1.0, lineW * 1.1);
      ctx.beginPath();
      ctx.moveTo(creaseX, creaseY);
      ctx.lineTo(creaseX + bnx * inDir * spec.rBB * 0.72, creaseY + bny * inDir * spec.rBB * 0.72);
      ctx.stroke();
    }
    ctx.restore();

    // Outer colored lineart — leave root socket open on front limbs so shoulder/hip melt seamlessly!
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (!isBack && (spec.kind === 'arm' || spec.kind === 'leg')) {
      ctx.beginPath();
      ctx.moveTo(A_fx, A_fy);
      ctx.quadraticCurveTo(M1_fx, M1_fy, B_fx, B_fy);
      ctx.quadraticCurveTo(M2_fx, M2_fy, C_fx, C_fy);
      ctx.quadraticCurveTo(capCx, capCy, C_bx, C_by);
      ctx.quadraticCurveTo(M2_bx, M2_by, B_bx, B_by);
      ctx.quadraticCurveTo(M1_bx, M1_by, A_bx, A_by);
      ctx.stroke();
    } else {
      traceLimbPath();
      ctx.stroke();
    }

    // Subtle muscle/joint tick inside (kneecap or forearm edge)
    if (!pal.isShadow && !isBack && spec.kind === 'leg') {
      ctx.strokeStyle = pal.seamHint;
      ctx.lineWidth = lineW * 0.52;
      ctx.beginPath();
      ctx.moveTo(B_fx - f1.nx * spec.rBF * 0.34, B_fy - f1.ny * spec.rBF * 0.34);
      ctx.quadraticCurveTo(
        B.x + bnx * spec.rBF * 0.42,
        B.y + bny * spec.rBF * 0.42,
        B_fx - f2.nx * spec.rBF * 0.42,
        B_fy - f2.ny * spec.rBF * 0.42
      );
      ctx.stroke();
    }

    // Slight top highlight cap at shoulder/hip overlap
    if (!pal.isShadow && !isBack && spec.kind === 'arm') {
      ctx.strokeStyle = RC.withAlpha(hi, 0.35);
      ctx.lineWidth = lineW * 0.75;
      ctx.beginPath();
      ctx.moveTo(A_fx, A_fy);
      ctx.lineTo(M1_fx * 0.45 + A_fx * 0.55, M1_fy * 0.45 + A_fy * 0.55);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Menggambar kaki/sepatu ramping mengikuti ankle -> ball -> toe (merespons foot roll).
   */
  function drawFoot(ctx, ankle, ball, toe, worldH, pal, isBack, lineW, facing) {
    const f = facing === -1 ? -1 : 1;
    const base = isBack ? pal.backSkin : pal.skin;
    const shade = isBack ? pal.backShade : pal.skinShade;
    const ink = isBack ? pal.backLineart : pal.lineart;

    // Direction from ankle-projection/ball toward toe defines foot longitudinal axis
    const bdx = toe.x - ball.x;
    const bdy = toe.y - ball.y;
    const blen = Math.hypot(bdx, bdy) || 1;
    const ttx = bdx / blen;
    const tty = bdy / blen;

    // Upward normal perpendicular to sole (always pointing toward dorsal side / ankle)
    let upx = tty * f;
    let upy = -ttx * f;
    const toAnkDot = (ankle.x - ball.x) * upx + (ankle.y - ball.y) * upy;
    if (toAnkDot < 0) {
      upx = -upx;
      upy = -upy;
    }

    const heelBack = worldH * 0.022;
    const soleThick = worldH * 0.015;
    const ankleHalf = worldH * 0.017;

    // Project ankle along foot plane to build grounded heel corner
    const heelProj = Math.min(-heelBack, (ankle.x - ball.x) * ttx + (ankle.y - ball.y) * tty - heelBack);
    const heelX = ball.x + ttx * heelProj;
    const heelY = ball.y + tty * heelProj;

    const ankleFx = ankle.x + ttx * ankleHalf;
    const ankleFy = ankle.y + tty * ankleHalf;
    const ankleBx = ankle.x - ttx * ankleHalf * 0.95;
    const ankleBy = ankle.y - tty * ankleHalf * 0.95;

    const toeTipX = toe.x + ttx * worldH * 0.012;
    const toeTipY = toe.y + tty * worldH * 0.012;
    const toeTopX = toe.x + upx * (soleThick * 0.85) - ttx * worldH * 0.002;
    const toeTopY = toe.y + upy * (soleThick * 0.85) - tty * worldH * 0.002;

    const archX = (heelX + ball.x) * 0.5 + upx * (soleThick * 0.16);
    const archY = (heelY + ball.y) * 0.5 + upy * (soleThick * 0.16);

    const instepCtrlX = (ankleFx + toeTopX) * 0.5 + upx * (worldH * 0.008);
    const instepCtrlY = (ankleFy + toeTopY) * 0.5 + upy * (worldH * 0.008);
    const heelCtrlX = (ankleBx + heelX) * 0.5 - ttx * (worldH * 0.008);
    const heelCtrlY = (ankleBy + heelY) * 0.5 - tty * (worldH * 0.008);

    const traceFoot = () => {
      ctx.beginPath();
      ctx.moveTo(ankleBx, ankleBy);
      ctx.quadraticCurveTo(heelCtrlX, heelCtrlY, heelX, heelY);
      ctx.quadraticCurveTo(archX, archY, ball.x, ball.y);
      ctx.lineTo(toe.x, toe.y);
      ctx.quadraticCurveTo(toeTipX + upx * (soleThick * 0.3), toeTipY + upy * (soleThick * 0.3), toeTopX, toeTopY);
      ctx.quadraticCurveTo(instepCtrlX, instepCtrlY, ankleFx, ankleFy);
      ctx.closePath();
    };

    ctx.save();
    traceFoot();
    ctx.fillStyle = RC.getCachedLinearGrad3(
      ctx,
      isBack ? 'footB' : 'footF',
      ankleFx,
      ankleFy,
      heelX,
      heelY,
      base,
      base,
      shade
    );
    ctx.fill();

    // Clipped subtle sole shade & instep rim highlight
    ctx.save();
    traceFoot();
    ctx.clip();
    ctx.strokeStyle = pal.isShadow ? pal.skinDeep : shade;
    ctx.lineWidth = Math.max(2.2, worldH * 0.011);
    ctx.beginPath();
    ctx.moveTo(heelX - ttx * 2, heelY - tty * 2);
    ctx.quadraticCurveTo(archX, archY, ball.x, ball.y);
    ctx.lineTo(toeTipX, toeTipY);
    ctx.stroke();

    ctx.strokeStyle = isBack ? RC.withAlpha(pal.rim, pal.rimAlpha * 0.25) : RC.withAlpha(pal.rim, pal.rimAlpha);
    ctx.lineWidth = Math.max(1.1, lineW * (pal.isShadow ? 1.85 : 1.15));
    ctx.beginPath();
    ctx.moveTo(ankleFx, ankleFy);
    ctx.quadraticCurveTo(instepCtrlX, instepCtrlY, toeTopX, toeTopY);
    ctx.stroke();
    ctx.restore();

    traceFoot();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Menggambar tangan anime ringkas dengan 5 pose: fist, open, grip, claw, relaxed.
   */
  function drawHand(ctx, wrist, handEnd, poseName, worldH, pal, isBack, lineW, facing) {
    const f = facing === -1 ? -1 : 1;
    const base = isBack ? pal.backSkin : pal.skin;
    const shade = isBack ? pal.backShade : pal.skinShade;
    const ink = isBack ? pal.backLineart : pal.lineart;
    const dx = handEnd.x - wrist.x;
    const dy = handEnd.y - wrist.y;
    const ang = Math.atan2(dy, dx);
    const L = Math.max(worldH * 0.048, Math.hypot(dx, dy));
    const W = L * 0.60;

    ctx.save();
    ctx.translate(wrist.x, wrist.y);
    ctx.rotate(ang);
    // Flip Y when facing left so thumb sits naturally on the medial/upper side
    if (f === -1) ctx.scale(1, -1);

    ctx.fillStyle = base;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const p = poseName || 'fist';

    if (p === 'open') {
      ctx.beginPath();
      ctx.moveTo(0, -W * 0.42);
      ctx.quadraticCurveTo(L * 0.28, -W * 0.85, L * 0.68, -W * 0.82); // thumb out
      ctx.quadraticCurveTo(L * 0.72, -W * 0.56, L * 0.46, -W * 0.36);
      ctx.lineTo(L * 1.12, -W * 0.32); // index
      ctx.quadraticCurveTo(L * 1.24, -W * 0.12, L * 1.14, W * 0.04); // middle
      ctx.quadraticCurveTo(L * 1.06, W * 0.24, L * 0.92, W * 0.38); // ring/pinky
      ctx.quadraticCurveTo(L * 0.50, W * 0.58, 0, W * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Finger separations
      ctx.strokeStyle = shade;
      ctx.lineWidth = lineW * 0.48;
      ctx.beginPath();
      ctx.moveTo(L * 0.54, -W * 0.18);
      ctx.lineTo(L * 1.06, -W * 0.12);
      ctx.moveTo(L * 0.52, W * 0.08);
      ctx.lineTo(L * 0.98, W * 0.14);
      ctx.stroke();
    } else if (p === 'claw') {
      ctx.beginPath();
      ctx.moveTo(0, -W * 0.42);
      ctx.quadraticCurveTo(L * 0.45, -W * 0.92, L * 0.82, -W * 0.62); // hooked thumb
      ctx.lineTo(L * 0.55, -W * 0.34);
      ctx.quadraticCurveTo(L * 0.96, -W * 0.48, L * 1.16, -W * 0.08); // curved index
      ctx.quadraticCurveTo(L * 1.02, W * 0.08, L * 0.78, W * 0.04);
      ctx.quadraticCurveTo(L * 1.08, W * 0.24, L * 0.98, W * 0.50); // lower claws
      ctx.quadraticCurveTo(L * 0.50, W * 0.64, 0, W * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p === 'grip') {
      ctx.beginPath();
      ctx.moveTo(0, -W * 0.44);
      ctx.quadraticCurveTo(L * 0.48, -W * 0.60, L * 0.80, -W * 0.38);
      ctx.quadraticCurveTo(L * 0.96, 0, L * 0.82, W * 0.42);
      ctx.quadraticCurveTo(L * 0.42, W * 0.62, 0, W * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Curled thumb wrap
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.ellipse(L * 0.46, -W * 0.06, L * 0.20, W * 0.26, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p === 'relaxed') {
      ctx.beginPath();
      ctx.moveTo(0, -W * 0.40);
      ctx.quadraticCurveTo(L * 0.42, -W * 0.56, L * 0.74, -W * 0.34);
      ctx.quadraticCurveTo(L * 1.06, -W * 0.14, L * 1.02, W * 0.18);
      ctx.quadraticCurveTo(L * 0.88, W * 0.52, L * 0.40, W * 0.50);
      ctx.lineTo(0, W * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // 'fist' — compact sharp martial fist
      ctx.beginPath();
      ctx.moveTo(0, -W * 0.44);
      ctx.lineTo(L * 0.56, -W * 0.56);
      ctx.quadraticCurveTo(L * 0.86, -W * 0.46, L * 0.86, 0);
      ctx.quadraticCurveTo(L * 0.86, W * 0.48, L * 0.52, W * 0.56);
      ctx.lineTo(0, W * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Knuckle bevel & tucked thumb
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(L * 0.26, -W * 0.02);
      ctx.lineTo(L * 0.64, -W * 0.10);
      ctx.lineTo(L * 0.66, W * 0.24);
      ctx.lineTo(L * 0.28, W * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lineW * 0.50;
      ctx.beginPath();
      ctx.moveTo(L * 0.28, -W * 0.02);
      ctx.lineTo(L * 0.64, -W * 0.08);
      ctx.moveTo(L * 0.62, -W * 0.38);
      ctx.lineTo(L * 0.66, W * 0.34);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Menggambar torso berkelanjutan (pelvis -> waist -> chest -> neckBase),
   * termasuk lengkungan S-curve tulang belakang, bahu/trapezius melandai,
   * leher, dan bayangan AO dagu.
   */
  function computeHipFlexion(s) {
    const wx = s.pelvis.x - s.waist.x;
    const wy = s.pelvis.y - s.waist.y;
    const wl = Math.hypot(wx, wy) || 1;
    const tx = s.kneeF.x - s.hipF.x;
    const ty = s.kneeF.y - s.hipF.y;
    const tl = Math.hypot(tx, ty) || 1;
    const dot = RC.clamp((wx / wl) * (tx / tl) + (wy / wl) * (ty / tl), -1, 1);
    const ang = Math.acos(dot);
    return {
      ang,
      amt: RC.clamp((ang - 0.14) / 1.45, 0, 1)
    };
  }

  function drawTorsoAndNeck(ctx, s, pal, isFemale, lineW, bustScale, spring) {
    const f = s.facing === -1 ? -1 : 1;
    const h = s.worldHeight;
    const bScale = isFemale ? Math.max(0, bustScale != null ? bustScale : 1.0) : 0;

    const pelvis = s.pelvis;
    const waist = s.waist;
    const chest = s.chest;
    const neck = s.neck;
    const head = s.head;

    // Spine frames oriented toward character's front
    const nPel = normalTowardFront(waist.x - pelvis.x, waist.y - pelvis.y, -f);
    const nWai = normalTowardFront(chest.x - waist.x, chest.y - waist.y, -f);
    const nChs = normalTowardFront(neck.x - chest.x, neck.y - chest.y, -f);
    const nNck = normalTowardFront(head.x - neck.x, head.y - neck.y, -f);

    // Upward unit vector along chest segment (spine points up: nChs.tx, nChs.ty)
    const upX = nChs.tx;
    const upY = nChs.ty;

    // Visual-only bust spring displacement (local facing coords -> world chest frame)
    const spF = bScale > 0 && spring && Number.isFinite(spring.dx) ? spring.dx * Math.min(1.3, bScale) : 0;
    const spD = bScale > 0 && spring && Number.isFinite(spring.dy) ? spring.dy * Math.min(1.3, bScale) : 0;
    const spWorldX = nChs.x * spF - upX * spD;
    const spWorldY = nChs.y * spF - upY * spD;

    const prof = isFemale
      ? {
          pelF: h * 0.056, pelB: h * 0.068,
          waiF: h * 0.036, waiB: h * 0.038,
          chsF: h * 0.056, chsB: h * 0.044,
          trpF: h * 0.028, trpB: h * 0.036,
          neckR: h * 0.024
        }
      : {
          pelF: h * 0.054, pelB: h * 0.058,
          waiF: h * 0.047, waiB: h * 0.044,
          chsF: h * 0.072, chsB: h * 0.056,
          trpF: h * 0.036, trpB: h * 0.046,
          neckR: h * 0.030
        };

    // Key contour points
    const pelFx = pelvis.x + nPel.x * prof.pelF;
    const pelFy = pelvis.y + nPel.y * prof.pelF;
    const pelBx = pelvis.x - nPel.x * prof.pelB;
    const pelBy = pelvis.y - nPel.y * prof.pelB;
    const crotchX = pelvis.x - nPel.tx * (h * 0.028);
    const crotchY = pelvis.y - nPel.ty * (h * 0.028);

    const waiFx = waist.x + nWai.x * prof.waiF;
    const waiFy = waist.y + nWai.y * prof.waiF;
    const waiBx = waist.x - nWai.x * prof.waiB;
    const waiBy = waist.y - nWai.y * prof.waiB;

    const chsFx = chest.x + nChs.x * prof.chsF;
    const chsFy = chest.y + nChs.y * prof.chsF;
    const chsBx = chest.x - nChs.x * prof.chsB;
    const chsBy = chest.y - nChs.y * prof.chsB;

    const trpFx = neck.x + nNck.x * prof.trpF;
    const trpFy = neck.y + nNck.y * prof.trpF + h * 0.006;
    const trpBx = neck.x - nNck.x * prof.trpB;
    const trpBy = neck.y - nNck.y * prof.trpB + h * 0.010;

    // Neck top sits cleanly inside head base
    const neckTopX = neck.x + (head.x - neck.x) * 0.62;
    const neckTopY = neck.y + (head.y - neck.y) * 0.62;
    const nTopFx = neckTopX + nNck.x * prof.neckR * 0.90;
    const nTopFy = neckTopY + nNck.y * prof.neckR * 0.90;
    const nTopBx = neckTopX - nNck.x * prof.neckR * 1.02;
    const nTopBy = neckTopY - nNck.y * prof.neckR * 1.02;

    // Smooth back/belly S-curve control points
    const lowFrontX = (pelFx + waiFx) * 0.5 + nPel.x * (isFemale ? h * 0.009 : h * 0.002);
    const lowFrontY = (pelFy + waiFy) * 0.5 + nPel.y * (isFemale ? h * 0.009 : h * 0.002);
    const upFrontX = (waiFx + chsFx) * 0.5 + nChs.x * h * 0.008;
    const upFrontY = (waiFy + chsFy) * 0.5 + nChs.y * h * 0.008;
    const lowBackX = (pelBx + waiBx) * 0.5 - nPel.x * (isFemale ? h * 0.015 : h * 0.005);
    const lowBackY = (pelBy + waiBy) * 0.5 - nPel.y * (isFemale ? h * 0.015 : h * 0.005);
    const upBackX = (waiBx + chsBx) * 0.5 - nChs.x * (isFemale ? h * 0.002 : h * 0.008);
    const upBackY = (waiBy + chsBy) * 0.5 - nChs.y * (isFemale ? h * 0.002 : h * 0.008);

    // Sculpted female bust points (natural 3/4 slope from clavicle -> apex -> under-curve -> ribcage)
    const sternumX = neck.x + (chest.x - neck.x) * 0.44 + nChs.x * (h * 0.044);
    const sternumY = neck.y + (chest.y - neck.y) * 0.44 + nChs.y * (h * 0.044);
    const bustTopCtrlX = chest.x + nChs.x * (h * (0.068 + 0.024 * bScale)) + upX * (h * 0.032) + spWorldX * 0.45;
    const bustTopCtrlY = chest.y + nChs.y * (h * (0.068 + 0.024 * bScale)) + upY * (h * 0.032) + spWorldY * 0.45;
    const bustApexX = chest.x + nChs.x * (h * (0.058 + 0.044 * bScale)) - upX * (h * 0.006) + spWorldX;
    const bustApexY = chest.y + nChs.y * (h * (0.058 + 0.044 * bScale)) - upY * (h * 0.006) + spWorldY;
    const bustLowCtrlX = chest.x + nChs.x * (h * (0.060 + 0.034 * bScale)) - upX * (h * 0.036) + spWorldX * 0.72;
    const bustLowCtrlY = chest.y + nChs.y * (h * (0.060 + 0.034 * bScale)) - upY * (h * 0.036) + spWorldY * 0.72;
    const underBustX = (chest.x + waist.x) * 0.5 + nWai.x * (h * 0.050) + upX * (h * 0.014) + spWorldX * 0.16;
    const underBustY = (chest.y + waist.y) * 0.5 + nWai.y * (h * 0.050) + upY * (h * 0.014) + spWorldY * 0.16;

    const traceFrontEdge = () => {
      if (bScale > 0.01) {
        ctx.quadraticCurveTo(trpFx, trpFy, sternumX, sternumY);
        ctx.quadraticCurveTo(bustTopCtrlX, bustTopCtrlY, bustApexX, bustApexY);
        ctx.quadraticCurveTo(bustLowCtrlX, bustLowCtrlY, underBustX, underBustY);
        ctx.quadraticCurveTo(
          (underBustX + waiFx) * 0.5 - nWai.x * (h * 0.002),
          (underBustY + waiFy) * 0.5,
          waiFx,
          waiFy
        );
      } else {
        ctx.quadraticCurveTo(trpFx, trpFy, chsFx, chsFy);
        ctx.quadraticCurveTo(upFrontX, upFrontY, waiFx, waiFy);
      }
      ctx.quadraticCurveTo(lowFrontX, lowFrontY, pelFx, pelFy);
    };

    const traceTorso = () => {
      ctx.beginPath();
      ctx.moveTo(nTopFx, nTopFy);
      traceFrontEdge();
      ctx.quadraticCurveTo(crotchX, crotchY, pelBx, pelBy);
      ctx.quadraticCurveTo(lowBackX, lowBackY, waiBx, waiBy);
      ctx.quadraticCurveTo(upBackX, upBackY, chsBx, chsBy);
      ctx.quadraticCurveTo(trpBx, trpBy, nTopBx, nTopBy);
      ctx.closePath();
    };

    ctx.save();
    traceTorso();

    // Clean 2-tone anime base fill (matches hipBridge & thighF seamlessly)
    ctx.fillStyle = pal.skin;
    ctx.fill();

    // Clipped 2-tone cel shadow, AO under chin/bust, and rim highlight
    ctx.save();
    traceTorso();
    ctx.clip();

    // Continuous rear cel-shadow wedge (extends cleanly past glute/crotch)
    ctx.fillStyle = pal.isShadow ? pal.skinDeep : pal.skinShade;
    ctx.beginPath();
    ctx.moveTo(nTopBx, nTopBy);
    ctx.quadraticCurveTo(trpBx, trpBy, chsBx, chsBy);
    ctx.quadraticCurveTo(upBackX, upBackY, waiBx, waiBy);
    ctx.quadraticCurveTo(lowBackX, lowBackY, pelBx, pelBy);
    ctx.lineTo(pelBx - nPel.x * (h * 0.025), pelBy + h * 0.07);
    ctx.lineTo(pelvis.x + nPel.x * (h * 0.008), crotchY + h * 0.055);
    ctx.lineTo(pelvis.x - nPel.x * (h * 0.004), pelvis.y - nPel.y * (h * 0.004));
    ctx.quadraticCurveTo(
      waist.x - nWai.x * (h * 0.004),
      waist.y - nWai.y * (h * 0.004),
      chest.x - nChs.x * (h * 0.008),
      chest.y - nChs.y * (h * 0.008)
    );
    ctx.lineTo(neckTopX, neckTopY);
    ctx.closePath();
    ctx.fill();

    // Soft under-chin shadow across upper neck
    ctx.fillStyle = pal.aoColor;
    ctx.beginPath();
    ctx.moveTo(nTopFx + nNck.x * 4, nTopFy);
    ctx.lineTo(nTopBx - nNck.x * 4, nTopBy);
    ctx.lineTo(neck.x - nNck.x * prof.trpB * 0.7, neck.y + h * 0.015);
    ctx.lineTo(neck.x + nNck.x * prof.neckR * 0.85, neck.y + h * 0.004);
    ctx.closePath();
    ctx.fill();

    // Volume cel-shading beneath bust/chest curve
    if (bScale > 0.01) {
      ctx.fillStyle = pal.isShadow ? pal.skinDeep : pal.skinShade;
      ctx.beginPath();
      ctx.moveTo(bustApexX, bustApexY);
      ctx.quadraticCurveTo(bustLowCtrlX, bustLowCtrlY, underBustX, underBustY);
      ctx.lineTo(underBustX - nChs.x * (h * 0.022), underBustY + upY * (-h * 0.016));
      ctx.quadraticCurveTo(
        chest.x + nChs.x * (h * (0.044 + 0.014 * bScale)) - upX * (h * 0.036) + spWorldX * 0.4,
        chest.y + nChs.y * (h * (0.044 + 0.014 * bScale)) - upY * (h * 0.036) + spWorldY * 0.4,
        bustApexX - nChs.x * (h * 0.012),
        bustApexY - upY * (h * 0.006)
      );
      ctx.closePath();
      ctx.fill();

      // Extra soft AO tucked cleanly directly under the bust arc
      ctx.fillStyle = pal.aoColor;
      ctx.beginPath();
      ctx.moveTo(bustApexX, bustApexY);
      ctx.quadraticCurveTo(bustLowCtrlX, bustLowCtrlY, underBustX, underBustY);
      ctx.quadraticCurveTo(
        (bustLowCtrlX + underBustX) * 0.5 - nChs.x * (h * 0.006),
        (bustLowCtrlY + underBustY) * 0.5 - upY * (h * 0.015),
        bustApexX - nChs.x * (h * 0.015),
        bustApexY - upY * (h * 0.006)
      );
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pal.aoColor;
      ctx.beginPath();
      ctx.moveTo(chsFx, chsFy);
      ctx.quadraticCurveTo(
        (chsFx + waiFx) * 0.52,
        (chsFy + waiFy) * 0.50 + h * 0.008,
        waist.x + nWai.x * prof.waiF * 0.15,
        (chest.y + waist.y) * 0.5 + h * 0.012
      );
      ctx.lineTo(chsFx - nChs.x * h * 0.012, chsFy + h * 0.022);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp rim highlight along front torso edge (traces female bust contour cleanly!)
    ctx.strokeStyle = RC.withAlpha(pal.rim, pal.rimAlpha);
    ctx.lineWidth = Math.max(1.2, lineW * (pal.isShadow ? 2.15 : 1.45));
    ctx.beginPath();
    ctx.moveTo(nTopFx, nTopFy);
    traceFrontEdge();
    ctx.stroke();

    ctx.restore();

    // Colored outer lineart — LEAVE bottom hip socket OPEN so legF/hipBridge merge without doll seam!
    ctx.strokeStyle = pal.lineart;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(nTopFx, nTopFy);
    traceFrontEdge();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pelBx, pelBy);
    ctx.quadraticCurveTo(lowBackX, lowBackY, waiBx, waiBy);
    ctx.quadraticCurveTo(upBackX, upBackY, chsBx, chsBy);
    ctx.quadraticCurveTo(trpBx, trpBy, nTopBx, nTopBy);
    ctx.stroke();

    // Delicate anatomical interior ticks (classic mode only)
    if (!pal.isShadow) {
      ctx.strokeStyle = pal.seamHint;
      ctx.lineWidth = lineW * 0.52;
      // Collarbone hint
      const clx = neck.x + nChs.x * prof.trpF * 0.55;
      const cly = neck.y + h * 0.024;
      ctx.beginPath();
      ctx.moveTo(clx - nChs.x * h * 0.022, cly - h * 0.004);
      ctx.quadraticCurveTo(clx, cly + h * 0.007, clx + nChs.x * h * 0.026, cly + h * 0.002);
      ctx.stroke();

      // Soft under-bust volume arc (subtle colored lineart)
      if (bScale > 0.01) {
        ctx.strokeStyle = RC.withAlpha(pal.lineart, 0.52);
        ctx.lineWidth = lineW * 0.48;
        ctx.beginPath();
        ctx.moveTo(bustApexX - nChs.x * (h * 0.024) - upX * (h * 0.016), bustApexY - nChs.y * (h * 0.024) - upY * (h * 0.016));
        ctx.quadraticCurveTo(
          bustLowCtrlX - nChs.x * (h * 0.010),
          bustLowCtrlY - nChs.y * (h * 0.010),
          underBustX,
          underBustY
        );
        ctx.stroke();
      } else {
        // Gentle abdomen crease for male
        ctx.beginPath();
        ctx.moveTo(waist.x + nWai.x * prof.waiF * 0.08, waist.y - h * 0.014);
        ctx.quadraticCurveTo(waist.x, waist.y + h * 0.016, pelvis.x + nPel.x * h * 0.008, pelvis.y - h * 0.010);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Hip Bridge — menyatukan pelvis bawah / glute dengan pangkal paha depan (legF)
   * secara organik di semua sudut tekukan, plus lipatan tipis inguinal & gluteal
   * yang opasitas/panjangnya beradaptasi terhadap sudut tekukan paha.
   */
  function drawHipBridge(ctx, s, specLeg, pal, isFemale, lineW) {
    const f = s.facing === -1 ? -1 : 1;
    const h = s.worldHeight;
    const flex = computeHipFlexion(s);

    const nPel = normalTowardFront(s.waist.x - s.pelvis.x, s.waist.y - s.pelvis.y, -f);
    const frThigh = RC.segmentFrame(s.hipF.x, s.hipF.y, s.kneeF.x, s.kneeF.y, f);

    const pelF = h * (isFemale ? 0.056 : 0.054);
    const pelB = h * (isFemale ? 0.068 : 0.058);

    const pelFx = s.pelvis.x + nPel.x * pelF;
    const pelFy = s.pelvis.y + nPel.y * pelF;
    const pelBx = s.pelvis.x - nPel.x * pelB;
    const pelBy = s.pelvis.y - nPel.y * pelB;

    // Blend seamlessly onto upper front thigh (below socket, well above knee)
    const tBlend = 0.28;
    const txMid = s.hipF.x + (s.kneeF.x - s.hipF.x) * tBlend;
    const tyMid = s.hipF.y + (s.kneeF.y - s.hipF.y) * tBlend;
    const tfX = txMid + frThigh.nx * (specLeg.rAF * 1.015);
    const tfY = tyMid + frThigh.ny * (specLeg.rAF * 1.015);
    const tbX = txMid - frThigh.nx * (specLeg.rAB * 1.00);
    const tbY = tyMid - frThigh.ny * (specLeg.rAB * 1.00);

    // Rounded glute-to-hamstring curve (smoothly convex, adapts cleanly across crouch & kick)
    const gluteBulge = h * (isFemale ? 0.018 : 0.009) * (1 - flex.amt * 0.25);
    const gluteCtrlX = (pelBx + tbX) * 0.5 - nPel.x * gluteBulge;
    const gluteCtrlY = (pelBy + tbY) * 0.5 - nPel.y * gluteBulge + h * (isFemale ? 0.006 : 0.002);

    // Smooth front hip-to-quad transition
    const frontCtrlX = (pelFx + tfX) * 0.5 + nPel.x * (h * 0.002) - frThigh.nx * (h * 0.006 * flex.amt);
    const frontCtrlY = (pelFy + tfY) * 0.5 + nPel.y * (h * 0.002) - frThigh.ny * (h * 0.006 * flex.amt);

    // Exact shadow boundary matching drawTorsoAndNeck (pelvis) & drawContinuousLimb (0.48 * rAB from back edge)
    const topShX = s.pelvis.x - nPel.x * (h * 0.004);
    const topShY = s.pelvis.y - nPel.y * (h * 0.004);
    const botShX = txMid - frThigh.nx * (specLeg.rAB * 0.48);
    const botShY = tyMid - frThigh.ny * (specLeg.rAB * 0.48);

    // Build closed bridge polygon matching exact top-waist seam & thigh tangent
    const traceBridge = () => {
      ctx.beginPath();
      ctx.moveTo(pelFx, pelFy);
      ctx.quadraticCurveTo(frontCtrlX, frontCtrlY, tfX, tfY);
      ctx.lineTo(tbX, tbY);
      ctx.quadraticCurveTo(gluteCtrlX, gluteCtrlY, pelBx, pelBy);
      ctx.closePath();
    };

    ctx.save();
    traceBridge();

    // Base fill matching exact solid pal.skin (zero seam against torso & front thigh)
    ctx.fillStyle = pal.skin;
    ctx.fill();

    // Clipped continuous rear cel-shadow flowing unbroken from pelvis into hamstring
    ctx.save();
    traceBridge();
    ctx.clip();
    ctx.fillStyle = pal.isShadow ? pal.skinDeep : pal.skinShade;
    ctx.beginPath();
    ctx.moveTo(pelBx - nPel.x * 6, pelBy - nPel.y * 6);
    ctx.lineTo(topShX, topShY);
    ctx.quadraticCurveTo(
      (topShX + botShX) * 0.5 - nPel.x * (h * 0.006),
      (topShY + botShY) * 0.5 - nPel.y * (h * 0.006),
      botShX,
      botShY
    );
    ctx.lineTo(tbX - frThigh.nx * 6, tbY - frThigh.ny * 6);
    ctx.closePath();
    ctx.fill();

    // Subtle soft rim along front hip-quad transition
    ctx.strokeStyle = RC.withAlpha(pal.rim, pal.rimAlpha * 0.90);
    ctx.lineWidth = Math.max(1.1, lineW * (pal.isShadow ? 2.1 : 1.25));
    ctx.beginPath();
    ctx.moveTo(pelFx, pelFy);
    ctx.quadraticCurveTo(frontCtrlX, frontCtrlY, tfX, tfY);
    ctx.stroke();
    ctx.restore();

    // Stroke ONLY the outer perimeter curves (front hip & rear glute)
    ctx.strokeStyle = pal.lineart;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pelFx, pelFy);
    ctx.quadraticCurveTo(frontCtrlX, frontCtrlY, tfX, tfY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pelBx, pelBy);
    ctx.quadraticCurveTo(gluteCtrlX, gluteCtrlY, tbX, tbY);
    ctx.stroke();

    // Adaptive thin creases (0.45-0.58x lineW, colored lineart, soft opacity)
    const ingAlpha = pal.isShadow ? 0.16 + 0.24 * flex.amt : 0.16 + 0.42 * flex.amt;
    const glutAlpha = pal.isShadow ? 0.18 + 0.20 * flex.amt : 0.20 + 0.36 * flex.amt;
    const creaseCol = pal.isShadow ? pal.rim : pal.lineart;

    // Inguinal crease (short delicate arc tucked gently inward from front hip crease)
    const ingStartX = (pelFx + frontCtrlX) * 0.5 - nPel.x * (h * 0.002);
    const ingStartY = (pelFy + frontCtrlY) * 0.5 + h * 0.002;
    const ingLen = h * (0.015 + 0.018 * flex.amt);
    const ingEndX = ingStartX - nPel.x * ingLen + frThigh.tx * (h * 0.006 * flex.amt);
    const ingEndY = ingStartY + h * (0.008 + 0.004 * flex.amt) + frThigh.ty * (h * 0.006 * flex.amt);
    ctx.strokeStyle = RC.withAlpha(creaseCol, ingAlpha);
    ctx.lineWidth = Math.max(0.7, lineW * (0.45 + 0.10 * flex.amt));
    ctx.beginPath();
    ctx.moveTo(ingStartX, ingStartY);
    ctx.quadraticCurveTo(
      (ingStartX + ingEndX) * 0.5,
      (ingStartY + ingEndY) * 0.5 + h * 0.003,
      ingEndX,
      ingEndY
    );
    ctx.stroke();

    // Gluteal fold (short soft curved tick tucked smoothly under buttock swell)
    const glStartX = (pelBx + gluteCtrlX) * 0.5 + nPel.x * (h * 0.004);
    const glStartY = (pelBy + gluteCtrlY) * 0.5 + h * (isFemale ? 0.008 : 0.004);
    const glEndX = glStartX + nPel.x * (h * (isFemale ? 0.018 : 0.012));
    const glEndY = glStartY - h * 0.002;
    ctx.strokeStyle = RC.withAlpha(creaseCol, glutAlpha);
    ctx.lineWidth = Math.max(0.7, lineW * 0.46);
    ctx.beginPath();
    ctx.moveTo(glStartX, glStartY);
    ctx.quadraticCurveTo(
      (glStartX + glEndX) * 0.5,
      glStartY + h * 0.004,
      glEndX,
      glEndY
    );
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Menggambar jembatan trapezius/deltoid kecil agar bahu menyambung mulus ke upperArm.
   */
  function drawShoulderBridge(ctx, neck, shoulder, armR, worldH, pal, isBack, lineW) {
    const base = isBack ? pal.backSkin : pal.skin;
    const ink = isBack ? pal.backLineart : pal.lineart;
    const tx = shoulder.x;
    const ty = shoulder.y;
    const nx = neck.x;
    const ny = neck.y + worldH * 0.010;
    const dx = tx - nx;
    const dy = ty - ny;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    // Flip perpendicular so upper trapezius always rises upward (-y)
    const upSign = py <= 0 ? 1 : -1;
    const upx = px * upSign;
    const upy = py * upSign;

    ctx.save();
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(nx + upx * worldH * 0.014, ny + upy * worldH * 0.014);
    ctx.quadraticCurveTo(
      (nx + tx) * 0.5 + upx * armR * 0.55,
      (ny + ty) * 0.5 + upy * armR * 0.55,
      tx + upx * armR * 0.88,
      ty + upy * armR * 0.88
    );
    ctx.arc(tx, ty, armR * 0.94, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Smooth upper sloped trapezius contour line
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(nx + upx * worldH * 0.012, ny + upy * worldH * 0.012);
    ctx.quadraticCurveTo(
      (nx + tx) * 0.5 + upx * armR * 0.52,
      (ny + ty) * 0.5 + upy * armR * 0.52,
      tx + upx * armR * 0.88,
      ty + upy * armR * 0.88
    );
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Menggambar kepala & profil wajah anime 3/4 tajam (hidung runcing kecil,
   * dagu tajam, rahang miring tegas, telinga tegak, mata/alis/mulut sesuai expr).
   */
  function drawHead(ctx, s, pal, isFemale, lineW) {
    const R = s.headR;
    const f = s.facing === -1 ? -1 : 1;
    const expr = s.expr || 'calm';

    ctx.save();
    ctx.translate(s.head.x, s.head.y);
    ctx.rotate(s.headAngle);
    ctx.scale(f, 1);

    // 3/4 anime profile silhouette (facing +x)
    const traceHead = () => {
      ctx.beginPath();
      ctx.moveTo(-0.06 * R, -1.03 * R); // crown
      // Rounded forehead sloping down to brow ridge
      ctx.bezierCurveTo(0.56 * R, -1.04 * R, 0.92 * R, -0.68 * R, 0.86 * R, -0.18 * R);
      // Slight brow indent -> sharp small pointed nose
      ctx.quadraticCurveTo(0.82 * R, -0.02 * R, 0.86 * R, 0.07 * R);
      ctx.lineTo(1.01 * R, 0.25 * R); // crisp pointed anime nose tip
      ctx.lineTo(0.85 * R, 0.34 * R); // philtrum tuck
      // Soft upper/lower lip line
      ctx.quadraticCurveTo(0.89 * R, 0.45 * R, 0.83 * R, 0.54 * R);
      ctx.quadraticCurveTo(0.84 * R, 0.61 * R, 0.77 * R, 0.67 * R);
      // Sharp anime chin
      ctx.quadraticCurveTo(0.71 * R, 0.88 * R, 0.56 * R, 0.96 * R);
      // Crisp diagonal jawline sweeping up to ear base
      ctx.quadraticCurveTo(0.18 * R, 0.92 * R, -0.18 * R, 0.62 * R);
      // Nape & rounded cranium back
      ctx.quadraticCurveTo(-0.56 * R, 0.72 * R, -0.82 * R, 0.38 * R);
      ctx.bezierCurveTo(-1.08 * R, 0.02 * R, -1.06 * R, -0.64 * R, -0.58 * R, -0.94 * R);
      ctx.quadraticCurveTo(-0.34 * R, -1.04 * R, -0.06 * R, -1.03 * R);
      ctx.closePath();
    };

    // Base fill
    traceHead();
    ctx.fillStyle = RC.getCachedLinearGrad3(
      ctx,
      'head',
      0.85 * R,
      -0.65 * R,
      -0.85 * R,
      0.65 * R,
      pal.skin,
      pal.skin,
      pal.skinShade
    );
    ctx.fill();

    // Clipped 2-tone cel shading & rim
    ctx.save();
    traceHead();
    ctx.clip();

    // Back cranium + under-jaw shadow
    ctx.fillStyle = pal.isShadow ? pal.skinDeep : pal.skinShade;
    ctx.beginPath();
    ctx.moveTo(-1.1 * R, -1.1 * R);
    ctx.lineTo(-0.18 * R, -1.05 * R);
    ctx.quadraticCurveTo(-0.56 * R, -0.45 * R, -0.44 * R, 0.25 * R);
    ctx.quadraticCurveTo(-0.22 * R, 0.74 * R, 0.56 * R, 0.98 * R);
    ctx.lineTo(-1.1 * R, 1.05 * R);
    ctx.closePath();
    ctx.fill();

    // Subtle rim light on forehead / nose / chin
    ctx.strokeStyle = RC.withAlpha(pal.rim, pal.rimAlpha);
    ctx.lineWidth = Math.max(1.2, lineW * (pal.isShadow ? 1.8 : 1.35));
    ctx.beginPath();
    ctx.moveTo(-0.06 * R, -1.02 * R);
    ctx.bezierCurveTo(0.56 * R, -1.03 * R, 0.90 * R, -0.68 * R, 0.85 * R, -0.18 * R);
    ctx.lineTo(1.00 * R, 0.25 * R);
    ctx.stroke();

    // Tiny subtle nose-underside shadow
    if (!pal.isShadow) {
      ctx.fillStyle = pal.aoColor;
      ctx.beginPath();
      ctx.moveTo(0.99 * R, 0.25 * R);
      ctx.lineTo(0.84 * R, 0.34 * R);
      ctx.lineTo(0.83 * R, 0.24 * R);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Outer colored lineart
    traceHead();
    ctx.strokeStyle = pal.lineart;
    ctx.lineWidth = lineW * 1.04;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Delicate jawline accent tick
    ctx.strokeStyle = pal.isShadow ? RC.withAlpha(pal.rim, 0.24) : RC.withAlpha(pal.lineart, 0.52);
    ctx.lineWidth = lineW * 0.58;
    ctx.beginPath();
    ctx.moveTo(0.52 * R, 0.94 * R);
    ctx.quadraticCurveTo(0.14 * R, 0.86 * R, -0.15 * R, 0.54 * R);
    ctx.stroke();

    // Upright ear sitting firmly at the jaw-cranium junction
    ctx.save();
    ctx.translate(-0.29 * R, 0.22 * R);
    ctx.rotate(-0.08);
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = pal.lineart;
    ctx.lineWidth = lineW * 0.88;
    ctx.beginPath();
    ctx.moveTo(0.08 * R, -0.22 * R);
    ctx.bezierCurveTo(-0.22 * R, -0.34 * R, -0.34 * R, 0.04 * R, -0.16 * R, 0.30 * R);
    ctx.quadraticCurveTo(-0.02 * R, 0.36 * R, 0.12 * R, 0.24 * R);
    ctx.fill();
    ctx.stroke();
    // Ear inner curl
    if (!pal.isShadow) {
      ctx.strokeStyle = pal.seamHint;
      ctx.lineWidth = lineW * 0.54;
      ctx.beginPath();
      ctx.moveTo(0.0, -0.12 * R);
      ctx.quadraticCurveTo(-0.18 * R, -0.06 * R, -0.10 * R, 0.16 * R);
      ctx.stroke();
    }
    ctx.restore();

    // Anime Eye, Brow & Mouth responding to expr
    const eyeX = 0.56 * R;
    const eyeY = 0.06 * R;
    const eyeW = isFemale ? 0.22 * R : 0.20 * R;
    const eyeH = isFemale ? 0.21 * R : 0.16 * R;

    if (pal.isShadow) {
      // Shadow Fight style sharp luminous eye slit
      const openH = expr === 'shout' ? 0.11 * R : expr === 'hurt' ? 0.05 * R : 0.085 * R;
      ctx.fillStyle = pal.eyeIris;
      ctx.beginPath();
      ctx.moveTo(eyeX - eyeW * 1.1, eyeY - openH * 0.85);
      ctx.quadraticCurveTo(eyeX + eyeW * 0.1, eyeY - openH * 1.15, eyeX + eyeW * 0.96, eyeY - openH * 0.15);
      ctx.quadraticCurveTo(eyeX + eyeW * 0.12, eyeY + openH * 1.05, eyeX - eyeW * 1.0, eyeY + openH * 0.45);
      ctx.closePath();
      ctx.fill();
    } else {
      // Classic clean anime eye
      const hScale = expr === 'hurt' ? 0.52 : expr === 'shout' ? 1.12 : expr === 'focus' ? 0.88 : 1.0;
      const eh = eyeH * hScale;

      ctx.fillStyle = pal.eyeWhite;
      ctx.beginPath();
      ctx.moveTo(eyeX - eyeW, eyeY - eh * 0.18);
      ctx.quadraticCurveTo(eyeX, eyeY - eh * 1.15, eyeX + eyeW * 0.98, eyeY - eh * 0.35);
      ctx.quadraticCurveTo(eyeX + eyeW * 0.88, eyeY + eh * 0.85, eyeX - eyeW * 0.18, eyeY + eh * 0.95);
      ctx.quadraticCurveTo(eyeX - eyeW * 0.86, eyeY + eh * 0.65, eyeX - eyeW, eyeY - eh * 0.18);
      ctx.closePath();
      ctx.fill();

      // Iris
      ctx.fillStyle = pal.eyeIris;
      ctx.beginPath();
      ctx.ellipse(eyeX + eyeW * 0.16, eyeY + eh * 0.06, eyeW * 0.52, eh * 0.72, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Lower iris tint & crisp highlight dot
      ctx.fillStyle = pal.eyeIrisHi;
      ctx.beginPath();
      ctx.ellipse(eyeX + eyeW * 0.18, eyeY + eh * 0.32, eyeW * 0.30, eh * 0.28, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX + eyeW * 0.02, eyeY - eh * 0.24, Math.max(1.1, R * 0.062), 0, Math.PI * 2);
      ctx.fill();

      // Bold upper lash line
      ctx.strokeStyle = pal.lineart;
      ctx.lineWidth = Math.max(1.3, lineW * 1.55);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(eyeX - eyeW * 1.04, eyeY - eh * 0.16);
      ctx.quadraticCurveTo(eyeX + 0.04 * R, eyeY - eh * 1.24, eyeX + eyeW * 1.02, eyeY - eh * 0.34);
      ctx.stroke();

      // Thin lower lid tick
      ctx.lineWidth = lineW * 0.55;
      ctx.beginPath();
      ctx.moveTo(eyeX - eyeW * 0.20, eyeY + eh * 0.96);
      ctx.lineTo(eyeX + eyeW * 0.65, eyeY + eh * 0.80);
      ctx.stroke();

      // Eyebrow angled by expr
      const browTilt = expr === 'focus' ? 0.28 : expr === 'shout' ? 0.42 : expr === 'hurt' ? -0.22 : 0.08;
      ctx.strokeStyle = pal.lineart;
      ctx.lineWidth = Math.max(1.1, lineW * (isFemale ? 0.92 : 1.18));
      ctx.beginPath();
      ctx.moveTo(eyeX - eyeW * 1.02, eyeY - eyeH * 1.38 - browTilt * 0.28 * R);
      ctx.quadraticCurveTo(
        eyeX + eyeW * 0.1,
        eyeY - eyeH * 1.55 - browTilt * 0.1 * R,
        eyeX + eyeW * 1.02,
        eyeY - eyeH * 1.32 + browTilt * 0.38 * R
      );
      ctx.stroke();
    }

    // Mouth responding to expr
    const mx = 0.72 * R;
    const my = 0.62 * R;
    if (expr === 'shout') {
      ctx.fillStyle = pal.mouthFill;
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = lineW * 0.72;
      ctx.beginPath();
      ctx.moveTo(mx - 0.16 * R, my - 0.03 * R);
      ctx.quadraticCurveTo(mx + 0.08 * R, my - 0.07 * R, mx + 0.14 * R, my + 0.03 * R);
      ctx.quadraticCurveTo(mx + 0.06 * R, my + 0.16 * R, mx - 0.14 * R, my + 0.08 * R);
      ctx.closePath();
      ctx.fill();
      if (!pal.isShadow) ctx.stroke();
    } else if (expr === 'hurt') {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = lineW * 0.78;
      ctx.beginPath();
      ctx.moveTo(mx - 0.14 * R, my + 0.03 * R);
      ctx.quadraticCurveTo(mx, my - 0.05 * R, mx + 0.10 * R, my + 0.02 * R);
      ctx.stroke();
    } else if (expr === 'focus') {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = lineW * 0.76;
      ctx.beginPath();
      ctx.moveTo(mx - 0.12 * R, my);
      ctx.lineTo(mx + 0.10 * R, my - 0.02 * R);
      ctx.stroke();
    } else {
      ctx.strokeStyle = pal.mouthLine;
      ctx.lineWidth = lineW * 0.70;
      ctx.beginPath();
      ctx.moveTo(mx - 0.10 * R, my);
      ctx.quadraticCurveTo(mx + 0.02 * R, my + 0.03 * R, mx + 0.10 * R, my - 0.02 * R);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Builds anatomical limb radii scaled cleanly to worldHeight & bodyType.
   */
  function getLimbSpecs(h, isFemale) {
    return {
      leg: {
        kind: 'leg',
        m1t: 0.44,
        m2t: 0.36,
        rAF: h * (isFemale ? 0.044 : 0.046),
        rAB: h * (isFemale ? 0.048 : 0.048),
        rM1F: h * (isFemale ? 0.048 : 0.050),
        rM1B: h * (isFemale ? 0.046 : 0.046),
        rBF: h * (isFemale ? 0.028 : 0.031),
        rBB: h * (isFemale ? 0.027 : 0.030),
        rM2F: h * (isFemale ? 0.025 : 0.028),
        rM2B: h * (isFemale ? 0.042 : 0.043), // calf swells nicely at the back!
        rCF: h * (isFemale ? 0.017 : 0.019),
        rCB: h * (isFemale ? 0.018 : 0.020)
      },
      arm: {
        kind: 'arm',
        m1t: 0.42,
        m2t: 0.34,
        rAF: h * (isFemale ? 0.028 : 0.034),
        rAB: h * (isFemale ? 0.027 : 0.033),
        rM1F: h * (isFemale ? 0.026 : 0.032),
        rM1B: h * (isFemale ? 0.024 : 0.029),
        rBF: h * (isFemale ? 0.021 : 0.025),
        rBB: h * (isFemale ? 0.020 : 0.024),
        rM2F: h * (isFemale ? 0.023 : 0.028),
        rM2B: h * (isFemale ? 0.021 : 0.025),
        rCF: h * (isFemale ? 0.014 : 0.017),
        rCB: h * (isFemale ? 0.014 : 0.017)
      }
    };
  }

  /**
   * Entry point utama: merender 1 manekin anatomi lengkap dari SkeletonV2.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} skel - output SkeletonV2.computeSkeletonV2
   * @param {object} [opts] - { theme: 'classic'|'shadow', showSpring: bool, hairChain, capeChain, floorY }
   */
  function drawMannequin(ctx, skel, opts) {
    if (!ctx || !skel) return;
    const o = opts || {};
    const pal = getPalette(o.theme);
    const isFemale = skel.bodyType === 'female';
    const h = skel.worldHeight;
    const f = skel.facing === -1 ? -1 : 1;
    const floorY = o.floorY != null ? o.floorY : skel.root.y;
    const lineW = RC.clamp(h * 0.0042, 1.15, 1.65);
    const specs = getLimbSpecs(h, isFemale);

    // 1. Ground contact shadow (0 shadowBlur)
    RC.drawGroundShadow(
      ctx,
      skel.pelvis.x,
      floorY,
      h * 0.19,
      Math.max(4.5, h * 0.019),
      pal.shadowInner,
      pal.shadowOuter
    );

    // 2. Optional test spring cape behind body
    if (o.showSpring && o.capeChain) {
      RC.drawSpringRibbon(
        ctx,
        o.capeChain,
        h * 0.044,
        h * 0.014,
        pal.capeRibbon,
        pal.capeRibbonShade,
        pal.isShadow ? pal.backLineart : RC.makeLineart(pal.capeRibbon, 0.45, -0.04, 0.1),
        lineW * 0.9
      );
    }

    // 3. Back leg (B) — foot + continuous thigh-knee-calf
    drawFoot(ctx, skel.ankleB, skel.ballB, skel.toeB, h, pal, true, lineW * 0.94, f);
    drawContinuousLimb(ctx, skel.hipB, skel.kneeB, skel.ankleB, specs.leg, pal, true, lineW * 0.94, f);

    // 4. Back arm (B) — shoulder bridge + continuous upperArm-elbow-forearm + hand
    drawShoulderBridge(ctx, skel.neck, skel.shoulderB, specs.arm.rAF, h, pal, true, lineW * 0.92);
    drawContinuousLimb(ctx, skel.shoulderB, skel.elbowB, skel.wristB, specs.arm, pal, true, lineW * 0.92, f);
    drawHand(ctx, skel.wristB, skel.handB, skel.handPoseB, h, pal, true, lineW * 0.92, f);

    // 5. Optional test spring hair ribbon behind head
    if (o.showSpring && o.hairChain) {
      RC.drawSpringRibbon(
        ctx,
        o.hairChain,
        h * (isFemale ? 0.032 : 0.022),
        h * 0.006,
        pal.hairRibbon,
        pal.hairRibbonShade,
        pal.isShadow ? pal.lineart : RC.makeLineart(pal.hairRibbon, 0.48, -0.05, 0.14),
        lineW * 0.85
      );
    }

    // 6. Torso, neck, chin AO & 3/4 anime head
    const bustScale = o.bustScale != null ? o.bustScale : (isFemale ? 1.0 : 0);
    const activeSpring = o.showSpring !== false ? skel.bustSpring : null;
    drawTorsoAndNeck(ctx, skel, pal, isFemale, lineW, bustScale, activeSpring);
    drawHead(ctx, skel, pal, isFemale, lineW);

    // 7. Front leg (F) — foot + continuous thigh-knee-calf + seamless hip-glute bridge
    drawFoot(ctx, skel.ankleF, skel.ballF, skel.toeF, h, pal, false, lineW, f);
    drawContinuousLimb(ctx, skel.hipF, skel.kneeF, skel.ankleF, specs.leg, pal, false, lineW, f);
    drawHipBridge(ctx, skel, specs.leg, pal, isFemale, lineW);

    // 8. Front arm (F) — shoulder bridge + continuous upperArm-elbow-forearm + hand
    drawShoulderBridge(ctx, skel.neck, skel.shoulderF, specs.arm.rAF, h, pal, false, lineW);
    drawContinuousLimb(ctx, skel.shoulderF, skel.elbowF, skel.wristF, specs.arm, pal, false, lineW, f);
    drawHand(ctx, skel.wristF, skel.handF, skel.handPoseF, h, pal, false, lineW, f);
  }

  AHO.RenderBodyV2 = {
    PALETTES,
    getPalette,
    drawMannequin,
    parts: {
      getLimbSpecs,
      drawFoot,
      drawContinuousLimb,
      drawShoulderBridge,
      drawHand,
      drawTorsoAndNeck,
      drawHipBridge,
      drawHead
    }
  };
})(window);
