/**
 * js/render-weapons-v2.js — Aether Hero: Origin (Tahap 3B)
 * Renderer senjata placeholder ramping (star_staff & scythe) terkunci pada
 * weaponGripF -> weaponTipF SkeletonV2, ditambah efek jejak tebasan (SmearTrailV2)
 * berbasis ring buffer tanpa alokasi objek per frame.
 *
 * 0 ctx.shadowBlur. 0 createLinearGradient(). Balanced ctx.save()/ctx.restore().
 * Global namespace: window.AHO.RenderWeaponsV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const RC = AHO.RenderCoreV2;
  const Skel = AHO.SkeletonV2;
  const Anim = AHO.AnimV2;

  const MAX_SAMPLES = 8;

  // Reusable scratch objects for paused/scrubbed smear preview (zero per-frame GC)
  const _scratchPose = Skel ? Skel.createEmptyPose() : null;
  const _scratchSkel = Skel ? Skel.createSkeletonState() : null;

  function makeInk(hex) {
    return RC && RC.makeLineart ? RC.makeLineart(hex, 0.56, -0.04, 0.14) : '#181426';
  }

  function alphaCol(hex, a) {
    return RC && RC.withAlpha ? RC.withAlpha(hex, a) : hex;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /**
   * Menggambar star_staff final (Andre Base):
   * proporsi ramping ~0.98×H terkunci di weaponGripF -> weaponTipF,
   * dengan rim highlight terang, lilitan spiral emas, cincin leher, dan permata bintang.
   */
  function drawStarStaff(ctx, skel, opts) {
    if (!ctx || !skel) return;
    const h = skel.worldHeight || 124;
    const grip = skel.weaponGripF;
    const tip = skel.weaponTipF;
    const ang = Math.atan2(tip.y - grip.y, tip.x - grip.x);
    const lineW = clamp(h * 0.0040, 1.05, 1.55);
    const isShadow = opts && opts.theme === 'shadow';

    const buttLen = h * 0.34;
    const headLen = h * 0.64; // total = 0.98 H
    const shaftW = Math.max(3.4, h * 0.020);
    const halfW = shaftW * 0.5;

    const shaftCol = isShadow ? '#0f172a' : '#1b1d30';
    const shaftRim = isShadow ? '#ffe58f' : '#cbd5e1';
    const shaftMid = isShadow ? '#334155' : '#4a5578';
    const gold = isShadow ? '#ffd86b' : '#f5b841';
    const goldShade = isShadow ? '#b47b1e' : '#c98a1c';
    const goldHi = '#fff5c2';
    const gemEdge = isShadow ? '#fde047' : '#7c3aed';
    const gem = isShadow ? '#ffffff' : '#c084fc';
    const gemHi = '#f3e8ff';
    const gemCore = '#ffffff';
    const ink = isShadow ? '#2d3f66' : '#161124';
    const goldInk = isShadow ? '#3d3012' : '#5e3c09';

    ctx.save();
    ctx.translate(grip.x, grip.y);
    ctx.rotate(ang);

    // 1. Slender tapered dark shaft passing straight through grip (0, 0)
    ctx.fillStyle = shaftCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-buttLen, -halfW * 0.78);
    ctx.lineTo(headLen - h * 0.06, -halfW);
    ctx.lineTo(headLen - h * 0.06, halfW);
    ctx.lineTo(-buttLen, halfW * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft mid metallic sheen along center-top
    ctx.strokeStyle = alphaCol(shaftMid, isShadow ? 0.55 : 0.78);
    ctx.lineWidth = Math.max(1.2, shaftW * 0.34);
    ctx.beginPath();
    ctx.moveTo(-buttLen + h * 0.02, -halfW * 0.22);
    ctx.lineTo(headLen - h * 0.075, -halfW * 0.26);
    ctx.stroke();

    // Crisp bright rim highlight along top edge so dark shaft pops on navy & shadow BG
    ctx.strokeStyle = alphaCol(shaftRim, isShadow ? 0.90 : 0.78);
    ctx.lineWidth = Math.max(0.85, lineW * 0.68);
    ctx.beginPath();
    ctx.moveTo(-buttLen + h * 0.015, -halfW * 0.78);
    ctx.lineTo(headLen - h * 0.07, -halfW * 0.92);
    ctx.stroke();

    // Subtle secondary bottom gold/silver rim for crisp silhouette separation
    ctx.strokeStyle = alphaCol(isShadow ? gold : '#64748b', isShadow ? 0.45 : 0.50);
    ctx.lineWidth = Math.max(0.7, lineW * 0.5);
    ctx.beginPath();
    ctx.moveTo(-buttLen + h * 0.02, halfW * 0.78);
    ctx.lineTo(headLen - h * 0.08, halfW * 0.88);
    ctx.stroke();

    // 2. Spiral diagonal gold wraps below grip (matches andre_full.webp)
    ctx.strokeStyle = gold;
    ctx.lineWidth = Math.max(1.5, shaftW * 0.32);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const wx = -h * (0.045 + i * 0.036);
      ctx.moveTo(wx - h * 0.012, -halfW * 0.95);
      ctx.lineTo(wx + h * 0.012, halfW * 0.95);
    }
    ctx.stroke();

    // Grip end gold collar rings
    ctx.fillStyle = gold;
    ctx.strokeStyle = goldInk;
    ctx.lineWidth = lineW * 0.8;
    const rings = [
      { x: -h * 0.195, w: h * 0.018, s: 1.18 },
      { x: -h * 0.022, w: h * 0.016, s: 1.22 },
      { x: h * 0.052, w: h * 0.020, s: 1.25 }
    ];
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      ctx.fillRect(r.x, -halfW * r.s, r.w, shaftW * r.s);
      ctx.strokeRect(r.x, -halfW * r.s, r.w, shaftW * r.s);
    }

    // Ornate flared neck collar beneath star head
    const collarX = headLen - h * 0.118;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(collarX, -halfW * 1.15);
    ctx.lineTo(collarX + h * 0.046, -halfW * 1.95);
    ctx.lineTo(collarX + h * 0.058, 0);
    ctx.lineTo(collarX + h * 0.046, halfW * 1.95);
    ctx.lineTo(collarX, halfW * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Elongated bottom gold diamond finial
    ctx.fillStyle = gold;
    ctx.strokeStyle = goldInk;
    ctx.lineWidth = lineW * 0.85;
    ctx.beginPath();
    ctx.moveTo(-buttLen - h * 0.062, 0);
    ctx.lineTo(-buttLen - h * 0.008, -halfW * 1.55);
    ctx.lineTo(-buttLen + h * 0.028, 0);
    ctx.lineTo(-buttLen - h * 0.008, halfW * 1.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = goldHi;
    ctx.beginPath();
    ctx.moveTo(-buttLen - h * 0.050, 0);
    ctx.lineTo(-buttLen - h * 0.008, -halfW * 0.90);
    ctx.lineTo(-buttLen + h * 0.014, 0);
    ctx.closePath();
    ctx.fill();

    // 4. Ornate sculpted 4-point gold star finial (andre_full.webp)
    const cx = headLen - h * 0.008;
    const rx = h * 0.104;
    const ry = h * 0.080;

    // Gold base star
    ctx.fillStyle = gold;
    ctx.strokeStyle = goldInk;
    ctx.lineWidth = lineW * 0.95;
    ctx.beginPath();
    ctx.moveTo(cx + rx, 0);
    ctx.quadraticCurveTo(cx + rx * 0.25, -ry * 0.26, cx, -ry);
    ctx.quadraticCurveTo(cx - rx * 0.25, -ry * 0.26, cx - rx * 0.88, 0);
    ctx.quadraticCurveTo(cx - rx * 0.25, ry * 0.26, cx, ry);
    ctx.quadraticCurveTo(cx + rx * 0.25, ry * 0.26, cx + rx, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower star bevel shade
    ctx.fillStyle = goldShade;
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.92, 0);
    ctx.lineTo(cx, 0);
    ctx.lineTo(cx, ry * 0.92);
    ctx.quadraticCurveTo(cx + rx * 0.24, ry * 0.24, cx + rx * 0.92, 0);
    ctx.closePath();
    ctx.fill();

    // Upper bright bevel highlight
    ctx.fillStyle = goldHi;
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.72, 0);
    ctx.lineTo(cx, -ry * 0.68);
    ctx.lineTo(cx - rx * 0.56, 0);
    ctx.lineTo(cx, 0);
    ctx.closePath();
    ctx.fill();

    // Solid luminous diamond gem center (0 shadowBlur)
    ctx.fillStyle = gemEdge;
    ctx.strokeStyle = goldInk;
    ctx.lineWidth = lineW * 0.75;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.040, 0);
    ctx.lineTo(cx, -h * 0.032);
    ctx.lineTo(cx - h * 0.040, 0);
    ctx.lineTo(cx, h * 0.032);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = gem;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.030, 0);
    ctx.lineTo(cx, -h * 0.024);
    ctx.lineTo(cx - h * 0.030, 0);
    ctx.lineTo(cx, h * 0.024);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = gemHi;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.018, -h * 0.004);
    ctx.lineTo(cx, -h * 0.018);
    ctx.lineTo(cx - h * 0.018, -h * 0.004);
    ctx.lineTo(cx, h * 0.006);
    ctx.closePath();
    ctx.fill();

    // Crisp 4-point inner star glint
    ctx.fillStyle = gemCore;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.020, 0);
    ctx.lineTo(cx + h * 0.004, -h * 0.004);
    ctx.lineTo(cx, -h * 0.020);
    ctx.lineTo(cx - h * 0.004, -h * 0.004);
    ctx.lineTo(cx - h * 0.020, 0);
    ctx.lineTo(cx - h * 0.004, h * 0.004);
    ctx.lineTo(cx, h * 0.020);
    ctx.lineTo(cx + h * 0.004, h * 0.004);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Menggambar placeholder ramping scythe (Yaya Killer):
   * gagang ramping proporsional + ornamen wajik + bilah sabit melengkung tajam.
   */
  function drawScythe(ctx, skel, opts) {
    if (!ctx || !skel) return;
    const h = skel.worldHeight || 124;
    const f = skel.facing === -1 ? -1 : 1;
    const grip = skel.weaponGripF;
    const tip = skel.weaponTipF;
    const ang = Math.atan2(tip.y - grip.y, tip.x - grip.x);
    const lineW = clamp(h * 0.0040, 1.0, 1.5);
    const isShadow = opts && opts.theme === 'shadow';

    const buttLen = h * 0.32;
    const headLen = h * 0.62; // total = 0.94 H
    const shaftW = Math.max(2.8, h * 0.015);
    const halfW = shaftW * 0.5;

    const shaftCol = isShadow ? '#1b1124' : '#9d174d';
    const shaftHi = isShadow ? '#47254a' : '#db2777';
    const gold = isShadow ? '#ffe07d' : '#f5c442';
    const bladeMain = isShadow ? '#3a1a35' : '#f472b6';
    const bladeEdge = isShadow ? '#ffd86b' : '#fff5fa';
    const gem = isShadow ? '#ff7ac3' : '#ff9fd0';
    const ink = isShadow ? '#3a1e38' : makeInk('#831843');
    const goldInk = isShadow ? '#3d3012' : makeInk('#f5c442');

    ctx.save();
    ctx.translate(grip.x, grip.y);
    ctx.rotate(ang);
    // Flip local Y so the crescent blade always sweeps toward opponent facing side
    if (f === -1) ctx.scale(1, -1);

    // 1. Slender tapered shaft
    ctx.fillStyle = shaftCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-buttLen, -halfW * 0.72);
    ctx.lineTo(headLen - h * 0.04, -halfW);
    ctx.lineTo(headLen - h * 0.04, halfW);
    ctx.lineTo(-buttLen, halfW * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle sheen
    ctx.strokeStyle = alphaCol(shaftHi, 0.70);
    ctx.lineWidth = Math.max(0.9, shaftW * 0.24);
    ctx.beginPath();
    ctx.moveTo(-buttLen + 6, -halfW * 0.25);
    ctx.lineTo(headLen - h * 0.06, -halfW * 0.30);
    ctx.stroke();

    // 2. Curved slender razor-sharp crescent reaper blade (extends toward +y = forward!)
    const bx = headLen - h * 0.04;
    ctx.fillStyle = bladeMain;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.beginPath();
    ctx.moveTo(bx + h * 0.015, 0);
    // Outer sweeping spine
    ctx.bezierCurveTo(
      bx + h * 0.095, h * 0.14,
      bx + h * 0.045, h * 0.30,
      bx - h * 0.105, h * 0.39
    );
    // Razor inner concave edge sweeping back to collar
    ctx.bezierCurveTo(
      bx - h * 0.015, h * 0.26,
      bx + h * 0.005, h * 0.12,
      bx - h * 0.042, h * 0.01
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright razor edge highlight along concave inner slice
    ctx.strokeStyle = bladeEdge;
    ctx.lineWidth = Math.max(1.2, lineW * (isShadow ? 1.8 : 1.45));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - h * 0.038, h * 0.025);
    ctx.bezierCurveTo(
      bx + h * 0.004, h * 0.125,
      bx - h * 0.015, h * 0.26,
      bx - h * 0.102, h * 0.386
    );
    ctx.stroke();

    // 3. Gold grip bands & bottom diamond spike
    ctx.fillStyle = gold;
    ctx.strokeStyle = goldInk;
    ctx.lineWidth = lineW * 0.85;
    ctx.fillRect(-h * 0.055, -halfW * 1.15, h * 0.018, shaftW * 1.15);
    ctx.strokeRect(-h * 0.055, -halfW * 1.15, h * 0.018, shaftW * 1.15);
    ctx.fillRect(h * 0.045, -halfW * 1.15, h * 0.016, shaftW * 1.15);
    ctx.strokeRect(h * 0.045, -halfW * 1.15, h * 0.016, shaftW * 1.15);

    ctx.beginPath();
    ctx.moveTo(-buttLen - h * 0.044, 0);
    ctx.lineTo(-buttLen, -halfW * 1.10);
    ctx.lineTo(-buttLen + h * 0.020, 0);
    ctx.lineTo(-buttLen, halfW * 1.10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Small diamond collar ornament anchoring blade to shaft (proportional to yaya_killer_full.webp)
    const cx = headLen - h * 0.025;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.068, 0);
    ctx.lineTo(cx, -h * 0.050);
    ctx.lineTo(cx - h * 0.056, 0);
    ctx.lineTo(cx, h * 0.050);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = gem;
    ctx.lineWidth = lineW * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.028, 0);
    ctx.lineTo(cx, -h * 0.022);
    ctx.lineTo(cx - h * 0.028, 0);
    ctx.lineTo(cx, h * 0.022);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawWeapon(ctx, skel, weaponId, opts) {
    if (!ctx || !skel || !weaponId || weaponId === 'none') return;
    if (weaponId === 'star_staff') {
      drawStarStaff(ctx, skel, opts);
    } else if (weaponId === 'scythe') {
      drawScythe(ctx, skel, opts);
    }
  }

  /**
   * Computes rendered weapon tip (head end) & grip/inner trail anchor in world coords.
   * For star_staff/scythe uses weaponGripF -> extended head tip; for unarmed uses elbowF -> handF.
   */
  function getTrailPoints(skel, weaponId, out) {
    const h = skel.worldHeight || 124;
    if (weaponId === 'star_staff' || weaponId === 'scythe') {
      const gx = skel.weaponGripF.x;
      const gy = skel.weaponGripF.y;
      const dx = skel.weaponTipF.x - gx;
      const dy = skel.weaponTipF.y - gy;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const tipDist = h * (weaponId === 'scythe' ? 0.72 : 0.68);
      const innerDist = h * (weaponId === 'scythe' ? 0.36 : 0.32);
      out.gx = gx + ux * innerDist;
      out.gy = gy + uy * innerDist;
      out.tx = gx + ux * tipDist;
      out.ty = gy + uy * tipDist;
    } else {
      out.gx = (skel.elbowF.x + skel.wristF.x) * 0.5;
      out.gy = (skel.elbowF.y + skel.wristF.y) * 0.5;
      out.tx = skel.handF.x;
      out.ty = skel.handF.y;
    }
    return out;
  }

  /**
   * Finds [smearOn, smearOff] window in clip.events (returns null if none).
   */
  function getSmearWindow(clip) {
    if (!clip || !clip.events || !clip.events.length) return null;
    let onT = null;
    let offT = null;
    for (let i = 0; i < clip.events.length; i++) {
      const ev = clip.events[i];
      if (ev.type === 'smearOn' && onT == null) onT = ev.t;
      else if (ev.type === 'smearOff' && offT == null) offT = ev.t;
    }
    if (onT == null || offT == null || offT <= onT) return null;
    return { onT, offT };
  }

  /**
   * Ring-buffer zero-GC smear trail manager.
   */
  function createSmearTrail() {
    const samples = [];
    for (let i = 0; i < MAX_SAMPLES; i++) {
      samples.push({ gx: 0, gy: 0, tx: 0, ty: 0 });
    }
    return {
      samples,
      head: 0,
      count: 0,
      activeClipId: null,
      wasActive: false
    };
  }

  function clearSmearTrail(trail) {
    if (!trail) return;
    trail.count = 0;
    trail.head = 0;
    trail.wasActive = false;
  }

  function pushSmearSample(trail, gx, gy, tx, ty) {
    const slot = trail.samples[trail.head];
    slot.gx = gx;
    slot.gy = gy;
    slot.tx = tx;
    slot.ty = ty;
    trail.head = (trail.head + 1) % MAX_SAMPLES;
    if (trail.count < MAX_SAMPLES) trail.count++;
  }

  const _ptScratch = { gx: 0, gy: 0, tx: 0, ty: 0 };

  /**
   * Draws a tapered anime slash smear ribbon from ordered sample array (oldest -> newest).
   */
  function renderSmearRibbon(ctx, ordered, count, weaponId, isShadow, heroBase, heroCore) {
    if (count < 2) return;
    let baseCol = '#ffe27a';
    let coreCol = '#ffffff';
    if (weaponId === 'scythe') {
      baseCol = '#ff4da6';
      coreCol = '#fff5fa';
    } else if (weaponId === 'star_staff') {
      baseCol = '#f5c442';
      coreCol = '#fff9d6';
    } else {
      baseCol = isShadow ? '#ffd86b' : '#f8d26b';
      coreCol = '#ffffff';
    }
    // Palet aksen hero (TRAIL_COLORS) menimpa warna default bila tersedia.
    if (heroBase) baseCol = heroBase;
    if (heroCore) coreCol = heroCore;

    ctx.save();
    // Main translucent tapered crescent ribbon (tail tapers cleanly to a point at i=0)
    ctx.beginPath();
    ctx.moveTo(ordered[0].tx, ordered[0].ty);
    for (let i = 1; i < count; i++) {
      ctx.lineTo(ordered[i].tx, ordered[i].ty);
    }
    for (let i = count - 1; i >= 0; i--) {
      const f = count > 1 ? i / (count - 1) : 1; // 0 at tail -> 1 at leading edge
      const taper = Math.pow(f, 0.72);
      const ix = ordered[i].tx + (ordered[i].gx - ordered[i].tx) * taper;
      const iy = ordered[i].ty + (ordered[i].gy - ordered[i].ty) * taper;
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fillStyle = alphaCol(baseCol, isShadow ? 0.50 : 0.40);
    ctx.fill();

    // Inner bright slash core (narrower leading half)
    ctx.beginPath();
    const startIdx = Math.floor(count * 0.25);
    ctx.moveTo(ordered[startIdx].tx, ordered[startIdx].ty);
    for (let i = startIdx + 1; i < count; i++) {
      ctx.lineTo(ordered[i].tx, ordered[i].ty);
    }
    for (let i = count - 1; i >= startIdx; i--) {
      const f = count - 1 > startIdx ? (i - startIdx) / (count - 1 - startIdx) : 1;
      const width = 0.42 * f;
      const ix = ordered[i].tx + (ordered[i].gx - ordered[i].tx) * width;
      const iy = ordered[i].ty + (ordered[i].gy - ordered[i].ty) * width;
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fillStyle = alphaCol(coreCol, isShadow ? 0.62 : 0.52);
    ctx.fill();

    // Crisp outer leading streak (no shadowBlur!)
    ctx.strokeStyle = alphaCol(coreCol, 0.94);
    ctx.lineWidth = weaponId === 'none' ? 2.4 : 3.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ordered[0].tx, ordered[0].ty);
    for (let i = 1; i < count; i++) {
      ctx.lineTo(ordered[i].tx, ordered[i].ty);
    }
    ctx.stroke();

    // Thin secondary colored accent arc along leading half
    ctx.strokeStyle = alphaCol(baseCol, 0.80);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const f = count > 1 ? i / (count - 1) : 1;
      const ax = ordered[i].tx + (ordered[i].gx - ordered[i].tx) * (0.48 * Math.pow(f, 0.72));
      const ay = ordered[i].ty + (ordered[i].gy - ordered[i].ty) * (0.48 * Math.pow(f, 0.72));
      if (i === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Reusable ordered view array (zero allocation per frame)
  const _ordered = [];
  for (let i = 0; i < MAX_SAMPLES; i++) {
    _ordered.push({ gx: 0, gy: 0, tx: 0, ty: 0 });
  }

  /**
   * Updates & draws smear trail.
   * When paused/scrubbing inside [smearOn, smearOff], samples 8 backward timestamps
   * covering the fast easeOutExpo swing so smear arcs stay clearly visible for inspection.
   */
  function drawSmearForActor(ctx, trail, actor, clip, tNorm, opts) {
    if (!ctx || !trail || !actor || !clip) return;
    const enabled = !(opts && opts.enabled === false);
    if (!enabled) {
      clearSmearTrail(trail);
      return;
    }

    const win = getSmearWindow(clip);
    if (!win) {
      clearSmearTrail(trail);
      return;
    }

    const inWindow = tNorm >= win.onT && tNorm <= win.offT;
    const weaponId = (opts && opts.weaponId) || 'none';
    const isShadow = opts && opts.theme === 'shadow';
    const paused = Boolean(opts && opts.paused);
    const heroBase = opts && opts.baseColor;
    const heroCore = opts && opts.coreColor;

    if (trail.activeClipId !== clip.id) {
      clearSmearTrail(trail);
      trail.activeClipId = clip.id;
    }

    if (!inWindow) {
      clearSmearTrail(trail);
      return;
    }

    if (paused && Anim && Skel && _scratchPose && _scratchSkel) {
      // Sample 8 backward timestamps cleanly into _ordered without mutating actor.skel
      const steps = MAX_SAMPLES;
      const span = Math.min(0.24, Math.max(0.03, tNorm - win.onT));
      let count = 0;
      for (let i = 0; i < steps; i++) {
        const frac = i / (steps - 1);
        const st = clamp(tNorm - span * (1 - frac), win.onT, win.offT);
        Anim.sampleClip(clip, st, _scratchPose);
        Skel.computeSkeletonV2(actor, _scratchPose, _scratchSkel);
        getTrailPoints(_scratchSkel, weaponId, _ptScratch);
        const dst = _ordered[count++];
        dst.gx = _ptScratch.gx;
        dst.gy = _ptScratch.gy;
        dst.tx = _ptScratch.tx;
        dst.ty = _ptScratch.ty;
      }
      renderSmearRibbon(ctx, _ordered, count, weaponId, isShadow, heroBase, heroCore);
      return;
    }

    // Live ring-buffer push during Play
    getTrailPoints(actor.skel, weaponId, _ptScratch);
    if (!trail.wasActive) {
      clearSmearTrail(trail);
      trail.wasActive = true;
    }
    pushSmearSample(trail, _ptScratch.gx, _ptScratch.gy, _ptScratch.tx, _ptScratch.ty);

    const n = trail.count;
    if (n < 2) return;
    const start = (trail.head - n + MAX_SAMPLES) % MAX_SAMPLES;
    for (let i = 0; i < n; i++) {
      const src = trail.samples[(start + i) % MAX_SAMPLES];
      const dst = _ordered[i];
      dst.gx = src.gx;
      dst.gy = src.gy;
      dst.tx = src.tx;
      dst.ty = src.ty;
    }
    renderSmearRibbon(ctx, _ordered, n, weaponId, isShadow, heroBase, heroCore);
  }

  AHO.RenderWeaponsV2 = {
    drawStarStaff,
    drawScythe,
    drawWeapon,
    getSmearWindow,
    createSmearTrail,
    clearSmearTrail,
    drawSmearForActor
  };
})(window);
