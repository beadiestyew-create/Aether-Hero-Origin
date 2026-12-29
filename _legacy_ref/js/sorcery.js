/* ==========================================================================
   AETHER HERO V11.3.1 — JS/SORCERY.JS
   Mesin Sihir Modular (Tahap 3):
   - 7 Pola (B1-B3, G1-G2, L1-L2) + Dual Source Lv V
   - 10 Elemen Sihir (fire, water, ice, lightning, light, shadow, energy,
     wave, void, cosmic) + Tech (alat, semua pola terbuka di segala level)
     [telekinesis & webbing menyusul di Tahap 4]
   - VFX Astral Galaxy berlapis (gradient halus, rune geometris berputar,
     sky beams/pedang cahaya/planet bercincin/lubang hitam, zero shadowBlur)
   - Predictive lead, mid-air impact, & validasi pola ulang agar jurus akurat
   - Signature & Ultimate fisik/alat khusus untuk seluruh 13 hero Level I (+ OC)
   ========================================================================== */

(function () {
  'use strict';
  const AH = (window.AH = window.AH || {});

  const SUPPORTED_ELEMENTS = new Set([
    'fire', 'water', 'ice', 'lightning',
    'light', 'shadow', 'energy', 'wave', 'void', 'cosmic',
    'tech', 'telekinesis', 'webbing'
  ]);

  const UNLOCKS = {
    1: [],
    2: ['B1'],
    3: ['B1', 'B2', 'B3', 'G1'],
    4: ['B1', 'B2', 'B3', 'G1', 'G2', 'L1'],
    5: ['B1', 'B2', 'B3', 'G1', 'G2', 'L1', 'L2']
  };

  // Durasi tanda (telegraph) per level sihir — responsif tapi tetap bisa dibaca
  const TELEGRAPH_DUR = { 1: 0.72, 2: 0.72, 3: 0.62, 4: 0.48, 5: 0.36 };

  // Jumlah objek untuk pola jamak (B3, G1, L2)
  const COUNT_RANGE = {
    2: [1, 1],
    3: [2, 3],
    4: [4, 5],
    5: [6, 7]
  };

  const SPELL_NAMES = {
    fire: {
      B1: 'BOLA API', B2: 'SEMBURAN API', B3: 'BOLA-BOLA API',
      G1: 'PILAR API', G2: 'GELOMBANG KEJUT', L1: 'METEOR BESAR', L2: 'HUJAN METEOR'
    },
    water: {
      B1: 'BOLA AIR', B2: 'SEMBURAN AIR', B3: 'PELURU AIR',
      G1: 'GEISER', G2: 'OMBAK RAMBAT', L1: 'BAH RAKSASA', L2: 'HUJAN DERAS'
    },
    ice: {
      B1: 'BONGKAH ES', B2: 'NAPAS BEKU', B3: 'SERPIHAN ES',
      G1: 'DURI ES', G2: 'LANTAI BEKU', L1: 'GUNUNG ES', L2: 'HUJAN ES'
    },
    lightning: {
      B1: 'BOLA LISTRIK', B2: 'CAMBUK PETIR', B3: 'PERCIKAN PETIR',
      G1: 'TIANG LISTRIK', G2: 'ARUS MENJALAR', L1: 'SAMBARAN RAKSASA', L2: 'BADAI PETIR'
    },
    light: {
      B1: 'TOMBAK CAHAYA', B2: 'LASER FAJAR', B3: 'KUNANG CAHAYA',
      G1: 'PILAR CAHAYA', G2: 'GELOMBANG FAJAR', L1: 'SINAR SURGA', L2: 'HUJAN PEDANG'
    },
    shadow: {
      B1: 'BOLA GELAP', B2: 'CAKAR BAYANGAN', B3: 'KELELAWAR',
      G1: 'TANGAN BAYANGAN', G2: 'GENANGAN GELAP', L1: 'RAHANG BAYANGAN', L2: 'HUJAN TARING'
    },
    energy: {
      B1: 'BOLA PLASMA', B2: 'SINAR ENERGI', B3: 'PELURU PLASMA',
      G1: 'LETUSAN ENERGI', G2: 'GARIS LEDAK', L1: 'NOVA ENERGI', L2: 'HUJAN PLASMA'
    },
    wave: {
      B1: 'BOLA KEJUT', B2: 'RAUNGAN', B3: 'CINCIN KEJUT',
      G1: 'LEDAKAN LANTAI', G2: 'GEMPA', L1: 'PALU UDARA', L2: 'DENTUM LANGIT'
    },
    void: {
      B1: 'BOLA HAMPA', B2: 'SINAR VOID', B3: 'ORB HAMPA',
      G1: 'LUBANG HISAP', G2: 'RETAKAN VOID', L1: 'LUBANG HITAM', L2: 'ROBEKAN RUANG'
    },
    cosmic: {
      B1: 'BINTANG', B2: 'NEBULA', B3: 'GUGUS BINTANG',
      G1: 'RETAKAN BINTANG', G2: 'CINCIN KOSMIK', L1: 'PLANET', L2: 'HUJAN KOMET'
    },
    tech: {
      B1: 'PLASMA', B2: 'REPULSOR', B3: 'MISIL MINI',
      G1: 'RANJAU', G2: 'EMP', L1: 'LASER ORBIT', L2: 'HUJAN RUDAL'
    }
  };

  // Sisi poligon rune per elemen agar tiap elemen terasa unik & menyatu dengan Astral Galaxy
  const RUNE_SIDES = {
    fire: 3, water: 0, ice: 6, lightning: 4, light: 8,
    shadow: 3, energy: 6, wave: 0, void: 5, cosmic: 5, tech: 4, telekinesis: 6, webbing: 8
  };

  const PATTERN_POSES = {
    B1: 'cast_hand',
    B2: 'cast_hands',
    B3: 'sorc_b3',
    G1: 'sorc_g1',
    G2: 'sorc_g2',
    L1: 'sorc_l1',
    L2: 'sorc_l2',
    TK_GRIP: 'sorc_tk_grip',
    TK_FLICK: 'sorc_tk_flick',
    W_SWING: 'sorc_web_swing',
    W_BIND: 'cast_hand',
    W_PULL: 'sorc_tk_flick',
    W_COCOON: 'sorc_tk_grip',
    W_TRAP: 'sorc_g2',
    W_SHOT: 'sorc_b3'
  };
  const CC_IMMUNE_DUR = 3.0;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function supports(elemId) { return SUPPORTED_ELEMENTS.has(elemId); }
  function getPatternPose(pat) { return PATTERN_POSES[pat] || 'cast_hand'; }
  function sourceGroup(pat) { return pat ? pat[0] : 'B'; }

  function getSpellName(elemId, pat) {
    const tbl = SPELL_NAMES[elemId];
    return (tbl && tbl[pat]) || `${String(elemId || 'ENERGI').toUpperCase()} ${pat || ''}`.trim();
  }

  function getElemInfo(elemId) {
    if (AH.Roster && AH.Roster.getElement) return AH.Roster.getElement(elemId);
    return { id: elemId, name: elemId, color: '#7c5cff', sec: '#ffffff', status: 'none' };
  }

  function colorForCaster(f, elemId) {
    const el = getElemInfo(elemId);
    let color = el.color;
    let sec = el.sec || '#ffffff';
    if (elemId === 'tech' && f && f.id === 'ultron') {
      color = '#ef4444';
      sec = '#fecaca';
    } else if (elemId === 'tech' && f && f.id === 'iron_man') {
      color = '#38bdf8';
      sec = '#fef08a';
    } else if (elemId === 'light' && f && f.id === 'superman') {
      color = '#ef4444';
      sec = '#fef08a';
    }
    return { color, sec, el };
  }

  function centerOf(f) {
    if (!f) return { x: 0, y: 0 };
    if (f.skel && f.skel.chest && f.skel.hip) {
      return {
        x: (f.skel.chest.x + f.skel.hip.x) * 0.5,
        y: (f.skel.chest.y + f.skel.hip.y) * 0.5
      };
    }
    return { x: f.x || 0, y: (f.y || 0) - 42 * (f.scale || 1) };
  }

  function radiusOf(f) {
    const s = (f && f.scale) || 1;
    const th = (f && f.thick) || 1;
    return 30 * s * (0.85 + th * 0.15);
  }

  function getOriginFor(f, tier) {
    if (AH.Poses && f.skel) {
      const raw = (tier === 'ult' && f.ultBeamOrigin) ? f.ultBeamOrigin : f.beamOrigin;
      const orig = raw && raw !== 'auto' ? raw : 'hand';
      if (orig === 'chest' || orig === 'eyes' || orig === 'forehead' || orig === 'hands' || orig === 'weapon') {
        return AH.Poses.getBeamOrigin(f.skel, orig, f.weaponThrown);
      }
      return AH.Poses.getBeamOrigin(f.skel, 'hand', f.weaponThrown);
    }
    return centerOf(f);
  }

  function leadAngle(f, opp, org, projSpeed, fallbackAngle) {
    if (!opp || opp.dead) return fallbackAngle;
    if (AH.AI && AH.AI.computePredictiveAim) {
      return AH.AI.computePredictiveAim(f, opp, projSpeed, org);
    }
    const oc = centerOf(opp);
    const dist = Math.hypot(oc.x - org.x, oc.y - org.y);
    const t = clamp(dist / Math.max(240, projSpeed), 0.02, 0.55);
    return Math.atan2((oc.y + (opp.vy || 0) * t * 0.6) - org.y, (oc.x + (opp.vx || 0) * t * 0.65) - org.x);
  }

  function leadX(opp, delaySec, worldW, pad) {
    if (!opp) return worldW * 0.5;
    const t = clamp(delaySec * 0.52, 0.1, 0.42);
    return clamp(opp.x + (opp.vx || 0) * t, pad, worldW - pad);
  }

  function drawGlow(ctx, x, y, r, color, alpha) {
    if (r <= 1 || alpha <= 0.005) return;
    if (AH.Render && AH.Render.drawGlow) {
      AH.Render.drawGlow(ctx, x, y, r, color, alpha);
    }
  }

  function drawFloorLight(ctx, x, floorY, r, color, alpha, isLight) {
    if (r <= 2 || alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, floorY + 2);
    ctx.scale(1, 0.23);
    drawGlow(ctx, 0, 0, r, color, alpha * (isLight ? 0.36 : 0.80));
    ctx.restore();
  }

  function traceDiamond(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
  }

  function traceStar4(ctx, cx, cy, rX, rY, rIn) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - rY);
    ctx.lineTo(cx + rIn, cy - rIn);
    ctx.lineTo(cx + rX, cy);
    ctx.lineTo(cx + rIn, cy + rIn);
    ctx.lineTo(cx, cy + rY);
    ctx.lineTo(cx - rIn, cy + rIn);
    ctx.lineTo(cx - rX, cy);
    ctx.lineTo(cx - rIn, cy - rIn);
    ctx.closePath();
  }

  // Hash deterministik ringan untuk variasi organik tanpa alokasi setiap frame
  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Lidah api anime 2D organik (S-curve melengkung, pangkal membulat, ujung lentik — bukan segitiga!)
  function traceFlame(ctx, cx, cy, w, h, sway, curl) {
    const sw = sway || 0;
    const cr = curl || 0;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.50, cy + h * 0.06);
    ctx.bezierCurveTo(
      cx - w * 1.18, cy - h * 0.14,
      cx - w * 0.92 + sw * 0.35, cy - h * 0.56,
      cx - w * 0.34 + sw * 0.72 + cr * 0.25, cy - h * 0.80
    );
    ctx.quadraticCurveTo(
      cx - w * 0.06 + sw * 0.96 + cr * 0.65, cy - h * 0.98,
      cx + sw + cr, cy - h
    );
    ctx.quadraticCurveTo(
      cx + w * 0.30 + sw * 0.82 + cr * 0.45, cy - h * 0.80,
      cx + w * 0.62 + sw * 0.44, cy - h * 0.54
    );
    ctx.bezierCurveTo(
      cx + w * 1.12, cy - h * 0.26,
      cx + w * 0.98, cy + h * 0.04,
      cx + w * 0.44, cy + h * 0.08
    );
    ctx.quadraticCurveTo(cx, cy + h * 0.18, cx - w * 0.50, cy + h * 0.06);
    ctx.closePath();
  }

  // Gumpalan awan/api/asap anime 2D dengan 2-pass unified dark outline (semua lobe menyatu tanpa garis dalam kotor!)
  function drawBillowPuffs(ctx, puffs, outlineCol, outlineW, fillCol, shadeCol, hiCol, alpha) {
    if (!puffs.length || alpha <= 0.01) return;
    const prevOp = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'source-over';
    // Pass 1: Unified dark outline
    if (outlineCol && outlineW > 0.2) {
      ctx.globalAlpha = alpha * 0.94;
      ctx.fillStyle = outlineCol;
      ctx.beginPath();
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        const rr = p.r + outlineW;
        ctx.moveTo(p.x + rr, p.y);
        ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    // Pass 2: Base fill (solid crisp cel-shade)
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      ctx.moveTo(p.x + p.r, p.y);
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    }
    ctx.fill();
    // Pass 3: Optional flat crescent cel-shade shadow (bawah-belakang)
    if (shadeCol) {
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = shadeCol;
      ctx.beginPath();
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        const sr = p.r * 0.78;
        const sx = p.x - p.r * 0.14;
        const sy = p.y + p.r * 0.22;
        ctx.moveTo(sx + sr, sy);
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    // Pass 4: Optional bright inner highlight
    if (hiCol) {
      ctx.globalAlpha = alpha * 0.96;
      ctx.fillStyle = hiCol;
      ctx.beginPath();
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        const hr = p.r * 0.56;
        const hx = p.x + p.r * 0.14;
        const hy = p.y - p.r * 0.18;
        ctx.moveTo(hx + hr, hy);
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalCompositeOperation = prevOp;
  }

  // Pita bergelombang organik sepanjang segmen (0,0) -> (len,0) — pengganti kerucut/segitiga lurus!
  function traceWavyStream(ctx, len, w0, w1, waveAmp, waveFreq, phase, segs, driftY) {
    const n = segs || 10;
    const topX = [];
    const topY = [];
    const botX = [];
    const botY = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = u * len;
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const swell = 1 + 0.22 * Math.sin(u * waveFreq * 1.4 - phase * 1.25) * env;
      const hw = lerp(w0, w1, Math.pow(u, 0.82)) * swell * (u > 0.88 ? (1 - (u - 0.88) / 0.12 * 0.65) : 1);
      const cy = Math.sin(u * waveFreq - phase) * waveAmp * env + (driftY || 0) * u * u;
      const ripple = Math.cos(u * waveFreq * 1.9 + phase * 0.8) * hw * 0.14 * env;
      topX.push(x);
      topY.push(cy - Math.max(0.8, hw + ripple));
      botX.push(x);
      botY.push(cy + Math.max(0.8, hw - ripple));
    }
    ctx.beginPath();
    ctx.moveTo(topX[0], topY[0]);
    for (let i = 1; i < n; i++) {
      ctx.quadraticCurveTo(topX[i], topY[i], (topX[i] + topX[i + 1]) * 0.5, (topY[i] + topY[i + 1]) * 0.5);
    }
    ctx.lineTo(topX[n], topY[n]);
    ctx.quadraticCurveTo(len + w1 * 0.35, (topY[n] + botY[n]) * 0.5, botX[n], botY[n]);
    for (let i = n - 1; i >= 1; i--) {
      ctx.quadraticCurveTo(botX[i], botY[i], (botX[i] + botX[i - 1]) * 0.5, (botY[i] + botY[i - 1]) * 0.5);
    }
    ctx.lineTo(botX[0], botY[0]);
    ctx.quadraticCurveTo(-w0 * 0.45, 0, topX[0], topY[0]);
    ctx.closePath();
  }

  // Petir patah-patah deterministik yang mengganti jalur liar tiap tick (bukan goyang halus!)
  function buildSeededBolt(x1, y1, x2, y2, disp, segs, seed) {
    const pts = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const off = (hash01(seed + i * 19.37) * 2 - 1) * disp * (0.45 + env * 0.75);
      pts.push({ x: x1 + dx * u + nx * off, y: y1 + dy * u + ny * off });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  function elemShapeOf(elemId) {
    if (elemId === 'fire') return 'flame';
    if (elemId === 'lightning') return 'bolt';
    if (elemId === 'ice') return 'shard';
    if (elemId === 'water') return 'drop';
    if (elemId === 'cosmic' || elemId === 'magic' || elemId === 'light') return 'star';
    if (elemId === 'void' || elemId === 'shadow' || elemId === 'telekinesis' || elemId === 'tech' || elemId === 'webbing') return 'diamond';
    return 'spark';
  }

  // V15.5.1: Pilar api anime 2D berkobar (2-pass unified dark outline + 4 pita cel-shade + gumpalan dasar + lidah lentik!)
  function drawRoaringFlamePillar(ctx, x, floorY, w, h, time, seed, fade, isLight) {
    if (fade <= 0.01) return;
    const tongues = [
      { ox: -0.34, wm: 0.50, hm: 0.66, spd: 20, ph: 0.4, cr: -0.22 },
      { ox: 0.34,  wm: 0.48, hm: 0.62, spd: 23, ph: 2.1, cr: 0.22 },
      { ox: -0.20, wm: 0.58, hm: 0.86, spd: 26, ph: 1.2, cr: -0.14 },
      { ox: 0.20,  wm: 0.56, hm: 0.82, spd: 28, ph: 3.4, cr: 0.14 },
      { ox: 0.0,   wm: 0.72, hm: 1.02, spd: 24, ph: 0.0, cr: 0.06 }
    ];
    const basePuffs = [
      { x: x - w * 0.44, y: floorY - w * 0.14, r: w * 0.28 },
      { x: x + w * 0.44, y: floorY - w * 0.14, r: w * 0.26 },
      { x: x - w * 0.18, y: floorY - w * 0.22, r: w * 0.34 },
      { x: x + w * 0.18, y: floorY - w * 0.20, r: w * 0.32 }
    ];
    const olW = Math.max(2.2, Math.min(4.8, w * 0.048));
    const inkCol = '#1c0503';

    // Bloom hangat lembut di belakang pilar api
    ctx.save();
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    const bFl = 0.86 + 0.14 * Math.sin(time * 30 + seed);
    drawGlow(ctx, x, floorY - h * 0.38, Math.max(w, h * 0.62) * 1.45, '#ff5a1f', 0.58 * fade * bFl);
    drawGlow(ctx, x, floorY - h * 0.20, w * 1.35, '#facc15', 0.42 * fade * bFl);
    ctx.restore();

    // Pass 1: Unified dark ink outline (source-over agar warna cel-shade tegas & tidak pudar!)
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fade * 0.96;
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = olW * 2;
    ctx.lineJoin = 'round';
    ctx.fillStyle = inkCol;
    for (let i = 0; i < tongues.length; i++) {
      const tg = tongues[i];
      const fl = 0.88 + 0.13 * Math.sin(time * tg.spd + seed + tg.ph);
      const sw = Math.sin(time * (tg.spd * 0.68) + seed + tg.ph) * w * 0.18;
      traceFlame(ctx, x + tg.ox * w, floorY + 2, w * tg.wm, h * tg.hm * fl, sw, tg.cr * w);
      ctx.stroke();
      ctx.fill();
    }
    ctx.beginPath();
    for (let i = 0; i < basePuffs.length; i++) {
      const bp = basePuffs[i];
      ctx.moveTo(bp.x + bp.r + olW, bp.y);
      ctx.arc(bp.x, bp.y, bp.r + olW, 0, Math.PI * 2);
    }
    ctx.fill();

    // Pass 2: Band 1 — Merah tua (#991b1b) di tepi luar
    ctx.fillStyle = '#991b1b';
    for (let i = 0; i < tongues.length; i++) {
      const tg = tongues[i];
      const fl = 0.88 + 0.13 * Math.sin(time * tg.spd + seed + tg.ph);
      const sw = Math.sin(time * (tg.spd * 0.68) + seed + tg.ph) * w * 0.18;
      traceFlame(ctx, x + tg.ox * w, floorY + 2, w * tg.wm, h * tg.hm * fl, sw, tg.cr * w);
      ctx.fill();
    }
    ctx.beginPath();
    for (let i = 0; i < basePuffs.length; i++) {
      const bp = basePuffs[i];
      ctx.moveTo(bp.x + bp.r, bp.y);
      ctx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
    }
    ctx.fill();

    // Pass 3: Band 2 — Oranye api terang (#f97316)
    ctx.fillStyle = '#f97316';
    for (let i = 0; i < tongues.length; i++) {
      const tg = tongues[i];
      const fl = 0.88 + 0.13 * Math.sin(time * tg.spd + seed + tg.ph);
      const sw = Math.sin(time * (tg.spd * 0.68) + seed + tg.ph) * w * 0.16;
      traceFlame(ctx, x + tg.ox * w * 0.86, floorY + 2, w * tg.wm * 0.80, h * tg.hm * 0.86 * fl, sw, tg.cr * w * 0.72);
      ctx.fill();
    }
    ctx.beginPath();
    for (let i = 0; i < basePuffs.length; i++) {
      const bp = basePuffs[i];
      ctx.moveTo(bp.x + bp.r * 0.78, bp.y);
      ctx.arc(bp.x, bp.y, bp.r * 0.78, 0, Math.PI * 2);
    }
    ctx.fill();

    // Pass 4: Band 3 — Kuning emas (#facc15)
    const swM = Math.sin(time * 22 + seed + 1.5) * w * 0.13;
    ctx.fillStyle = '#facc15';
    traceFlame(ctx, x - w * 0.15, floorY + 2, w * 0.40, h * 0.66, swM * 0.8, -w * 0.08);
    ctx.fill();
    traceFlame(ctx, x + w * 0.15, floorY + 2, w * 0.38, h * 0.62, -swM * 0.7, w * 0.08);
    ctx.fill();
    traceFlame(ctx, x, floorY + 2, w * 0.48, h * 0.76, swM, w * 0.04);
    ctx.fill();

    // Pass 5: Band 4 — Inti putih-krem panas (#fffbeb)
    ctx.fillStyle = '#fffbeb';
    traceFlame(ctx, x, floorY + 2, w * 0.25, h * 0.50, swM * 0.5, 0);
    ctx.fill();

    // 4 lidah api terlepas naik di puncak
    for (let i = 0; i < 4; i++) {
      const ph = (time * (2.4 + (i % 3) * 0.55) + seed * 0.7 + i * 0.27) % 1;
      const ex = x + Math.sin(seed + i * 3.1 + time * 4.5) * w * 0.46;
      const ey = floorY - h * (0.48 + ph * 0.66);
      const efade = Math.sin(ph * Math.PI) * fade;
      const lr = w * (0.14 - ph * 0.07);
      if (lr > 1.8 && efade > 0.08) {
        ctx.globalAlpha = efade;
        traceFlame(ctx, ex, ey, lr, lr * 2.2, Math.sin(time * 18 + i) * 4, (i % 2 === 0 ? 1 : -1) * 3);
        ctx.strokeStyle = inkCol; ctx.lineWidth = 2.0; ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15'; ctx.fill();
      }
    }
    ctx.restore();
  }

  function parseRgb(col) {
    if (typeof col !== 'string') return '124,92,255';
    const c = col.trim();
    if (c.startsWith('#')) {
      let h = c.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (h.length >= 6) {
        const n = parseInt(h.slice(0, 6), 16);
        if (Number.isFinite(n)) return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
      }
    }
    const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    return m ? `${m[1]},${m[2]},${m[3]}` : '124,92,255';
  }

  function rgba(col, a) {
    return `rgba(${parseRgb(col)},${clamp(a, 0, 1).toFixed(3)})`;
  }

  function buildBoltPts(x1, y1, x2, y2, jitter, segs) {
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const off = (Math.random() - 0.5) * 2 * jitter * Math.sin(u * Math.PI);
      pts.push({ x: x1 + dx * u + nx * off, y: y1 + dy * u + ny * off });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  function tracePoly(ctx, r, sides, rot, isStar) {
    ctx.beginPath();
    if (isStar) {
      for (let i = 0; i < sides * 2; i++) {
        const rr = i % 2 === 0 ? r : r * 0.42;
        const a = rot + (i / (sides * 2)) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
    } else {
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    ctx.closePath();
  }

  // Pilih pola sesuai level sihir, jarak, dan ketinggian lawan (tanpa pola sia-sia!)
  function choosePattern(f, opp, sorceryLv, excludeGroup, floorY) {
    const lv = clamp(Math.round(Number(sorceryLv) || 1), 1, 5);
    const unlocked = UNLOCKS[lv] || [];
    if (!unlocked.length) return null;

    const fy = floorY || (f && f.floorY) || 900;
    const fc = centerOf(f);
    const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
    const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
    const oppAlt = opp ? Math.max(0, fy - (opp.y || fy)) : 0;
    const oppLow = oppAlt <= 105 && !(opp && opp.onWall);
    const weighted = [];

    for (let i = 0; i < unlocked.length; i++) {
      const pat = unlocked[i];
      if (excludeGroup && sourceGroup(pat) === excludeGroup) continue;
      let w = 0;
      if (pat === 'B1') w = dist < 240 ? 2.2 : 1.8;
      else if (pat === 'B2') w = dist < 245 ? 4.6 : 0; // hanya jika benar-benar dalam jangkauan konus
      else if (pat === 'B3') w = dist > 150 && dist < 860 ? 3.5 : 1.5;
      else if (pat === 'G1') w = oppLow && dist > 90 && dist < 820 ? 3.8 : 0;
      else if (pat === 'G2') w = oppLow && dist > 140 && dist < 860 ? 3.6 : 0;
      else if (pat === 'L1') w = dist > 170 && dist < 960 ? (oppLow ? 3.7 : 2.2) : 0;
      else if (pat === 'L2') w = dist > 200 && dist < 1000 ? 3.6 : 0;

      if (w > 0) {
        if (pat === f.lastSorceryPattern && unlocked.length > 1) w *= 0.25;
        weighted.push({ pat, w });
      }
    }

    if (!weighted.length) {
      const fallback = excludeGroup
        ? unlocked.filter((p) => sourceGroup(p) !== excludeGroup)
        : unlocked;
      return fallback[0] || unlocked[0];
    }

    let sum = 0;
    for (let i = 0; i < weighted.length; i++) sum += weighted[i].w;
    let r = Math.random() * sum;
    for (let i = 0; i < weighted.length; i++) {
      r -= weighted[i].w;
      if (r <= 0) return weighted[i].pat;
    }
    return weighted[weighted.length - 1].pat;
  }

  function revalidatePattern(pat, f, opp, lv, floorY) {
    if (!opp) return pat;
    const fc = centerOf(f);
    const oc = centerOf(opp);
    const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
    const oppAlt = Math.max(0, (floorY || 900) - (opp.y || floorY || 900));
    if (pat === 'B2' && dist > 290) return choosePattern(f, opp, lv, null, floorY) || 'B1';
    if ((pat === 'G1' || pat === 'G2') && oppAlt > 125) return choosePattern(f, opp, lv, 'G', floorY) || 'B1';
    return pat;
  }

  function isTechEffectiveLv(elemId, f) {
    // Tech adalah alat: seluruh 7 pola terbuka di semua level
    if (elemId === 'tech') return 5;
    return clamp(Math.round(Number(f && f.sorcery) || 1), 1, 5);
  }

  function hasGadget(f, id) {
    return Boolean(f && Array.isArray(f.gadgets) && f.gadgets.includes(id));
  }

  function isLevelOneBeamHero(f) {
    if (!f) return false;
    return f.id === 'iron_man' || f.id === 'ultron' || f.id === 'superman' || hasGadget(f, 'tech');
  }

  class SorceryManager {
    constructor() {
      this.zones = [];
      this.channels = [];
      this.explosions = [];
      this.tethers = [];
      this.time = 0;
      this.zoneSeq = 1;
    }

    reset() {
      this.zones.length = 0;
      this.channels.length = 0;
      this.explosions.length = 0;
      this.tethers.length = 0;
      this.time = 0;
    }

    _releaseHeld(victim, grantImmune) {
      if (!victim) return;
      if (victim.special && (victim.special.type === 'tk_held' || victim.special.type === 'web_cocoon')) {
        victim.special = null;
      }
      if (grantImmune) {
        victim.ccImmuneTimer = Math.max(victim.ccImmuneTimer || 0, CC_IMMUNE_DUR);
      }
    }

    _removeChannel(ch) {
      const idx = this.channels.indexOf(ch);
      if (idx !== -1) this.channels.splice(idx, 1);
    }

    _removeZone(z) {
      const idx = this.zones.indexOf(z);
      if (idx !== -1) this.zones.splice(idx, 1);
    }

    cancelByOwner(side) {
      for (let i = this.channels.length - 1; i >= 0; i--) {
        const ch = this.channels[i];
        if (ch && ch.ownerSide === side) {
          if (ch.victim) this._releaseHeld(ch.victim, true);
          if (ch.kind === 'WEB_SWING' && ch.owner && ch.owner.special && ch.owner.special.type === 'web_swing') {
            ch.owner.special = null;
          }
          if (ch.zone && ch.zone.phase === 'active') ch.zone.timer = 0;
          this.channels.splice(i, 1);
        }
      }
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        if (z && z.ownerSide === side && z.phase === 'telegraph' && z.cancelable) {
          this.zones.splice(i, 1);
        }
      }
    }

    // V11.3: Efek ledakan berlapis (core flash, concentric rings, starburst flare, rays — zero shadowBlur)
    spawnExplosion(eng, x, y, r, color, sec, opts) {
      const o = opts || {};
      const dur = o.dur || (r >= 140 ? 0.56 : (r >= 90 ? 0.42 : 0.30));
      this.explosions.push({
        x, y,
        r: Math.max(24, r || 70),
        color: color || '#7c5cff',
        sec: sec || '#ffffff',
        timer: dur,
        maxTimer: dur,
        rays: o.rays || (r >= 140 ? 12 : 8),
        rot: Math.random() * Math.PI,
        ringCount: o.rings || (r >= 130 ? 3 : 2),
        elem: o.elem || null
      });
      if (this.explosions.length > 28) this.explosions.shift();
      if (eng && eng.fx && !eng.headless) {
        const cnt = Math.min(28, Math.round(r * (o.sparksMul || 0.16)));
        eng.fx.spawnBurst(x, y, color, sec || '#ffffff', Math.max(6, cnt), {
          spdMin: r * 1.1, spdMax: r * 4.2, sizeMax: r >= 130 ? 6.2 : 4.4,
          shape: o.elem ? elemShapeOf(o.elem) : (r >= 120 ? 'star' : 'spark')
        });
        if (o.elem === 'fire') {
          eng.fx.spawnBurst(x, y, '#ff4500', '#ffd166', Math.max(5, Math.round(cnt * 0.65)), {
            angle: -Math.PI * 0.5, spread: Math.PI * 1.5, spdMin: 50, spdMax: r * 2.2,
            ay: -140, sizeMin: 5, sizeMax: r >= 120 ? 13 : 8.5, shape: 'flame'
          });
        } else if (o.elem === 'lightning') {
          eng.fx.spawnBurst(x, y, '#5ce1ff', '#ffffff', Math.max(4, Math.round(cnt * 0.5)), {
            spdMin: r * 1.2, spdMax: r * 3.8, sizeMin: 4, sizeMax: 9, shape: 'bolt'
          });
        }
        if (eng.fx.spawnLight) {
          eng.fx.spawnLight(x, y, r * 1.75, color || '#7c5cff', dur * 0.9, 0.78, {
            sec: sec || '#ffffff', flicker: o.elem === 'fire' || o.elem === 'lightning', floor: true
          });
        }
        if (o.shake && !eng.isMiniDuel) eng.fx.addShake(o.shake, o.shakeX || 0, o.shakeY || 0);
        if (o.flash && !eng.isMiniDuel) eng.fx.addFlash(color, o.flash, Boolean(o.impact));
        if (o.impulse) eng.fx.addImpulse(x, y, r * 2.2, r * 2.6);
      }
    }

    spawnTether(x1, y1, x2, y2, color, sec, dur, lw) {
      this.tethers.push({ x1, y1, x2, y2, color, sec: sec || '#ffffff', timer: dur || 0.24, maxTimer: dur || 0.24, lw: lw || 3 });
      if (this.tethers.length > 16) this.tethers.shift();
    }

    canApplyCC(target) {
      if (!target || target.dead) return false;
      if ((target.invulnTimer || 0) > 0) return false;
      if ((target.ccImmuneTimer || 0) > 0) return false;
      if (target.special) return false;
      return true;
    }

    applyWebBind(eng, target, dur) {
      if (!this.canApplyCC(target)) {
        if (eng && eng.fx && (target.ccImmuneTimer || 0) > 0) {
          const tc = centerOf(target);
          eng.fx.spawnText(tc.x, tc.y - 54, 'KEBAL CC', '#94a3b8', { size: 10, life: 0.4 });
        }
        return false;
      }
      const d = Math.min(0.8, Math.max(0.25, dur || 0.78));
      target.rootTimer = Math.max(target.rootTimer || 0, d);
      target.ccImmuneTimer = d + CC_IMMUNE_DUR;
      target.vx = 0;
      target.dashing = false;
      target.charging = false;
      target.flying = false;
      target.flightLockTimer = Math.max(target.flightLockTimer || 0, d + 0.35);
      eng.playSfx('web_trap', { vol: 0.95 });
      if (eng && eng.fx) {
        const tc = centerOf(target);
        eng.fx.spawnText(tc.x, tc.y - 60, 'TERIKAT!', '#f8fafc', { size: 12, life: 0.55 });
        eng.fx.spawnRing({ x: tc.x, y: tc.y, r0: 10, r1: 58, color: '#e2e8f0', lw: 3, life: 0.25 });
      }
      return true;
    }

    handleProjectileImpact(eng, p, target, hit, onFloor) {
      if (!p) return;
      const eff = p.onHitEffect;
      const attacker = p.owner;
      const isBig = p.bigBoom || p.tier === 'ult';
      const isSig = p.tier === 'sig';

      if (onFloor) {
        if (isBig || (isSig && (p.r || 8) >= 13)) {
          const er = isBig ? 145 : 78;
          this.spawnExplosion(eng, p.x, eng.floorY - 6, er, p.color, p.sec, {
            shake: isBig ? 11 : 4, flash: isBig ? 0.14 : 0, impulse: isBig
          });
          eng.playSfx('sorc_boom', { pitch: isBig ? 0.72 : 1.18, vol: isBig ? 0.95 : 0.55 });
          if (eff === 'tk_slab' && target && !target.dead) {
            const tc = centerOf(target);
            if (Math.hypot(tc.x - p.x, tc.y - eng.floorY) <= er + radiusOf(target)) {
              eng._dealDamage(attacker, target, p.dmg * 0.75, {
                tier: p.tier, elem: 'telekinesis', castId: p.castId, isMelee: false,
                angle: -Math.PI * 0.5, kbX: (tc.x >= p.x ? 1 : -1) * 440, kbY: -340,
                hitstop: 0.045, triggersTumble: true
              });
            }
          }
        }
        return;
      }

      if (isBig || (isSig && (p.r || 8) >= 12)) {
        const er = isBig ? 165 : (eff === 'tk_debris' ? 68 : 88);
        this.spawnExplosion(eng, p.x, p.y, er, p.color, p.sec, {
          shake: isBig ? 12 : 5, flash: isBig ? 0.16 : 0, impulse: isBig
        });
        eng.playSfx('sorc_boom', { pitch: isBig ? 0.75 : 1.15, vol: isBig ? 0.98 : 0.62 });
      }

      if (!hit || !target || target.dead) return;
      if (eff === 'web_bind') {
        this.applyWebBind(eng, target, 0.78);
      } else if (eff === 'web_pull' && attacker && !attacker.dead) {
        const ac = centerOf(attacker);
        const tc = centerOf(target);
        const dx = ac.x - tc.x;
        const dy = ac.y - tc.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const pullSpd = clamp(d * 2.2, 460, 780);
        target.vx = (dx / d) * pullSpd;
        target.vy = Math.min(target.vy, -140);
        target.grounded = false;
        this.spawnTether(ac.x, ac.y, tc.x, tc.y, '#f8fafc', '#38bdf8', 0.28, 3);
        eng.playSfx('web_swing', { pitch: 1.15, vol: 0.8 });
        if (eng.fx) eng.fx.spawnText(tc.x, tc.y - 54, 'TARIK!', '#e2e8f0', { size: 11, life: 0.4 });
      }
    }

    _pushZone(z) {
      z.uid = this.zoneSeq++;
      z.aiDecision = Object.create(null); // per-side dodge roll agar AI tidak 100% omniscient
      this.zones.push(z);
      return z;
    }

    // Dijalankan dari engine._executeSkill untuk Signature (sorcery >= 2 atau tech)
    castSignature(eng, f, opp, elemId, angle, baseDmg, castId) {
      if (elemId === 'telekinesis') {
        return this.castTelekinesis(eng, f, opp, angle, baseDmg, castId, false);
      }
      if (elemId === 'webbing') {
        return this.castWebbing(eng, f, opp, angle, baseDmg, castId, false);
      }
      const isTech = elemId === 'tech';
      const rawLv = clamp(Math.round(Number(f.sorcery) || 1), 1, 5);
      const lv = isTechEffectiveLv(elemId, f);
      if (lv <= 1) return null;

      let pat1 = (f.castPattern && UNLOCKS[lv].includes(f.castPattern))
        ? f.castPattern
        : choosePattern(f, opp, lv, null, eng.floorY);
      if (!pat1) return null;
      pat1 = revalidatePattern(pat1, f, opp, lv, eng.floorY);
      f.lastSorceryPattern = pat1;

      // Dual source: khusus Grandmaster Sihir (rawLv >= 5), bukan alat tech Level I
      let pat2 = null;
      if (rawLv >= 5 && !isTech && Math.random() < 0.45) {
        pat2 = choosePattern(f, opp, lv, sourceGroup(pat1), eng.floorY);
        if (pat2 === pat1) pat2 = null;
      }

      const dmg1 = pat2 ? baseDmg * 0.56 : baseDmg;
      const dmg2 = pat2 ? baseDmg * 0.44 : 0;

      const hold1 = this._spawnPattern(eng, f, opp, elemId, angle, pat1, isTech ? 4 : lv, dmg1, castId);
      let hold2 = 0;
      if (pat2) {
        hold2 = this._spawnPattern(eng, f, opp, elemId, angle, pat2, lv, dmg2, castId);
      }

      f.castPattern = pat1;
      f.castHoldTimer = Math.max(f.castHoldTimer || 0.2, hold1, hold2);

      const label = pat2
        ? `${getSpellName(elemId, pat1)} + ${getSpellName(elemId, pat2)}`
        : getSpellName(elemId, pat1);
      return { pat1, pat2, label };
    }

    _spawnPattern(eng, f, opp, elemId, angle, pat, lv, totalDmg, castId) {
      const pal = colorForCaster(f, elemId);
      const color = pal.color;
      const sec = pal.sec;
      const pMul = f.projSpeedMul || 1;
      const teleDur = TELEGRAPH_DUR[lv] || 0.55;
      const range = COUNT_RANGE[lv] || [2, 3];
      const org = getOriginFor(f, 'sig');
      const floorY = eng.floorY || 900;
      const worldW = eng.worldW || 2200;
      const wallPad = 38;
      const techHom = (elemId === 'tech' ? 2.4 : 0) + ((f.attributes && f.attributes.includes('tech_frame')) ? 1.5 : 0);
      const isTech = elemId === 'tech';

      if (pat === 'B1') {
        const fast = elemId === 'lightning' || elemId === 'light';
        const spd = (fast ? 820 : (elemId === 'ice' || elemId === 'energy' ? 740 : 680)) * pMul;
        const aimA = leadAngle(f, opp, org, spd, angle);
        const kind = elemId === 'ice' || elemId === 'light' ? 'shard'
          : (elemId === 'water' || elemId === 'wave' || elemId === 'shadow' ? 'wave'
            : (elemId === 'void' ? 'vortex' : null));
        eng._spawnProj(f, {
          x: org.x, y: org.y, angle: aimA, speed: spd,
          r: 16, dmg: totalDmg, power: 2.6,
          tier: 'sig', elem: elemId, castId, kind,
          color, sec,
          homing: techHom + (elemId === 'void' || elemId === 'cosmic' ? 1.6 : 0),
          pull: elemId === 'void' ? 240 : 0,
          kb: elemId === 'water' || elemId === 'wave' ? 400 : 300,
          life: 2.5
        });
        eng.playSfx(fast ? 'beam' : 'sig', { pitch: fast ? 1.25 : 1.0, vol: 0.78 });
        if (eng.fx) eng.fx.spawnRing({ x: org.x, y: org.y, r0: 6, r1: 42, color, lw: 3, life: 0.24 });
        return 0.22;
      }

      if (pat === 'B2') {
        const dur = 0.60;
        const ticks = 5;
        const aimA = opp && !opp.dead ? Math.atan2(centerOf(opp).y - org.y, centerOf(opp).x - org.x) : angle;
        const zone = this._pushZone({
          kind: 'B2',
          ownerSide: f.side, owner: f, elem: elemId, color, sec, castId,
          x: org.x, y: org.y, angle: aimA,
          range: 325, halfAngle: 0.38,
          phase: 'active', timer: dur, maxTimer: dur,
          tickInterval: dur / ticks, tickTimer: 0.02,
          dmgPerTick: totalDmg / ticks, cancelable: true
        });
        this.channels.push({ kind: 'B2', ownerSide: f.side, owner: f, zone, timer: dur });
        eng.playSfx(elemId === 'lightning' || elemId === 'light' ? 'beam' : 'whoosh', {
          pitch: elemId === 'fire' ? 0.72 : 1.05, vol: 0.84, elem: elemId, x: f.x
        });
        return dur;
      }

      if (pat === 'B3') {
        const count = randInt(range[0], range[1]);
        const interval = 0.075;
        const dur = count * interval + 0.08;
        const fast = elemId === 'lightning' || elemId === 'light';
        this.channels.push({
          kind: 'B3',
          ownerSide: f.side, owner: f, elem: elemId, color, sec, castId,
          angle, left: count, total: count, interval, tickTimer: 0.01,
          dmgEach: totalDmg / count,
          speed: (fast ? 780 : 690) * pMul,
          homing: elemId === 'tech' ? 3.2 : (techHom + (elemId === 'cosmic' || elemId === 'light' ? 1.8 : 0.9)),
          timer: dur
        });
        return dur;
      }

      if (pat === 'G1') {
        const count = clamp(randInt(range[0], range[1]), 1, 6);
        const dmgEach = totalDmg / count;
        const baseX = opp ? leadX(opp, teleDur, worldW, wallPad + 36) : (f.x + (f.facing || 1) * 240);
        const offsets = [0];
        for (let step = 1; offsets.length < count; step++) {
          const sign = step % 2 === 1 ? 1 : -1;
          offsets.push(sign * Math.ceil(step / 2) * 70);
        }
        offsets.forEach((off, idx) => {
          const zx = clamp(baseX + off, wallPad + 32, worldW - wallPad - 32);
          this._pushZone({
            kind: 'G1',
            ownerSide: f.side, owner: f, elem: elemId, color, sec, castId,
            x: zx, y: floorY, r: 38, h: elemId === 'tech' ? 140 : 235,
            isTech, pull: elemId === 'void' ? 220 : 0,
            phase: 'telegraph',
            timer: teleDur + idx * 0.055,
            maxTimer: teleDur + idx * 0.055,
            activeDur: 0.26, residueDur: 0.65,
            dmg: dmgEach, hitDone: false, cancelable: idx === 0 && teleDur >= 0.42
          });
        });
        return 0.32;
      }

      if (pat === 'G2') {
        const dir = opp ? (opp.x >= f.x ? 1 : -1) : (f.facing || 1);
        const startX = clamp(f.x + dir * 46, wallPad + 24, worldW - wallPad - 24);
        const speed = (elemId === 'lightning' || elemId === 'light' || elemId === 'tech' ? 580 : 490) * pMul;
        const pre = 0.22;
        this._pushZone({
          kind: 'G2',
          ownerSide: f.side, owner: f, elem: elemId, color, sec, castId,
          x: startX, y: floorY, dir, speed, r: 44, h: 80,
          isTech,
          phase: 'telegraph', timer: pre, maxTimer: pre,
          activeDur: 1.4, residueDur: 0.45,
          trailTimer: 0, dmg: totalDmg, hitDone: false, cancelable: true
        });
        return 0.28;
      }

      if (pat === 'L1') {
        const totalDelay = teleDur + 0.12 + 0.19;
        const tx = opp ? leadX(opp, totalDelay, worldW, wallPad + 68) : (f.x + (f.facing || 1) * 280);
        const isBolt = elemId === 'lightning';
        const isSkyBeam = elemId === 'light' || elemId === 'tech';
        this._pushZone({
          kind: 'L1',
          ownerSide: f.side, owner: f, elem: elemId, color, sec, castId,
          x: tx, y: floorY, r: isBolt || isSkyBeam ? 76 : 96,
          objR: 44, startY: floorY - 720, objY: floorY - 720,
          isBolt, isSkyBeam, isTech, pull: elemId === 'void' ? 280 : 0,
          phase: 'telegraph',
          timer: teleDur + 0.1, maxTimer: teleDur + 0.1,
          activeDur: isBolt || isSkyBeam ? 0.30 : 0.20,
          residueDur: 0.85,
          dmg: totalDmg, hitDone: false, impactDone: false, cancelable: false
        });
        return 0.34;
      }

      if (pat === 'L2') {
        const count = clamp(randInt(range[0], range[1]), 5, 7);
        const dmgEach = totalDmg / count;
        const centerX = opp ? leadX(opp, teleDur + 0.18, worldW, wallPad + 140) : (f.x + (f.facing || 1) * 300);
        const span = 390;
        const gapIdx = Math.floor(Math.random() * count);
        for (let i = 0; i < count; i++) {
          const u = count > 1 ? i / (count - 1) : 0.5;
          let off = (u - 0.5) * span + (Math.random() - 0.5) * 22;
          if (i >= gapIdx) off += 38;
          const tx = clamp(centerX + off, wallPad + 36, worldW - wallPad - 36);
          const stagger = i * 0.075;
          const isBolt = elemId === 'lightning';
          this._pushZone({
            kind: 'L2',
            ownerSide: f.side, owner: f, elem: elemId, color, sec, castId,
            x: tx, y: floorY, r: 40, objR: 15,
            startY: floorY - 680, objY: floorY - 680,
            isBolt, isSkyBeam: false, isTech,
            phase: 'telegraph',
            timer: teleDur + stagger, maxTimer: teleDur + stagger,
            activeDur: isBolt ? 0.18 : 0.19,
            residueDur: 0.45,
            dmg: dmgEach, hitDone: false, impactDone: false, cancelable: false
          });
        }
        return 0.40;
      }

      return 0.2;
    }

    // ==================== LEVEL I: SIGNATURE & ULTIMATE FISIK / ALAT ====================

    // ==================== TELEKINESIS (6 MEKANIK, LEVEL II-V) ====================
    _findIncomingEnemyProj(eng, f, radius) {
      const list = eng.projectiles;
      if (!Array.isArray(list)) return null;
      const fc = centerOf(f);
      let best = null;
      let bestD = radius;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p || p.ownerSide === f.side) continue;
        const dx = fc.x - p.x;
        const dy = fc.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < bestD && (dx * p.vx + dy * p.vy) > 0) {
          bestD = d;
          best = p;
        }
      }
      return best;
    }

    _chooseTkMove(eng, f, opp, lv, exclude) {
      const fc = centerOf(f);
      const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
      const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
      const canLift = lv >= 3 && this.canApplyCC(opp) && dist < 560;
      const hasIncoming = lv >= 4 && Boolean(this._findIncomingEnemyProj(eng, f, 290));

      if (hasIncoming && exclude !== 'TK_DEFLECT' && Math.random() < 0.78) return 'TK_DEFLECT';

      const pool = [];
      const add = (id, w) => {
        if (id === exclude || w <= 0) return;
        if (id === f.lastTkMove) w *= 0.28;
        pool.push({ id, w });
      };
      add('TK_PUSH', dist < 340 ? 4.0 : 1.4);
      add('TK_PULL', dist > 200 && dist < 720 ? 3.2 : 0.8);
      if (canLift) add('TK_LIFT', 4.4);
      if (lv >= 3) add('TK_DEBRIS', dist > 140 ? 3.8 : 1.8);
      if (lv >= 4 && dist > 180) add('TK_SLAB', 4.0);
      if (lv >= 4 && dist < 240) add('TK_DEFLECT', 1.2);

      if (!pool.length) return 'TK_PUSH';
      let sum = 0;
      for (const it of pool) sum += it.w;
      let r = Math.random() * sum;
      for (const it of pool) { r -= it.w; if (r <= 0) return it.id; }
      return pool[pool.length - 1].id;
    }

    _execTkMove(eng, f, opp, move, lv, dmg, castId, isUlt) {
      const col = '#f472b6';
      const sec = '#fbcfe8';
      const fc = centerOf(f);
      const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
      const dir = oc.x >= fc.x ? 1 : -1;
      const floorY = eng.floorY || 900;
      const tier = isUlt ? 'ult' : 'sig';

      if (move === 'TK_PUSH') {
        f.castPattern = 'TK_FLICK';
        eng.playSfx('tk_push', { vol: 1.0 });
        const reach = isUlt ? 460 : 350;
        this.spawnExplosion(eng, fc.x + dir * 56, fc.y, isUlt ? 160 : 115, col, sec, { shake: isUlt ? 12 : 7, impulse: true });
        if (eng.fx) {
          eng.fx.spawnRing({ x: fc.x + dir * 24, y: fc.y, r0: 14, r1: reach * 0.72, color: col, lw: 6, life: 0.32 });
          eng.fx.spawnRing({ x: fc.x + dir * 24, y: fc.y, r0: 10, r1: reach * 0.48, color: sec, lw: 3, life: 0.24 });
        }
        if (opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= reach + radiusOf(opp) && (oc.x - fc.x) * dir >= -40) {
          eng._dealDamage(f, opp, dmg, {
            tier, elem: 'telekinesis', castId, isMelee: false,
            angle: dir === 1 ? -0.22 : Math.PI + 0.22,
            kbX: dir * (isUlt ? 1020 : 820), kbY: isUlt ? -420 : -280,
            hitstop: 0.055, impact: true, breakFlight: 1.2, triggersTumble: true
          });
        }
        return { label: 'DORONGAN PSIKIS', hold: 0.28 };
      }

      if (move === 'TK_PULL') {
        f.castPattern = 'TK_FLICK';
        eng.playSfx('tk_grip', { pitch: 1.15, vol: 0.95 });
        const reach = 740;
        if (opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= reach + radiusOf(opp)) {
          this.spawnTether(fc.x, fc.y, oc.x, oc.y, col, sec, 0.34, 4.5);
          const dx = fc.x - oc.x;
          const dy = fc.y - oc.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const spd = clamp(d * 2.4, 520, 860);
          const hit = eng._dealDamage(f, opp, dmg, {
            tier, elem: 'telekinesis', castId, isMelee: false,
            angle: Math.atan2(dy, dx), kbX: (dx / d) * spd, kbY: -180, hitstop: 0.03
          });
          if (hit) this.spawnExplosion(eng, oc.x, oc.y, 76, col, sec, { shake: 4 });
        }
        return { label: 'TARIKAN PSIKIS', hold: 0.26 };
      }

      if (move === 'TK_LIFT') {
        f.castPattern = 'TK_GRIP';
        eng.playSfx('tk_grip', { vol: 1.0 });
        if (!opp || opp.dead || !this.canApplyCC(opp)) {
          return this._execTkMove(eng, f, opp, 'TK_PUSH', lv, dmg, castId, isUlt);
        }
        const tele = TELEGRAPH_DUR[lv] || 0.45;
        this._pushZone({
          kind: 'TK_LIFT_TELE',
          ownerSide: f.side, owner: f, victim: opp, elem: 'telekinesis',
          color: col, sec, castId, tier, isUlt,
          x: opp.x, y: floorY, r: 64,
          phase: 'telegraph', timer: tele, maxTimer: tele,
          dmg, cancelable: true
        });
        return { label: 'ANGKAT BANTING', hold: 0.45 };
      }

      if (move === 'TK_DEBRIS') {
        f.castPattern = 'TK_GRIP';
        eng.playSfx('tk_slab', { pitch: 1.25, vol: 0.85 });
        const count = isUlt ? 6 : (lv >= 5 ? 5 : (lv >= 4 ? 4 : 3));
        const rocks = [];
        for (let i = 0; i < count; i++) {
          const a = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * Math.PI * 0.7;
          rocks.push({
            ox: Math.cos(a) * (46 + (i % 2) * 18) * dir,
            oy: -56 + Math.sin(a) * 34 - (i % 2) * 14,
            r: 10 + (i % 3) * 2.5,
            fired: false
          });
        }
        this.channels.push({
          kind: 'TK_DEBRIS', ownerSide: f.side, owner: f, color: col, sec, castId, tier,
          rocks, dmgEach: dmg / count,
          phase: 'hover', timer: 0.36, fireInterval: 0.08, tickTimer: 0.02,
          speed: 820 * (f.projSpeedMul || 1)
        });
        return { label: 'LEMPAR PUING', hold: 0.38 };
      }

      if (move === 'TK_SLAB') {
        f.castPattern = 'TK_GRIP';
        eng.playSfx('tk_slab', { pitch: 0.78, vol: 1.05 });
        const sx = clamp(f.x + dir * 72, 60, (eng.worldW || 2200) - 60);
        if (eng.fx) {
          eng.fx.spawnCrater(sx, floorY, 64, { glowColor: col });
          eng.fx.spawnDebris(sx, floorY, 8, { spdMin: 120, spdMax: 320 });
          if (!eng.isMiniDuel) eng.fx.addShake(6, 0, -120);
        }
        this.channels.push({
          kind: 'TK_SLAB', ownerSide: f.side, owner: f, color: col, sec, castId, tier,
          x: sx, y: floorY - 12, targetY: floorY - 118, dir,
          dmg, timer: 0.38, maxTimer: 0.38,
          speed: (isUlt ? 940 : 800) * (f.projSpeedMul || 1)
        });
        return { label: 'CABUT LANTAI', hold: 0.42 };
      }

      // TK_DEFLECT
      f.castPattern = 'TK_FLICK';
      eng.playSfx('tk_deflect', { vol: 1.05 });
      const domeR = 260;
      let deflected = 0;
      const list = eng.projectiles || [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p || p.ownerSide === f.side) continue;
        if (Math.hypot(p.x - fc.x, p.y - fc.y) <= domeR + (p.r || 8)) {
          p.ownerSide = f.side;
          p.owner = f;
          p.ownerTier = f.tier;
          const aim = opp && !opp.dead
            ? Math.atan2(oc.y - p.y, oc.x - p.x)
            : Math.atan2(-p.vy, -p.vx);
          const nSpd = Math.max(620, Math.hypot(p.vx, p.vy) * 1.45);
          p.speed = nSpd;
          p.angle = aim;
          p.vx = Math.cos(aim) * nSpd;
          p.vy = Math.sin(aim) * nSpd;
          p.dmg *= 1.2;
          p.color = col;
          p.sec = sec;
          p.life = Math.max(p.life, 2.0);
          p.returning = false;
          deflected += 1;
          this.spawnExplosion(eng, p.x, p.y, 48, col, sec, {});
        }
      }
      this._pushZone({
        kind: 'TK_DOME', ownerSide: f.side, owner: f, elem: 'telekinesis',
        color: col, sec, x: fc.x, y: fc.y, r: domeR * 0.72,
        phase: 'active', timer: 0.32, maxTimer: 0.32
      });
      if (deflected > 0 && eng.fx) {
        eng.fx.spawnText(fc.x, fc.y - 68, `BALIK x${deflected}!`, sec, { size: 14, life: 0.65 });
      } else if (opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= domeR + radiusOf(opp)) {
        eng._dealDamage(f, opp, dmg * 0.75, {
          tier, elem: 'telekinesis', castId, isMelee: false,
          angle: dir === 1 ? -0.15 : Math.PI + 0.15, kbX: dir * 560, kbY: -200, hitstop: 0.03
        });
      }
      return { label: deflected > 0 ? 'BALIKKAN!' : 'PERISAI PSIKIS', hold: 0.28 };
    }

    castTelekinesis(eng, f, opp, angle, baseDmg, castId, isUlt) {
      const lv = clamp(Math.round(Number(f.sorcery) || 1), 1, 5);
      if (lv <= 1) return null;
      const m1 = this._chooseTkMove(eng, f, opp, lv, null);
      f.lastTkMove = m1;
      let m2 = null;
      if (lv >= 5 && !isUlt && Math.random() < 0.5) {
        m2 = this._chooseTkMove(eng, f, opp, lv, m1);
        if (m2 === m1) m2 = null;
      }
      const d1 = m2 ? baseDmg * 0.56 : baseDmg;
      const d2 = m2 ? baseDmg * 0.44 : 0;
      const r1 = this._execTkMove(eng, f, opp, m1, lv, d1, castId, isUlt);
      const r2 = m2 ? this._execTkMove(eng, f, opp, m2, lv, d2, castId, isUlt) : null;
      f.castHoldTimer = Math.max(f.castHoldTimer || 0.22, r1.hold, r2 ? r2.hold : 0);
      return { pat1: m1, pat2: m2, label: r2 ? `${r1.label} + ${r2.label}` : r1.label };
    }

    castTelekinesisUlt(eng, f, opp, angle, baseDmg, castId) {
      const lv = clamp(Math.round(Number(f.sorcery) || 2), 2, 5);
      this._execTkMove(eng, f, opp, 'TK_DEFLECT', lv, baseDmg * 0.15, castId, true);
      if (lv >= 3 && this.canApplyCC(opp) && opp && Math.abs(opp.x - f.x) < 620) {
        this._execTkMove(eng, f, opp, 'TK_LIFT', lv, baseDmg * 0.52, castId, true);
        this._execTkMove(eng, f, opp, 'TK_DEBRIS', lv, baseDmg * 0.48, castId, true);
      } else {
        this._execTkMove(eng, f, opp, lv >= 4 ? 'TK_SLAB' : 'TK_PUSH', lv, baseDmg * 0.55, castId, true);
        this._execTkMove(eng, f, opp, lv >= 3 ? 'TK_DEBRIS' : 'TK_PUSH', lv, baseDmg * 0.45, castId, true);
      }
      f.castHoldTimer = 0.48;
      return eng._getSkillLabel(f, 'ult', 'telekinesis');
    }

    // ==================== JARING / WEBBING (6 MEKANIK ALAT) ====================
    _countWebTraps(side) {
      let n = 0;
      for (const z of this.zones) if (z.ownerSide === side && z.kind === 'W_TRAP') n++;
      return n;
    }

    _chooseWebMove(f, opp) {
      const fc = centerOf(f);
      const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
      const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
      const canCC = this.canApplyCC(opp);
      const traps = this._countWebTraps(f.side);
      const pool = [];
      const add = (id, w) => {
        if (w <= 0) return;
        if (id === f.lastWebMove) w *= 0.25;
        pool.push({ id, w });
      };
      add('W_SHOT', dist > 140 ? 2.6 : 1.4);
      if (canCC) add('W_BIND', dist > 110 && dist < 620 ? 3.8 : 0.8);
      add('W_PULL', dist > 200 && dist < 680 ? 3.2 : 0.6);
      if (traps < 2) add('W_TRAP', dist > 130 && dist < 560 && opp && opp.grounded ? 2.8 : 0);
      add('W_SWING', dist > 160 && dist < 680 && !f.special ? 3.8 : 0);
      if (canCC) add('W_COCOON', dist > 120 && dist < 520 ? 3.0 : 0);

      if (!pool.length) return 'W_SHOT';
      let sum = 0;
      for (const it of pool) sum += it.w;
      let r = Math.random() * sum;
      for (const it of pool) { r -= it.w; if (r <= 0) return it.id; }
      return pool[pool.length - 1].id;
    }

    _execWebMove(eng, f, opp, move, angle, dmg, castId, isUlt) {
      const col = '#f8fafc';
      const sec = '#38bdf8';
      const fc = centerOf(f);
      const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 260, y: fc.y };
      const dir = oc.x >= fc.x ? 1 : -1;
      const org = getOriginFor(f, 'sig');
      const pMul = f.projSpeedMul || 1;
      const floorY = eng.floorY || 900;
      const worldW = eng.worldW || 2200;
      const tier = isUlt ? 'ult' : 'sig';

      if (move === 'W_SHOT') {
        f.castPattern = 'W_SHOT';
        const hold = this._spawnVolley(f, opp, angle, {
          count: isUlt ? 6 : 3, interval: 0.065, totalDmg: dmg, tier,
          elem: 'webbing', color: col, sec, weaponType: 'web',
          speed: 820 * pMul, r: 10, sfxName: 'web', castId
        });
        return { label: 'PELURU JARING', hold };
      }

      if (move === 'W_BIND') {
        f.castPattern = 'W_BIND';
        const aim = leadAngle(f, opp, org, 840 * pMul, angle);
        eng.playSfx('web', { pitch: 0.92, vol: 0.95 });
        eng._spawnProj(f, {
          x: org.x, y: org.y, angle: aim, speed: 840 * pMul,
          r: 14, dmg, power: 2.2, tier, elem: 'webbing', castId,
          weaponType: 'web', color: col, sec, homing: 1.4,
          kb: 40, life: 2.0, onHitEffect: 'web_bind'
        });
        if (eng.fx) eng.fx.spawnRing({ x: org.x, y: org.y, r0: 6, r1: 30, color: col, lw: 2.5, life: 0.2 });
        return { label: 'IKAT JARING', hold: 0.22 };
      }

      if (move === 'W_PULL') {
        f.castPattern = 'W_PULL';
        const aim = leadAngle(f, opp, org, 900 * pMul, angle);
        eng.playSfx('web', { pitch: 1.15, vol: 0.95 });
        eng._spawnProj(f, {
          x: org.x, y: org.y, angle: aim, speed: 900 * pMul,
          r: 12, dmg, power: 2.0, tier, elem: 'webbing', castId,
          weaponType: 'web', color: col, sec, homing: 1.6,
          kb: 20, life: 1.8, onHitEffect: 'web_pull'
        });
        return { label: 'TARIK JARING', hold: 0.22 };
      }

      if (move === 'W_TRAP') {
        f.castPattern = 'W_TRAP';
        const tx = clamp(leadX(opp, 0.35, worldW, 70), 60, worldW - 60);
        eng.playSfx('web', { pitch: 0.85, vol: 0.85 });
        this.spawnTether(org.x, org.y, tx, floorY - 4, col, sec, 0.22, 2.2);
        this._pushZone({
          kind: 'W_TRAP', ownerSide: f.side, owner: f, elem: 'webbing',
          color: col, sec, castId, tier,
          x: tx, y: floorY, r: 58,
          phase: 'telegraph', timer: 0.32, maxTimer: 0.32,
          activeDur: 4.5, residueDur: 0.5,
          dmg, hitDone: false, cancelable: false
        });
        return { label: 'JEBAKAN JARING', hold: 0.22 };
      }

      if (move === 'W_COCOON') {
        f.castPattern = 'W_COCOON';
        if (!opp || opp.dead || !this.canApplyCC(opp)) {
          return this._execWebMove(eng, f, opp, 'W_SHOT', angle, dmg, castId, isUlt);
        }
        eng.playSfx('web', { pitch: 0.8, vol: 1.0 });
        this._pushZone({
          kind: 'W_COCOON_TELE', ownerSide: f.side, owner: f, victim: opp, elem: 'webbing',
          color: col, sec, castId, tier,
          x: opp.x, y: floorY, r: 58,
          phase: 'telegraph', timer: 0.42, maxTimer: 0.42,
          dmg, cancelable: true
        });
        return { label: 'KEPOMPONG GANTUNG', hold: 0.32 };
      }

      // W_SWING (Pendulum web swing kick!)
      const anchorX = clamp((f.x + (opp ? opp.x : f.x + dir * 260)) * 0.5 + dir * 24, 120, worldW - 120);
      const anchorY = Math.max(95, Math.min(f.y, opp ? opp.y : f.y) - 290);
      const rad = clamp(Math.hypot(f.x - anchorX, (f.y - 40) - anchorY), 170, 380);
      const startA = Math.atan2((f.y - 40) - anchorY, f.x - anchorX);
      const endA = Math.PI * 0.5 - dir * 0.72;
      f.special = { type: 'web_swing', pose: 'web_swing', rot: dir * -18, ttl: 0.9 };
      f.facing = dir;
      f.grounded = false;
      f.flying = false;
      f.dashing = false;
      f.attack = null;
      f.castPattern = 'W_SWING';
      eng.playSfx('web_swing', { vol: 1.05 });
      this.channels.push({
        kind: 'WEB_SWING', ownerSide: f.side, owner: f,
        anchorX, anchorY, rad, startA, endA, dir,
        dmg, tier, castId, color: col, sec,
        t: 0, dur: 0.56, hitDone: false, afterTimer: 0
      });
      return { label: 'AYUNAN JARING', hold: 0.1 };
    }

    castWebbing(eng, f, opp, angle, baseDmg, castId, isUlt) {
      if (isUlt) {
        const canCC = this.canApplyCC(opp);
        this._execWebMove(eng, f, opp, canCC ? 'W_BIND' : 'W_SHOT', angle, baseDmg * 0.38, castId, true);
        if (!f.special && opp && Math.abs(opp.x - f.x) < 760) {
          this._execWebMove(eng, f, opp, 'W_SWING', angle, baseDmg * 0.68, castId, true);
        } else {
          this._execWebMove(eng, f, opp, 'W_SHOT', angle, baseDmg * 0.68, castId, true);
        }
        return { label: f.id === 'spider_man' ? 'MAXIMUM SPIDER' : 'WEB OVERDRIVE' };
      }
      const mv = this._chooseWebMove(f, opp);
      f.lastWebMove = mv;
      const res = this._execWebMove(eng, f, opp, mv, angle, baseDmg, castId, false);
      if (res.hold > 0) f.castHoldTimer = Math.max(f.castHoldTimer || 0.16, res.hold);
      return { pat1: mv, label: res.label };
    }

    _spawnRush(f, opp, opts) {
      const dir = opp ? (opp.x >= f.x ? 1 : -1) : (f.facing || 1);
      f.facing = dir;
      f.charging = false;
      f.guarding = false;
      this.channels.push(Object.assign({
        kind: 'RUSH',
        ownerSide: f.side,
        owner: f,
        dir,
        speed: 780,
        dur: 0.30,
        timer: 0.30,
        afterTimer: 0,
        hitsLeft: 1,
        hitCd: 0,
        dmgEach: f.atk * 1.4,
        tier: 'sig',
        elem: 'wave',
        status: 'none',
        castId: f.castSeq,
        kbX: 460,
        kbY: -220,
        tumble: false,
        color: f.aura || '#ffffff',
        sec: f.accent || '#ffffff',
        smear: false,
        onHit: null
      }, opts || {}));
    }

    _spawnVolley(f, opp, angle, opts) {
      const o = opts || {};
      const count = o.count || 4;
      const interval = o.interval || 0.07;
      this.channels.push({
        kind: 'B3',
        ownerSide: f.side,
        owner: f,
        elem: o.elem || 'tech',
        color: o.color || '#facc15',
        sec: o.sec || '#ffffff',
        castId: o.castId || f.castSeq,
        weaponType: o.weaponType || null,
        tier: o.tier || 'sig',
        angle,
        left: count,
        total: count,
        interval,
        tickTimer: 0.01,
        dmgEach: (o.totalDmg || f.atk * 1.4) / count,
        speed: o.speed || 760,
        homing: o.homing || 0,
        r: o.r || 8,
        spreadMul: o.spreadMul !== undefined ? o.spreadMul : 1,
        sfxName: o.sfxName || 'basic',
        timer: count * interval + 0.08
      });
      return count * interval + 0.08;
    }

    _spawnPhysicalQuake(eng, f, opp, isUlt, baseDmg, castId) {
      const fc = centerOf(f);
      const oc = opp ? centerOf(opp) : fc;
      const floorY = eng.floorY || 900;
      const r = isUlt ? 330 : 215;
      const col = f.aura || '#22c55e';
      eng.playSfx('slam', { pitch: isUlt ? 0.68 : 0.85, vol: 1.0 });
      if (eng.fx) {
        eng.fx.spawnGroundSlam(f.x, floorY, isUlt ? 1.85 : 1.35, col);
        eng.fx.spawnCrater(f.x, floorY, isUlt ? 135 : 78, { glowColor: col });
        eng.fx.spawnDebris(f.x, floorY, isUlt ? 16 : 9, { spdMin: 200, spdMax: 560, sizeMax: 11 });
        eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 18, r1: r, color: col, lw: isUlt ? 7 : 4.5, life: 0.38 });
        if (isUlt) {
          eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 10, r1: r * 0.72, color: '#ffffff', lw: 3.5, life: 0.3 });
        }
      }
      if (opp && !opp.dead && Math.hypot(oc.x - fc.x, oc.y - fc.y) <= r + radiusOf(opp)) {
        const dir = oc.x >= fc.x ? 1 : -1;
        eng._dealDamage(f, opp, baseDmg * (isUlt ? 0.8 : 0.95), {
          tier: isUlt ? 'ult' : 'sig', elem: 'wave', status: 'none', castId,
          isMelee: true, angle: dir === 1 ? -0.35 : Math.PI + 0.35,
          kbX: dir * (isUlt ? 860 : 560), kbY: isUlt ? -480 : -260,
          hitstop: isUlt ? 0.085 : 0.05, impact: isUlt,
          breakFlight: isUlt ? 1.5 : 0.9, triggersTumble: isUlt
        });
      }
      // Lempar serpihan batu anti-air agar tetap kena lawan yang meloncat/jauh
      const rocks = isUlt ? 5 : 2;
      const each = (baseDmg * (isUlt ? 0.35 : 0.25)) / rocks;
      const dir = opp ? (opp.x >= f.x ? 1 : -1) : (f.facing || 1);
      for (let i = 0; i < rocks; i++) {
        const a = opp && !opp.dead
          ? Math.atan2(oc.y - (floorY - 30), oc.x - f.x) + (i - (rocks - 1) / 2) * 0.18
          : (dir === 1 ? -0.45 : Math.PI + 0.45) + (i - (rocks - 1) / 2) * 0.2;
        eng._spawnProj(f, {
          x: f.x + dir * 24, y: floorY - 26, angle: a,
          speed: (isUlt ? 720 : 620) * (f.projSpeedMul || 1),
          r: isUlt ? 16 : 12, dmg: each, power: isUlt ? 3 : 2,
          tier: isUlt ? 'ult' : 'sig', elem: 'wave', castId,
          weaponType: 'rock', color: '#64748b', sec: '#cbd5e1',
          gravity: 520, kb: isUlt ? 380 : 240, life: 2.0
        });
      }
    }

    executeLevelOne(eng, f, opp, isUlt, angle, baseDmg, castId) {
      const tier = isUlt ? 'ult' : 'sig';
      const fc = centerOf(f);
      const oc = opp ? centerOf(opp) : { x: fc.x + (f.facing || 1) * 240, y: fc.y };
      const dist = Math.hypot(oc.x - fc.x, oc.y - fc.y);
      const dir = oc.x >= fc.x ? 1 : -1;
      const pMul = f.projSpeedMul || 1;
      const id = f.id;

      // 1. IRON MAN (Tech)
      if (id === 'iron_man') {
        if (!isUlt) {
          const res = this.castSignature(eng, f, opp, 'tech', angle, baseDmg, castId);
          return res ? res.label : 'REPULSOR';
        }
        const org = getOriginFor(f, 'ult');
        const aim = leadAngle(f, opp, org, 1400, angle);
        eng._fireBeam(f, opp, org, aim, 44, baseDmg * 0.65, 'ult', 'tech', false, { color: '#38bdf8', sec: '#fef08a', castId });
        this._spawnVolley(f, opp, aim, {
          count: 4, interval: 0.06, totalDmg: baseDmg * 0.45, tier: 'ult',
          elem: 'tech', color: '#f97316', sec: '#fef08a', speed: 640 * pMul, homing: 3.8, r: 9, castId
        });
        f.castHoldTimer = 0.42;
        return 'PROTON CANNON';
      }

      // 2. ULTRON (Tech Crimson)
      if (id === 'ultron') {
        if (!isUlt) {
          const res = this.castSignature(eng, f, opp, 'tech', angle, baseDmg, castId);
          return res ? res.label : 'DRONE SWARM';
        }
        const org = getOriginFor(f, 'ult');
        const aim = leadAngle(f, opp, org, 1400, angle);
        eng._fireBeam(f, opp, org, aim, 42, baseDmg * 0.65, 'ult', 'tech', false, { color: '#ef4444', sec: '#fecaca', castId });
        this._spawnVolley(f, opp, aim, {
          count: 4, interval: 0.06, totalDmg: baseDmg * 0.45, tier: 'ult',
          elem: 'tech', color: '#ef4444', sec: '#fca5a5', speed: 660 * pMul, homing: 3.8, r: 9, castId
        });
        f.castHoldTimer = 0.42;
        return 'AGE OF ULTRON';
      }

      // 3. SUPERMAN (Sinar mata alami + Infinite Mass fisik)
      if (id === 'superman') {
        const org = getOriginFor(f, tier);
        const aim = leadAngle(f, opp, org, 1600, angle);
        if (!isUlt || dist > 260) {
          eng._fireBeam(f, opp, org, aim, isUlt ? 46 : 22, baseDmg * (isUlt ? 1.08 : 1.0), tier, 'light', false, {
            color: '#ef4444', sec: '#fef08a', castId, status: 'burn'
          });
          f.castHoldTimer = isUlt ? 0.44 : 0.24;
          return isUlt ? 'SOLAR HEAT VISION' : 'HEAT VISION';
        }
        if (eng.fx) eng.fx.spawnSonicBoom(fc.x, fc.y, dir === 1 ? 0 : Math.PI, '#ef4444', 1.4);
        eng.playSfx('sonic_boom', { vol: 1.0 });
        this._spawnRush(f, opp, {
          speed: 1080, dur: 0.34, dmgEach: baseDmg * 1.12, tier: 'ult',
          castId, kbX: 980, kbY: -460, tumble: true, color: '#ef4444', sec: '#fef08a', smear: true
        });
        return 'INFINITE MASS';
      }

      // 4. HULK (Hantaman tanah & gempa)
      if (id === 'hulk') {
        this._spawnPhysicalQuake(eng, f, opp, isUlt, baseDmg, castId);
        return isUlt ? 'WORLD BREAKER' : 'HANTAMAN TANAH';
      }

      // 5. CAPTAIN AMERICA (Lempar perisai & rush perisai)
      if (id === 'cap_america') {
        const org = getOriginFor(f, 'sig');
        const aim = leadAngle(f, opp, org, 840 * pMul, angle);
        const threwNow = !f.weaponThrown && f.weapon === 'shield';
        if (threwNow) {
          const wOwner = eng.weapons ? eng.weapons.markThrown(eng, f) : f.side;
          if (wOwner) {
            if (!eng.weapons) f.weaponThrown = true;
            const wTc = AH.Weapons && AH.Weapons.getTrailColor ? AH.Weapons.getTrailColor(f) : null;
            eng.playSfx('throw');
            eng._spawnProj(f, {
              x: org.x, y: org.y, angle: aim, speed: 840 * pMul,
              r: isUlt ? 22 : 18, dmg: baseDmg * (isUlt ? 0.48 : 0.98), power: isUlt ? 3.5 : 2.6,
              tier, elem: 'wave', castId, weaponType: 'shield', weaponOwnerSide: wOwner,
              color: wTc ? wTc.color : '#f8fafc', sec: wTc ? wTc.sec : '#ffffff',
              isBoomerang: true, returnTimer: 0.6, returning: false, pierce: true,
              kb: 380, life: 2.6
            });
          }
        }
        if (isUlt || !threwNow) {
          f.invulnTimer = Math.max(f.invulnTimer || 0, 0.22);
          this._spawnRush(f, opp, {
            speed: isUlt ? 860 : 720, dur: 0.32, dmgEach: baseDmg * (isUlt ? 0.62 : 0.96),
            tier, castId, kbX: isUlt ? 760 : 420, kbY: isUlt ? -340 : -160,
            tumble: isUlt, color: '#3b82f6', sec: '#ffffff', smear: true
          });
        }
        return isUlt ? 'FINAL JUSTICE' : 'SHIELD THROW';
      }

      // 6. SPIDER-MAN (6 mekanik Jaring penuh!)
      if (id === 'spider_man') {
        const res = this.castWebbing(eng, f, opp, angle, baseDmg, castId, isUlt);
        return res ? res.label : (isUlt ? 'MAXIMUM SPIDER' : 'SPIDER BARRAGE');
      }

      // 7. DEADPOOL (Rentetan tembakan & terjangan katana)
      if (id === 'deadpool') {
        const hold = this._spawnVolley(f, opp, angle, {
          count: isUlt ? 6 : 4, interval: 0.06, totalDmg: baseDmg * (isUlt ? 0.52 : 1.0),
          tier, elem: 'tech', color: '#facc15', sec: '#ffffff',
          speed: 860 * pMul, r: 7, sfxName: 'basic', castId
        });
        if (isUlt) {
          this._spawnRush(f, opp, {
            speed: 900, dur: 0.34, hitsLeft: 2, dmgEach: baseDmg * 0.32, tier: 'ult',
            status: 'bleed', castId, kbX: 620, kbY: -280, tumble: true,
            color: '#ef4444', sec: '#ffffff', smear: true
          });
        }
        f.castHoldTimer = hold;
        return isUlt ? '4TH WALL BREAK' : 'BANG BANG';
      }

      // 8. WOLVERINE (Terjangan cakar beruntun + bleed)
      if (id === 'wolverine') {
        this._spawnRush(f, opp, {
          speed: isUlt ? 940 : 740, dur: isUlt ? 0.40 : 0.32,
          hitsLeft: isUlt ? 3 : 2,
          dmgEach: (baseDmg * (isUlt ? 1.15 : 1.0)) / (isUlt ? 3 : 2),
          tier, status: 'bleed', castId,
          kbX: isUlt ? 640 : 340, kbY: isUlt ? -320 : -140,
          tumble: isUlt, color: '#facc15', sec: '#ffffff', smear: true
        });
        return isUlt ? 'WEAPON X' : 'TORNADO CLAW';
      }

      // 9. BLACK PANTHER (Ledakan kinetik kostum vibranium)
      if (id === 'black_panther') {
        const r = isUlt ? 310 : 215;
        if (dist > 140) f.vx += dir * (isUlt ? 540 : 380);
        eng.playSfx(isUlt ? 'slam' : 'burst', { pitch: 0.9, vol: 0.95 });
        if (eng.fx) {
          eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 14, r1: r, color: '#a855f7', lw: isUlt ? 7 : 5, life: 0.36 });
          eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 10, r1: r * 0.65, color: '#f5d0fe', lw: 3, life: 0.28 });
          eng.fx.spawnBurst(fc.x, fc.y, '#a855f7', '#e9d5ff', isUlt ? 24 : 14, { spdMin: 160, spdMax: 520, shape: 'spark' });
          if (isUlt && !eng.isMiniDuel) eng.fx.addShake(11);
        }
        if (opp && !opp.dead && dist <= r + radiusOf(opp)) {
          eng._dealDamage(f, opp, baseDmg * (isUlt ? 1.1 : 1.0), {
            tier, elem: 'wave', status: 'none', castId, isMelee: true,
            angle: dir === 1 ? -0.3 : Math.PI + 0.3,
            kbX: dir * (isUlt ? 860 : 540), kbY: isUlt ? -420 : -240,
            hitstop: isUlt ? 0.08 : 0.045, impact: isUlt,
            breakFlight: isUlt ? 1.4 : 0.85, triggersTumble: isUlt
          });
        }
        return isUlt ? 'BAST WRATH' : 'KINETIC PULSE';
      }

      // 10. BATMAN (Batarang & bom asap)
      if (id === 'batman') {
        if (eng.fx) {
          eng.fx.spawnLandingDust(f.x, eng.floorY, 1.5, 'rgba(148,163,184,0.65)');
          eng.fx.spawnBurst(fc.x, fc.y, '#475569', '#cbd5e1', 14, { spdMin: 60, spdMax: 240, sizeMax: 8 });
        }
        f.invulnTimer = Math.max(f.invulnTimer || 0, 0.26);
        const hold = this._spawnVolley(f, opp, angle, {
          count: isUlt ? 5 : 3, interval: 0.06, totalDmg: baseDmg * (isUlt ? 0.56 : 1.0),
          tier, elem: 'tech', color: '#94a3b8', sec: '#f8fafc',
          weaponType: 'batarang', speed: 800 * pMul, r: 12, sfxName: 'throw', castId
        });
        if (isUlt && opp && !opp.dead) {
          f.x = clamp(opp.x - (opp.facing || 1) * 96, 40, (eng.worldW || 2200) - 40);
          f.y = clamp(opp.y, 114, eng.floorY || 900);
          f.grounded = f.y >= (eng.floorY || 900) - 1;
          f.facing = opp.x >= f.x ? 1 : -1;
          eng.playSfx('vanish');
          if (eng.fx) eng.fx.spawnLandingDust(f.x, eng.floorY, 1.4, 'rgba(148,163,184,0.7)');
          this._spawnRush(f, opp, {
            speed: 780, dur: 0.28, dmgEach: baseDmg * 0.5, tier: 'ult',
            status: 'blind', castId, kbX: 640, kbY: -340, tumble: true,
            color: '#94a3b8', sec: '#ffffff', smear: true
          });
        }
        f.castHoldTimer = hold;
        return isUlt ? 'KNIGHTFALL' : 'SMOKE AMBUSH';
      }

      // 11. SUPERDEDE (Serudukan bahu khas)
      if (id === 'superdede') {
        this._spawnRush(f, opp, {
          speed: isUlt ? 920 : 740, dur: isUlt ? 0.38 : 0.30,
          dmgEach: baseDmg * (isUlt ? 1.12 : 1.0), tier, castId,
          kbX: isUlt ? 880 : 540, kbY: isUlt ? -420 : -220,
          tumble: isUlt, color: '#f97316', sec: '#fde047', smear: true,
          onHit: () => {
            if (isUlt && eng.fx) eng.fx.spawnCrater(f.x + dir * 24, eng.floorY, 76, { glowColor: '#f97316' });
          }
        });
        return isUlt ? 'SUPER DEDE!' : 'JURUS BAKSO';
      }

      // 12. SEPATU SUPER (Tendangan kilat & Meteor Kick)
      if (id === 'sepatu_super') {
        if (eng.fx) eng.fx.spawnSonicBoom(fc.x, fc.y, dir === 1 ? 0 : Math.PI, '#38bdf8', isUlt ? 1.3 : 0.9);
        this._spawnRush(f, opp, {
          speed: isUlt ? 1040 : 840, dur: isUlt ? 0.36 : 0.28,
          hitsLeft: isUlt ? 2 : 1,
          dmgEach: (baseDmg * (isUlt ? 1.12 : 1.0)) / (isUlt ? 2 : 1),
          tier, castId, kbX: isUlt ? 860 : 520, kbY: isUlt ? -400 : -220,
          tumble: isUlt, color: '#38bdf8', sec: '#ffffff', smear: true
        });
        return isUlt ? 'METEOR KICK' : 'SPRINT TURBO';
      }

      // 13. ASHIAPMAN (Tinju & terjangan kinetik tanpa sihir)
      if (id === 'ashiapman') {
        if (eng.fx) eng.fx.spawnRing({ x: fc.x, y: fc.y, r0: 10, r1: 88, color: '#ef4444', lw: 4, life: 0.24 });
        this._spawnRush(f, opp, {
          speed: isUlt ? 960 : 760, dur: isUlt ? 0.36 : 0.28,
          dmgEach: baseDmg * (isUlt ? 1.12 : 1.0), tier, castId,
          kbX: isUlt ? 880 : 540, kbY: isUlt ? -420 : -240,
          tumble: isUlt, color: '#ef4444', sec: '#fde047', smear: true
        });
        return isUlt ? 'ASHIAP SMASH!' : 'ASHIAP PUNCH';
      }

      // 14. GENERIC OC LEVEL I (Tech / Jaring / Fisik murni)
      if (hasGadget(f, 'tech')) {
        if (!isUlt) {
          const res = this.castSignature(eng, f, opp, 'tech', angle, baseDmg, castId);
          return res ? res.label : 'TECH STRIKE';
        }
        const org = getOriginFor(f, 'ult');
        eng._fireBeam(f, opp, org, leadAngle(f, opp, org, 1400, angle), 40, baseDmg * 1.05, 'ult', 'tech', false, { castId });
        f.castHoldTimer = 0.4;
        return eng._getSkillLabel(f, tier, 'tech');
      }
      if (hasGadget(f, 'webbing')) {
        const res = this.castWebbing(eng, f, opp, angle, baseDmg, castId, isUlt);
        return res ? res.label : (isUlt ? 'WEB OVERDRIVE' : 'WEB BARRAGE');
      }
      this._spawnRush(f, opp, {
        speed: isUlt ? 900 : 720, dur: isUlt ? 0.36 : 0.28,
        dmgEach: baseDmg * (isUlt ? 1.1 : 1.0), tier, castId,
        kbX: isUlt ? 820 : 500, kbY: isUlt ? -380 : -220,
        tumble: isUlt, color: f.aura || '#ffffff', sec: f.accent || '#ffffff', smear: true
      });
      return isUlt ? 'HANTAMAN PUNCAK' : 'TERJANGAN FISIK';
    }

    // ==================== UPDATE ====================
    update(eng, dt) {
      this.time += dt;
      const floorY = eng.floorY || 900;
      const worldW = eng.worldW || 2200;

      // 0. Update visual explosions & tethers
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        this.explosions[i].timer -= dt;
        if (this.explosions[i].timer <= 0) this.explosions.splice(i, 1);
      }
      for (let i = this.tethers.length - 1; i >= 0; i--) {
        this.tethers[i].timer -= dt;
        if (this.tethers[i].timer <= 0) this.tethers.splice(i, 1);
      }

      // 1. Update channels (B2, B3, RUSH, TK_*, WEB_*)
      const chanSnap = this.channels.slice();
      for (let i = chanSnap.length - 1; i >= 0; i--) {
        const ch = chanSnap[i];
        if (!ch || this.channels.indexOf(ch) === -1) continue;
        const owner = ch.owner;
        const isMoveCh = ch.kind === 'RUSH' || ch.kind === 'WEB_SWING';
        if (!owner || owner.dead || owner.stunTimer > 0 || (!isMoveCh && owner.hitstunTimer > 0.16) || owner.tumble) {
          if (ch.victim) this._releaseHeld(ch.victim, true);
          if (ch.kind === 'WEB_SWING' && owner && owner.special && owner.special.type === 'web_swing') owner.special = null;
          if (ch.zone && ch.zone.phase === 'active') ch.zone.timer = 0;
          this._removeChannel(ch);
          continue;
        }
        ch.timer -= dt;
        const opp = owner.side === 'p1' ? eng.p2 : eng.p1;

        if (ch.kind === 'B2') {
          const z = ch.zone;
          if (!z || z.timer <= 0) { this._removeChannel(ch); continue; }
          const org = getOriginFor(owner, 'sig');
          z.x = org.x;
          z.y = org.y;
          if (opp && !opp.dead) {
            const oc = centerOf(opp);
            const desired = Math.atan2(oc.y - org.y, oc.x - org.x);
            if (Math.cos(desired) * owner.facing > -0.15) {
              z.angle = z.angle + normAngle(desired - z.angle) * clamp(dt * 12, 0, 1);
            }
          }
        } else if (ch.kind === 'B3') {
          ch.tickTimer -= dt;
          if (ch.tickTimer <= 0 && ch.left > 0) {
            ch.tickTimer = ch.interval;
            ch.left -= 1;
            const org = getOriginFor(owner, ch.tier || 'sig');
            const aimA = leadAngle(owner, opp, org, ch.speed, ch.angle);
            const spread = ((ch.left % 2 === 0 ? 1 : -1) * 0.065 + (Math.random() - 0.5) * 0.04) * (ch.spreadMul !== undefined ? ch.spreadMul : 1);
            const kind = ch.elem === 'ice' || ch.elem === 'light' ? 'shard'
              : (ch.elem === 'water' || ch.elem === 'wave' || ch.elem === 'shadow' ? 'wave' : null);
            eng._spawnProj(owner, {
              x: org.x, y: org.y, angle: aimA + spread, speed: ch.speed,
              r: ch.r || 10, dmg: ch.dmgEach, power: 1.7,
              tier: ch.tier || 'sig', elem: ch.elem, castId: ch.castId,
              weaponType: ch.weaponType || null, kind,
              color: ch.color, sec: ch.sec,
              homing: ch.homing, kb: 170, life: 2.2
            });
            eng.playSfx(ch.sfxName || (ch.elem === 'lightning' || ch.elem === 'light' ? 'beam' : 'basic'), {
              pitch: 1.12 + (ch.total - ch.left) * 0.04, vol: 0.52
            });
          }
          if (ch.left <= 0 || ch.timer <= 0) this._removeChannel(ch);
        } else if (ch.kind === 'RUSH') {
          owner.vx = ch.dir * ch.speed;
          if (!owner.grounded && !owner.flying && opp && !opp.dead) {
            owner.vy = clamp((opp.y - owner.y) * 5, -360, 420);
          }
          ch.afterTimer -= dt;
          if (ch.afterTimer <= 0 && eng.fx && owner.skel) {
            ch.afterTimer = 0.032;
            eng.fx.spawnAfterimage(owner.skel, ch.color, { life: 0.18 });
          }
          if (ch.hitCd > 0) ch.hitCd -= dt;
          if (ch.hitsLeft > 0 && ch.hitCd <= 0 && opp && !opp.dead) {
            const fc = centerOf(owner);
            const oc = centerOf(opp);
            if (Math.hypot(oc.x - fc.x, oc.y - fc.y) <= radiusOf(owner) + radiusOf(opp) + 42) {
              ch.hitsLeft -= 1;
              ch.hitCd = 0.10;
              if (eng.fx && ch.smear) {
                const mid = ch.dir === 1 ? 0 : Math.PI;
                eng.fx.spawnSmear(fc.x, fc.y, mid - 1.2, mid + 1.2, 84 * (owner.scale || 1), ch.color, ch.sec, { thickness: 26, life: 0.16 });
              }
              const hit = eng._dealDamage(owner, opp, ch.dmgEach, {
                tier: ch.tier, elem: ch.elem, status: ch.status, castId: ch.castId,
                isMelee: true, angle: ch.dir === 1 ? -0.2 : Math.PI + 0.2,
                kbX: ch.dir * (ch.hitsLeft === 0 ? ch.kbX : ch.kbX * 0.32),
                kbY: ch.hitsLeft === 0 ? ch.kbY : -80,
                hitstop: ch.hitsLeft === 0 ? (ch.tier === 'ult' ? 0.08 : 0.045) : 0.02,
                impact: ch.hitsLeft === 0 && ch.tier === 'ult',
                breakFlight: ch.hitsLeft === 0 ? (ch.tier === 'ult' ? 1.4 : 0.8) : 0,
                triggersTumble: ch.hitsLeft === 0 && ch.tumble
              });
              if (hit && ch.onHit) ch.onHit();
              if (ch.hitsLeft <= 0) {
                owner.vx *= 0.28;
                ch.timer = 0;
              }
            }
          }
          if (ch.timer <= 0) {
            owner.vx *= 0.45;
            this._removeChannel(ch);
          }
        } else if (ch.kind === 'TK_DEBRIS') {
          if (ch.phase === 'hover') {
            if (ch.timer <= 0) { ch.phase = 'fire'; ch.timer = 1.4; }
          } else {
            ch.tickTimer -= dt;
            if (ch.tickTimer <= 0) {
              ch.tickTimer = ch.fireInterval;
              const nextR = ch.rocks.find((r) => !r.fired);
              if (nextR) {
                nextR.fired = true;
                const sx = owner.x + nextR.ox;
                const sy = owner.y + nextR.oy;
                const aim = leadAngle(owner, opp, { x: sx, y: sy }, ch.speed, owner.facing === 1 ? 0 : Math.PI);
                eng._spawnProj(owner, {
                  x: sx, y: sy, angle: aim, speed: ch.speed,
                  r: nextR.r, dmg: ch.dmgEach, power: 2.2,
                  tier: ch.tier, elem: 'telekinesis', castId: ch.castId,
                  weaponType: 'rock', color: ch.color, sec: ch.sec,
                  homing: 1.5, kb: 220, life: 2.2, onHitEffect: 'tk_debris'
                });
                eng.playSfx('throw', { pitch: 1.25, vol: 0.72 });
                if (eng.fx) eng.fx.spawnRing({ x: sx, y: sy, r0: 4, r1: 28, color: ch.color, lw: 2.5, life: 0.18 });
              } else {
                this._removeChannel(ch);
              }
            }
          }
        } else if (ch.kind === 'TK_SLAB') {
          const u = 1 - clamp(ch.timer / Math.max(0.01, ch.maxTimer), 0, 1);
          ch.y = lerp(floorY - 12, ch.targetY, 1 - Math.pow(1 - u, 3));
          if (ch.timer <= 0) {
            const aim = leadAngle(owner, opp, { x: ch.x, y: ch.y }, ch.speed, ch.dir === 1 ? 0 : Math.PI);
            eng._spawnProj(owner, {
              x: ch.x, y: ch.y, angle: aim, speed: ch.speed,
              r: 28, dmg: ch.dmg, power: 4.5,
              tier: ch.tier, elem: 'telekinesis', castId: ch.castId,
              weaponType: 'rock', color: ch.color, sec: ch.sec,
              gravity: 220, kb: 580, life: 2.6, bigBoom: true, onHitEffect: 'tk_slab'
            });
            eng.playSfx('tk_push', { pitch: 0.82, vol: 1.0 });
            if (eng.fx) eng.fx.spawnRing({ x: ch.x, y: ch.y, r0: 10, r1: 68, color: ch.color, lw: 4, life: 0.25 });
            this._removeChannel(ch);
          }
        } else if (ch.kind === 'TK_LIFT') {
          const v = ch.victim;
          if (!v || v.dead) { this._removeChannel(ch); continue; }
          if (!v.special || v.special.type !== 'tk_held') {
            v.special = { type: 'tk_held', pose: 'limp', rot: 0, ttl: 1.6 };
          }
          v.special.ttl = Math.max(0.2, (v.special.ttl || 1) - dt);
          ch.t += dt;
          const liftDur = 0.26;
          const holdDur = 0.42;
          const slamDur = 0.14;
          if (ch.t < liftDur) {
            const u = ch.t / liftDur;
            v.x = lerp(ch.sx, ch.tx, u);
            v.y = lerp(ch.sy, ch.peakY, 1 - Math.pow(1 - u, 3));
            v.special.rot = u * ch.dir * 38;
          } else if (ch.t < liftDur + holdDur) {
            v.x = ch.tx + Math.sin(this.time * 28) * 4;
            v.y = ch.peakY + Math.sin(this.time * 16) * 5;
            v.special.rot = ch.dir * (38 + Math.sin(this.time * 22) * 14);
          } else {
            const u = clamp((ch.t - liftDur - holdDur) / slamDur, 0, 1);
            v.x = lerp(ch.tx, ch.slamX, u);
            v.y = lerp(ch.peakY, floorY, u * u);
            v.special.rot = lerp(ch.dir * 38, ch.dir * 115, u);
            if (!ch.slammed && u >= 0.95) {
              ch.slammed = true;
              this._releaseHeld(v, true);
              v.y = floorY;
              v.grounded = true;
              v.downT = Math.max(v.downT || 0, (v.mastery || 0) >= 2 ? 0.58 : 0.9);
              eng.playSfx('sorc_boom', { pitch: 0.72, vol: 1.1 });
              this.spawnExplosion(eng, v.x, floorY - 8, 175, ch.color, ch.sec, {
                shake: 14, shakeY: 320, flash: 0.18, impulse: true
              });
              if (eng.fx) {
                eng.fx.spawnCrater(v.x, floorY, 108, { glowColor: ch.color });
                eng.fx.spawnDebris(v.x, floorY, 14, { spdMin: 180, spdMax: 520 });
              }
              eng._dealDamage(owner, v, ch.dmg, {
                tier: ch.tier, elem: 'telekinesis', castId: ch.castId, isMelee: false,
                angle: Math.PI * 0.5, kbX: ch.dir * 320, kbY: -220,
                hitstop: 0.065, impact: true, breakFlight: 1.4
              });
              this._removeChannel(ch);
            }
          }
        } else if (ch.kind === 'WEB_COCOON') {
          const v = ch.victim;
          if (!v || v.dead) { this._removeChannel(ch); continue; }
          if (!v.special || v.special.type !== 'web_cocoon') {
            v.special = { type: 'web_cocoon', pose: 'cocoon', rot: 0, ttl: 1.1 };
          }
          v.special.ttl = Math.max(0.15, (v.special.ttl || 1) - dt);
          ch.t += dt;
          v.x = ch.anchorX + Math.sin(ch.t * 9) * 14;
          v.y = ch.hangY + Math.cos(ch.t * 9) * 4;
          v.vx = 0; v.vy = 0; v.grounded = false;
          v.special.rot = Math.sin(ch.t * 9) * 14;
          if (ch.t >= ch.dur) {
            this._releaseHeld(v, true);
            v.vy = 320;
            v.vx = (v.x >= owner.x ? 1 : -1) * 180;
            eng.playSfx('web_trap', { pitch: 0.82, vol: 0.9 });
            this.spawnExplosion(eng, v.x, v.y - 34, 82, '#f8fafc', '#38bdf8', { shake: 5 });
            eng._dealDamage(owner, v, ch.dmg, {
              tier: ch.tier, elem: 'webbing', castId: ch.castId, isMelee: false,
              angle: Math.PI * 0.5, kbX: (v.x >= owner.x ? 1 : -1) * 260, kbY: 240,
              hitstop: 0.04, breakFlight: 0.9
            });
            this._removeChannel(ch);
          }
        } else if (ch.kind === 'WEB_SWING') {
          ch.t += dt;
          const u = clamp(ch.t / ch.dur, 0, 1);
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const ang = lerp(ch.startA, ch.endA, ease);
          const nx = clamp(ch.anchorX + Math.cos(ang) * ch.rad, 40, worldW - 40);
          const ny = clamp(ch.anchorY + Math.sin(ang) * ch.rad + 40, 110, floorY - 12);
          owner.vx = (nx - owner.x) / Math.max(0.008, dt);
          owner.vy = (ny - owner.y) / Math.max(0.008, dt);
          owner.x = nx;
          owner.y = ny;
          owner.grounded = false;
          if (owner.special && owner.special.type === 'web_swing') {
            owner.special.rot = clamp((ang - Math.PI * 0.5) * -42, -38, 38);
            owner.special.ttl = Math.max(0.15, (owner.special.ttl || 0.9) - dt);
          }
          ch.afterTimer -= dt;
          if (ch.afterTimer <= 0 && eng.fx && owner.skel) {
            ch.afterTimer = 0.032;
            eng.fx.spawnAfterimage(owner.skel, owner.aura || '#ef4444', { life: 0.18 });
          }
          if (!ch.hitDone && opp && !opp.dead) {
            const fc = centerOf(owner);
            const oc = centerOf(opp);
            if (Math.hypot(oc.x - fc.x, oc.y - fc.y) <= radiusOf(owner) + radiusOf(opp) + 48) {
              ch.hitDone = true;
              eng.playSfx('heavy', { vol: 1.05 });
              this.spawnExplosion(eng, oc.x, oc.y, 105, '#f8fafc', owner.aura || '#ef4444', { shake: 9 });
              if (eng.fx) {
                const mid = ch.dir === 1 ? 0 : Math.PI;
                eng.fx.spawnSmear(fc.x, fc.y, mid - 1.1, mid + 1.1, 88, owner.aura || '#ef4444', '#ffffff', { thickness: 28, life: 0.18 });
              }
              eng._dealDamage(owner, opp, ch.dmg, {
                tier: ch.tier, elem: 'webbing', castId: ch.castId, isMelee: true,
                angle: ch.dir === 1 ? -0.25 : Math.PI + 0.25,
                kbX: ch.dir * 680, kbY: -360,
                hitstop: 0.055, impact: true, breakFlight: 1.1, triggersTumble: true
              });
            }
          }
          if (u >= 1) {
            if (owner.special && owner.special.type === 'web_swing') owner.special = null;
            owner.vx = clamp(owner.vx * 0.45, -420, 420);
            owner.vy = Math.min(owner.vy * 0.35, -180);
            this._removeChannel(ch);
          }
        }
      }

      // 2. Update 3-phase zones
      const zoneSnap = this.zones.slice();
      for (let i = zoneSnap.length - 1; i >= 0; i--) {
        const z = zoneSnap[i];
        if (!z || this.zones.indexOf(z) === -1) continue;
        z.timer -= dt;
        const target = z.ownerSide === 'p1' ? eng.p2 : eng.p1;

        if (z.kind === 'B2') {
          if (z.timer <= 0) { this._removeZone(z); continue; }
          z.tickTimer -= dt;
          if (z.tickTimer <= 0) {
            z.tickTimer = z.tickInterval;
            if (eng.fx && Math.random() < 0.9) {
              const pa = z.angle + (Math.random() - 0.5) * z.halfAngle * 1.5;
              const pr = 36 + Math.random() * (z.range - 48);
              const bShape = elemShapeOf(z.elem);
              eng.fx.spawnBurst(z.x + Math.cos(pa) * pr, z.y + Math.sin(pa) * pr, z.color, z.sec, z.elem === 'fire' ? 4 : 3, {
                angle: z.angle, spread: z.halfAngle * 1.4, spdMin: 80, spdMax: 280,
                sizeMin: bShape === 'flame' ? 4.5 : 2.2, sizeMax: bShape === 'flame' ? 10.5 : 4.8,
                ay: bShape === 'flame' ? -110 : (bShape === 'drop' ? 320 : 0),
                shape: bShape
              });
            }
            if (target && !target.dead) {
              const tc = centerOf(target);
              const dx = tc.x - z.x;
              const dy = tc.y - z.y;
              const dist = Math.hypot(dx, dy);
              if (dist <= z.range + radiusOf(target)) {
                const diff = Math.abs(normAngle(Math.atan2(dy, dx) - z.angle));
                if (diff <= z.halfAngle + 0.16) {
                  eng._dealDamage(z.owner, target, z.dmgPerTick, {
                    tier: 'sig', elem: z.elem, castId: z.castId,
                    isMelee: false, angle: z.angle,
                    kbX: Math.cos(z.angle) * (z.elem === 'wave' || z.elem === 'water' ? 210 : 120),
                    kbY: Math.sin(z.angle) * 60 - 20,
                    hitstop: 0.01
                  });
                }
              }
            }
          }
          continue;
        }

        // Void gentle pull during telegraph & active
        if (z.pull && target && !target.dead && z.phase !== 'residue') {
          const tc = centerOf(target);
          const dx = z.x - tc.x;
          const d = Math.abs(dx);
          if (d > 14 && d < 240) {
            target.vx += Math.sign(dx) * (1 - d / 240) * z.pull * dt;
          }
        }

        if (z.phase === 'telegraph') {
          if (z.timer <= 0) {
            z.phase = 'active';
            z.timer = z.activeDur;
            z.maxTimer = z.activeDur;
            if (z.kind === 'TK_LIFT_TELE') {
              const v = z.victim;
              if (v && !v.dead && Math.abs(v.x - z.x) <= z.r + radiusOf(v) + 18 && this.canApplyCC(v) && z.owner && !z.owner.dead) {
                const dir = v.x >= z.owner.x ? 1 : -1;
                v.special = { type: 'tk_held', pose: 'limp', rot: 0, ttl: 1.5 };
                v.attack = null; v.castTimer = 0; v.dashing = false; v.flying = false; v.grounded = false;
                this.channels.push({
                  kind: 'TK_LIFT', ownerSide: z.ownerSide, owner: z.owner, victim: v,
                  color: z.color, sec: z.sec, castId: z.castId, tier: z.tier, dir,
                  sx: v.x, sy: v.y,
                  tx: clamp(z.owner.x + dir * 130, 80, worldW - 80),
                  peakY: Math.max(180, floorY - 290),
                  slamX: clamp(z.owner.x + dir * 210, 80, worldW - 80),
                  dmg: z.dmg, t: 0, slammed: false, timer: 1.4
                });
                eng.playSfx('tk_grip', { pitch: 0.85, vol: 1.05 });
              }
              this._removeZone(z);
              continue;
            } else if (z.kind === 'W_COCOON_TELE') {
              const v = z.victim;
              if (v && !v.dead && Math.abs(v.x - z.x) <= z.r + radiusOf(v) + 18 && this.canApplyCC(v) && z.owner && !z.owner.dead) {
                v.special = { type: 'web_cocoon', pose: 'cocoon', rot: 0, ttl: 1.1 };
                v.attack = null; v.castTimer = 0; v.dashing = false; v.flying = false; v.grounded = false;
                this.channels.push({
                  kind: 'WEB_COCOON', ownerSide: z.ownerSide, owner: z.owner, victim: v,
                  anchorX: v.x, hangY: Math.max(220, floorY - 190),
                  dmg: z.dmg, tier: z.tier, castId: z.castId,
                  t: 0, dur: 0.78, timer: 1.0
                });
                eng.playSfx('web_trap', { pitch: 0.9, vol: 1.05 });
                if (eng.fx) eng.fx.spawnText(v.x, v.y - 72, 'KEPOMPONG!', '#f8fafc', { size: 12, life: 0.55 });
              }
              this._removeZone(z);
              continue;
            } else if (z.kind === 'W_TRAP') {
              eng.playSfx('web_trap', { pitch: 1.2, vol: 0.55 });
            } else if (z.kind === 'G1') {
              eng.playSfx(z.elem === 'lightning' || z.elem === 'light' ? 'beam' : 'sorc_pillar', {
                pitch: z.elem === 'ice' ? 1.25 : 0.95, vol: 0.90, elem: z.elem, x: z.x
              });
              this.spawnExplosion(eng, z.x, floorY - 14, 96, z.color, z.sec, { shake: 5, sparksMul: 0.16, elem: z.elem });
              if (eng.fx) eng.fx.spawnLandingDust(z.x, floorY, 1.15);
            } else if (z.kind === 'G2') {
              eng.playSfx(z.elem === 'tech' ? 'burst' : 'whoosh', { pitch: 0.82, vol: 0.9, elem: z.elem, x: z.x });
              this.spawnExplosion(eng, z.x, floorY - 10, 68, z.color, z.sec, { elem: z.elem });
            } else if ((z.kind === 'L1' || z.kind === 'L2') && (z.isBolt || z.isSkyBeam)) {
              this._triggerSkyImpact(eng, z, target);
            } else if (z.kind === 'L1' && !z.isBolt && !z.isSkyBeam) {
              eng.playSfx('sorc_meteor', { pitch: 0.88, vol: 0.95, elem: z.elem, x: z.x });
            }
          }
        } else if (z.phase === 'active') {
          if (z.kind === 'W_TRAP') {
            if (!z.hitDone && target && !target.dead) {
              const alt = floorY - (target.y || floorY);
              if (Math.abs((target.x || 0) - z.x) <= z.r + radiusOf(target) * 0.7 && alt <= 36) {
                z.hitDone = true;
                z.timer = 0;
                this.applyWebBind(eng, target, 0.78);
                this.spawnExplosion(eng, z.x, floorY - 14, 84, '#f8fafc', '#38bdf8', { shake: 4 });
                eng._dealDamage(z.owner, target, z.dmg, {
                  tier: z.tier, elem: 'webbing', castId: z.castId, isMelee: false,
                  angle: -Math.PI * 0.5, kbX: 0, kbY: 0, hitstop: 0.025
                });
              }
            }
          } else if (z.kind === 'G1') {
            if (eng.fx && !eng.headless && Math.random() < 12 * dt) {
              const pShape = elemShapeOf(z.elem);
              eng.fx.spawnParticle({
                x: z.x + (Math.random() - 0.5) * z.r * 1.15,
                y: floorY - Math.random() * z.h * 0.65,
                vx: (Math.random() - 0.5) * 90,
                vy: -80 - Math.random() * 140,
                ay: pShape === 'flame' ? -120 : (pShape === 'drop' ? 380 : 0),
                size: pShape === 'flame' ? (5 + Math.random() * 6) : (2.5 + Math.random() * 3.5),
                sizeEnd: 0, color: z.color, sec: z.sec,
                life: 0.22 + Math.random() * 0.24, shape: pShape
              });
            }
            if (!z.hitDone && target && !target.dead) {
              const tc = centerOf(target);
              if (Math.abs(tc.x - z.x) <= z.r + radiusOf(target) * 0.8 && tc.y >= floorY - z.h - radiusOf(target)) {
                z.hitDone = true;
                eng._dealDamage(z.owner, target, z.dmg, {
                  tier: 'sig', elem: z.elem, castId: z.castId,
                  status: z.elem === 'tech' ? 'burn' : undefined,
                  isMelee: false, angle: -Math.PI * 0.5,
                  kbX: (tc.x >= z.x ? 1 : -1) * 180, kbY: -360,
                  hitstop: 0.024, breakFlight: 0.55
                });
              }
            }
          } else if (z.kind === 'G2') {
            z.x += z.dir * z.speed * dt;
            z.trailTimer -= dt;
            if (z.trailTimer <= 0 && eng.fx) {
              z.trailTimer = 0.045;
              const gShape = elemShapeOf(z.elem);
              eng.fx.spawnBurst(z.x, floorY - 14, z.color, z.sec, z.elem === 'fire' ? 4 : 3, {
                angle: -Math.PI * 0.5, spread: 1.5, spdMin: 55, spdMax: 220,
                sizeMin: gShape === 'flame' ? 4.5 : 2.2, sizeMax: gShape === 'flame' ? 10 : 4.8,
                ay: gShape === 'flame' ? -120 : (gShape === 'drop' ? 380 : 0),
                shape: gShape
              });
            }
            if (!z.hitDone && target && !target.dead) {
              const tc = centerOf(target);
              const alt = floorY - (target.y || floorY);
              if (Math.abs(tc.x - z.x) <= z.r + radiusOf(target) * 0.78 && alt <= z.h + 16) {
                z.hitDone = true;
                eng._dealDamage(z.owner, target, z.dmg, {
                  tier: 'sig', elem: z.elem, castId: z.castId,
                  status: z.elem === 'tech' ? 'shock' : undefined,
                  isMelee: false, angle: z.dir === 1 ? -0.35 : Math.PI + 0.35,
                  kbX: z.dir * 380, kbY: -260,
                  hitstop: 0.03
                });
              }
            }
            if (z.x < 16 || z.x > worldW - 16) z.timer = 0;
          } else if ((z.kind === 'L1' || z.kind === 'L2') && !z.isBolt && !z.isSkyBeam) {
            const u = 1 - clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);
            z.objY = z.startY + (floorY - z.objR * 0.5 - z.startY) * (u * u);
            // Mid-air collision: pukul lawan yang sedang lompat/terbang di jalur jatuh!
            if (!z.impactDone && target && !target.dead) {
              const tc = centerOf(target);
              if (Math.hypot(tc.x - z.x, tc.y - z.objY) <= z.objR + radiusOf(target) + 12) {
                z.impactY = z.objY;
                this._triggerSkyImpact(eng, z, target);
              }
            }
            if (!z.impactDone && u >= 0.94) {
              this._triggerSkyImpact(eng, z, target);
            }
          }

          if (z.timer <= 0) {
            if ((z.kind === 'L1' || z.kind === 'L2') && !z.impactDone) {
              this._triggerSkyImpact(eng, z, target);
            }
            z.phase = 'residue';
            z.timer = z.residueDur;
            z.maxTimer = z.residueDur;
          }
        } else if (z.phase === 'residue') {
          if (z.timer <= 0) this._removeZone(z);
        }
      }
    }

    _triggerSkyImpact(eng, z, target) {
      z.impactDone = true;
      const isBig = z.kind === 'L1';
      const iy = z.impactY !== undefined ? z.impactY : z.y;
      eng.playSfx(z.isBolt || z.isSkyBeam ? 'beam' : 'sorc_boom', { pitch: isBig ? 0.68 : 1.18, vol: isBig ? 1.1 : 0.70, elem: z.elem, x: z.x });
      if (isBig && (z.isBolt || z.isSkyBeam)) eng.playSfx('sorc_boom', { pitch: 0.78, vol: 0.92, elem: z.elem, x: z.x });
      this.spawnExplosion(eng, z.x, iy - 10, isBig ? 195 : 88, z.color, z.sec, {
        shake: isBig ? 15 : 4, shakeY: isBig ? 320 : 80,
        flash: isBig ? 0.22 : 0, impulse: isBig, impact: isBig && !eng.isMiniDuel, elem: z.elem
      });
      if (eng.fx) {
        eng.fx.spawnElementHit(z.x, iy - 10, z.elem, isBig ? 2.1 : 1.05, Math.PI * 0.5);
        if (isBig && iy >= z.y - 40) {
          eng.fx.spawnCrater(z.x, z.y, 118, { glowColor: z.color });
          eng.fx.spawnDebris(z.x, z.y, 16, { spdMin: 200, spdMax: 560, sizeMax: 10 });
          eng.fx.spawnLandingDust(z.x, z.y, 1.75);
        }
        if (z.isBolt) {
          eng.fx.spawnBolt(z.x + (Math.random() - 0.5) * 34, z.y - 780, z.x, z.y - 6, z.color, z.sec, {
            lw: isBig ? 9 : 4.5, branches: isBig ? 5 : 2, life: isBig ? 0.34 : 0.2
          });
        }
      }
      if (!z.hitDone && target && !target.dead) {
        const tc = centerOf(target);
        const dx = Math.abs(tc.x - z.x);
        const dy = Math.abs(tc.y - iy);
        const hitOk = (z.isBolt || z.isSkyBeam)
          ? (dx <= z.r + radiusOf(target) * 0.72)
          : (dx <= z.r + radiusOf(target) * 0.82 && dy <= z.r + 76);
        if (hitOk) {
          z.hitDone = true;
          eng._dealDamage(z.owner, target, z.dmg, {
            tier: 'sig', elem: z.elem, castId: z.castId,
            isMelee: false, angle: Math.PI * 0.5,
            kbX: (tc.x >= z.x ? 1 : -1) * (isBig ? 460 : 210),
            kbY: isBig ? -380 : -140,
            hitstop: isBig ? 0.055 : 0.018,
            breakFlight: isBig ? 1.1 : 0.35,
            triggersTumble: isBig
          });
        }
      }
    }

    // ==================== RENDER: UNDERLAY (ASTRAL RUNE TELEGRAPH & RESIDUE) ====================
    _drawRuneEllipse(ctx, x, y, r, color, sec, elem, rot, alpha) {
      const sides = RUNE_SIDES[elem] || 0;
      const isStar = elem === 'void' || elem === 'cosmic';
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.22);
      ctx.globalAlpha = alpha;

      // Soft outer glow ring
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Dashed inner orbital ring
      ctx.strokeStyle = sec || color;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, -rot * 1.4, -rot * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Geometric polygon sigil
      if (sides >= 3) {
        ctx.strokeStyle = sec || color;
        ctx.lineWidth = 2.0;
        tracePoly(ctx, r * 0.9, sides, rot, isStar);
        ctx.stroke();
      } else {
        ctx.strokeStyle = sec || color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawUnderlay(ctx, isLight, floorY) {
      if (!this.zones.length) return;
      ctx.save();
      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (z.phase === 'telegraph') {
          const u = 1 - clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);
          const pulse = 0.78 + 0.22 * Math.sin(this.time * 24);
          const rot = this.time * (z.kind === 'L1' ? 2.4 : 3.2) + z.uid;

          // Soft ambient floor bloom
          drawGlow(ctx, z.x, floorY + 2, z.r * 1.25, z.color, (0.22 + u * 0.28) * (isLight ? 0.55 : 1));
          // Rotating Astral rune circle
          this._drawRuneEllipse(ctx, z.x, floorY + 2, z.r, z.color, z.sec, z.elem, rot, (0.42 + u * 0.48) * pulse);

          // Shrinking timing lock ring
          const lockR = Math.max(4, z.r * (1 - u * 0.82));
          ctx.save();
          ctx.translate(z.x, floorY + 2);
          ctx.scale(1, 0.22);
          ctx.globalAlpha = 0.55 + u * 0.4;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, lockR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // V15.5.1: Pilar panduan langit lembut meruncing organik + untaian wisp naik (0 gradasi)
          if (z.kind === 'L1' || z.kind === 'L2') {
            const bw = (z.kind === 'L1' ? z.r * 0.46 : z.r * 0.28) * (0.92 - u * 0.18);
            const bh = 540;
            ctx.save();
            ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
            ctx.globalAlpha = (0.08 + u * 0.16) * pulse;
            ctx.fillStyle = z.color;
            ctx.beginPath();
            ctx.moveTo(z.x - bw, floorY);
            ctx.quadraticCurveTo(z.x - bw * 0.45, floorY - bh * 0.55, z.x - bw * 0.12, floorY - bh);
            ctx.lineTo(z.x + bw * 0.12, floorY - bh);
            ctx.quadraticCurveTo(z.x + bw * 0.45, floorY - bh * 0.55, z.x + bw, floorY);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = (0.24 + u * 0.38) * pulse;
            ctx.strokeStyle = z.sec || '#ffffff';
            ctx.lineWidth = z.kind === 'L1' ? 2.2 : 1.4;
            ctx.setLineDash([14, 14]);
            ctx.beginPath(); ctx.moveTo(z.x, floorY); ctx.lineTo(z.x, floorY - bh); ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            for (let di = 0; di < 3; di++) {
              const dp = (this.time * 2.1 + di * 0.333 + z.uid * 0.1) % 1;
              const dy = floorY - dp * bh * 0.85;
              const dx = Math.sin(this.time * 5 + di * 2.2) * bw * 0.55;
              ctx.globalAlpha = Math.sin(dp * Math.PI) * 0.72 * pulse;
              ctx.beginPath();
              ctx.moveTo(z.x + dx, dy + 10);
              ctx.quadraticCurveTo(z.x + dx * 0.5, dy, z.x + dx * 0.8, dy - 12);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (z.phase === 'active' && z.kind === 'W_TRAP') {
          const pulse = 0.8 + 0.2 * Math.sin(this.time * 8);
          ctx.save();
          ctx.translate(z.x, floorY + 2);
          ctx.scale(1, 0.24);
          ctx.globalAlpha = 0.82 * pulse;
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2.2;
          for (let s = 0; s < 8; s++) {
            const a = (s / 8) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * z.r, Math.sin(a) * z.r); ctx.stroke();
          }
          for (const fR of [0.35, 0.68, 1.0]) {
            tracePoly(ctx, z.r * fR, 8, 0, false);
            ctx.stroke();
          }
          ctx.restore();
        } else if (z.phase === 'residue') {
          const k = clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);
          ctx.save();
          ctx.translate(z.x, floorY + 2);
          ctx.scale(1, 0.2);
          drawGlow(ctx, 0, 0, z.r * 1.2, z.elem === 'fire' || z.elem === 'shadow' ? '#140804' : z.color, k * (isLight ? 0.45 : 0.6));
          drawGlow(ctx, 0, 0, z.r * 0.72, z.color, k * 0.36);
          ctx.restore();
          this._drawRuneEllipse(ctx, z.x, floorY + 2, z.r * 0.86, z.color, z.sec, z.elem, z.uid, k * 0.28);
        }
      }
      ctx.restore();
    }

    // ==================== RENDER: OVERLAY (V15.5 FLAT CEL-SHADE 2D VFX — ZERO GRADIENTS) ====================
    drawOverlay(ctx, isLight, floorY, p1, p2) {
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (z.phase !== 'active') continue;
        const k = clamp(z.timer / Math.max(0.01, z.maxTimer), 0, 1);

        if (z.kind === 'TK_DOME') {
          ctx.save();
          ctx.translate(z.x, z.y);
          drawGlow(ctx, 0, 0, z.r * 1.45, z.color, 0.42 * k);
          ctx.globalAlpha = 0.78 * k;
          ctx.strokeStyle = z.sec;
          ctx.lineWidth = 3.2;
          tracePoly(ctx, z.r, 6, this.time * 2.5, false);
          ctx.stroke();
          ctx.globalAlpha = 0.56 * k;
          ctx.strokeStyle = z.color;
          ctx.lineWidth = 1.8;
          tracePoly(ctx, z.r * 0.82, 6, -this.time * 3.4, false);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.88 * k;
          for (let ci = 0; ci < 6; ci++) {
            const ca = this.time * 2.5 + (ci / 6) * Math.PI * 2;
            traceDiamond(ctx, Math.cos(ca) * z.r, Math.sin(ca) * z.r, 3.2, 3.2);
            ctx.fill();
          }
          ctx.restore();
          continue;
        }

        if (z.kind === 'B2') {
          // V15.5.1: SEMBURAN NATURAL ANIME 2D CEL-SHADE (TANPA SEGITIGA / KERUCUT LURUS!)
          const fl = 0.88 + 0.12 * Math.sin(this.time * 34 + z.uid);
          const rng = z.range * (0.94 + 0.06 * Math.sin(this.time * 22 + z.uid));
          const maxHW = Math.tan(z.halfAngle) * rng * 0.68;
          const ink = '#0b0a14';
          const el = z.elem;

          ctx.save();
          ctx.translate(z.x, z.y);
          ctx.rotate(z.angle);
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          drawGlow(ctx, rng * 0.25, 0, maxHW * 1.9, z.color, 0.42 * fl);
          drawGlow(ctx, rng * 0.62, 0, maxHW * 2.2, z.color, 0.30 * fl);
          drawGlow(ctx, 10, 0, 58 * fl, z.sec || '#ffffff', 0.78 * fl);

          if (el === 'fire') {
            const upDrift = -Math.cos(z.angle) * 28;
            const outerPuffs = [];
            const midPuffs = [];
            const corePuffs = [];
            const smokePuffs = [];
            const count = 11;
            for (let pi = 0; pi < count; pi++) {
              const ph = (this.time * (2.55 + (pi % 3) * 0.28) + z.uid * 0.3 + pi / count) % 1;
              const px = 14 + ph * (rng * 0.88);
              const spread = Math.sin(pi * 2.37 + this.time * 4.5) * maxHW * (0.28 + ph * 0.56);
              const py = spread + upDrift * ph * ph;
              const env = Math.sin(Math.pow(ph, 0.55) * Math.PI);
              const rad = (11 + maxHW * 0.54 * Math.pow(ph, 0.52)) * (0.42 + env * 0.72) * (0.85 + hash01(pi * 7.1 + z.uid) * 0.30);
              if (ph > 0.76) {
                smokePuffs.push({ x: px + 8, y: py + upDrift * 0.18, r: rad * 0.82 });
              }
              outerPuffs.push({ x: px, y: py, r: rad });
              if (ph < 0.84) midPuffs.push({ x: px - rad * 0.14, y: py * 0.74, r: rad * 0.72 });
              if (ph < 0.56) corePuffs.push({ x: px - rad * 0.22, y: py * 0.44, r: rad * 0.46 });
            }
            outerPuffs.push({ x: 8, y: 0, r: 16 * fl }, { x: 24, y: -4, r: 20 * fl }, { x: 24, y: 4, r: 20 * fl });
            midPuffs.push({ x: 10, y: 0, r: 12 * fl }, { x: 24, y: 0, r: 15 * fl });
            corePuffs.push({ x: 10, y: 0, r: 8.5 * fl });

            drawBillowPuffs(ctx, smokePuffs, '#0b0a14', 2.0, '#2a120b', '#140804', null, 0.52);
            drawBillowPuffs(ctx, outerPuffs, '#1c0503', 3.0, '#b91c1c', '#7f1d1d', null, 0.96);
            drawBillowPuffs(ctx, midPuffs, null, 0, '#f97316', '#ea580c', '#facc15', 0.98);
            drawBillowPuffs(ctx, corePuffs, null, 0, '#fef08a', null, '#fffbeb', 1.0);

            ctx.globalCompositeOperation = 'source-over';
            for (let li = 0; li < 4; li++) {
              const ph = (this.time * 3.4 + li * 0.25 + z.uid * 0.2) % 1;
              const lx = rng * (0.48 + ph * 0.54);
              const side = li % 2 === 0 ? -1 : 1;
              const ly = side * maxHW * (0.42 + ph * 0.35) + upDrift * ph;
              const sz = (12 + (li % 2) * 5) * (1 - ph * 0.45);
              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(Math.PI * 0.5 + side * 0.38);
              ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.95;
              traceFlame(ctx, 0, 0, sz, sz * 2.1, Math.sin(this.time * 24 + li) * 4, side * 4);
              ctx.strokeStyle = '#1c0503'; ctx.lineWidth = 2.4; ctx.stroke();
              ctx.fillStyle = li % 2 === 0 ? '#f97316' : '#facc15'; ctx.fill();
              ctx.restore();
            }
          } else if (el === 'lightning') {
            const tick = Math.floor(this.time * 22);
            const boltCnt = 4;
            for (let b = 0; b < boltCnt; b++) {
              const bSeed = z.uid * 13 + tick * 7.3 + b * 29.1;
              const endY = ((hash01(bSeed) * 2 - 1) * maxHW * (b === 0 ? 0.25 : 0.92));
              const endX = rng * (b === 0 ? 0.98 : (0.76 + hash01(bSeed + 3) * 0.24));
              const pts = buildSeededBolt(10, 0, endX, endY, b === 0 ? 28 : 22, 9, bSeed);
              const bFl = 0.68 + 0.32 * hash01(bSeed + 5);
              const lwBase = (b === 0 ? 6.2 : 3.4) * bFl;

              if (!isLight && b < 2) {
                const mp = pts[Math.floor(pts.length * 0.5)];
                drawGlow(ctx, mp.x, mp.y, lwBase * 9, z.color, 0.45 * bFl);
                drawGlow(ctx, endX, endY, lwBase * 10, '#ffffff', 0.55 * bFl);
              }
              ctx.beginPath();
              pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
              ctx.globalAlpha = 0.38 * bFl;
              ctx.strokeStyle = isLight ? ink : z.color;
              ctx.lineWidth = lwBase * 3.8;
              ctx.stroke();
              ctx.globalAlpha = 0.95 * bFl;
              ctx.strokeStyle = z.color;
              ctx.lineWidth = lwBase * 1.75;
              ctx.stroke();
              ctx.globalAlpha = 1.0 * bFl;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = Math.max(1.2, lwBase * 0.72);
              ctx.stroke();

              for (let sb = 0; sb < 2; sb++) {
                const sIdx = 2 + Math.floor(hash01(bSeed + 11 + sb * 4) * (pts.length - 4));
                const sp = pts[sIdx];
                const sa = (hash01(bSeed + 17 + sb * 5) * 2 - 1) * 1.15;
                const slen = rng * (0.16 + hash01(bSeed + 23 + sb * 6) * 0.20);
                const spts = buildSeededBolt(sp.x, sp.y, sp.x + Math.cos(sa) * slen, sp.y + Math.sin(sa) * slen, 12, 4, bSeed + sb * 41);
                ctx.beginPath();
                spts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
                ctx.globalAlpha = 0.78 * bFl;
                ctx.strokeStyle = z.color; ctx.lineWidth = lwBase * 0.95; ctx.stroke();
                ctx.globalAlpha = 0.96 * bFl;
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.8, lwBase * 0.42); ctx.stroke();
              }
            }
          } else if (el === 'water') {
            const phase = this.time * 14 + z.uid;
            ctx.globalCompositeOperation = 'source-over';
            traceWavyStream(ctx, rng * 0.94, 12, maxHW * 0.84, 14, 9.5, phase, 12, 10);
            ctx.strokeStyle = ink; ctx.lineWidth = 5.4; ctx.stroke();
            ctx.fillStyle = '#0369a1'; ctx.fill();
            traceWavyStream(ctx, rng * 0.90, 9, maxHW * 0.62, 12, 9.5, phase + 0.4, 12, 6);
            ctx.fillStyle = '#0ea5e9'; ctx.fill();
            traceWavyStream(ctx, rng * 0.80, 5.5, maxHW * 0.34, 9, 10.5, phase + 0.9, 10, 2);
            ctx.fillStyle = '#bae6fd'; ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
            for (let wi = 0; wi < 3; wi++) {
              const ph = (this.time * 3.8 + wi * 0.33) % 1;
              const wx0 = 24 + ph * rng * 0.62;
              const wy0 = (wi - 1) * maxHW * 0.28 + Math.sin(ph * 8 - phase) * 6;
              ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
              ctx.beginPath();
              ctx.moveTo(wx0, wy0);
              ctx.quadraticCurveTo(wx0 + 28, wy0 - 8, wx0 + 58, wy0 + 4);
              ctx.stroke();
            }
            const foam = [];
            for (let fi = 0; fi < 6; fi++) {
              const ph = (this.time * 4.2 + fi * 0.19) % 1;
              foam.push({
                x: rng * (0.72 + ph * 0.28),
                y: Math.sin(fi * 2.4 + this.time * 6) * maxHW * 0.68 + 8,
                r: (8 + (fi % 3) * 4.5) * (0.65 + Math.sin(ph * Math.PI) * 0.45)
              });
            }
            drawBillowPuffs(ctx, foam, ink, 2.2, '#e0f2fe', '#bae6fd', '#ffffff', 0.96);
          } else if (el === 'ice') {
            const mist = [];
            for (let mi = 0; mi < 10; mi++) {
              const ph = (this.time * 2.4 + z.uid * 0.2 + mi / 10) % 1;
              mist.push({
                x: 16 + ph * rng * 0.92,
                y: Math.sin(mi * 2.5 + this.time * 3.6) * maxHW * (0.25 + ph * 0.58),
                r: (10 + maxHW * 0.48 * ph) * (0.5 + Math.sin(ph * Math.PI) * 0.6)
              });
            }
            drawBillowPuffs(ctx, mist, '#164e63', 2.4, '#bae6fd', '#7dd3fc', '#ffffff', 0.84);
            ctx.globalCompositeOperation = 'source-over';
            for (let si = 0; si < 5; si++) {
              const ph = (this.time * 4.0 + si * 0.21 + z.uid * 0.3) % 1;
              const sx = 24 + ph * rng * 0.88;
              const sy = ((hash01(si * 9.3 + z.uid) * 2 - 1) * maxHW * 0.65) * ph;
              const sr = 7 + (si % 3) * 3.5;
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate((hash01(si * 5.1) - 0.5) * 0.45);
              ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.96;
              ctx.beginPath();
              ctx.moveTo(sr * 1.6, 0); ctx.lineTo(sr * 0.1, -sr * 0.55); ctx.lineTo(-sr * 1.2, -sr * 0.15);
              ctx.lineTo(-sr * 0.8, sr * 0.42); ctx.lineTo(sr * 0.3, sr * 0.48);
              ctx.closePath();
              ctx.strokeStyle = ink; ctx.lineWidth = 2.0; ctx.stroke();
              ctx.fillStyle = '#38bdf8'; ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.moveTo(sr * 1.6, 0); ctx.lineTo(sr * 0.1, -sr * 0.55); ctx.lineTo(-sr * 0.7, 0); ctx.closePath(); ctx.fill();
              ctx.restore();
            }
          } else if (el === 'shadow' || el === 'void') {
            const isVoid = el === 'void';
            const phase = this.time * (isVoid ? -14 : 12) + z.uid;
            ctx.globalCompositeOperation = 'source-over';
            traceWavyStream(ctx, rng * 0.92, 11, maxHW * 0.78, 16, 8.5, phase, 12, 0);
            ctx.strokeStyle = z.color; ctx.lineWidth = 4.6; ctx.stroke();
            ctx.fillStyle = '#090214'; ctx.fill();
            traceWavyStream(ctx, rng * 0.82, 6, maxHW * 0.42, 14, 10.5, phase + 1.4, 10, 0);
            ctx.fillStyle = isVoid ? '#2e1065' : '#1e052b'; ctx.fill();
            ctx.strokeStyle = z.sec || z.color; ctx.lineWidth = 2.2;
            for (let ri = 0; ri < 3; ri++) {
              const ph = (this.time * (isVoid ? -3.4 : 3.6) + ri * 0.33 + 10) % 1;
              const rx = 20 + ph * rng * 0.68;
              const ry = Math.sin(ph * 10 - phase + ri * 2) * maxHW * 0.38;
              ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.quadraticCurveTo(rx + 26, ry + (ri % 2 === 0 ? -12 : 12), rx + 54, ry);
              ctx.stroke();
            }
          } else {
            const phase = this.time * 16 + z.uid;
            ctx.globalCompositeOperation = 'source-over';
            traceWavyStream(ctx, rng * 0.94, 12, maxHW * 0.72, 10, 9.0, phase, 12, 0);
            ctx.strokeStyle = ink; ctx.lineWidth = 5.0; ctx.stroke();
            ctx.fillStyle = z.color; ctx.fill();
            traceWavyStream(ctx, rng * 0.88, 8.5, maxHW * 0.48, 8, 9.8, phase + 0.5, 10, 0);
            ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
            traceWavyStream(ctx, rng * 0.76, 5, maxHW * 0.24, 6, 11.0, phase + 1.1, 10, 0);
            ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
            for (let ri = 0; ri < 3; ri++) {
              const ph = (this.time * 4.2 + ri * 0.333) % 1;
              const rx = 22 + ph * rng * 0.76;
              const ry = lerp(12, maxHW * 0.68, ph);
              ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.85;
              ctx.beginPath(); ctx.ellipse(rx, Math.sin(ph * 9 - phase) * 6, 7 + ph * 8, ry, 0, 0, Math.PI * 2); ctx.stroke();
            }
          }

          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          ctx.globalAlpha = 0.95 * fl;
          ctx.fillStyle = z.color;
          traceStar4(ctx, 4, 0, 22 * fl, 30 * fl, 6 * fl);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          traceStar4(ctx, 4, 0, 12 * fl, 18 * fl, 3.5 * fl);
          ctx.fill();
          ctx.strokeStyle = z.sec || '#ffffff';
          ctx.lineWidth = 2.0;
          ctx.save(); ctx.scale(0.35, 1);
          tracePoly(ctx, 26 * fl, RUNE_SIDES[el] || 6, this.time * 9, el === 'void' || el === 'cosmic');
          ctx.stroke();
          ctx.restore();
          ctx.restore();
          drawFloorLight(ctx, z.x + Math.cos(z.angle) * rng * 0.42, floorY, rng * 0.68, z.color, 0.56 * fl, isLight);
        } else if (z.kind === 'G1') {
          const grow = 1 - Math.pow(k, 2.2);
          const fade = clamp(k * 1.5, 0, 1);
          const w = z.r * 1.65 * (0.45 + 0.55 * fade);
          const h = z.h * (0.55 + 0.45 * grow);
          const ink = '#0b0a14';
          ctx.save();

          if (z.elem === 'fire') {
            drawRoaringFlamePillar(ctx, z.x, floorY, w, h, this.time, z.uid, fade, isLight);
            drawFloorLight(ctx, z.x, floorY, z.r * 3.0, '#ff6b2b', 0.92 * fade * (0.82 + 0.18 * Math.sin(this.time * 36 + z.uid)), isLight);
          } else if (z.elem === 'water') {
            ctx.save();
            ctx.translate(z.x, floorY + 2);
            ctx.rotate(-Math.PI * 0.5);
            const ph = this.time * 13 + z.uid;
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 0.96 * fade;
            traceWavyStream(ctx, h * 0.96, w * 0.52, w * 0.34, 8, 8.5, ph, 10, 0);
            ctx.strokeStyle = ink; ctx.lineWidth = 5.4; ctx.stroke();
            ctx.fillStyle = '#0369a1'; ctx.fill();
            traceWavyStream(ctx, h * 0.92, w * 0.36, w * 0.22, 6, 9.0, ph + 0.4, 10, 0);
            ctx.fillStyle = '#0ea5e9'; ctx.fill();
            traceWavyStream(ctx, h * 0.84, w * 0.18, w * 0.10, 4, 10.0, ph + 0.9, 8, 0);
            ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.restore();
            const capPuffs = [
              { x: z.x - w * 0.48, y: floorY - h * 0.84, r: w * 0.24 },
              { x: z.x + w * 0.48, y: floorY - h * 0.84, r: w * 0.24 },
              { x: z.x, y: floorY - h * 0.94, r: w * 0.28 },
              { x: z.x - w * 0.46, y: floorY - 8, r: w * 0.24 },
              { x: z.x + w * 0.46, y: floorY - 8, r: w * 0.24 }
            ];
            drawBillowPuffs(ctx, capPuffs, ink, 2.2, '#e0f2fe', '#bae6fd', '#ffffff', fade * 0.95);
            drawFloorLight(ctx, z.x, floorY, z.r * 2.4, z.color, 0.65 * fade, isLight);
          } else if (z.elem === 'ice') {
            ctx.globalCompositeOperation = 'source-over';
            const drawShard = (ox, sw, sh, tilt) => {
              ctx.globalAlpha = 0.96 * fade;
              ctx.beginPath();
              ctx.moveTo(ox - sw, floorY);
              ctx.lineTo(ox - sw * 0.42 + tilt * 0.35, floorY - sh * 0.58);
              ctx.lineTo(ox + tilt, floorY - sh);
              ctx.lineTo(ox + sw * 0.48 + tilt * 0.35, floorY - sh * 0.50);
              ctx.lineTo(ox + sw, floorY);
              ctx.closePath();
              ctx.strokeStyle = ink; ctx.lineWidth = 3.4; ctx.stroke();
              ctx.fillStyle = z.color; ctx.fill();
              ctx.fillStyle = '#e0f2fe';
              ctx.beginPath();
              ctx.moveTo(ox - sw, floorY);
              ctx.lineTo(ox - sw * 0.42 + tilt * 0.35, floorY - sh * 0.58);
              ctx.lineTo(ox + tilt, floorY - sh);
              ctx.lineTo(ox + tilt * 0.15, floorY);
              ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#ffffff';
              traceStar4(ctx, ox + tilt, floorY - sh, 5.5, 5.5, 1.4);
              ctx.fill();
            };
            drawShard(z.x - w * 0.34, w * 0.28, h * 0.68, -16);
            drawShard(z.x + w * 0.34, w * 0.26, h * 0.62, 18);
            drawShard(z.x, w * 0.44, h, 2);
            const fMist = [
              { x: z.x - w * 0.46, y: floorY - 6, r: w * 0.22 },
              { x: z.x, y: floorY - 8, r: w * 0.26 },
              { x: z.x + w * 0.46, y: floorY - 6, r: w * 0.22 }
            ];
            drawBillowPuffs(ctx, fMist, '#164e63', 2.0, '#e0f2fe', '#bae6fd', '#ffffff', fade * 0.82);
            drawFloorLight(ctx, z.x, floorY, z.r * 2.2, z.color, 0.58 * fade, isLight);
          } else if (z.elem === 'lightning') {
            const tick = Math.floor(this.time * 24);
            const fl = 0.72 + 0.28 * hash01(z.uid + tick * 5.1);
            const thickMul = k > 0.65 ? 1.45 : (0.45 + k * 0.9);
            ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
            drawGlow(ctx, z.x, floorY - h * 0.45, Math.max(w, h * 0.55) * 1.4, z.color, 0.55 * fade * fl);
            for (let bi = 0; bi < 4; bi++) {
              const bSeed = z.uid * 17 + tick * 9.3 + bi * 23.7;
              const ox = (bi - 1.5) * w * 0.18;
              const pts = buildSeededBolt(z.x + ox, floorY, z.x + ox * 0.6, floorY - h, bi === 1 ? 26 : 18, 10, bSeed);
              const lw = (bi === 1 ? w * 0.18 : w * 0.08) * thickMul;
              ctx.beginPath(); pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
              ctx.strokeStyle = z.color; ctx.globalAlpha = 0.35 * fade * fl; ctx.lineWidth = lw * 3.4; ctx.stroke();
              ctx.strokeStyle = z.color; ctx.globalAlpha = 0.92 * fade * fl; ctx.lineWidth = lw * 1.5; ctx.stroke();
              ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = fade * fl; ctx.lineWidth = Math.max(1.2, lw * 0.65); ctx.stroke();
            }
            for (const dir of [-1, 1]) {
              const gSeed = z.uid * 31 + tick * 6.7 + (dir > 0 ? 10 : 0);
              const gLen = w * (0.85 + hash01(gSeed) * 0.65);
              const gPts = buildSeededBolt(z.x, floorY - 4, z.x + dir * gLen, floorY - 3, 14, 5, gSeed);
              ctx.beginPath(); gPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
              ctx.strokeStyle = z.color; ctx.globalAlpha = 0.85 * fade * fl; ctx.lineWidth = 4.2 * thickMul; ctx.stroke();
              ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = fade * fl; ctx.lineWidth = 1.8 * thickMul; ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = 0.98 * fade * fl;
            traceStar4(ctx, z.x, floorY - 12, w * 0.95 * thickMul, w * 0.68 * thickMul, w * 0.20);
            ctx.fill();
            drawFloorLight(ctx, z.x, floorY, z.r * 3.2, '#5ce1ff', 0.95 * fade * fl, isLight);
          } else if (z.elem === 'shadow') {
            ctx.globalCompositeOperation = 'source-over';
            for (let c = -1; c <= 1; c++) {
              const cx = z.x + c * w * 0.24;
              const ch = h * (c === 0 ? 1.02 : 0.78);
              const sw = Math.sin(this.time * 18 + z.uid + c * 2) * 14;
              ctx.globalAlpha = 0.96 * fade;
              traceFlame(ctx, cx, floorY + 2, w * (c === 0 ? 0.34 : 0.24), ch, sw, c * 18);
              ctx.strokeStyle = z.color; ctx.lineWidth = 3.2; ctx.stroke();
              ctx.fillStyle = '#090214'; ctx.fill();
            }
            const sPuffs = [
              { x: z.x - w * 0.42, y: floorY - 8, r: w * 0.24 },
              { x: z.x + w * 0.42, y: floorY - 8, r: w * 0.24 },
              { x: z.x, y: floorY - 12, r: w * 0.28 }
            ];
            drawBillowPuffs(ctx, sPuffs, z.color, 2.2, '#090214', '#05010a', null, fade * 0.92);
            drawFloorLight(ctx, z.x, floorY, z.r * 2.2, z.color, 0.62 * fade, isLight);
          } else if (z.elem === 'void') {
            ctx.save();
            ctx.translate(z.x, floorY + 2);
            ctx.rotate(-Math.PI * 0.5);
            const ph = this.time * -14 + z.uid;
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 0.92 * fade;
            traceWavyStream(ctx, h, w * 0.44, w * 0.64, 10, 7.5, ph, 10, 0);
            ctx.strokeStyle = z.color; ctx.lineWidth = 4.4; ctx.stroke();
            ctx.fillStyle = '#0b021a'; ctx.fill();
            traceWavyStream(ctx, h * 0.92, w * 0.24, w * 0.36, 8, 8.5, ph + 1.2, 8, 0);
            ctx.fillStyle = '#2e1065'; ctx.fill();
            ctx.restore();
            for (let r = 0; r < 4; r++) {
              const frac = (r + 0.5) / 4;
              const ry = floorY - h * frac;
              ctx.strokeStyle = r % 2 === 0 ? z.sec : '#ffffff';
              ctx.globalAlpha = 0.85 * fade;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.ellipse(z.x, ry, w * (0.42 + frac * 0.24), 8, Math.sin(this.time * 4 + r) * 0.14, 0, Math.PI * 2);
              ctx.stroke();
            }
            drawFloorLight(ctx, z.x, floorY, z.r * 2.5, z.color, 0.76 * fade, isLight);
          } else if (z.elem === 'wave') {
            for (let r = 0; r < 5; r++) {
              const frac = r / 5;
              const ry = floorY - h * frac;
              const rx = w * (0.62 + frac * 0.48);
              ctx.strokeStyle = r % 2 === 0 ? z.color : '#ffffff';
              ctx.globalAlpha = 0.88 * fade * (1 - frac * 0.45);
              ctx.lineWidth = 4.2 - frac * 2.0;
              ctx.beginPath(); ctx.ellipse(z.x, ry, rx, 11, 0, 0, Math.PI * 2); ctx.stroke();
            }
            drawFloorLight(ctx, z.x, floorY, z.r * 2.3, z.color, 0.62 * fade, isLight);
          } else {
            ctx.save();
            ctx.translate(z.x, floorY + 2);
            ctx.rotate(-Math.PI * 0.5);
            const ph = this.time * 16 + z.uid;
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 0.96 * fade;
            traceWavyStream(ctx, h, w * 0.54, w * 0.16, 7, 8.5, ph, 10, 0);
            ctx.strokeStyle = ink; ctx.lineWidth = 5.0; ctx.stroke();
            ctx.fillStyle = z.color; ctx.fill();
            traceWavyStream(ctx, h * 0.94, w * 0.36, w * 0.10, 5.5, 9.2, ph + 0.5, 10, 0);
            ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
            traceWavyStream(ctx, h * 0.86, w * 0.18, w * 0.05, 4, 10.0, ph + 1.0, 8, 0);
            ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.restore();
            const bPuffs = [
              { x: z.x - w * 0.42, y: floorY - 8, r: w * 0.22 },
              { x: z.x + w * 0.42, y: floorY - 8, r: w * 0.22 }
            ];
            drawBillowPuffs(ctx, bPuffs, ink, 2.0, z.color, null, z.sec || '#ffffff', fade * 0.9);
            ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
            ctx.strokeStyle = z.sec || '#ffffff';
            ctx.lineWidth = 2.0;
            for (let ri = 0; ri < 2; ri++) {
              const rph = (this.time * 3.8 + ri * 0.5) % 1;
              ctx.globalAlpha = (1 - rph) * 0.85 * fade;
              ctx.beginPath(); ctx.ellipse(z.x, floorY - rph * h * 0.9, w * 0.62 * (1 - rph * 0.35), 9, 0, 0, Math.PI * 2); ctx.stroke();
            }
            drawFloorLight(ctx, z.x, floorY, z.r * 2.6, z.color, 0.78 * fade, isLight);
          }
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          drawGlow(ctx, z.x, floorY - 18, z.r * 2.2, z.color, 0.62 * fade);
          ctx.restore();
        } else if (z.kind === 'G2') {
          const ink = '#0b0a14';
          ctx.save();
          ctx.translate(z.x, floorY);
          ctx.scale(z.dir, 1);
          if (z.elem === 'fire') {
            drawRoaringFlamePillar(ctx, 0, 2, z.r * 1.45, z.h * 1.12, this.time, z.uid, 0.96, isLight);
            drawRoaringFlamePillar(ctx, -z.r * 0.56, 2, z.r * 0.96, z.h * 0.74, this.time, z.uid + 2.2, 0.86, isLight);
          } else if (z.elem === 'lightning') {
            const tick = Math.floor(this.time * 24);
            const gSeed = z.uid * 11 + tick * 7.1;
            const pts = buildSeededBolt(-z.r * 1.1, -6, z.r * 1.05, -z.h * 0.55, 20, 7, gSeed);
            ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
            ctx.beginPath(); pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.strokeStyle = z.color; ctx.lineWidth = 10; ctx.globalAlpha = 0.6; ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.globalAlpha = 1; ctx.stroke();
          } else if (z.elem === 'ice' || z.elem === 'shadow') {
            ctx.globalCompositeOperation = 'source-over';
            const traceSpikes = () => {
              ctx.beginPath();
              ctx.moveTo(-z.r * 1.1, 0);
              ctx.quadraticCurveTo(-z.r * 0.65, -z.h * 0.35, -z.r * 0.45, -z.h * 0.56);
              ctx.lineTo(-z.r * 0.14, -z.h * 0.24);
              ctx.quadraticCurveTo(z.r * 0.15, -z.h * 0.72, z.r * 0.42, -z.h);
              ctx.quadraticCurveTo(z.r * 0.65, -z.h * 0.45, z.r * 1.05, 0);
              ctx.closePath();
            };
            traceSpikes();
            ctx.strokeStyle = z.elem === 'shadow' ? z.color : ink; ctx.lineWidth = 3.2; ctx.stroke();
            ctx.fillStyle = z.elem === 'shadow' ? '#0d0318' : z.color; ctx.fill();
            ctx.fillStyle = z.elem === 'shadow' ? z.color : '#e0f2fe';
            ctx.beginPath();
            ctx.moveTo(z.r * 0.42, -z.h); ctx.quadraticCurveTo(z.r * 0.65, -z.h * 0.45, z.r * 1.05, 0); ctx.lineTo(z.r * 0.12, 0);
            ctx.closePath(); ctx.fill();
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
            ctx.strokeStyle = ink; ctx.lineWidth = 4.4; ctx.stroke();
            ctx.fillStyle = z.color; ctx.fill();
            traceWave(0.78);
            ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
            const lip = [
              { x: z.r * 0.88, y: -z.h * 0.56, r: 9.5 },
              { x: z.r * 0.58, y: -z.h * 0.78, r: 8.0 },
              { x: z.r * 0.22, y: -z.h * 0.86, r: 7.0 }
            ];
            drawBillowPuffs(ctx, lip, ink, 1.8, '#e0f2fe', null, '#ffffff', 0.96);
          }
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          drawGlow(ctx, z.r * 0.2, -z.h * 0.3, z.r * 1.5, z.color, 0.58);
          ctx.restore();
          drawFloorLight(ctx, z.x, floorY, z.r * 2.2, z.color, 0.62, isLight);
        } else if ((z.kind === 'L1' || z.kind === 'L2') && z.isSkyBeam) {
          const pulse = 1 + Math.sin(this.time * 36) * 0.08;
          const bw = z.r * 1.22 * (0.42 + 0.58 * k) * pulse;
          ctx.save();
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          ctx.globalAlpha = 0.30 * k;
          ctx.fillStyle = z.color;
          ctx.fillRect(z.x - bw * 1.48, floorY - 840, bw * 2.96, 842);
          ctx.save();
          ctx.translate(z.x, floorY - 840);
          ctx.rotate(Math.PI * 0.5);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 0.95 * k;
          traceWavyStream(ctx, 842, bw * 0.78, bw * 0.84, 6, 14, this.time * 22 + z.uid, 14, 0);
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 4.6; ctx.stroke();
          ctx.fillStyle = z.color; ctx.fill();
          traceWavyStream(ctx, 842, bw * 0.36, bw * 0.40, 4, 16, this.time * 26 + z.uid, 12, 0);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.restore();
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.6;
          for (let ri = 0; ri < 3; ri++) {
            const ph = (this.time * 4.6 + ri * 0.333) % 1;
            const ry = floorY - 760 + ph * 760;
            ctx.globalAlpha = (1 - Math.abs(ph - 0.5) * 1.2) * 0.88 * k;
            ctx.beginPath(); ctx.ellipse(z.x, ry, bw * 1.15, bw * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
          const sPuffs = [
            { x: z.x - bw * 1.1, y: floorY - 10, r: bw * 0.42 },
            { x: z.x + bw * 1.1, y: floorY - 10, r: bw * 0.42 },
            { x: z.x - bw * 0.45, y: floorY - 16, r: bw * 0.52 },
            { x: z.x + bw * 0.45, y: floorY - 16, r: bw * 0.52 }
          ];
          drawBillowPuffs(ctx, sPuffs, '#0b0a14', 2.4, z.color, null, '#ffffff', k * 0.92);
          drawFloorLight(ctx, z.x, floorY, z.r * 3.2, z.color, 0.92 * k, isLight);
        } else if ((z.kind === 'L1' || z.kind === 'L2') && !z.isBolt && !z.impactDone) {
          const r = z.objR;
          const ink = '#0b0a14';
          ctx.save();
          ctx.save();
          ctx.translate(z.x, z.objY);
          ctx.rotate(-Math.PI * 0.5);
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
          ctx.globalAlpha = 0.68;
          traceWavyStream(ctx, r * 4.8, r * 0.96, r * 0.14, r * 0.26, 9, this.time * 18 + z.uid, 10, 0);
          ctx.fillStyle = z.color; ctx.fill();
          ctx.globalAlpha = 0.88;
          traceWavyStream(ctx, r * 3.2, r * 0.52, r * 0.08, r * 0.18, 10, this.time * 22 + z.uid, 8, 0);
          ctx.fillStyle = z.sec || '#ffffff'; ctx.fill();
          ctx.restore();

          drawGlow(ctx, z.x, z.objY, r * 2.5, z.color, 0.76);
          ctx.globalAlpha = 1;

          if (z.elem === 'light' && z.kind === 'L2') {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = ink; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(z.x, z.objY + r * 2.0); ctx.lineTo(z.x - r * 0.34, z.objY - r * 0.9); ctx.lineTo(z.x + r * 0.34, z.objY - r * 0.9);
            ctx.closePath(); ctx.stroke(); ctx.fill();
            ctx.fillStyle = z.color;
            ctx.beginPath();
            ctx.moveTo(z.x, z.objY + r * 2.0); ctx.lineTo(z.x + r * 0.34, z.objY - r * 0.9); ctx.lineTo(z.x, z.objY - r * 0.9);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#f5c542';
            ctx.fillRect(z.x - r * 0.80, z.objY - r * 1.05, r * 1.60, r * 0.28);
            traceDiamond(ctx, z.x, z.objY - r * 1.45, r * 0.26, r * 0.26); ctx.fill();
          } else if (z.elem === 'ice' || z.elem === 'shadow') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.beginPath();
            ctx.moveTo(z.x, z.objY + r * 1.50); ctx.lineTo(z.x - r * 0.74, z.objY - r * 0.45);
            ctx.lineTo(z.x, z.objY - r * 1.25); ctx.lineTo(z.x + r * 0.74, z.objY - r * 0.45);
            ctx.closePath();
            ctx.strokeStyle = z.elem === 'shadow' ? z.color : ink; ctx.lineWidth = 2.6; ctx.stroke();
            ctx.fillStyle = z.elem === 'shadow' ? '#0d0318' : z.color; ctx.fill();
            ctx.fillStyle = z.elem === 'shadow' ? z.color : '#e0f2fe';
            ctx.beginPath();
            ctx.moveTo(z.x, z.objY + r * 1.50); ctx.lineTo(z.x - r * 0.74, z.objY - r * 0.45); ctx.lineTo(z.x, z.objY - r * 1.25);
            ctx.closePath(); ctx.fill();
          } else if (z.elem === 'void') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#070210';
            ctx.strokeStyle = z.color; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(z.x, z.objY, r * 0.88, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = z.sec; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.ellipse(z.x, z.objY, r * 1.52, r * 0.36, -0.22, 0, Math.PI * 2); ctx.stroke();
          } else if (z.elem === 'cosmic' && z.kind === 'L1') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = z.sec; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.ellipse(z.x, z.objY, r * 1.75, r * 0.38, -0.3, Math.PI, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = ink; ctx.lineWidth = 3.2;
            ctx.fillStyle = z.color;
            ctx.beginPath(); ctx.arc(z.x, z.objY, r * 0.92, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
            ctx.save(); ctx.clip();
            ctx.fillStyle = 'rgba(11,10,20,0.34)';
            ctx.beginPath(); ctx.arc(z.x + r * 0.32, z.objY + r * 0.25, r * 0.88, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.strokeStyle = z.sec; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.ellipse(z.x, z.objY, r * 1.75, r * 0.38, -0.3, 0, Math.PI); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            traceStar4(ctx, z.x - r * 1.55, z.objY + r * 0.45, 7, 7, 1.8); ctx.fill();
          } else if (z.elem === 'fire') {
            const mPuffs = [];
            for (let mi = 0; mi < 6; mi++) {
              const a = (mi / 6) * Math.PI * 2 + this.time * 5;
              mPuffs.push({ x: z.x + Math.cos(a) * r * 0.56, y: z.objY + Math.sin(a) * r * 0.48 - r * 0.14, r: r * (0.58 + (mi % 2) * 0.16) });
            }
            drawBillowPuffs(ctx, mPuffs, '#1c0503', 3.0, '#f97316', '#b91c1c', '#facc15', 0.98);
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.translate(z.x, z.objY + r * 0.10);
            ctx.fillStyle = '#3b1508';
            ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
            tracePoly(ctx, r * 0.72, 7, -this.time * 2, false);
            ctx.stroke(); ctx.fill();
            ctx.fillStyle = '#ffd166';
            traceStar4(ctx, 0, r * 0.08, r * 0.42, r * 0.42, r * 0.14); ctx.fill();
            ctx.restore();
          } else {
            ctx.fillStyle = z.color;
            ctx.beginPath(); ctx.arc(z.x, z.objY, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = z.sec || '#ffffff';
            ctx.beginPath(); ctx.arc(z.x, z.objY + r * 0.08, r * 0.68, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            traceStar4(ctx, z.x, z.objY + r * 0.12, r * 0.52, r * 0.52, r * 0.16); ctx.fill();
          }
          ctx.restore();
        }
      }

      // Draw TK orbiting debris, floor slab, TK lift rings, web swing rope, cocoon (V15.5 crisp 2D outlines)
      for (let i = 0; i < this.channels.length; i++) {
        const ch = this.channels[i];
        const ow = ch.owner;
        if (!ow) continue;
        if (ch.kind === 'TK_DEBRIS') {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          for (const rk of ch.rocks) {
            if (rk.fired) continue;
            const rx = ow.x + rk.ox + Math.sin(this.time * 12 + rk.r) * 3;
            const ry = ow.y + rk.oy + Math.cos(this.time * 10 + rk.r) * 4;
            drawGlow(ctx, rx, ry, rk.r * 2.2, ch.color, 0.58);
            ctx.save();
            ctx.translate(rx, ry);
            tracePoly(ctx, rk.r, 6, this.time * 3 + rk.r, false);
            ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 3.2; ctx.stroke();
            ctx.fillStyle = '#334155'; ctx.fill();
            ctx.strokeStyle = ch.sec; ctx.lineWidth = 1.4; ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        } else if (ch.kind === 'TK_SLAB') {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          drawGlow(ctx, ch.x, ch.y, 68, ch.color, 0.68);
          ctx.translate(ch.x, ch.y);
          ctx.rotate(Math.sin(this.time * 18) * 0.08);
          tracePoly(ctx, 34, 7, 0.4, false);
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 4.2; ctx.stroke();
          ctx.fillStyle = '#1e293b'; ctx.fill();
          ctx.strokeStyle = ch.sec; ctx.lineWidth = 2.0; ctx.stroke();
          ctx.restore();
        } else if (ch.kind === 'TK_LIFT' && ch.victim) {
          const oc = centerOf(ow);
          const vc = centerOf(ch.victim);
          ctx.save();
          ctx.strokeStyle = rgba(ch.color, 0.62);
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 8]);
          ctx.beginPath(); ctx.moveTo(oc.x, oc.y); ctx.lineTo(vc.x, vc.y); ctx.stroke();
          ctx.setLineDash([]);
          drawGlow(ctx, vc.x, vc.y, 74, ch.color, 0.68);
          for (let r = 0; r < 2; r++) {
            const ry = vc.y + (r === 0 ? -12 : 14);
            const tilt = this.time * (r === 0 ? 4 : -4);
            ctx.strokeStyle = ch.sec; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.ellipse(vc.x, ry, 38, 12, tilt, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            traceDiamond(ctx, vc.x + Math.cos(tilt) * 38, ry + Math.sin(tilt) * 38, 3, 3); ctx.fill();
          }
          ctx.restore();
        } else if (ch.kind === 'WEB_COCOON' && ch.victim) {
          const vc = centerOf(ch.victim);
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 4.0;
          ctx.beginPath(); ctx.moveTo(ch.anchorX, floorY - 760); ctx.lineTo(vc.x, vc.y - 32); ctx.stroke();
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.0;
          ctx.stroke();
          const ang = (ch.victim.special ? ch.victim.special.rot : 0) * Math.PI / 180;
          ctx.beginPath(); ctx.ellipse(vc.x, vc.y, 24, 38, ang, 0, Math.PI * 2);
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 3.6; ctx.stroke();
          ctx.fillStyle = '#f1f5f9'; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(vc.x - 28, vc.y + 8, 56, 36);
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
          for (let b = -22; b <= 22; b += 11) {
            ctx.beginPath(); ctx.moveTo(vc.x - 22, vc.y + b); ctx.lineTo(vc.x + 22, vc.y + b + 6); ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
        } else if (ch.kind === 'WEB_SWING') {
          const hand = (ow.skel && ow.skel.handF) ? ow.skel.handF : centerOf(ow);
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.moveTo(ch.anchorX, ch.anchorY); ctx.lineTo(hand.x, hand.y); ctx.stroke();
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          traceDiamond(ctx, ch.anchorX, ch.anchorY, 5, 5); ctx.fill();
          drawGlow(ctx, ch.anchorX, ch.anchorY, 20, '#38bdf8', 0.72);
          ctx.restore();
        }
      }

      // Transient web/TK tethers
      for (const th of this.tethers) {
        const k = clamp(th.timer / Math.max(0.01, th.maxTimer), 0, 1);
        ctx.save();
        ctx.globalAlpha = k;
        ctx.strokeStyle = th.color === '#f8fafc' ? '#0b0a14' : th.color;
        ctx.lineWidth = th.lw + (th.color === '#f8fafc' ? 1.8 : 0);
        ctx.beginPath(); ctx.moveTo(th.x1, th.y1); ctx.lineTo(th.x2, th.y2); ctx.stroke();
        ctx.strokeStyle = th.sec;
        ctx.lineWidth = Math.max(1.2, th.lw * 0.55);
        ctx.stroke();
        ctx.restore();
      }

      // Web bindings on rooted fighters + floating cast sigil on active Lv III+ casters
      const fighters = [p1, p2];
      for (let i = 0; i < fighters.length; i++) {
        const f = fighters[i];
        if (!f || f.dead) continue;
        if ((f.rootTimer || 0) > 0) {
          const fc = centerOf(f);
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          for (let b = -22; b <= 28; b += 12) {
            ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(fc.x - 24, fc.y + b);
            ctx.lineTo(fc.x + 24, fc.y + b + (b % 24 === 0 ? 8 : -8));
            ctx.stroke();
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.2;
            ctx.stroke();
          }
          ctx.restore();
        }
        if ((f.castTimer > 0 || f.castHoldTimer > 0) && f.castPattern && (f.sorcery || 1) >= 3) {
          const fc = centerOf(f);
          const el = getElemInfo(f.castElem || (f.elements && f.elements[0]) || 'energy');
          const sigR = 48 * (f.scale || 1);
          const sides = RUNE_SIDES[el.id] || 6;
          ctx.save();
          ctx.translate(fc.x, fc.y);
          ctx.globalAlpha = 0.46;
          ctx.strokeStyle = el.color; ctx.lineWidth = 2.0;
          tracePoly(ctx, sigR, sides, this.time * 2.8, el.id === 'void' || el.id === 'cosmic');
          ctx.stroke();
          ctx.strokeStyle = el.sec || '#ffffff'; ctx.lineWidth = 1.2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.arc(0, 0, sigR * 1.12, -this.time * 2, -this.time * 2 + Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.78;
          for (let ci = 0; ci < 4; ci++) {
            const ca = -this.time * 2 + (ci / 4) * Math.PI * 2;
            traceDiamond(ctx, Math.cos(ca) * sigR * 1.12, Math.sin(ca) * sigR * 1.12, 2.8, 2.8);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // V15.5.1: Ledakan anime 2D gumpalan cel-shade bertepi tegas (0 gradasi, 0 segitiga ray kaku!)
      for (let i = 0; i < this.explosions.length; i++) {
        const ex = this.explosions[i];
        const u = 1 - clamp(ex.timer / Math.max(0.01, ex.maxTimer), 0, 1);
        const fade = 1 - u;
        const ease = 1 - Math.pow(1 - u, 3);
        const curR = ex.r * (0.28 + 0.88 * ease);
        const isDarkEl = ex.elem === 'shadow' || ex.elem === 'void';
        const isFireEl = ex.elem === 'fire';

        ctx.save();
        ctx.translate(ex.x, ex.y);
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        drawGlow(ctx, 0, 0, curR * 1.85, ex.color, 0.85 * fade);

        if (u < 0.86) {
          const cf = clamp(1 - (u - 0.18) / 0.68, 0, 1);
          const lobes = ex.r >= 130 ? 8 : 7;
          const outPuffs = [{ x: 0, y: 0, r: curR * (0.58 - u * 0.14) }];
          const midPuffs = [];
          const corePuffs = [];
          for (let li = 0; li < lobes; li++) {
            const a = ex.rot + (li / lobes) * Math.PI * 2 + (hash01(ex.rot + li * 3.1) - 0.5) * 0.35;
            const dist = curR * (0.34 + u * 0.36) * (0.78 + hash01(ex.rot + li * 7.7) * 0.36);
            const lr = curR * (0.34 + hash01(ex.rot + li * 11.3) * 0.18) * (1 - u * 0.25);
            const lx = Math.cos(a) * dist;
            const ly = Math.sin(a) * dist;
            outPuffs.push({ x: lx, y: ly, r: lr });
            if (u < 0.66) midPuffs.push({ x: lx * 0.68, y: ly * 0.68, r: lr * 0.72 });
            if (u < 0.42) corePuffs.push({ x: lx * 0.38, y: ly * 0.38, r: lr * 0.46 });
          }
          const inkC = isDarkEl ? ex.color : (isFireEl ? '#1c0503' : '#0b0a14');
          const baseC = isDarkEl ? '#0c0218' : (isFireEl ? '#b91c1c' : ex.color);
          const midC = isFireEl ? '#f97316' : ex.sec;
          const hiC = isFireEl ? '#facc15' : '#ffffff';
          const olW = Math.max(2.2, curR * 0.038);
          drawBillowPuffs(ctx, outPuffs, inkC, olW, baseC, null, null, cf * 0.94);
          if (midPuffs.length) drawBillowPuffs(ctx, midPuffs, null, 0, midC, null, hiC, clamp(1 - u / 0.66, 0, 1) * 0.96);
          if (corePuffs.length) drawBillowPuffs(ctx, corePuffs, null, 0, '#fffbeb', null, '#ffffff', clamp(1 - u / 0.42, 0, 1));
        }

        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        for (let r = 0; r < ex.ringCount; r++) {
          const ru = clamp((u - r * 0.08) / 0.85, 0, 1);
          if (ru <= 0 || ru >= 1) continue;
          const rr = ex.r * (0.32 + ru * (1.28 - r * 0.2));
          ctx.globalAlpha = (1 - ru) * 0.90;
          ctx.strokeStyle = r === 0 ? '#ffffff' : (r === 1 ? ex.sec : ex.color);
          ctx.lineWidth = Math.max(1.2, (6.4 - r * 1.9) * (1 - ru));
          ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = fade * 0.72;
        ctx.strokeStyle = ex.sec;
        ctx.lineWidth = Math.max(1.2, 3.0 * fade);
        ctx.beginPath();
        ctx.ellipse(0, 0, curR * 1.24, curR * 0.34, ex.rot * 0.25, 0, Math.PI * 2);
        ctx.stroke();

        if (u < 0.58) {
          const rf = 1 - u / 0.58;
          ctx.globalAlpha = rf * 0.90;
          ctx.strokeStyle = '#ffffff';
          ctx.lineCap = 'round';
          for (let s = 0; s < ex.rays; s++) {
            const a = ex.rot + (s / ex.rays) * Math.PI * 2;
            const r0 = curR * (0.72 + u * 0.35);
            const r1 = ex.r * (s % 2 === 0 ? 1.48 : 1.05) * (0.55 + u * 1.05);
            ctx.lineWidth = (s % 2 === 0 ? 3.2 : 1.8) * rf;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
            ctx.quadraticCurveTo(Math.cos(a + 0.06) * (r0 + r1) * 0.5, Math.sin(a + 0.06) * (r0 + r1) * 0.5, Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.stroke();
          }
        }
        ctx.restore();
        drawFloorLight(ctx, ex.x, floorY, curR * 1.75, ex.color, 0.78 * fade, isLight);
      }
      ctx.restore();
    }
  }

  AH.Sorcery = {
    SUPPORTED_ELEMENTS,
    UNLOCKS,
    TELEGRAPH_DUR,
    SPELL_NAMES,
    supports,
    choosePattern,
    getPatternPose,
    getSpellName,
    isLevelOneBeamHero,
    create() {
      return new SorceryManager();
    }
  };
})();
