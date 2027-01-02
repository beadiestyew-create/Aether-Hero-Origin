/**
 * js/sorcery-render-v2.js — Aether Hero: Origin (Fase 1: Renderer Zona & Sihir Cel-Shade)
 * Merender state headless dari AHO.SorceryV2 memakai gaya Flat Cel-Shade Anime 2D AH1.
 *
 * Aturan keras: 0 ctx.shadowBlur, 0 ctx.filter, 0 createLinearGradient(), 0 ctx.clip().
 * Bergantung pada AHO.EffectsV2.Gfx dan AHO.SorceryV2.
 * Global namespace: window.AHO.SorceryRenderV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  function gfx() {
    return AHO.EffectsV2 && AHO.EffectsV2.Gfx;
  }

  function runeSidesOf(elem) {
    const map = AHO.SorceryV2 && AHO.SorceryV2.RUNE_SIDES;
    return (map && map[elem]) || 0;
  }

  function centerOf(f) {
    const Rig = AHO.RigAdapter;
    if (Rig && f) return Rig.getAnchor(f, 'center');
    const hov = (f && Number.isFinite(f.hoverY)) ? f.hoverY : 0;
    return { x: (f && f.x) || 0, y: ((f && f.y) || 900) - 60 - hov };
  }

  function drawRuneEllipse(ctx, G, x, y, r, color, sec, elem, rot, alpha) {
    const sides = runeSidesOf(elem);
    const isStar = elem === 'void' || elem === 'cosmic';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.22);
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = sec || color;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, -rot * 1.4, -rot * 1.4 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    if (sides >= 3) {
      ctx.strokeStyle = sec || color;
      ctx.lineWidth = 2.0;
      G.tracePoly(ctx, r * 0.9, sides, rot, isStar);
      ctx.stroke();
    } else {
      ctx.strokeStyle = sec || color;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  const FLAME_TONGUES = [
    { ox: -0.34, wm: 0.50, hm: 0.66, spd: 20, ph: 0.4, cr: -0.22 },
    { ox: 0.34,  wm: 0.48, hm: 0.62, spd: 23, ph: 2.1, cr: 0.22 },
    { ox: -0.20, wm: 0.58, hm: 0.86, spd: 26, ph: 1.2, cr: -0.14 },
    { ox: 0.20,  wm: 0.56, hm: 0.82, spd: 28, ph: 3.4, cr: 0.14 },
    { ox: 0.0,   wm: 0.72, hm: 1.02, spd: 24, ph: 0.0, cr: 0.06 }
  ];

  function drawRoaringFlamePillar(ctx, G, x, floorY, w, h, time, seed, fade, isLight) {
    if (fade <= 0.01) return;
    const basePuffs = [
      { x: x - w * 0.44, y: floorY - w * 0.14, r: w * 0.28 },
      { x: x + w * 0.44, y: floorY - w * 0.14, r: w * 0.26 },
      { x: x - w * 0.18, y: floorY - w * 0.22, r: w * 0.34 },
      { x: x + w * 0.18, y: floorY - w * 0.20, r: w * 0.32 }
    ];
    const olW = G.clamp(w * 0.048, 2.2, 4.6);
    const inkCol = '#1c0503';

    ctx.save();
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    const bFl = 0.86 + 0.14 * Math.sin(time * 30 + seed);
    G.drawGlow(ctx, x, floorY - h * 0.38, Math.max(w, h * 0.62) * 1.4, '#ff5a1f', 0.56 * fade * bFl);
    G.drawGlow(ctx, x, floorY - h * 0.20, w * 1.3, '#facc15', 0.40 * fade * bFl);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fade * 0.96;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = inkCol; ctx.lineWidth = olW * 2; ctx.fillStyle = inkCol;
    for (let i = 0; i < FLAME_TONGUES.length; i++) {
      const tg = FLAME_TONGUES[i];
      const fl = 0.88 + 0.13 * Math.sin(time * tg.spd + seed + tg.ph);
      const sw = Math.sin(time * (tg.spd * 0.68) + seed + tg.ph) * w * 0.18;
      G.traceFlame(ctx, x + tg.ox * w, floorY + 2, w * tg.wm, h * tg.hm * fl, sw, tg.cr * w);
      ctx.stroke(); ctx.fill();
    }
    ctx.beginPath();
    for (let i = 0; i < basePuffs.length; i++) {
      const bp = basePuffs[i];
      ctx.moveTo(bp.x + bp.r + olW, bp.y); ctx.arc(bp.x, bp.y, bp.r + olW, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = '#991b1b';
    for (let i = 0; i < FLAME_TONGUES.length; i++) {
      const tg = FLAME_TONGUES[i];
      const fl = 0.88 + 0.13 * Math.sin(time * tg.spd + seed + tg.ph);
      const sw = Math.sin(time * (tg.spd * 0.68) + seed + tg.ph) * w * 0.18;
      G.traceFlame(ctx, x + tg.ox * w, floorY + 2, w * tg.wm, h * tg.hm * fl, sw, tg.cr * w);
      ctx.fill();
    }
    ctx.fillStyle = '#f97316';
    for (let i = 0; i < FLAME_TONGUES.length; i++) {
      const tg = FLAME_TONGUES[i];
      const fl = 0.88 + 0.13 * Math.sin(time * tg.spd + seed + tg.ph);
      const sw = Math.sin(time * (tg.spd * 0.68) + seed + tg.ph) * w * 0.16;
      G.traceFlame(ctx, x + tg.ox * w * 0.86, floorY + 2, w * tg.wm * 0.80, h * tg.hm * 0.86 * fl, sw, tg.cr * w * 0.72);
      ctx.fill();
    }
    ctx.beginPath();
    for (let i = 0; i < basePuffs.length; i++) {
      const bp = basePuffs[i];
      ctx.moveTo(bp.x + bp.r * 0.78, bp.y); ctx.arc(bp.x, bp.y, bp.r * 0.78, 0, Math.PI * 2);
    }
    ctx.fill();

    const swM = Math.sin(time * 22 + seed + 1.5) * w * 0.13;
    ctx.fillStyle = '#facc15';
    G.traceFlame(ctx, x - w * 0.15, floorY + 2, w * 0.40, h * 0.66, swM * 0.8, -w * 0.08); ctx.fill();
    G.traceFlame(ctx, x + w * 0.15, floorY + 2, w * 0.38, h * 0.62, -swM * 0.7, w * 0.08); ctx.fill();
    G.traceFlame(ctx, x, floorY + 2, w * 0.48, h * 0.76, swM, w * 0.04); ctx.fill();
    ctx.fillStyle = '#fffbeb';
    G.traceFlame(ctx, x, floorY + 2, w * 0.25, h * 0.50, swM * 0.5, 0); ctx.fill();
    ctx.restore();
  }

  function drawUnderlay(ctx, state, isLight, floorY) {
    const G = gfx();
    if (!ctx || !G || !state || !state.zones || !state.zones.length) return;
    const time = state.time || 0;
    const fy = floorY != null ? floorY : 900;
    ctx.save();
    for (let i = 0; i < state.zones.length; i++) {
      const z = state.zones[i];
      if (z.phase === 'telegraph') {
        const u = 1 - G.clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);
        const pulse = 0.78 + 0.22 * Math.sin(time * 24);
        const rot = time * (z.kind === 'L1' ? 2.4 : 3.2) + (z.uid || 0);
        G.drawGlow(ctx, z.x, fy + 2, z.r * 1.25, z.color, (0.22 + u * 0.28) * (isLight ? 0.55 : 1));
        drawRuneEllipse(ctx, G, z.x, fy + 2, z.r, z.color, z.sec, z.elem, rot, (0.42 + u * 0.48) * pulse);
        const lockR = Math.max(4, z.r * (1 - u * 0.82));
        ctx.save();
        ctx.translate(z.x, fy + 2);
        ctx.scale(1, 0.22);
        ctx.globalAlpha = 0.55 + u * 0.4;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, lockR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        if (z.kind === 'L1' || z.kind === 'L2') {
          const bw = (z.kind === 'L1' ? z.r * 0.46 : z.r * 0.28) * (0.92 - u * 0.18);
          const bh = 540;
          ctx.save();
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          ctx.globalAlpha = (0.08 + u * 0.16) * pulse;
          ctx.fillStyle = z.color;
          ctx.beginPath();
          ctx.moveTo(z.x - bw, fy);
          ctx.quadraticCurveTo(z.x - bw * 0.45, fy - bh * 0.55, z.x - bw * 0.12, fy - bh);
          ctx.lineTo(z.x + bw * 0.12, fy - bh);
          ctx.quadraticCurveTo(z.x + bw * 0.45, fy - bh * 0.55, z.x + bw, fy);
          ctx.closePath(); ctx.fill();
          ctx.globalAlpha = (0.24 + u * 0.38) * pulse;
          ctx.strokeStyle = z.sec || '#ffffff';
          ctx.lineWidth = z.kind === 'L1' ? 2.2 : 1.4;
          ctx.setLineDash([14, 14]);
          ctx.beginPath(); ctx.moveTo(z.x, fy); ctx.lineTo(z.x, fy - bh); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      } else if (z.phase === 'residue') {
        const k = G.clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);
        ctx.save();
        ctx.translate(z.x, fy + 2);
        ctx.scale(1, 0.2);
        G.drawGlow(ctx, 0, 0, z.r * 1.2, (z.elem === 'fire' || z.elem === 'shadow') ? '#140804' : z.color, k * (isLight ? 0.45 : 0.6));
        G.drawGlow(ctx, 0, 0, z.r * 0.72, z.color, k * 0.36);
        ctx.restore();
        drawRuneEllipse(ctx, G, z.x, fy + 2, z.r * 0.86, z.color, z.sec, z.elem, z.uid || 0, k * 0.28);
      }
    }
    ctx.restore();
  }

  function drawOverlay(ctx, state, isLight, floorY, p1, p2) {
    const G = gfx();
    if (!ctx || !G || !state) return;
    const time = state.time || 0;
    const fy = floorY != null ? floorY : 900;
    const ink = '#0b0a14';

    ctx.save();
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const zones = state.zones || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (z.phase !== 'active') continue;
      const k = G.clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);

      if (z.kind === 'TK_DOME') {
        ctx.save(); ctx.translate(z.x, z.y);
        G.drawGlow(ctx, 0, 0, z.r * 1.45, z.color, 0.42 * k);
        ctx.globalAlpha = 0.78 * k; ctx.strokeStyle = z.sec; ctx.lineWidth = 3.2;
        G.tracePoly(ctx, z.r, 6, time * 2.5, false); ctx.stroke();
        ctx.globalAlpha = 0.56 * k; ctx.strokeStyle = z.color; ctx.lineWidth = 1.8;
        G.tracePoly(ctx, z.r * 0.82, 6, -time * 3.4, false); ctx.stroke();
        ctx.restore();
      } else if (z.kind === 'B2') {
        const fl = 0.88 + 0.12 * Math.sin(time * 34 + (z.uid || 0));
        const rng = z.range * (0.94 + 0.06 * Math.sin(time * 22 + (z.uid || 0)));
        const maxHW = Math.tan(z.halfAngle) * rng * 0.68;
        const el = z.elem;
        ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.angle);
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        G.drawGlow(ctx, rng * 0.25, 0, maxHW * 1.9, z.color, 0.42 * fl);
        G.drawGlow(ctx, rng * 0.62, 0, maxHW * 2.1, z.color, 0.30 * fl);
        G.drawGlow(ctx, 10, 0, 56 * fl, z.sec || '#ffffff', 0.78 * fl);

        if (el === 'fire') {
          const outerPuffs = [];
          const midPuffs = [];
          const corePuffs = [];
          for (let pi = 0; pi < 10; pi++) {
            const ph = (time * (2.5 + (pi % 3) * 0.28) + (z.uid || 0) * 0.3 + pi / 10) % 1;
            const px = 14 + ph * (rng * 0.88);
            const py = Math.sin(pi * 2.37 + time * 4.5) * maxHW * (0.28 + ph * 0.56);
            const env = Math.sin(Math.pow(ph, 0.55) * Math.PI);
            const rad = (11 + maxHW * 0.52 * Math.pow(ph, 0.52)) * (0.42 + env * 0.72);
            outerPuffs.push({ x: px, y: py, r: rad });
            if (ph < 0.84) midPuffs.push({ x: px - rad * 0.14, y: py * 0.74, r: rad * 0.72 });
            if (ph < 0.56) corePuffs.push({ x: px - rad * 0.22, y: py * 0.44, r: rad * 0.46 });
          }
          G.drawBillowPuffs(ctx, outerPuffs, '#1c0503', 3.0, '#b91c1c', '#7f1d1d', null, 0.96);
          G.drawBillowPuffs(ctx, midPuffs, null, 0, '#f97316', '#ea580c', '#facc15', 0.98);
          G.drawBillowPuffs(ctx, corePuffs, null, 0, '#fef08a', null, '#fffbeb', 1.0);
        } else if (el === 'lightning') {
          const tick = Math.floor(time * 22);
          for (let b = 0; b < 4; b++) {
            const bSeed = (z.uid || 1) * 13 + tick * 7.3 + b * 29.1;
            const endY = (G.hash01(bSeed) * 2 - 1) * maxHW * (b === 0 ? 0.25 : 0.92);
            const endX = rng * (b === 0 ? 0.98 : (0.76 + G.hash01(bSeed + 3) * 0.24));
            const pts = G.buildSeededBolt(10, 0, endX, endY, b === 0 ? 28 : 22, 9, bSeed);
            const lw = b === 0 ? 6.0 : 3.2;
            ctx.beginPath();
            for (let idx = 0; idx < pts.length; idx++) (idx === 0 ? ctx.moveTo(pts[idx].x, pts[idx].y) : ctx.lineTo(pts[idx].x, pts[idx].y));
            ctx.globalAlpha = 0.38; ctx.strokeStyle = isLight ? ink : z.color; ctx.lineWidth = lw * 3.6; ctx.stroke();
            ctx.globalAlpha = 0.95; ctx.strokeStyle = z.color; ctx.lineWidth = lw * 1.7; ctx.stroke();
            ctx.globalAlpha = 1.0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, lw * 0.7); ctx.stroke();
          }
        } else if (el === 'water') {
          const phase = time * 14 + (z.uid || 0);
          ctx.globalCompositeOperation = 'source-over';
          G.traceWavyStream(ctx, rng * 0.94, 12, maxHW * 0.84, 14, 9.5, phase, 12, 10);
          ctx.strokeStyle = ink; ctx.lineWidth = 5.2; ctx.stroke(); ctx.fillStyle = '#0369a1'; ctx.fill();
          G.traceWavyStream(ctx, rng * 0.90, 9, maxHW * 0.62, 12, 9.5, phase + 0.4, 12, 6);
          ctx.fillStyle = '#0ea5e9'; ctx.fill();
          G.traceWavyStream(ctx, rng * 0.80, 5.5, maxHW * 0.34, 9, 10.5, phase + 0.9, 10, 2);
          ctx.fillStyle = '#bae6fd'; ctx.fill();
        } else if (el === 'ice') {
          const mist = [];
          for (let mi = 0; mi < 9; mi++) {
            const ph = (time * 2.4 + (z.uid || 0) * 0.2 + mi / 9) % 1;
            mist.push({ x: 16 + ph * rng * 0.92, y: Math.sin(mi * 2.5 + time * 3.6) * maxHW * (0.25 + ph * 0.58), r: (10 + maxHW * 0.46 * ph) * (0.5 + Math.sin(ph * Math.PI) * 0.6) });
          }
          G.drawBillowPuffs(ctx, mist, '#164e63', 2.2, '#bae6fd', '#7dd3fc', '#ffffff', 0.84);
        } else if (el === 'shadow' || el === 'void') {
          const isVoid = el === 'void';
          const phase = time * (isVoid ? -14 : 12) + (z.uid || 0);
          ctx.globalCompositeOperation = 'source-over';
          G.traceWavyStream(ctx, rng * 0.92, 11, maxHW * 0.78, 16, 8.5, phase, 12, 0);
          ctx.strokeStyle = z.color; ctx.lineWidth = 4.6; ctx.stroke(); ctx.fillStyle = '#090214'; ctx.fill();
          G.traceWavyStream(ctx, rng * 0.82, 6, maxHW * 0.42, 14, 10.5, phase + 1.4, 10, 0);
          ctx.fillStyle = isVoid ? '#2e1065' : '#1e052b'; ctx.fill();
        } else {
          const phase = time * 16 + (z.uid || 0);
          ctx.globalCompositeOperation = 'source-over';
          G.traceWavyStream(ctx, rng * 0.94, 12, maxHW * 0.72, 10, 9.0, phase, 12, 0);
          ctx.strokeStyle = ink; ctx.lineWidth = 4.8; ctx.stroke(); ctx.fillStyle = z.color; ctx.fill();
          G.traceWavyStream(ctx, rng * 0.88, 8.5, maxHW * 0.48, 8, 9.8, phase + 0.5, 10, 0);
          ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
          G.traceWavyStream(ctx, rng * 0.76, 5, maxHW * 0.24, 6, 11.0, phase + 1.1, 10, 0);
          ctx.fillStyle = '#ffffff'; ctx.fill();
        }

        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        ctx.fillStyle = z.color; G.traceStar4(ctx, 4, 0, 22 * fl, 30 * fl, 6 * fl); ctx.fill();
        ctx.fillStyle = '#ffffff'; G.traceStar4(ctx, 4, 0, 12 * fl, 18 * fl, 3.5 * fl); ctx.fill();
        ctx.restore();
        G.drawFloorLight(ctx, z.x + Math.cos(z.angle) * rng * 0.42, fy, rng * 0.66, z.color, 0.56 * fl, isLight);
      } else if (z.kind === 'G1') {
        const grow = 1 - Math.pow(k, 2.2);
        const fade = G.clamp(k * 1.5, 0, 1);
        const w = z.r * 1.65 * (0.45 + 0.55 * fade);
        const h = z.h * (0.55 + 0.45 * grow);
        if (z.elem === 'fire') {
          drawRoaringFlamePillar(ctx, G, z.x, fy, w, h, time, z.uid || 1, fade, isLight);
        } else if (z.elem === 'ice') {
          ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.96 * fade;
          const drawShard = (ox, sw, sh, tilt) => {
            ctx.beginPath();
            ctx.moveTo(ox - sw, fy); ctx.lineTo(ox - sw * 0.42 + tilt * 0.35, fy - sh * 0.58);
            ctx.lineTo(ox + tilt, fy - sh); ctx.lineTo(ox + sw * 0.48 + tilt * 0.35, fy - sh * 0.50);
            ctx.lineTo(ox + sw, fy); ctx.closePath();
            ctx.strokeStyle = ink; ctx.lineWidth = 3.2; ctx.stroke();
            ctx.fillStyle = z.color; ctx.fill();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath(); ctx.moveTo(ox - sw, fy); ctx.lineTo(ox - sw * 0.42 + tilt * 0.35, fy - sh * 0.58); ctx.lineTo(ox + tilt, fy - sh); ctx.lineTo(ox + tilt * 0.15, fy); ctx.closePath(); ctx.fill();
          };
          drawShard(z.x - w * 0.34, w * 0.28, h * 0.68, -16);
          drawShard(z.x + w * 0.34, w * 0.26, h * 0.62, 18);
          drawShard(z.x, w * 0.44, h, 2);
          ctx.restore();
        } else if (z.elem === 'lightning') {
          const tick = Math.floor(time * 24);
          const thickMul = k > 0.65 ? 1.4 : (0.45 + k * 0.9);
          ctx.save(); ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          for (let bi = 0; bi < 4; bi++) {
            const bSeed = (z.uid || 1) * 17 + tick * 9.3 + bi * 23.7;
            const ox = (bi - 1.5) * w * 0.18;
            const pts = G.buildSeededBolt(z.x + ox, fy, z.x + ox * 0.6, fy - h, bi === 1 ? 26 : 18, 10, bSeed);
            const lw = (bi === 1 ? w * 0.18 : w * 0.08) * thickMul;
            ctx.beginPath();
            for (let idx = 0; idx < pts.length; idx++) (idx === 0 ? ctx.moveTo(pts[idx].x, pts[idx].y) : ctx.lineTo(pts[idx].x, pts[idx].y));
            ctx.strokeStyle = z.color; ctx.globalAlpha = 0.35 * fade; ctx.lineWidth = lw * 3.4; ctx.stroke();
            ctx.strokeStyle = z.color; ctx.globalAlpha = 0.92 * fade; ctx.lineWidth = lw * 1.5; ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = fade; ctx.lineWidth = Math.max(1.2, lw * 0.65); ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(z.x, fy + 2);
          ctx.rotate(-Math.PI * 0.5);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 0.96 * fade;
          const ph = time * (z.elem === 'void' ? -14 : 15) + (z.uid || 0);
          G.traceWavyStream(ctx, h, w * 0.52, w * 0.18, 7, 8.5, ph, 10, 0);
          ctx.strokeStyle = (z.elem === 'void' || z.elem === 'shadow') ? z.color : ink;
          ctx.lineWidth = 4.6; ctx.stroke();
          ctx.fillStyle = (z.elem === 'void' || z.elem === 'shadow') ? '#0b021a' : z.color; ctx.fill();
          G.traceWavyStream(ctx, h * 0.92, w * 0.34, w * 0.10, 5.5, 9.2, ph + 0.5, 10, 0);
          ctx.fillStyle = (z.elem === 'void' || z.elem === 'shadow') ? '#2e1065' : (z.sec || '#ffffff'); ctx.fill();
          G.traceWavyStream(ctx, h * 0.84, w * 0.16, w * 0.05, 4, 10.0, ph + 1.0, 8, 0);
          ctx.fillStyle = (z.elem === 'void' || z.elem === 'shadow') ? z.sec : '#ffffff'; ctx.fill();
          ctx.restore();
        }
        G.drawFloorLight(ctx, z.x, fy, z.r * 2.6, z.color, 0.78 * fade, isLight);
      } else if (z.kind === 'G2') {
        ctx.save(); ctx.translate(z.x, fy); ctx.scale(z.dir, 1);
        if (z.elem === 'fire') {
          drawRoaringFlamePillar(ctx, G, 0, 2, z.r * 1.45, z.h * 1.12, time, z.uid || 1, 0.96, isLight);
        } else if (z.elem === 'lightning') {
          const tick = Math.floor(time * 24);
          const pts = G.buildSeededBolt(-z.r * 1.1, -6, z.r * 1.05, -z.h * 0.55, 20, 7, (z.uid || 1) * 11 + tick * 7.1);
          ctx.beginPath();
          for (let idx = 0; idx < pts.length; idx++) (idx === 0 ? ctx.moveTo(pts[idx].x, pts[idx].y) : ctx.lineTo(pts[idx].x, pts[idx].y));
          ctx.strokeStyle = z.color; ctx.lineWidth = 10; ctx.globalAlpha = 0.6; ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.globalAlpha = 1; ctx.stroke();
        } else {
          ctx.globalCompositeOperation = 'source-over';
          const traceWave = (sc) => {
            ctx.beginPath();
            ctx.moveTo(-z.r * 1.25 * sc, 0);
            ctx.bezierCurveTo(-z.r * 0.65 * sc, -z.h * 1.15 * sc, z.r * 0.28 * sc, -z.h * 1.28 * sc, z.r * 0.96 * sc, -z.h * 0.56 * sc);
            ctx.quadraticCurveTo(z.r * 0.42 * sc, -z.h * 0.24 * sc, z.r * 0.98 * sc, 0);
            ctx.closePath();
          };
          traceWave(1.04);
          ctx.strokeStyle = ink; ctx.lineWidth = 4.2; ctx.stroke(); ctx.fillStyle = z.color; ctx.fill();
          traceWave(0.76);
          ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
        }
        ctx.restore();
        G.drawFloorLight(ctx, z.x, fy, z.r * 2.2, z.color, 0.62, isLight);
      } else if ((z.kind === 'L1' || z.kind === 'L2') && z.isSkyBeam) {
        const pulse = 1 + Math.sin(time * 36) * 0.08;
        const bw = z.r * 1.2 * (0.42 + 0.58 * k) * pulse;
        ctx.save();
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        ctx.globalAlpha = 0.30 * k; ctx.fillStyle = z.color;
        ctx.fillRect(z.x - bw * 1.48, fy - 840, bw * 2.96, 842);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.95 * k; ctx.fillStyle = z.color;
        ctx.fillRect(z.x - bw * 0.78, fy - 840, bw * 1.56, 842);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(z.x - bw * 0.36, fy - 840, bw * 0.72, 842);
        ctx.restore();
        G.drawFloorLight(ctx, z.x, fy, z.r * 3.2, z.color, 0.92 * k, isLight);
      } else if ((z.kind === 'L1' || z.kind === 'L2') && !z.isBolt && !z.impactDone) {
        const r = z.objR;
        ctx.save();
        ctx.save(); ctx.translate(z.x, z.objY); ctx.rotate(-Math.PI * 0.5);
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        ctx.globalAlpha = 0.68; G.traceWavyStream(ctx, r * 4.6, r * 0.94, r * 0.14, r * 0.24, 9, time * 18 + (z.uid || 0), 10, 0);
        ctx.fillStyle = z.color; ctx.fill();
        ctx.globalAlpha = 0.88; G.traceWavyStream(ctx, r * 3.0, r * 0.50, r * 0.08, r * 0.16, 10, time * 22 + (z.uid || 0), 8, 0);
        ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
        ctx.restore();
        G.drawGlow(ctx, z.x, z.objY, r * 2.4, z.color, 0.76);
        ctx.globalAlpha = 1;

        if (z.elem === 'light' && z.kind === 'L2') {
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = ink; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(z.x, z.objY + r * 2.0); ctx.lineTo(z.x - r * 0.34, z.objY - r * 0.9); ctx.lineTo(z.x + r * 0.34, z.objY - r * 0.9); ctx.closePath(); ctx.stroke(); ctx.fill();
          ctx.fillStyle = '#f5c542'; ctx.fillRect(z.x - r * 0.80, z.objY - r * 1.05, r * 1.60, r * 0.28);
        } else if (z.elem === 'ice' || z.elem === 'shadow') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.beginPath();
          ctx.moveTo(z.x, z.objY + r * 1.5); ctx.lineTo(z.x - r * 0.74, z.objY - r * 0.45);
          ctx.lineTo(z.x, z.objY - r * 1.25); ctx.lineTo(z.x + r * 0.74, z.objY - r * 0.45); ctx.closePath();
          ctx.strokeStyle = z.elem === 'shadow' ? z.color : ink; ctx.lineWidth = 2.6; ctx.stroke();
          ctx.fillStyle = z.elem === 'shadow' ? '#0d0318' : z.color; ctx.fill();
        } else if (z.elem === 'void') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#070210'; ctx.strokeStyle = z.color; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(z.x, z.objY, r * 0.88, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = z.sec; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(z.x, z.objY, r * 1.52, r * 0.36, -0.22, 0, Math.PI * 2); ctx.stroke();
        } else if (z.elem === 'cosmic' && z.kind === 'L1') {
          // Planet bercincin (tanpa ctx.clip — bayangan sabit memakai 2 busur arc)
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = z.sec; ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.ellipse(z.x, z.objY, r * 1.75, r * 0.38, -0.3, Math.PI, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = ink; ctx.lineWidth = 3.2; ctx.fillStyle = z.color;
          ctx.beginPath(); ctx.arc(z.x, z.objY, r * 0.92, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
          ctx.fillStyle = 'rgba(11,10,20,0.34)';
          ctx.beginPath();
          ctx.arc(z.x, z.objY, r * 0.90, -0.45, Math.PI * 0.95);
          ctx.arc(z.x - r * 0.34, z.objY - r * 0.22, r * 0.86, Math.PI * 0.85, -0.35, true);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = z.sec; ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.ellipse(z.x, z.objY, r * 1.75, r * 0.38, -0.3, 0, Math.PI); ctx.stroke();
        } else if (z.elem === 'fire') {
          const mPuffs = [];
          for (let mi = 0; mi < 6; mi++) {
            const a = (mi / 6) * Math.PI * 2 + time * 5;
            mPuffs.push({ x: z.x + Math.cos(a) * r * 0.56, y: z.objY + Math.sin(a) * r * 0.48 - r * 0.14, r: r * (0.58 + (mi % 2) * 0.16) });
          }
          G.drawBillowPuffs(ctx, mPuffs, '#1c0503', 3.0, '#f97316', '#b91c1c', '#facc15', 0.98);
          ctx.save(); ctx.globalCompositeOperation = 'source-over';
          ctx.translate(z.x, z.objY + r * 0.10);
          ctx.fillStyle = '#3b1508'; ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
          G.tracePoly(ctx, r * 0.72, 7, -time * 2, false); ctx.stroke(); ctx.fill();
          ctx.fillStyle = '#ffd166'; G.traceStar4(ctx, 0, r * 0.08, r * 0.42, r * 0.42, r * 0.14); ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = z.color; ctx.beginPath(); ctx.arc(z.x, z.objY, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = z.sec || '#ffffff'; ctx.beginPath(); ctx.arc(z.x, z.objY + r * 0.08, r * 0.68, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; G.traceStar4(ctx, z.x, z.objY + r * 0.12, r * 0.52, r * 0.52, r * 0.16); ctx.fill();
        }
        ctx.restore();
      }
    }

    // Channels: TK orbiting debris, slab, TK lift rings
    const channels = state.channels || [];
    for (let i = 0; i < channels.length; i++) {
      const ch = channels[i];
      const ow = ch.owner;
      if (!ow) continue;
      if (ch.kind === 'TK_DEBRIS') {
        ctx.save(); ctx.globalCompositeOperation = 'source-over';
        for (let k = 0; k < ch.rocks.length; k++) {
          const rk = ch.rocks[k];
          if (rk.fired) continue;
          const rx = ow.x + rk.ox + Math.sin(time * 12 + rk.r) * 3;
          const ry = ow.y + rk.oy + Math.cos(time * 10 + rk.r) * 4;
          G.drawGlow(ctx, rx, ry, rk.r * 2.2, ch.color, 0.58);
          ctx.save(); ctx.translate(rx, ry);
          G.tracePoly(ctx, rk.r, 6, time * 3 + rk.r, false);
          ctx.strokeStyle = ink; ctx.lineWidth = 3.2; ctx.stroke();
          ctx.fillStyle = '#334155'; ctx.fill();
          ctx.strokeStyle = ch.sec; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (ch.kind === 'TK_SLAB') {
        ctx.save(); ctx.globalCompositeOperation = 'source-over';
        G.drawGlow(ctx, ch.x, ch.y, 68, ch.color, 0.68);
        ctx.translate(ch.x, ch.y); ctx.rotate(Math.sin(time * 18) * 0.08);
        G.tracePoly(ctx, 34, 7, 0.4, false);
        ctx.strokeStyle = ink; ctx.lineWidth = 4.2; ctx.stroke();
        ctx.fillStyle = '#1e293b'; ctx.fill();
        ctx.strokeStyle = ch.sec; ctx.lineWidth = 2.0; ctx.stroke();
        ctx.restore();
      } else if (ch.kind === 'TK_LIFT' && ch.victim) {
        const oc = centerOf(ow);
        const vc = centerOf(ch.victim);
        ctx.save();
        ctx.strokeStyle = G.rgba(ch.color, 0.62); ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.moveTo(oc.x, oc.y); ctx.lineTo(vc.x, vc.y); ctx.stroke();
        ctx.setLineDash([]);
        G.drawGlow(ctx, vc.x, vc.y, 74, ch.color, 0.68);
        for (let r = 0; r < 2; r++) {
          const ry = vc.y + (r === 0 ? -12 : 14);
          const tilt = time * (r === 0 ? 4 : -4);
          ctx.strokeStyle = ch.sec; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.ellipse(vc.x, ry, 38, 12, tilt, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Transient tethers
    const tethers = state.tethers || [];
    for (let i = 0; i < tethers.length; i++) {
      const th = tethers[i];
      const k = G.clamp(th.timer / Math.max(0.01, th.maxTimer), 0, 1);
      ctx.save(); ctx.globalAlpha = k;
      ctx.strokeStyle = th.color; ctx.lineWidth = th.lw;
      ctx.beginPath(); ctx.moveTo(th.x1, th.y1); ctx.lineTo(th.x2, th.y2); ctx.stroke();
      ctx.strokeStyle = th.sec; ctx.lineWidth = Math.max(1.2, th.lw * 0.55); ctx.stroke();
      ctx.restore();
    }

    // Floating cast sigil on active Lv III+ casters
    const fighters = [p1, p2];
    for (let i = 0; i < 2; i++) {
      const f = fighters[i];
      if (!f || f.dead || f.state !== 'cast' || (f.sorcery || 1) < 3) continue;
      const fc = centerOf(f);
      const el = G.getElemInfo(f.castElem || 'energy');
      const sigR = 52 * (f.scale || 1);
      const sides = runeSidesOf(el.id) || 6;
      ctx.save(); ctx.translate(fc.x, fc.y);
      ctx.globalAlpha = 0.44;
      ctx.strokeStyle = el.mid || el.color; ctx.lineWidth = 2.0;
      G.tracePoly(ctx, sigR, sides, time * 2.8, el.id === 'void' || el.id === 'cosmic'); ctx.stroke();
      ctx.strokeStyle = el.sec || '#ffffff'; ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(0, 0, sigR * 1.12, -time * 2, -time * 2 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.restore();
  }

  AHO.SorceryRenderV2 = {
    drawUnderlay,
    drawOverlay
  };
})(window);
