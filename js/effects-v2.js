/**
 * js/effects-v2.js — Aether Hero: Origin (Fase 1: VFX Cel-Shade Anime 2D)
 * Diadaptasi dari Aether Hero 1 (effects.js, render-core.js, render.js).
 *
 * Aturan keras:
 *   - 0 ctx.shadowBlur, 0 ctx.filter, 0 createLinearGradient(), 0 ctx.clip()
 *   - Cached 64x64 radial glow sprite (maks 56 warna, aman tanpa DOM/headless)
 *   - Object-pooled particles (MAX_PARTICLES = 280, 0 alokasi per spawn)
 *   - 11 bentuk partikel: flame, bolt, diamond, cross, spark, shard, drop,
 *     smoke, petal, star, dot (+ dust 3-lobe anime)
 *   - Decals permanen berbatas (kawah + retakan + batu mencuat), aftermath zones,
 *     debris memantul, dynamic floor lights, ledakan cel-shade berlapis,
 *     impact frame kontras, dim overlay, speed lines, proyektil & beam unik 11 elemen.
 *
 * Global namespace: window.AHO.EffectsV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const MAX_PARTICLES = 280;
  const MAX_AFTERIMAGES = 16;
  const MAX_RINGS = 48;
  const MAX_OVAL_RINGS = 16;
  const MAX_TEXTS = 36;
  const MAX_LIGHTS = 28;
  const MAX_ZONES = 18;
  const MAX_SLASHES = 28;
  const MAX_SMEARS = 24;
  const MAX_BOLTS = 28;
  const MAX_DEBRIS = 42;
  const MAX_CRATERS = 14;
  const MAX_EXPLOSIONS = 24;
  const MAX_GLOW_CACHE = 56;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // ==================== COLOR & CACHED GLOW SPRITE (0 shadowBlur) ====================
  const _glowCache = new Map();

  function parseColorRgb(color) {
    if (typeof color !== 'string') return '124,92,255';
    const c = color.trim();
    if (c.charCodeAt(0) === 35) {
      let hex = c.slice(1);
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      if (hex.length >= 6) {
        const n = parseInt(hex.slice(0, 6), 16);
        if (Number.isFinite(n)) {
          return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
        }
      }
    }
    const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    return m ? (m[1] + ',' + m[2] + ',' + m[3]) : '124,92,255';
  }

  function rgba(color, a) {
    return 'rgba(' + parseColorRgb(color) + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  function getGlowSprite(color) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const rgb = parseColorRgb(color);
    let sprite = _glowCache.get(rgb);
    if (sprite) return sprite;
    if (_glowCache.size >= MAX_GLOW_CACHE) {
      const oldest = _glowCache.keys().next().value;
      _glowCache.delete(oldest);
    }
    const sz = 64;
    const half = sz * 0.5;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const gctx = c.getContext('2d');
    if (!gctx) return null;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(' + rgb + ',0.95)');
    grad.addColorStop(0.34, 'rgba(' + rgb + ',0.44)');
    grad.addColorStop(0.7, 'rgba(' + rgb + ',0.12)');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, sz, sz);
    _glowCache.set(rgb, c);
    return c;
  }

  function drawGlow(ctx, x, y, r, color, alpha) {
    if (!ctx || r <= 0.5 || alpha <= 0.005) return;
    const sprite = getGlowSprite(color);
    const prev = ctx.globalAlpha;
    if (sprite) {
      ctx.globalAlpha = prev * clamp(alpha, 0, 1);
      ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = prev;
      return;
    }
    ctx.globalAlpha = prev * clamp(alpha, 0, 1) * 0.32;
    ctx.fillStyle = color || '#7c5cff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = prev;
  }

  function drawFloorLight(ctx, x, floorY, r, color, alpha, isLight) {
    if (!ctx || r <= 2 || alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, floorY + 2);
    ctx.scale(1, 0.23);
    drawGlow(ctx, 0, 0, r * 1.06, color, alpha * (isLight ? 0.36 : 0.84));
    ctx.restore();
  }

  // ==================== SHARED CEL-SHADE GEOMETRY HELPERS ====================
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

  function tracePoly(ctx, r, sides, rot, isStar) {
    ctx.beginPath();
    if (isStar) {
      const total = sides * 2;
      for (let i = 0; i < total; i++) {
        const rr = i % 2 === 0 ? r : r * 0.42;
        const a = rot + (i / total) * Math.PI * 2;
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

  function drawRunePolygon(ctx, r, sides, rot) {
    ctx.save();
    ctx.rotate(rot);
    tracePoly(ctx, r, sides, 0, false);
    ctx.stroke();
    ctx.rotate(Math.PI / sides);
    tracePoly(ctx, r * 0.72, sides, 0, false);
    ctx.stroke();
    ctx.restore();
  }

  function traceFlame(ctx, cx, cy, w, h, sway, curl) {
    const sw = sway || 0;
    const cr = curl || 0;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.50, cy + h * 0.06);
    ctx.bezierCurveTo(
      cx - w * 1.18, cy - h * 0.14,
      cx - w * 0.90 + sw * 0.35, cy - h * 0.56,
      cx - w * 0.32 + sw * 0.72 + cr * 0.25, cy - h * 0.80
    );
    ctx.quadraticCurveTo(
      cx - w * 0.04 + sw * 0.96 + cr * 0.65, cy - h * 0.98,
      cx + sw + cr, cy - h
    );
    ctx.quadraticCurveTo(
      cx + w * 0.28 + sw * 0.82 + cr * 0.45, cy - h * 0.80,
      cx + w * 0.60 + sw * 0.44, cy - h * 0.54
    );
    ctx.bezierCurveTo(
      cx + w * 1.12, cy - h * 0.24,
      cx + w * 0.96, cy + h * 0.04,
      cx + w * 0.44, cy + h * 0.08
    );
    ctx.quadraticCurveTo(cx, cy + h * 0.18, cx - w * 0.50, cy + h * 0.06);
    ctx.closePath();
  }

  function drawBillowPuffs(ctx, puffs, outlineCol, outlineW, fillCol, shadeCol, hiCol, alpha) {
    if (!puffs || !puffs.length || alpha <= 0.01) return;
    const prevOp = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'source-over';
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
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      ctx.moveTo(p.x + p.r, p.y);
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    }
    ctx.fill();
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

  function drawCloudPuff(ctx, x, y, r, fillCol, shadeCol, outlineCol, alpha) {
    const l1x = x - r * 0.48;
    const l1y = y + r * 0.18;
    const l1r = r * 0.68;
    const l2x = x + r * 0.46;
    const l2y = y + r * 0.20;
    const l2r = r * 0.64;
    if (outlineCol && r > 4) {
      const ow = Math.max(1.4, r * 0.11);
      ctx.globalAlpha = alpha * 0.88;
      ctx.fillStyle = outlineCol;
      ctx.beginPath();
      ctx.moveTo(x + r + ow, y); ctx.arc(x, y, r + ow, 0, Math.PI * 2);
      ctx.moveTo(l1x + l1r + ow, l1y); ctx.arc(l1x, l1y, l1r + ow, 0, Math.PI * 2);
      ctx.moveTo(l2x + l2r + ow, l2y); ctx.arc(l2x, l2y, l2r + ow, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.moveTo(l1x + l1r, l1y); ctx.arc(l1x, l1y, l1r, 0, Math.PI * 2);
    ctx.moveTo(l2x + l2r, l2y); ctx.arc(l2x, l2y, l2r, 0, Math.PI * 2);
    ctx.fill();
    if (shadeCol && r > 5) {
      ctx.globalAlpha = alpha * 0.36;
      ctx.fillStyle = shadeCol;
      ctx.beginPath();
      ctx.moveTo(l1x + l1r * 0.85, l1y + r * 0.14); ctx.arc(l1x, l1y + r * 0.14, l1r * 0.85, 0, Math.PI * 2);
      ctx.moveTo(l2x + l2r * 0.85, l2y + r * 0.14); ctx.arc(l2x, l2y + r * 0.14, l2r * 0.85, 0, Math.PI * 2);
      ctx.moveTo(x + r * 0.72, y + r * 0.28); ctx.arc(x, y + r * 0.28, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Scratch typed arrays for traceWavyStream (0 per-frame allocation)
  const _wsTopX = new Float32Array(20);
  const _wsTopY = new Float32Array(20);
  const _wsBotX = new Float32Array(20);
  const _wsBotY = new Float32Array(20);

  function traceWavyStream(ctx, len, w0, w1, waveAmp, waveFreq, phase, segs, driftY) {
    const n = clamp(segs || 10, 4, 18);
    const dy = driftY || 0;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = u * len;
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const swell = 1 + 0.22 * Math.sin(u * waveFreq * 1.4 - phase * 1.25) * env;
      const hw = lerp(w0, w1, Math.pow(u, 0.82)) * swell * (u > 0.88 ? (1 - (u - 0.88) / 0.12 * 0.65) : 1);
      const cy = Math.sin(u * waveFreq - phase) * waveAmp * env + dy * u * u;
      const ripple = Math.cos(u * waveFreq * 1.9 + phase * 0.8) * hw * 0.14 * env;
      _wsTopX[i] = x;
      _wsTopY[i] = cy - Math.max(0.8, hw + ripple);
      _wsBotX[i] = x;
      _wsBotY[i] = cy + Math.max(0.8, hw - ripple);
    }
    ctx.beginPath();
    ctx.moveTo(_wsTopX[0], _wsTopY[0]);
    for (let i = 1; i < n; i++) {
      ctx.quadraticCurveTo(_wsTopX[i], _wsTopY[i], (_wsTopX[i] + _wsTopX[i + 1]) * 0.5, (_wsTopY[i] + _wsTopY[i + 1]) * 0.5);
    }
    ctx.lineTo(_wsTopX[n], _wsTopY[n]);
    ctx.quadraticCurveTo(len + w1 * 0.35, (_wsTopY[n] + _wsBotY[n]) * 0.5, _wsBotX[n], _wsBotY[n]);
    for (let i = n - 1; i >= 1; i--) {
      ctx.quadraticCurveTo(_wsBotX[i], _wsBotY[i], (_wsBotX[i] + _wsBotX[i - 1]) * 0.5, (_wsBotY[i] + _wsBotY[i - 1]) * 0.5);
    }
    ctx.lineTo(_wsBotX[0], _wsBotY[0]);
    ctx.quadraticCurveTo(-w0 * 0.45, 0, _wsTopX[0], _wsTopY[0]);
    ctx.closePath();
  }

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
    if (elemId === 'cosmic' || elemId === 'light') return 'star';
    if (elemId === 'void' || elemId === 'shadow' || elemId === 'telekinesis') return 'diamond';
    return 'spark';
  }

  function getElemInfo(elemId) {
    if (AHO.SorceryV2 && AHO.SorceryV2.getElementPalette) {
      return AHO.SorceryV2.getElementPalette(elemId);
    }
    if (AHO.RosterV2 && AHO.RosterV2.getElement) {
      return AHO.RosterV2.getElement(elemId);
    }
    return { id: elemId || 'energy', color: '#ff4da6', sec: '#fff0f7', mid: '#ff4da6', core: '#fff0f7', edge: '#9d174d' };
  }

  // ==================== SYSTEM STATE & PARTICLE POOL ====================
  function createParticleSlot() {
    return {
      kind: 'spark',
      x: 0, y: 0, vx: 0, vy: 0,
      ax: 0, ay: 0, drag: 0.92,
      len: 10, color: '#ffffff', sec: null,
      size: 3, sizeEnd: 0,
      alpha: 1, rot: 0, vrot: 0,
      seed: 0, glow: true, bounce: 0,
      life: 0, maxLife: 0.36,
      inUse: false
    };
  }

  function createSystem(opts) {
    const o = opts || {};
    const pool = [];
    for (let i = 0; i < MAX_PARTICLES; i++) pool.push(createParticleSlot());
    return {
      floorY: Number.isFinite(o.floorY) ? o.floorY : 900,
      particles: [],
      particlePool: pool,
      particleCursor: 0,
      rings: [],
      ovalRings: [],
      zones: [],
      slashes: [],
      smears: [],
      bolts: [],
      debris: [],
      craters: [],
      lights: [],
      explosions: [],
      afterimages: [],
      texts: [],
      time: 0,
      impactTimer: 0,
      impactMax: 0.05,
      impactDark: false,
      flashAlpha: 0,
      flashColor: '#ffffff',
      dimAlpha: 0,
      dimTarget: 0,
      dimHold: 0,
      speedLines: {
        alpha: 0,
        target: 0,
        hold: 0,
        mode: 'radial',
        angle: 0,
        color: '#ffffff',
        seed: 0
      },
      shake: 0,
      shakeX: 0,
      shakeY: 0,
      kickX: 0,
      kickY: 0
    };
  }

  function clear(fx) {
    if (!fx) return;
    if (fx.particlePool) {
      for (let i = 0; i < fx.particlePool.length; i++) fx.particlePool[i].inUse = false;
    }
    fx.particles.length = 0;
    fx.rings.length = 0;
    fx.ovalRings.length = 0;
    fx.zones.length = 0;
    fx.slashes.length = 0;
    fx.smears.length = 0;
    fx.bolts.length = 0;
    fx.debris.length = 0;
    fx.craters.length = 0;
    fx.lights.length = 0;
    fx.explosions.length = 0;
    fx.afterimages.length = 0;
    fx.texts.length = 0;
    fx.impactTimer = 0;
    fx.flashAlpha = 0;
    fx.dimAlpha = 0;
    fx.dimTarget = 0;
    fx.dimHold = 0;
    fx.speedLines.alpha = 0;
    fx.speedLines.target = 0;
    fx.speedLines.hold = 0;
    fx.shake = 0;
    fx.shakeX = 0;
    fx.shakeY = 0;
    fx.kickX = 0;
    fx.kickY = 0;
  }

  function acquireParticle(fx) {
    const pool = fx.particlePool;
    if (!pool) {
      const p = createParticleSlot();
      if (fx.particles.length >= MAX_PARTICLES) fx.particles.shift();
      p.inUse = true;
      fx.particles.push(p);
      return p;
    }
    if (fx.particles.length >= MAX_PARTICLES) {
      const old = fx.particles.shift();
      old.inUse = true;
      fx.particles.push(old);
      return old;
    }
    for (let i = 0; i < pool.length; i++) {
      const idx = (fx.particleCursor + i) % pool.length;
      const p = pool[idx];
      if (!p.inUse) {
        fx.particleCursor = (idx + 1) % pool.length;
        p.inUse = true;
        fx.particles.push(p);
        return p;
      }
    }
    const old = fx.particles.shift();
    old.inUse = true;
    fx.particles.push(old);
    return old;
  }

  // ==================== CAMERA, IMPACT & SCREEN FX ====================
  function addShake(fx, amt, dirX, dirY) {
    if (!fx) return;
    const a = Math.abs(Number(amt) || 0);
    fx.shake = Math.min(24, Math.max(fx.shake, a));
    if (dirX || dirY) {
      const len = Math.hypot(dirX || 0, dirY || 0) || 1;
      const kick = Math.min(16, a * 0.7);
      fx.kickX += ((dirX || 0) / len) * kick;
      fx.kickY += ((dirY || 0) / len) * kick;
    }
  }

  function triggerImpactFrame(fx, dur, dark) {
    if (!fx) return;
    const d = clamp(Number(dur) || 0.048, 0.024, 0.095);
    fx.impactMax = Math.max(fx.impactMax, d);
    fx.impactTimer = Math.max(fx.impactTimer, d);
    // Mode 'light' (latar putih + siluet gelap Astra) selalu terbaca tajam tanpa filter invert.
    fx.impactDark = dark === 'dark';
  }

  function getImpactMode(fx) {
    if (!fx || fx.impactTimer <= 0.001) return null;
    return fx.impactDark ? 'dark' : 'light';
  }

  function addFlash(fx, color, alpha, isImpact) {
    if (!fx) return;
    fx.flashColor = color || '#ffffff';
    fx.flashAlpha = Math.max(fx.flashAlpha, clamp(Number(alpha) || 0.25, 0, 0.72));
    if (isImpact) triggerImpactFrame(fx, 0.048, false);
  }

  function triggerDim(fx, alpha, holdSec) {
    if (!fx) return;
    fx.dimTarget = Math.max(fx.dimTarget, clamp(Number(alpha) || 0.42, 0, 0.68));
    fx.dimHold = Math.max(fx.dimHold, Number(holdSec) || 0.4);
  }

  function triggerSpeedLines(fx, opts) {
    if (!fx) return;
    const o = opts || {};
    const sl = fx.speedLines;
    sl.mode = o.mode === 'dir' ? 'dir' : 'radial';
    sl.angle = Number(o.angle) || 0;
    sl.color = o.color || '#ffffff';
    sl.target = Math.max(sl.target, clamp(Number(o.alpha) || 0.52, 0.1, 0.78));
    sl.hold = Math.max(sl.hold, Number(o.hold) || 0.22);
    sl.seed = Math.random() * 1000;
  }

  // ==================== SPAWNERS ====================
  function spawnParticle(fx, o) {
    if (!fx || !o) return;
    const p = acquireParticle(fx);
    p.kind = o.shape || o.kind || 'dot';
    p.x = o.x || 0;
    p.y = o.y || 0;
    p.vx = o.vx || 0;
    p.vy = o.vy || 0;
    p.ax = o.ax || 0;
    p.ay = o.ay || 0;
    p.drag = o.drag !== undefined ? o.drag : 0.93;
    p.size = o.size || 3;
    p.sizeEnd = o.sizeEnd !== undefined ? o.sizeEnd : 0;
    p.len = o.len || 10;
    p.color = o.color || '#ffffff';
    p.sec = o.sec || null;
    p.alpha = o.alpha !== undefined ? o.alpha : 1;
    p.life = o.life || 0.42;
    p.maxLife = p.life;
    p.rot = o.rot !== undefined ? o.rot : Math.random() * Math.PI * 2;
    p.vrot = o.vrot || 0;
    p.seed = o.seed !== undefined ? o.seed : Math.random() * 100;
    p.glow = o.glow !== false;
    p.bounce = o.bounce || 0;
  }

  function spawnBurst(fx, x, y, color, sec, count, opts) {
    if (!fx) return;
    const o = opts || {};
    const n = clamp(Math.round(count || 8), 1, 32);
    const spdMin = o.spdMin !== undefined ? o.spdMin : 60;
    const spdMax = o.spdMax !== undefined ? o.spdMax : 280;
    const baseAngle = o.angle !== undefined ? o.angle : 0;
    const spread = o.spread !== undefined ? o.spread : Math.PI * 2;
    const shape = o.shape || 'spark';
    for (let i = 0; i < n; i++) {
      const a = baseAngle + (Math.random() - 0.5) * spread;
      const spd = rand(spdMin, spdMax);
      spawnParticle(fx, {
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        ay: o.ay || 0,
        drag: o.drag !== undefined ? o.drag : 0.92,
        size: rand(o.sizeMin || 2, o.sizeMax || 5.4),
        sizeEnd: o.sizeEnd !== undefined ? o.sizeEnd : 0,
        color: i % 3 === 0 && sec ? sec : (color || '#ffffff'),
        sec: shape === 'flame' ? (sec || '#ffd166') : (sec || '#ffffff'),
        alpha: o.alpha !== undefined ? o.alpha : 0.95,
        life: rand(o.lifeMin || 0.20, o.lifeMax || 0.52),
        shape,
        rot: a,
        vrot: o.vrot || 0,
        glow: o.glow !== false,
        bounce: o.bounce || 0
      });
    }
  }

  function spawnRing(fx, x, y, color, r0, r1, life, lw, opts) {
    if (!fx) return;
    if (fx.rings.length >= MAX_RINGS) fx.rings.shift();
    const o = opts || {};
    fx.rings.push({
      x, y,
      color: color || '#ffffff',
      sec: o.sec || null,
      r0: r0 || 8,
      r1: r1 || 56,
      life: life || 0.28,
      maxLife: life || 0.28,
      lw: lw || 2.2,
      dashed: Boolean(o.dashed),
      rot: o.rot || 0,
      spin: o.spin || 0,
      runeSides: o.runeSides || 0,
      cardinals: Boolean(o.cardinals),
      alpha: o.alpha !== undefined ? o.alpha : 0.92
    });
  }

  function spawnSonicBoom(fx, x, y, angle, color, scale) {
    if (!fx) return;
    const s = clamp(scale || 1, 0.5, 2.2);
    if (fx.ovalRings.length >= MAX_OVAL_RINGS) fx.ovalRings.shift();
    fx.ovalRings.push({
      x, y, angle: angle || 0,
      rx0: 6 * s, rx1: 18 * s,
      ry0: 18 * s, ry1: 68 * s,
      color: color || '#ffffff',
      lw: 3.4 * s,
      life: 0.26,
      maxLife: 0.26
    });
  }

  function spawnLight(fx, x, y, r, color, life, alpha, opts) {
    if (!fx) return;
    if (fx.lights.length >= MAX_LIGHTS) fx.lights.shift();
    const o = opts || {};
    fx.lights.push({
      x, y,
      r: Math.max(8, r || 72),
      color: color || '#ffffff',
      sec: o.sec || null,
      life: life || 0.22,
      maxLife: life || 0.22,
      alpha: alpha !== undefined ? alpha : 0.65,
      flicker: Boolean(o.flicker),
      floor: o.floor !== false,
      seed: Math.random() * 60
    });
  }

  function spawnZone(fx, o) {
    if (!fx || !o) return;
    if (fx.zones.length >= MAX_ZONES) fx.zones.shift();
    fx.zones.push({
      x: o.x || 0,
      y: o.y || 0,
      r: o.r || 42,
      color: o.color || '#9d4edd',
      sec: o.sec || '#ffffff',
      kind: o.kind || 'scorch',
      life: o.life || 1.2,
      maxLife: o.life || 1.2,
      rot: Math.random() * Math.PI * 2,
      spin: o.spin || 1.8
    });
  }

  function spawnSlash(fx, x, y, angle, radius, color, sec, opts) {
    if (!fx) return;
    const o = opts || {};
    if (fx.slashes.length >= MAX_SLASHES) fx.slashes.shift();
    fx.slashes.push({
      x, y, angle: angle || 0,
      radius: radius || 50,
      arc: o.arc || Math.PI * 0.82,
      thickness: o.thickness || 12,
      color: color || '#ff4da6',
      sec: sec || '#ffffff',
      life: o.life || 0.2,
      maxLife: o.life || 0.2,
      flip: o.flip ? -1 : 1
    });
  }

  function spawnSmear(fx, x, y, startAngle, endAngle, radius, color, sec, opts) {
    if (!fx) return;
    const o = opts || {};
    if (fx.smears.length >= MAX_SMEARS) fx.smears.shift();
    fx.smears.push({
      x, y, startAngle, endAngle,
      radius: radius || 64,
      thickness: o.thickness || 24,
      color: color || '#ffffff',
      sec: sec || '#ffffff',
      life: o.life || 0.16,
      maxLife: o.life || 0.16
    });
  }

  function spawnBolt(fx, x1, y1, x2, y2, color, sec, opts) {
    if (!fx) return;
    const o = opts || {};
    if (fx.bolts.length >= MAX_BOLTS) fx.bolts.shift();
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const disp = o.disp || Math.min(36, dist * 0.22 + 8);
    const seed = Math.random() * 80;
    const segs = 8;
    const pts = buildSeededBolt(x1, y1, x2, y2, disp, segs, seed);
    fx.bolts.push({
      x1, y1, x2, y2, disp, segs,
      pts, branches: [],
      bCount: o.branches !== undefined ? o.branches : 2,
      color: color || '#5ce1ff',
      sec: sec || '#ffffff',
      lw: o.lw || 3.2,
      life: o.life || 0.22,
      maxLife: o.life || 0.22,
      flicker: o.flicker !== false,
      lastTick: -1,
      seed
    });
    const lr = clamp((o.lw || 3.2) * 20, 56, 200);
    spawnLight(fx, x2, y2, lr, color || '#5ce1ff', Math.max(0.14, (o.life || 0.22) * 0.95), 0.72, {
      sec: '#ffffff', flicker: true, floor: true
    });
  }

  function spawnDebris(fx, x, y, count, opts) {
    if (!fx) return;
    const o = opts || {};
    const n = clamp(Math.round(count || 8), 1, 24);
    const baseAngle = o.angle !== undefined ? o.angle : -Math.PI * 0.5;
    const spread = o.spread !== undefined ? o.spread : Math.PI * 0.85;
    for (let i = 0; i < n; i++) {
      if (fx.debris.length >= MAX_DEBRIS) fx.debris.shift();
      const a = baseAngle + (Math.random() - 0.5) * spread;
      const spd = rand(o.spdMin || 160, o.spdMax || 520);
      const sz = rand(o.sizeMin || 4, o.sizeMax || 11);
      const sides = Math.floor(rand(4, 7));
      const verts = [];
      for (let k = 0; k < sides; k++) {
        const va = (k / sides) * Math.PI * 2;
        const vr = sz * rand(0.62, 1.18);
        verts.push({ x: Math.cos(va) * vr, y: Math.sin(va) * vr });
      }
      fx.debris.push({
        x: x + rand(-10, 10),
        y: y + rand(-6, 4),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        gravity: o.gravity !== undefined ? o.gravity : 1450,
        rot: Math.random() * Math.PI * 2,
        vrot: rand(-14, 14),
        size: sz,
        verts,
        color: o.color || '#2e2266',
        bounce: o.bounce !== undefined ? o.bounce : 0.42,
        life: rand(o.lifeMin || 0.7, o.lifeMax || 1.45),
        maxLife: 1.45
      });
    }
  }

  function spawnCrater(fx, x, y, radius, opts) {
    if (!fx) return;
    const o = opts || {};
    if (fx.craters.length >= MAX_CRATERS) fx.craters.shift();
    const r = clamp(radius || 64, 24, 190);
    const crackCount = clamp(Math.round(5 + r * 0.04), 5, 10);
    const cracks = [];
    for (let i = 0; i < crackCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const len = r * rand(0.55, 1.3);
      const segs = [];
      let cx = rand(-r * 0.22, r * 0.22);
      let cy = rand(0, 4);
      segs.push({ x: cx, y: cy });
      for (let s = 1; s <= 3; s++) {
        cx += side * (len / 3) * rand(0.75, 1.25);
        cy += rand(3, 12) * (s === 1 ? 0.8 : 1.15);
        segs.push({ x: cx, y: cy });
      }
      cracks.push({ segs, w: rand(1.4, 2.8) });
    }
    const chunks = [];
    const chunkCount = clamp(Math.round(3 + r * 0.025), 3, 7);
    for (let i = 0; i < chunkCount; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      chunks.push({
        ox: dir * r * rand(0.28, 0.78),
        w: rand(8, 17) * (r / 80),
        h: rand(6, 15) * (r / 80),
        tilt: dir * rand(0.25, 0.85)
      });
    }
    fx.craters.push({
      x, y, r,
      glowColor: o.glowColor || null,
      glowLife: o.glowColor ? 2.2 : 0,
      glowMax: 2.2,
      cracks,
      chunks
    });
  }

  function spawnExplosion(fx, x, y, r, color, sec, opts) {
    if (!fx) return;
    const o = opts || {};
    const rad = Math.max(24, r || 72);
    const dur = o.dur || (rad >= 140 ? 0.56 : (rad >= 90 ? 0.42 : 0.30));
    if (fx.explosions.length >= MAX_EXPLOSIONS) fx.explosions.shift();
    fx.explosions.push({
      x, y, r: rad,
      color: color || '#7c5cff',
      sec: sec || '#ffffff',
      timer: dur,
      maxTimer: dur,
      rays: o.rays || (rad >= 140 ? 12 : 8),
      rot: Math.random() * Math.PI,
      ringCount: o.rings || (rad >= 130 ? 3 : 2),
      elem: o.elem || null
    });
    const cnt = clamp(Math.round(rad * (o.sparksMul || 0.14)), 6, 22);
    spawnBurst(fx, x, y, color, sec || '#ffffff', cnt, {
      spdMin: rad * 1.1, spdMax: rad * 3.8, sizeMax: rad >= 130 ? 6.0 : 4.2,
      shape: o.elem ? elemShapeOf(o.elem) : (rad >= 120 ? 'star' : 'spark')
    });
    if (o.elem === 'fire') {
      spawnBurst(fx, x, y, '#ff4500', '#ffd166', Math.max(5, Math.round(cnt * 0.6)), {
        angle: -Math.PI * 0.5, spread: Math.PI * 1.5, spdMin: 50, spdMax: rad * 2.1,
        ay: -140, sizeMin: 5, sizeMax: rad >= 120 ? 12.5 : 8.5, shape: 'flame'
      });
    } else if (o.elem === 'lightning') {
      spawnBurst(fx, x, y, '#5ce1ff', '#ffffff', Math.max(4, Math.round(cnt * 0.45)), {
        spdMin: rad * 1.2, spdMax: rad * 3.6, sizeMin: 4, sizeMax: 8.5, shape: 'bolt'
      });
    }
    spawnLight(fx, x, y, rad * 1.75, color || '#7c5cff', dur * 0.9, 0.78, {
      sec: sec || '#ffffff', flicker: o.elem === 'fire' || o.elem === 'lightning', floor: true
    });
    if (o.shake) addShake(fx, o.shake, o.shakeX || 0, o.shakeY || 0);
    if (o.flash) addFlash(fx, color, o.flash, Boolean(o.impact));
  }

  function spawnCast(fx, x, y, elemId, tier, radius) {
    if (!fx) return;
    const el = getElemInfo(elemId);
    const isUlt = tier === 'ult';
    const r = (radius || 34) * (isUlt ? 2.4 : 1.5);
    const col = el.mid || el.color || '#7c5cff';
    const sec = el.core || el.sec || '#ffffff';
    const runeSides = (elemId === 'void' || elemId === 'cosmic') ? (isUlt ? 6 : 4) : (elemId === 'light' ? 4 : 3);
    spawnRing(fx, x, y, col, r * 1.4, r * 0.4, isUlt ? 0.46 : 0.26, isUlt ? 4 : 2.4, {
      sec, dashed: !isUlt, spin: isUlt ? 4.4 : 2.8,
      runeSides: isUlt || elemId === 'void' || elemId === 'cosmic' ? runeSides : 0
    });
    if (isUlt) {
      triggerDim(fx, 0.48, 0.52);
      triggerSpeedLines(fx, { mode: 'radial', alpha: 0.45, hold: 0.42, color: sec });
      spawnRing(fx, x, y, sec, r * 0.3, r * 2.0, 0.42, 2.2, { dashed: true, spin: -3.5, alpha: 0.72 });
    }
    const n = isUlt ? 16 : 8;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = rand(r * 0.85, r * 1.75);
      const life = isUlt ? 0.36 : 0.22;
      spawnParticle(fx, {
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist,
        vx: (-Math.cos(a) * dist) / life,
        vy: (-Math.sin(a) * dist) / life,
        drag: 1,
        size: rand(2, isUlt ? 4.8 : 3.2),
        color: i % 2 === 0 ? col : sec,
        sec: '#ffffff',
        life,
        shape: i % 3 === 0 ? elemShapeOf(elemId) : 'diamond'
      });
    }
    spawnLight(fx, x, y, r * (isUlt ? 1.85 : 1.35), col, isUlt ? 0.42 : 0.22, isUlt ? 0.68 : 0.45, {
      sec, flicker: elemId === 'fire' || elemId === 'lightning', floor: true
    });
    if (elemId === 'lightning') {
      const a = Math.random() * Math.PI * 2;
      const bl = r * (isUlt ? 1.15 : 0.72);
      spawnBolt(fx, x + Math.cos(a) * bl, y + Math.sin(a) * bl, x, y, col, '#ffffff', {
        lw: isUlt ? 3.2 : 2.0, branches: isUlt ? 2 : 0, life: 0.15
      });
    }
  }

  function spawnAftermath(fx, x, y, elemId, scale) {
    const el = getElemInfo(elemId);
    const col = el.mid || el.color || '#7c5cff';
    const sec = el.core || el.sec || '#ffffff';
    const r = 38 * (scale || 1);
    const fy = Math.min(fx.floorY, y);
    if (elemId === 'fire') spawnZone(fx, { x, y: fy, r, color: col, sec, kind: 'scorch', life: 1.4 });
    else if (elemId === 'lightning') spawnZone(fx, { x, y: fy, r, color: col, sec: '#ffffff', kind: 'static', life: 1.0, spin: 4.0 });
    else if (elemId === 'water') spawnZone(fx, { x, y: fy, r: r * 1.1, color: col, sec: '#bae6fd', kind: 'puddle', life: 1.3, spin: 0.6 });
    else if (elemId === 'void' || elemId === 'cosmic') spawnZone(fx, { x, y: fy, r: r * 1.15, color: col, sec, kind: 'vortex', life: 1.35, spin: 3.4 });
    else if (elemId === 'ice') spawnZone(fx, { x, y: fy, r, color: col, sec, kind: 'frost', life: 1.45, spin: 0.2 });
    else if (elemId === 'light' || elemId === 'telekinesis') spawnZone(fx, { x, y: fy, r, color: col, sec, kind: 'rune', life: 1.05, spin: 1.8 });
  }

  function spawnElementHit(fx, x, y, elemId, scale, angle) {
    if (!fx) return;
    const el = getElemInfo(elemId);
    const col = el.mid || el.color || '#ff4da6';
    const sec = el.core || el.sec || '#ffffff';
    const s = clamp(scale || 1, 0.5, 2.6);
    const ang = Number.isFinite(angle) ? angle : Math.random() * Math.PI * 2;

    switch (elemId) {
      case 'fire':
        spawnLight(fx, x, y, 108 * s, '#ff6b2b', 0.34, 0.78, { sec: '#ffd166', flicker: true, floor: true });
        spawnBurst(fx, x, y, '#ff4500', '#ffd166', 10 * s, {
          angle: -Math.PI * 0.5, spread: Math.PI * 1.35, spdMin: 55, spdMax: 210 * s,
          ay: -140, drag: 0.94, sizeMin: 5 * s, sizeMax: 12 * s, lifeMin: 0.22, lifeMax: 0.48, shape: 'flame'
        });
        spawnBurst(fx, x, y, '#ff9f1c', '#fff3b0', 8 * s, {
          spdMin: 30, spdMax: 165 * s, ay: -155, drag: 0.97, sizeMin: 2, sizeMax: 4.5, shape: 'diamond'
        });
        spawnBurst(fx, x, y, '#3b1508', '#1c0a04', 4 * s, {
          angle: -Math.PI * 0.5, spread: 1.7, spdMin: 25, spdMax: 90 * s, ay: -75,
          sizeMin: 6 * s, sizeMax: 13 * s, alpha: 0.6, glow: false, shape: 'smoke'
        });
        spawnRing(fx, x, y, '#ff6b2b', 8, 62 * s, 0.28, 3.2 * s, { sec: '#ffd166', cardinals: true });
        spawnParticle(fx, { x, y, size: 15 * s, color: '#fff3b0', sec: '#ffffff', life: 0.14, shape: 'cross', rot: rand(0, Math.PI) });
        break;
      case 'lightning': {
        spawnLight(fx, x, y, 130 * s, '#5ce1ff', 0.24, 0.88, { sec: '#ffffff', flicker: true, floor: true });
        const bolts = s >= 1.4 ? 4 : 3;
        for (let i = 0; i < bolts; i++) {
          const a = ang + rand(-Math.PI, Math.PI);
          const len = rand(40, 96) * s;
          spawnBolt(fx, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, '#5ce1ff', '#ffffff', {
            lw: 2.5 * s, branches: s >= 1.2 ? 2 : 1, life: 0.22
          });
        }
        spawnBurst(fx, x, y, '#5ce1ff', '#ffffff', 8 * s, { spdMin: 120, spdMax: 350 * s, lifeMax: 0.26, sizeMin: 4, sizeMax: 8.5 * s, shape: 'bolt' });
        spawnBurst(fx, x, y, '#ffffff', '#5ce1ff', 9 * s, { spdMin: 140, spdMax: 380 * s, lifeMax: 0.28, sizeMax: 5 * s, shape: 'spark' });
        spawnRing(fx, x, y, '#ffffff', 6, 52 * s, 0.20, 2.6 * s, { sec: '#5ce1ff', cardinals: true });
        spawnParticle(fx, { x, y, size: 22 * s, color: '#ffffff', sec: '#5ce1ff', life: 0.14, shape: 'cross', rot: rand(0, Math.PI) });
        if (s >= 1.35) addFlash(fx, '#e0f2fe', 0.12, false);
        break;
      }
      case 'water':
        spawnLight(fx, x, y, 86 * s, col, 0.28, 0.56, { sec: '#bae6fd', floor: true });
        spawnBurst(fx, x, y, col, '#ffffff', 12 * s, {
          angle: ang, spread: Math.PI * 1.4, spdMin: 90, spdMax: 300 * s,
          ay: 460, drag: 0.95, sizeMin: 2.8, sizeMax: 6.4 * s, shape: 'drop'
        });
        spawnRing(fx, x, y, col, 8, 60 * s, 0.30, 3.0 * s, { sec: '#ffffff' });
        break;
      case 'ice':
        spawnLight(fx, x, y, 92 * s, col, 0.30, 0.62, { sec: '#ffffff', floor: true });
        spawnBurst(fx, x, y, col, '#ffffff', 12 * s, {
          spdMin: 85, spdMax: 290 * s, shape: 'shard', sizeMin: 3.2, sizeMax: 7.8 * s, vrot: 6, ay: 340, bounce: 0.32
        });
        spawnRing(fx, x, y, col, 6, 52 * s, 0.34, 2.6, { sec: '#ffffff', runeSides: 6, cardinals: true });
        break;
      case 'void':
        spawnLight(fx, x, y, 102 * s, col, 0.32, 0.65, { floor: true });
        spawnRing(fx, x, y, col, 64 * s, 6, 0.28, 3.2, { sec, runeSides: 4, spin: 5.2, cardinals: true });
        spawnBurst(fx, x, y, '#18042c', col, 10 * s, { spdMin: 45, spdMax: 200 * s, shape: 'diamond', sizeMax: 6.2 * s, glow: false });
        spawnBurst(fx, x, y, sec, '#ffffff', 6 * s, { spdMin: 95, spdMax: 250 * s, shape: 'star', sizeMax: 6.0 * s });
        break;
      case 'light':
        spawnLight(fx, x, y, 134 * s, '#ffe58f', 0.28, 0.86, { sec: '#ffffff', floor: true });
        spawnRing(fx, x, y, '#ffffff', 6, 70 * s, 0.24, 3.4, { sec: col, cardinals: true });
        spawnBurst(fx, x, y, '#ffffff', col, 11 * s, { spdMin: 140, spdMax: 370 * s, shape: 'spark', sizeMax: 5.2 * s });
        spawnBurst(fx, x, y, '#ffe58f', '#ffffff', 6 * s, { spdMin: 60, spdMax: 230 * s, shape: 'star', sizeMax: 6.8 * s });
        spawnParticle(fx, { x, y, size: 28 * s, color: '#ffffff', sec: '#ffe58f', life: 0.16, shape: 'cross', rot: 0 });
        break;
      case 'wave':
        spawnLight(fx, x, y, 96 * s, col, 0.28, 0.58, { floor: true });
        spawnRing(fx, x, y, col, 8, 80 * s, 0.30, 4.0, { sec: '#ffffff', cardinals: true });
        spawnRing(fx, x, y, '#ffffff', 4, 54 * s, 0.22, 2.2);
        spawnBurst(fx, x, y, col, '#ffffff', 9 * s, { spdMin: 130, spdMax: 330 * s, shape: 'spark' });
        break;
      case 'cosmic':
        spawnLight(fx, x, y, 118 * s, col, 0.36, 0.78, { sec, floor: true });
        spawnRing(fx, x, y, col, 10, 74 * s, 0.36, 3.2, { sec, runeSides: 6, spin: 3.2, cardinals: true });
        spawnBurst(fx, x, y, col, sec, 12 * s, { shape: 'star', spdMax: 310 * s, sizeMax: 7.4 * s, vrot: 5 });
        spawnBurst(fx, x, y, '#ffffff', col, 6 * s, { shape: 'diamond', spdMax: 230 * s, sizeMax: 4.0 * s });
        break;
      case 'shadow':
        spawnLight(fx, x, y, 86 * s, col, 0.28, 0.52, { floor: true });
        spawnBurst(fx, x, y, '#0f031c', col, 9 * s, { spdMax: 230 * s, shape: 'smoke', sizeMin: 5, sizeMax: 12 * s, alpha: 0.76, glow: false });
        spawnBurst(fx, x, y, col, '#0f031c', 7 * s, { spdMin: 100, spdMax: 280 * s, shape: 'diamond', sizeMax: 6.0 * s });
        spawnSlash(fx, x, y, ang + rand(-0.4, 0.4), 46 * s, col, '#4c1d95', { thickness: 10 * s, life: 0.22 });
        break;
      case 'telekinesis':
        spawnLight(fx, x, y, 92 * s, col, 0.30, 0.64, { sec, floor: true });
        spawnRing(fx, x, y, sec, 54 * s, 10, 0.22, 2.2, { runeSides: 6, spin: -4.5 });
        spawnRing(fx, x, y, col, 8, 62 * s, 0.30, 3.0, { sec: '#ffffff', runeSides: 6, spin: 3.5, cardinals: true });
        spawnBurst(fx, x, y, col, '#ffffff', 10 * s, { spdMin: 90, spdMax: 280 * s, shape: 'diamond', sizeMax: 5.8 * s });
        break;
      case 'slash':
        spawnLight(fx, x, y, 78 * s, col, 0.20, 0.55, { floor: false });
        spawnSlash(fx, x, y, ang + rand(-0.35, 0.35), 46 * s, col, '#ffffff', { thickness: 10 * s, life: 0.20 });
        if (s >= 1.15) spawnSlash(fx, x, y, ang + Math.PI * 0.55, 52 * s, col, '#ffffff', { thickness: 11 * s, life: 0.24, flip: true });
        spawnBurst(fx, x, y, col, '#ffffff', 9 * s, { angle: ang, spread: 1.7, spdMax: 330 * s, shape: s >= 1.2 ? 'petal' : 'spark', vrot: 5 });
        spawnParticle(fx, { x, y, size: 16 * s, color: '#ffffff', sec: col, life: 0.14, shape: 'cross', rot: ang });
        break;
      default:
        spawnLight(fx, x, y, 90 * s, col, 0.26, 0.62, { sec, floor: true });
        spawnRing(fx, x, y, col, 8, 56 * s, 0.28, 3.0, { sec: '#ffffff', cardinals: true });
        spawnBurst(fx, x, y, col, sec, 9 * s, { spdMax: 280 * s, shape: 'spark', sizeMax: 5.4 * s });
        spawnBurst(fx, x, y, '#ffffff', col, 4 * s, { spdMax: 190 * s, shape: 'diamond', sizeMax: 4.2 * s });
        break;
    }
    if (s >= 1.1) {
      spawnBurst(fx, x, y, '#ffffff', col, 5 * s, { angle: ang, spread: 0.72, spdMin: 260, spdMax: 500 * s, shape: 'spark', sizeMax: 4.0, lifeMax: 0.20 });
      spawnParticle(fx, { x, y, size: 18 * s, color: '#ffffff', sec: col, life: 0.12, shape: 'cross', rot: ang + Math.PI * 0.25 });
    }
    if (s >= 1.25) spawnAftermath(fx, x, y, elemId, s);
  }

  function spawnClash(fx, x, y, c1, c2) {
    if (!fx) return;
    const a = c1 || '#5ce1ff';
    const b = c2 || '#ff4da6';
    spawnLight(fx, x, y, 160, '#ffffff', 0.26, 0.90, { sec: a, flicker: true, floor: true });
    spawnRing(fx, x, y, '#ffffff', 8, 98, 0.26, 4.8, { cardinals: true });
    spawnRing(fx, x, y, a, 6, 70, 0.22, 3.0);
    spawnBurst(fx, x, y, a, '#ffffff', 12, { spdMin: 150, spdMax: 390, shape: 'spark', sizeMax: 5.4 });
    spawnBurst(fx, x, y, b, '#ffffff', 12, { spdMin: 150, spdMax: 390, shape: 'spark', sizeMax: 5.4 });
    spawnParticle(fx, { x, y, size: 32, color: '#ffffff', sec: '#ffe58f', life: 0.16, shape: 'cross', rot: 0 });
    spawnParticle(fx, { x, y, size: 22, color: a, sec: '#ffffff', life: 0.14, shape: 'cross', rot: Math.PI * 0.25 });
    addShake(fx, 10);
    addFlash(fx, '#ffffff', 0.28, false);
    spawnText(fx, x, y - 26, 'CLASH!', '#ffe58f', 20);
  }

  function spawnKO(fx, x, y, color) {
    if (!fx) return;
    const col = color || '#f5b841';
    spawnLight(fx, x, y, 280, '#ffffff', 0.55, 0.95, { sec: col, floor: true });
    spawnRing(fx, x, y, '#ffffff', 12, 245, 0.62, 6.5, { cardinals: true });
    spawnRing(fx, x, y, col, 8, 185, 0.54, 4.8, { cardinals: true });
    spawnRing(fx, x, y, col, 4, 134, 0.44, 3.4, { runeSides: 6, spin: 4 });
    spawnBurst(fx, x, y, col, '#ffffff', 28, { spdMin: 90, spdMax: 500, sizeMin: 3.5, sizeMax: 9.0, shape: 'star', vrot: 6, lifeMin: 0.45, lifeMax: 1.1 });
    spawnBurst(fx, x, y, '#ffffff', col, 22, { spdMin: 170, spdMax: 560, sizeMax: 5.5, shape: 'spark', lifeMax: 0.72 });
    spawnParticle(fx, { x, y, size: 54, color: '#ffffff', sec: col, life: 0.26, shape: 'cross', rot: 0 });
    spawnDebris(fx, x, Math.min(y + 10, fx.floorY - 4), 14, { spdMin: 180, spdMax: 580, sizeMin: 5, sizeMax: 13 });
    addShake(fx, 20);
    triggerImpactFrame(fx, 0.085, false);
    triggerDim(fx, 0.52, 0.72);
    triggerSpeedLines(fx, { mode: 'radial', alpha: 0.72, hold: 0.45, color: '#ffffff' });
  }

  function spawnSparkBurst(fx, x, y, color, count, speed, isCrit, coreColor) {
    if (!fx) return;
    const n = clamp(count || 10, 1, 20);
    const spdBase = speed || 260;
    const core = coreColor || '#ffffff';
    spawnBurst(fx, x, y, color || '#f5c442', core, n, {
      spdMin: spdBase * 0.55, spdMax: spdBase * 1.4,
      sizeMin: isCrit ? 3.2 : 2.2, sizeMax: isCrit ? 6.2 : 4.2,
      lifeMin: 0.18, lifeMax: 0.34, shape: 'spark'
    });
    spawnParticle(fx, {
      x, y, size: isCrit ? 26 : 16, color: isCrit ? '#fff3b8' : core,
      sec: color || '#ffffff', life: 0.11, shape: 'cross', rot: 0
    });
  }

  function spawnDust(fx, x, y, dirX, count) {
    if (!fx) return;
    const n = clamp(count || 5, 1, 10);
    for (let i = 0; i < n; i++) {
      spawnParticle(fx, {
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 18,
        y: y - 3 - Math.random() * 6,
        vx: (dirX || 0) * (40 + Math.random() * 90) + (Math.random() - 0.5) * 60,
        vy: -18 - Math.random() * 44,
        drag: 0.89,
        size: 6 + Math.random() * 6,
        sizeEnd: 18 + Math.random() * 12,
        color: '#cbd5e1',
        alpha: 0.52,
        glow: false,
        life: 0.28 + Math.random() * 0.18
      });
    }
  }

  function spawnLandingDust(fx, x, y, scale) {
    const s = clamp(scale || 1, 0.5, 2.4);
    const pairs = clamp(Math.round(4 * s), 3, 8);
    for (let i = 0; i < pairs; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      spawnParticle(fx, {
        kind: 'dust',
        x: x + dir * rand(4, 16) * s,
        y: y - rand(2, 7) * s,
        vx: dir * rand(55, 195) * s,
        vy: -rand(14, 65) * s,
        drag: 0.88,
        size: rand(7, 12) * s,
        sizeEnd: rand(22, 42) * s,
        color: '#cbd5e1',
        alpha: 0.56,
        glow: false,
        life: rand(0.30, 0.56)
      });
    }
  }

  function spawnDashDust(fx, x, y, dirX, dirY, scale) {
    const s = clamp(scale || 1, 0.5, 2.0);
    spawnDust(fx, x, y, -(dirX || 1) * s, Math.round(5 * s));
  }

  function spawnGroundSlam(fx, x, y, scale, color) {
    if (!fx) return;
    const s = clamp(scale || 1, 0.6, 2.4);
    const col = color || '#f5b841';
    spawnCrater(fx, x, y, 66 * s, { glowColor: col });
    spawnLandingDust(fx, x, y, s * 1.4);
    spawnDebris(fx, x, y, Math.round(12 * s), { spdMin: 200 * s, spdMax: 620 * s, sizeMin: 5, sizeMax: 13 * s });
    spawnRing(fx, x, y - 4, '#ffffff', 10, 125 * s, 0.32, 4.4, { cardinals: true });
    spawnRing(fx, x, y - 4, col, 8, 92 * s, 0.28, 3.0);
    spawnBurst(fx, x, y - 6, col, '#ffffff', 14 * s, { angle: -Math.PI * 0.5, spread: Math.PI, spdMin: 140, spdMax: 440 * s, shape: 'spark' });
    addShake(fx, 14 * s, 0, 1);
    if (s >= 1.15) {
      triggerImpactFrame(fx, 0.052, false);
      triggerSpeedLines(fx, { mode: 'radial', alpha: 0.52, hold: 0.18, color: '#ffffff' });
    }
  }

  function spawnText(fx, x, y, text, color, size) {
    if (!fx) return;
    if (fx.texts.length >= MAX_TEXTS) fx.texts.shift();
    let ny = y;
    for (let i = 0; i < fx.texts.length; i++) {
      const ft = fx.texts[i];
      if (Math.abs(ft.x - x) < 72 && Math.abs(ft.y - ny) < 22) ny = ft.y - 24;
    }
    fx.texts.push({
      x: x + rand(-8, 8),
      y: ny,
      vy: -56,
      text: String(text),
      color: color || '#ffffff',
      size: size || 16,
      life: 0.72,
      maxLife: 0.72
    });
  }

  function spawnAfterimage(fx, snap, color, opts) {
    if (!fx || !snap || !snap.pelvis || !snap.head) return;
    if (fx.afterimages.length >= MAX_AFTERIMAGES) fx.afterimages.shift();
    const life = (opts && opts.life) || 0.28;
    fx.afterimages.push({ snap, color: color || '#38bdf8', life, maxLife: life });
  }

  // ==================== UPDATE ====================
  function step(fx, dt, paused) {
    if (!fx || paused || dt <= 0) return;
    const d = Math.min(dt, 0.05);
    fx.time += d;

    if (fx.shake > 0.1 || Math.abs(fx.kickX) > 0.1 || Math.abs(fx.kickY) > 0.1) {
      fx.shakeX = (Math.random() * 2 - 1) * fx.shake + fx.kickX;
      fx.shakeY = (Math.random() * 2 - 1) * fx.shake + fx.kickY;
      fx.shake *= Math.pow(0.0008, d);
      const kd = Math.pow(0.0004, d);
      fx.kickX *= kd;
      fx.kickY *= kd;
    } else {
      fx.shake = 0; fx.shakeX = 0; fx.shakeY = 0; fx.kickX = 0; fx.kickY = 0;
    }

    if (fx.impactTimer > 0) fx.impactTimer = Math.max(0, fx.impactTimer - d);
    if (fx.flashAlpha > 0) fx.flashAlpha = Math.max(0, fx.flashAlpha - d * 2.4);

    if (fx.dimHold > 0) {
      fx.dimHold -= d;
      fx.dimAlpha += (fx.dimTarget - fx.dimAlpha) * Math.min(1, d * 12);
    } else {
      fx.dimTarget = 0;
      fx.dimAlpha = Math.max(0, fx.dimAlpha - d * 1.9);
    }

    const sl = fx.speedLines;
    if (sl.hold > 0) {
      sl.hold -= d;
      sl.alpha += (sl.target - sl.alpha) * Math.min(1, d * 18);
    } else {
      sl.target = 0;
      sl.alpha = Math.max(0, sl.alpha - d * 4.2);
    }

    for (let i = 0; i < fx.craters.length; i++) {
      if (fx.craters[i].glowLife > 0) fx.craters[i].glowLife = Math.max(0, fx.craters[i].glowLife - d);
    }

    const fy = fx.floorY;
    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life -= d;
      if (p.life <= 0) {
        p.inUse = false;
        fx.particles.splice(i, 1);
        continue;
      }
      p.vx += p.ax * d;
      p.vy += p.ay * d;
      if (p.drag !== 1) {
        const drag = Math.pow(p.drag, d * 60);
        p.vx *= drag;
        p.vy *= drag;
      }
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.rot += p.vrot * d;
      if (p.bounce > 0 && p.y >= fy) {
        p.y = fy - 0.5;
        p.vy = -Math.abs(p.vy) * p.bounce;
        p.vx *= 0.72;
      }
    }

    for (let i = fx.debris.length - 1; i >= 0; i--) {
      const b = fx.debris[i];
      b.life -= d;
      if (b.life <= 0) { fx.debris.splice(i, 1); continue; }
      b.vy += b.gravity * d;
      b.x += b.vx * d;
      b.y += b.vy * d;
      b.rot += b.vrot * d;
      if (b.y >= fy - b.size * 0.35 && b.vy > 0) {
        b.y = fy - b.size * 0.35;
        b.vy = -b.vy * b.bounce;
        b.vx *= 0.68;
        b.vrot *= 0.7;
        if (Math.abs(b.vy) < 40) { b.vy = 0; b.vx *= 0.5; b.vrot = 0; }
      }
    }

    const tick = (arr, fn) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const it = arr[i];
        it.life -= d;
        if (it.life <= 0) arr.splice(i, 1);
        else if (fn) fn(it);
      }
    };

    tick(fx.rings, (r) => { r.rot += r.spin * d; });
    tick(fx.ovalRings);
    tick(fx.zones, (z) => {
      z.rot += z.spin * d;
      if (z.life < 0.25) return;
      if (Math.random() < 5.5 * d) {
        const ox = z.x + rand(-z.r * 0.65, z.r * 0.65);
        const oy = z.y + rand(-6, 4);
        if (z.kind === 'scorch') {
          spawnParticle(fx, { x: ox, y: oy, vx: rand(-18, 18), vy: rand(-55, -25), ay: -65, size: rand(3.5, 6.8), color: '#ff6b2b', sec: '#ffd166', life: 0.36, shape: 'flame' });
        } else if (z.kind === 'static') {
          spawnParticle(fx, { x: ox, y: oy, vx: rand(-40, 40), vy: rand(-40, 20), size: rand(3.5, 6.5), color: '#5ce1ff', sec: '#ffffff', life: 0.16, shape: 'bolt' });
        } else if (z.kind === 'frost') {
          spawnParticle(fx, { x: ox, y: oy, vx: rand(-12, 12), vy: rand(-26, -10), size: rand(3, 5.5), color: '#ffffff', sec: z.color, life: 0.36, shape: 'cross' });
        } else if (z.kind === 'vortex' || z.kind === 'rune') {
          spawnParticle(fx, { x: ox, y: oy, vx: (z.x - ox) * 1.4, vy: rand(-40, -14), size: rand(2.2, 4.2), color: z.sec, sec: '#ffffff', life: 0.34, shape: 'diamond' });
        }
      }
    });
    tick(fx.lights);
    tick(fx.slashes);
    tick(fx.smears);
    tick(fx.bolts);
    tick(fx.afterimages);
    tick(fx.texts, (t) => { t.y += t.vy * d; t.vy *= Math.pow(0.2, d); });

    for (let i = fx.explosions.length - 1; i >= 0; i--) {
      fx.explosions[i].timer -= d;
      if (fx.explosions[i].timer <= 0) fx.explosions.splice(i, 1);
    }
  }

  // ==================== DRAW HELPERS ====================
  function strokeLimb(ctx, a, b, w) {
    if (!a || !b) return;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function drawAfterimages(ctx, fx) {
    if (!fx || !fx.afterimages.length) return;
    for (let i = 0; i < fx.afterimages.length; i++) {
      const a = fx.afterimages[i];
      const s = a.snap;
      const alpha = clamp((a.life / a.maxLife) * 0.48, 0, 0.5);
      const hr = Math.max(4, s.headR || 10);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = a.color;
      ctx.strokeStyle = a.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      strokeLimb(ctx, s.hipB, s.kneeB, hr * 0.95);
      strokeLimb(ctx, s.kneeB, s.ankleB, hr * 0.72);
      strokeLimb(ctx, s.shoulderB, s.elbowB, hr * 0.68);
      strokeLimb(ctx, s.elbowB, s.handB, hr * 0.56);
      strokeLimb(ctx, s.pelvis, s.chest, hr * 1.65);
      strokeLimb(ctx, s.chest, s.neck, hr * 0.72);
      ctx.beginPath(); ctx.arc(s.head.x, s.head.y, hr * 0.96, 0, Math.PI * 2); ctx.fill();
      strokeLimb(ctx, s.hipF, s.kneeF, hr * 0.98);
      strokeLimb(ctx, s.kneeF, s.ankleF, hr * 0.76);
      strokeLimb(ctx, s.shoulderF, s.elbowF, hr * 0.70);
      strokeLimb(ctx, s.elbowF, s.handF, hr * 0.58);
      ctx.restore();
    }
  }

  function drawUnderlay(ctx, fx, isLight) {
    if (!fx) return;
    const crackCol = isLight ? '#18141e' : '#05040d';
    const debrisCol = isLight ? '#6e6478' : '#26204a';
    const fy = fx.floorY;

    ctx.save();
    // 1. Permanent craters
    for (let i = 0; i < fx.craters.length; i++) {
      const c = fx.craters[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = crackCol;
      ctx.beginPath();
      ctx.ellipse(0, 2, c.r * 0.62, Math.max(4, c.r * 0.1), 0, 0, Math.PI * 2);
      ctx.fill();
      if (c.glowLife > 0 && c.glowColor) {
        drawGlow(ctx, 0, 2, c.r * 0.72, c.glowColor, (c.glowLife / c.glowMax) * 0.52);
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = crackCol;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = 0; k < c.cracks.length; k++) {
        const cr = c.cracks[k];
        ctx.lineWidth = cr.w;
        ctx.beginPath();
        ctx.moveTo(cr.segs[0].x, cr.segs[0].y);
        for (let s = 1; s < cr.segs.length; s++) ctx.lineTo(cr.segs[s].x, cr.segs[s].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = debrisCol;
      ctx.strokeStyle = crackCol;
      ctx.lineWidth = 1.4;
      for (let k = 0; k < c.chunks.length; k++) {
        const ch = c.chunks[k];
        ctx.save();
        ctx.translate(ch.ox, 2);
        ctx.rotate(ch.tilt);
        ctx.beginPath();
        ctx.moveTo(-ch.w * 0.6, 2);
        ctx.lineTo(-ch.w * 0.3, -ch.h);
        ctx.lineTo(ch.w * 0.4, -ch.h * 0.72);
        ctx.lineTo(ch.w * 0.65, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 2. Floor light reflections
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    for (let i = 0; i < fx.lights.length; i++) {
      const lt = fx.lights[i];
      if (!lt.floor) continue;
      const alt = Math.max(0, fy - lt.y);
      if (alt > 460) continue;
      const k = clamp(lt.life / lt.maxLife, 0, 1);
      const fl = lt.flicker ? (0.72 + 0.28 * Math.sin(fx.time * 48 + lt.seed)) : 1;
      const fall = 1 - alt / 460;
      drawFloorLight(ctx, lt.x, fy, lt.r * (0.95 + fall * 0.45), lt.color, lt.alpha * k * fall * fl * 0.72, isLight);
    }

    // 3. Aftermath zones
    for (let i = 0; i < fx.zones.length; i++) {
      const z = fx.zones[i];
      const k = clamp(z.life / z.maxLife, 0, 1);
      ctx.save();
      ctx.translate(z.x, z.y);
      ctx.rotate(z.rot);
      ctx.globalAlpha = k * 0.55;
      if (z.kind === 'scorch') {
        const fl = 0.78 + 0.22 * Math.sin(fx.time * 28 + z.x);
        drawGlow(ctx, 0, 0, z.r, '#140804', k * 0.6);
        drawGlow(ctx, 0, 0, z.r * 0.68, z.color, k * 0.42 * fl);
      } else if (z.kind === 'static') {
        drawGlow(ctx, 0, 0, z.r * 0.85, z.color, k * 0.48);
        ctx.strokeStyle = z.sec; ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 7]);
        ctx.beginPath(); ctx.arc(0, 0, z.r * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.kind === 'puddle') {
        ctx.scale(1, 0.35);
        ctx.strokeStyle = z.sec; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, z.r * (0.7 + (1 - k) * 0.35), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = z.color;
        ctx.beginPath(); ctx.arc(0, 0, z.r * 0.48, 0, Math.PI * 2); ctx.stroke();
      } else if (z.kind === 'vortex') {
        drawGlow(ctx, 0, 0, z.r, z.color, k * 0.55);
        ctx.strokeStyle = z.sec; ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.arc(0, 0, z.r * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        drawRunePolygon(ctx, z.r * 0.52, 4, -z.rot * 1.5);
      } else if (z.kind === 'frost') {
        drawGlow(ctx, 0, 0, z.r, z.color, k * 0.42);
        ctx.strokeStyle = z.sec; ctx.lineWidth = 1.6;
        drawRunePolygon(ctx, z.r * 0.85, 6, 0);
      } else if (z.kind === 'rune') {
        ctx.strokeStyle = z.color; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();
        drawRunePolygon(ctx, z.r * 0.82, 5, 0);
      }
      ctx.restore();
    }

    // 4. Expanding rings & sonic booms
    for (let i = 0; i < fx.rings.length; i++) {
      const r = fx.rings[i];
      const t = 1 - clamp(r.life / r.maxLife, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      const curR = r.r0 + (r.r1 - r.r0) * ease;
      if (curR <= 0.5) continue;
      const a = (1 - t) * r.alpha;
      const lw = Math.max(0.8, r.lw * (1 - t * 0.65));
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.rot);
      ctx.globalAlpha = a;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = lw;
      if (r.dashed) ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.stroke();
      if (!r.dashed && lw >= 2.0 && !isLight) {
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = a * 0.65;
        ctx.lineWidth = Math.max(0.7, lw * 0.34);
        ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
      if (r.runeSides >= 3) {
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = r.sec || r.color;
        ctx.lineWidth = Math.max(0.9, lw * 0.62);
        drawRunePolygon(ctx, curR * 0.86, r.runeSides, 0);
      }
      if (r.cardinals && curR >= 18) {
        const dSz = Math.max(2.0, lw * 1.05);
        ctx.fillStyle = r.sec || '#ffffff';
        ctx.globalAlpha = a * 0.92;
        for (let ci = 0; ci < 4; ci++) {
          const ca = (ci / 4) * Math.PI * 2;
          traceDiamond(ctx, Math.cos(ca) * curR, Math.sin(ca) * curR, dSz, dSz);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    for (let i = 0; i < fx.ovalRings.length; i++) {
      const ov = fx.ovalRings[i];
      const t = 1 - clamp(ov.life / ov.maxLife, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      const rx = ov.rx0 + (ov.rx1 - ov.rx0) * ease;
      const ry = ov.ry0 + (ov.ry1 - ov.ry0) * ease;
      const lw = Math.max(1, ov.lw * (1 - t * 0.7));
      ctx.save();
      ctx.translate(ov.x, ov.y);
      ctx.rotate(ov.angle);
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = ov.color; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = (1 - t) * 0.7;
      ctx.lineWidth = Math.max(0.65, lw * 0.34);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 5. Afterimages (when caller does not draw them separately)
    ctx.restore();
  }

  const _ptLX = new Float32Array(16);
  const _ptLY = new Float32Array(16);
  const _ptRX = new Float32Array(16);
  const _ptRY = new Float32Array(16);

  function drawProjectiles(ctx, projectiles, time, floorY, isLight) {
    if (!projectiles || !projectiles.length) return;
    const t = Number(time) || 0;
    const fy = floorY != null ? floorY : 900;
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (p.pattern !== 'G1' && p.delay && p.delay > 0) continue;
      const pal = p.pal || getElemInfo(p.elem);
      const col = p.color || pal.mid || pal.color || '#7c5cff';
      const sec = p.sec || pal.core || pal.sec || '#ffffff';
      const r = p.r || p.radius || 12;
      const ang = p.angle !== undefined ? p.angle : Math.atan2(p.vy || 0, p.vx || 1);
      const el = p.elem || '';
      const wt = p.weaponType || p.kind;

      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Legacy G1 pillar fallback (if any G1 is ever pushed into projectiles directly)
      if (p.pattern === 'G1' && p.pillarH) {
        const u = clamp(1 - p.life / p.maxLife, 0, 1);
        if (p.delay && p.delay > 0) {
          ctx.globalAlpha = 0.55; ctx.fillStyle = col;
          ctx.fillRect(p.x - r * 0.85, fy - 4, r * 1.7, 6);
        } else {
          const w = r * (1.2 - u * 0.45);
          const topY = Math.min(fy - 10, p.y - 6);
          const h = Math.max(10, Math.min(p.pillarH, fy - topY));
          ctx.globalAlpha = clamp(1 - u * 0.65, 0.2, 0.95);
          ctx.fillStyle = pal.edge || col; ctx.fillRect(p.x - w, topY, w * 2, h);
          ctx.fillStyle = col; ctx.fillRect(p.x - w * 0.66, topY, w * 1.32, h);
          ctx.fillStyle = sec; ctx.fillRect(p.x - w * 0.28, topY, w * 0.56, h);
        }
        ctx.restore();
        continue;
      }

      // 2-layer tapered vector ribbon trail (zero-GC scratch)
      if (p.trail && p.trail.length > 1) {
        const tr = p.trail;
        const n = Math.min(16, tr.length);
        const lx = _ptLX;
        const ly = _ptLY;
        const rx = _ptRX;
        const ry = _ptRY;
        for (let k = 0; k < n; k++) {
          const f = k / (n - 1);
          const cur = tr[k];
          const prev = tr[Math.max(0, k - 1)];
          const next = tr[Math.min(n - 1, k + 1)];
          const dx = next.x - prev.x;
          const dy = next.y - prev.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const hw = r * 0.72 * f * f;
          lx[k] = cur.x + nx * hw; ly[k] = cur.y + ny * hw;
          rx[k] = cur.x - nx * hw; ry[k] = cur.y - ny * hw;
        }
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.56;
        ctx.beginPath();
        ctx.moveTo(lx[0], ly[0]);
        for (let k = 1; k < n; k++) ctx.lineTo(lx[k], ly[k]);
        ctx.lineTo(p.x, p.y);
        for (let k = n - 1; k >= 0; k--) ctx.lineTo(rx[k], ry[k]);
        ctx.closePath();
        ctx.fill();
        if (n >= 3) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.62;
          const s0 = Math.floor(n * 0.35);
          ctx.beginPath();
          ctx.moveTo(tr[s0].x, tr[s0].y);
          for (let k = s0 + 1; k < n; k++) ctx.lineTo(lerp(tr[k].x, lx[k], 0.38), lerp(tr[k].y, ly[k], 0.38));
          ctx.lineTo(p.x, p.y);
          for (let k = n - 1; k > s0; k--) ctx.lineTo(lerp(tr[k].x, rx[k], 0.38), lerp(tr[k].y, ry[k], 0.38));
          ctx.closePath();
          ctx.fill();
        }
      }

      if (wt === 'rock') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        drawGlow(ctx, p.x, p.y, r * 1.9, col, 0.52);
        ctx.translate(p.x, p.y);
        ctx.rotate(t * 12);
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const rr = r * (k % 2 === 0 ? 1.15 : 0.84);
          pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
        }
        ctx.beginPath();
        for (let k = 0; k < 6; k++) (k === 0 ? ctx.moveTo(pts[k].x, pts[k].y) : ctx.lineTo(pts[k].x, pts[k].y));
        ctx.closePath();
        ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = Math.max(2.2, r * 0.24); ctx.stroke();
        ctx.fillStyle = '#475569'; ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.moveTo(-r * 0.16, -r * 0.16); ctx.lineTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.lineTo(pts[2].x, pts[2].y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = sec; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
        continue;
      }

      ctx.globalAlpha = 1;
      drawGlow(ctx, p.x, p.y, r * 2.1, col, 0.54);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);

      if (p.kind === 'wave' || el === 'wave') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(-r * 0.28, 0, r * 1.58, -1.16, 1.16);
        ctx.arc(-r * 0.92, 0, r * 1.02, 1.16, -1.16, true);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-r * 0.22, 0, r * 1.44, -0.78, 0.78);
        ctx.arc(-r * 0.56, 0, r * 1.08, 0.78, -0.78, true);
        ctx.closePath(); ctx.fill();
      } else if (el === 'fire') {
        const fl = Math.sin(t * 32) * r * 0.22;
        ctx.globalCompositeOperation = 'source-over';
        const traceFb = (sc, dy) => {
          ctx.beginPath();
          ctx.moveTo(r * 1.18 * sc, 0);
          ctx.bezierCurveTo(r * 1.12 * sc, -r * 0.98 * sc, -r * 0.2 * sc, -r * 1.12 * sc, -r * 1.68 * sc, -r * 0.32 * sc + dy);
          ctx.quadraticCurveTo(-r * 0.95 * sc, -r * 0.08 * sc, -r * 1.95 * sc, dy * 1.2);
          ctx.quadraticCurveTo(-r * 0.95 * sc, r * 0.12 * sc, -r * 1.58 * sc, r * 0.42 * sc + dy);
          ctx.bezierCurveTo(-r * 0.2 * sc, r * 1.12 * sc, r * 1.12 * sc, r * 0.98 * sc, r * 1.18 * sc, 0);
          ctx.closePath();
        };
        traceFb(1.05, fl);
        ctx.strokeStyle = '#1c0503'; ctx.lineWidth = Math.max(2.0, r * 0.26); ctx.stroke();
        ctx.fillStyle = '#b91c1c'; ctx.fill();
        traceFb(0.84, fl * 0.7);
        ctx.fillStyle = '#f97316'; ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.ellipse(r * 0.18, 0, r * 0.68, r * 0.50, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.ellipse(r * 0.34, 0, r * 0.36, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      } else if (el === 'water') {
        const fl = Math.sin(t * 26) * r * 0.20;
        ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath();
        ctx.moveTo(r * 1.24, 0);
        ctx.bezierCurveTo(r * 1.05, -r * 0.92, -r * 0.35, -r * 0.98, -r * 1.72, -r * 0.18 + fl);
        ctx.quadraticCurveTo(-r * 1.0, r * 0.14, -r * 1.56, r * 0.38 + fl);
        ctx.bezierCurveTo(-r * 0.25, r * 0.96, r * 1.05, r * 0.92, r * 1.24, 0);
        ctx.closePath();
        ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = Math.max(2.0, r * 0.26); ctx.stroke();
        ctx.fillStyle = '#0369a1'; ctx.fill();
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath(); ctx.ellipse(r * 0.12, -r * 0.04, r * 0.78, r * 0.56, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(r * 0.38, -r * 0.24, r * 0.38, r * 0.16, -0.25, 0, Math.PI * 2); ctx.fill();
      } else if (el === 'shadow') {
        const fl = Math.sin(t * 28) * r * 0.28;
        ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath();
        ctx.moveTo(r * 1.32, 0);
        ctx.bezierCurveTo(r * 0.95, -r * 0.96, -r * 0.35, -r * 0.95, -r * 1.85, -r * 0.28 + fl);
        ctx.quadraticCurveTo(-r * 0.9, 0, -r * 1.72, r * 0.36 + fl);
        ctx.bezierCurveTo(-r * 0.35, r * 0.95, r * 0.95, r * 0.96, r * 1.32, 0);
        ctx.closePath();
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.2, r * 0.26); ctx.stroke();
        ctx.fillStyle = '#090214'; ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(r * 0.42, 0, r * 0.28, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      } else if (el === 'telekinesis') {
        ctx.rotate(t * 9);
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.6, r * 0.20);
        tracePoly(ctx, r * 1.18, 6, 0, false); ctx.stroke();
        ctx.fillStyle = sec; traceDiamond(ctx, 0, 0, r * 0.68, r * 0.68); ctx.fill();
        ctx.fillStyle = '#ffffff'; traceStar4(ctx, 0, 0, r * 0.52, r * 0.52, r * 0.16); ctx.fill();
      } else if (el === 'tech') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(r * 1.75, 0);
        ctx.lineTo(r * 0.45, r * 0.60);
        ctx.lineTo(-r * 1.25, r * 0.72);
        ctx.lineTo(-r * 0.85, 0);
        ctx.lineTo(-r * 1.25, -r * 0.72);
        ctx.lineTo(r * 0.45, -r * 0.60);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        traceDiamond(ctx, r * 0.42, 0, r * 0.88, r * 0.28);
        ctx.fill();
      } else if (p.kind === 'shard' || el === 'ice' || el === 'light' || el === 'lightning') {
        ctx.fillStyle = col; traceDiamond(ctx, r * 0.2, 0, r * 1.78, r * 0.66); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(r * 1.98, 0); ctx.lineTo(r * 0.2, -r * 0.66); ctx.lineTo(-r * 1.1, 0); ctx.closePath(); ctx.fill();
        if (el === 'lightning') {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, r * 0.16);
          const zig = Math.sin(t * 48) * r * 0.35;
          ctx.beginPath(); ctx.moveTo(-r * 1.8, -zig); ctx.lineTo(-r * 0.6, zig); ctx.lineTo(r * 0.6, -zig * 0.8); ctx.lineTo(r * 1.7, 0); ctx.stroke();
        } else if (el === 'light') {
          ctx.fillStyle = '#ffffff'; traceStar4(ctx, -r * 0.45, 0, r * 0.95, r * 0.95, r * 0.22); ctx.fill();
        }
      } else if (p.kind === 'vortex' || el === 'void') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#090214';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.8, r * 0.22);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(t * 8);
        ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.2, r * 0.14);
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.55, r * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (el === 'cosmic') {
        ctx.rotate(t * 7);
        ctx.fillStyle = col; traceStar4(ctx, 0, 0, r * 1.55, r * 1.55, r * 0.42); ctx.fill();
        ctx.rotate(-t * 12);
        ctx.fillStyle = sec; traceStar4(ctx, 0, 0, r * 0.96, r * 0.96, r * 0.28); ctx.fill();
        ctx.fillStyle = '#ffffff'; traceDiamond(ctx, 0, 0, r * 0.42, r * 0.42); ctx.fill();
      } else {
        const pulse = 1 + Math.sin(t * 26) * 0.08;
        ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath(); ctx.ellipse(r * 0.08, 0, r * 1.18 * pulse, r * 0.88 * pulse, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = Math.max(2.0, r * 0.24); ctx.stroke();
        ctx.fillStyle = col; ctx.fill();
        ctx.fillStyle = sec;
        ctx.beginPath(); ctx.ellipse(r * 0.16, 0, r * 0.78 * pulse, r * 0.58 * pulse, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(r * 0.24, 0, r * 0.42, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBeams(ctx, beams, beamStruggle, time, isLight) {
    const t = Number(time) || 0;
    const drawSingleBeam = (x1, y1, ang, len, width, col, sec, alpha) => {
      if (len < 1) return;
      ctx.save();
      ctx.translate(x1, y1);
      ctx.rotate(ang);
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      ctx.globalAlpha = alpha * 0.34;
      ctx.fillStyle = col;
      ctx.fillRect(0, -width * 1.0, len, width * 2.0);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha * 0.96;
      traceWavyStream(ctx, len, width * 0.50, width * 0.50, width * 0.10, 14, t * 24, 10, 0);
      ctx.strokeStyle = '#0b0a14';
      ctx.lineWidth = Math.max(2.0, width * 0.14);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = sec || '#ffffff';
      ctx.fillRect(0, -width * 0.21, len, width * 0.42);

      if (len > 48) {
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        const rCnt = len > 260 ? 3 : 2;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, width * 0.09);
        for (let ri = 0; ri < rCnt; ri++) {
          const ph = (t * 4.8 + ri / rCnt) % 1;
          const rx = ph * len;
          ctx.globalAlpha = alpha * (1 - Math.abs(ph - 0.5) * 1.35) * 0.85;
          ctx.beginPath(); ctx.ellipse(rx, 0, width * 0.22, width * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
        }
        const fR = width * 1.15;
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = col; traceStar4(ctx, 0, 0, fR * 0.88, fR * 1.25, fR * 0.25); ctx.fill();
        ctx.fillStyle = '#ffffff'; traceStar4(ctx, 0, 0, fR * 0.48, fR * 0.72, fR * 0.14); ctx.fill();
        if (!beamStruggle) {
          ctx.fillStyle = col; traceStar4(ctx, len, 0, fR * 0.88, fR * 1.25, fR * 0.25); ctx.fill();
          ctx.fillStyle = '#ffffff'; traceStar4(ctx, len, 0, fR * 0.48, fR * 0.72, fR * 0.14); ctx.fill();
        }
      }
      ctx.restore();
    };

    if (beams && beams.length) {
      for (let i = 0; i < beams.length; i++) {
        const b = beams[i];
        const pal = b.pal || getElemInfo(b.elem);
        const col = pal.mid || pal.color || '#f5c442';
        const sec = pal.core || pal.sec || '#ffffff';
        const pulse = 1 + Math.sin(t * 38 + i) * 0.10;
        const k = b.inStruggle ? 1.0 : clamp(b.life / 0.35, 0.2, 1.0);
        const w = (b.width || 30) * pulse * (b.inStruggle ? 1.12 : (0.45 + k * 0.65));
        drawSingleBeam(b.x, b.y, b.angle, b.length, w, col, sec, k);
      }
    }

    if (beamStruggle) {
      const pulse = 1 + Math.sin(t * 32) * 0.12;
      const clashR = 48 * pulse;
      const c1 = (beamStruggle.p1Beam && beamStruggle.p1Beam.pal && beamStruggle.p1Beam.pal.mid) || '#5ce1ff';
      const c2 = (beamStruggle.p2Beam && beamStruggle.p2Beam.pal && beamStruggle.p2Beam.pal.mid) || '#ff4da6';
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      drawGlow(ctx, beamStruggle.cx, beamStruggle.cy, clashR * 2.1, c1, 0.58);
      drawGlow(ctx, beamStruggle.cx, beamStruggle.cy, clashR * 1.9, c2, 0.58);
      ctx.translate(beamStruggle.cx, beamStruggle.cy);
      ctx.strokeStyle = c1; ctx.lineWidth = Math.max(2.0, clashR * 0.075); ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(0, 0, clashR * 1.28, clashR * 0.42, 0.52 + Math.sin(t * 12) * 0.1, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = c2;
      ctx.beginPath(); ctx.ellipse(0, 0, clashR * 1.22, clashR * 0.40, -0.52 - Math.cos(t * 12) * 0.1, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(t * 9);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = c1; traceStar4(ctx, 0, 0, clashR * 1.25, clashR * 1.25, clashR * 0.34); ctx.fill();
      ctx.rotate(Math.PI * 0.25);
      ctx.fillStyle = c2; traceStar4(ctx, 0, 0, clashR * 1.12, clashR * 1.12, clashR * 0.30); ctx.fill();
      ctx.fillStyle = '#ffffff'; traceStar4(ctx, 0, 0, clashR * 0.72, clashR * 0.72, clashR * 0.24); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const ph = (t * 5.0 + i * 0.167) % 1;
        const a = i * 1.047 + t * 1.8;
        const dist = clashR * (0.45 + ph * 1.35);
        ctx.save(); ctx.rotate(a);
        ctx.globalAlpha = (1 - ph) * 0.95;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : c1;
        traceDiamond(ctx, dist, 0, clashR * 0.18 * (1 - ph * 0.4), clashR * 0.08); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function drawCastIndicators(ctx, p1, p2, time, isLight) {
    const t = Number(time) || 0;
    const Rig = AHO.RigAdapter;
    const list = [p1, p2];
    for (let i = 0; i < 2; i++) {
      const f = list[i];
      if (!f || f.dead || !f.skel) continue;
      const s = f.scale || 1;
      const hov = Number.isFinite(f.hoverY) ? f.hoverY : 0;
      const cPt = Rig ? Rig.getAnchor(f, 'center') : { x: f.x, y: f.y - 60 * s - hov };

      // Rotating cast circle during anticipation
      if (f.state === 'cast' && f.pendingCast) {
        const isUlt = f.castKind === 'ult';
        const total = Math.max(0.05, (f.castTotalDur || (isUlt ? 0.65 : 0.42)) * (isUlt ? 0.36 : 0.30));
        const prog = clamp(1 - f.pendingCast.timer / total, 0, 1);
        const el = getElemInfo(f.castElem || f.pendingCast.elem || (f.hero && f.hero.elements && f.hero.elements[0]) || 'energy');
        const col = el.mid || el.color || f.aura;
        const sec = el.core || el.sec || '#ffffff';
        const origType = isUlt
          ? ((f.hero && (f.hero.ultBeamOrigin || f.hero.beamOrigin)) || 'hands')
          : ((f.hero && f.hero.beamOrigin) || 'weapon');
        const org = (Rig && origType === 'chest') ? Rig.getAnchor(f, 'chest') : (Rig ? Rig.getBeamOrigin(f, origType) : cPt);
        const ox = org.x;
        const oy = origType === 'chest' ? org.y : (org.y - hov);
        const rr = (isUlt ? 28 : 17) * s * (0.82 + prog * 0.24) * (1 + Math.sin(t * 24) * 0.08);
        ctx.save();
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        ctx.lineCap = 'round';
        drawGlow(ctx, ox, oy, rr * 1.65, col, 0.45 + prog * 0.32);
        ctx.strokeStyle = col; ctx.globalAlpha = 0.28; ctx.lineWidth = Math.max(1.0, rr * 0.08);
        ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 0.96; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.0, rr * 0.16);
        ctx.beginPath(); ctx.arc(ox, oy, rr, -Math.PI * 0.5, -Math.PI * 0.5 + prog * Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.8, rr * 0.06);
        ctx.beginPath(); ctx.arc(ox, oy, rr, -Math.PI * 0.5, -Math.PI * 0.5 + prog * Math.PI * 2); ctx.stroke();
        ctx.save(); ctx.translate(ox, oy);
        ctx.strokeStyle = col; ctx.globalAlpha = 0.78; ctx.lineWidth = Math.max(1.1, rr * 0.075);
        tracePoly(ctx, rr * 0.80, isUlt ? 8 : 6, t * (isUlt ? 4.8 : 3.6), false); ctx.stroke();
        ctx.strokeStyle = sec; ctx.globalAlpha = 0.84;
        tracePoly(ctx, rr * 0.58, isUlt ? 3 : 4, -t * 4.6, false); ctx.stroke();
        ctx.fillStyle = '#ffffff'; traceStar4(ctx, 0, 0, rr * (0.28 + prog * 0.22), rr * (0.28 + prog * 0.22), rr * 0.10); ctx.fill();
        ctx.restore();
        ctx.restore();
      }

      // Status indicators (burn, slow, shock/stun, blind)
      if ((f.burnTimer || 0) > 0.05) {
        drawGlow(ctx, cPt.x, cPt.y, 28 * s, '#ff6b2b', 0.34);
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const ph = (t * 3.4 + k * 0.33) % 1;
          const fx2 = cPt.x + (k - 1) * 9 * s + Math.sin(t * 9 + k * 2) * 2.5 * s;
          const fy2 = cPt.y + 8 * s - ph * 26 * s;
          const fade = Math.sin(ph * Math.PI);
          const fh = (8 + (k % 2) * 3) * s;
          ctx.globalAlpha = fade * 0.92;
          ctx.fillStyle = '#ff6b2b'; traceDiamond(ctx, fx2, fy2, fh * 0.42, fh); ctx.fill();
          ctx.fillStyle = '#ffd166'; traceDiamond(ctx, fx2, fy2 + fh * 0.15, fh * 0.22, fh * 0.56); ctx.fill();
        }
        ctx.restore();
      }
      if ((f.slowTimer || 0) > 0.05) {
        ctx.save(); ctx.translate(cPt.x, cPt.y); ctx.rotate(-t * 1.8);
        ctx.strokeStyle = '#8be9fd'; ctx.lineWidth = Math.max(1.2, 1.6 * s); ctx.globalAlpha = 0.78;
        tracePoly(ctx, 36 * s, 6, 0, false); ctx.stroke();
        ctx.restore();
      }
      if ((f.stunTimer || 0) > 0.05 || (f.shockTimer || 0) > 0.05) {
        const ht = Rig ? Rig.getAnchor(f, 'headTop') : { x: f.x, y: cPt.y - 48 * s };
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const a = t * 9 + (k / 3) * Math.PI * 2;
          const sx = ht.x + Math.cos(a) * 16 * s;
          const sy = ht.y - 8 * s + Math.sin(a) * 5 * s;
          traceStar4(ctx, sx, sy, 4.2 * s, 4.2 * s, 1.3 * s);
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = 1.3 * s; ctx.stroke();
          ctx.fillStyle = (f.shockTimer || 0) > 0 ? '#5ce1ff' : '#fde047'; ctx.fill();
        }
        ctx.restore();
      }
      if ((f.blindTimer || 0) > 0.05) {
        const hd = Rig ? Rig.getAnchor(f, 'head') : { x: f.x, y: cPt.y - 36 * s };
        ctx.save(); ctx.translate(hd.x, hd.y); ctx.rotate(t * 4.5);
        ctx.strokeStyle = '#ffe58f'; ctx.lineWidth = 1.5 * s;
        tracePoly(ctx, 16 * s, 6, 0, false); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawDroppedWeapons(ctx, dropped, time) {
    if (!dropped || !dropped.length) return;
    const t = Number(time) || 0;
    for (let i = 0; i < dropped.length; i++) {
      const d = dropped[i];
      const bob = d.canPickup ? Math.sin(t * 6 + i) * 2.5 : 0;
      ctx.save();
      ctx.translate(d.x, d.y + bob);
      ctx.rotate(d.angle || 0.14);
      if (d.weapon === 'star_staff') {
        ctx.strokeStyle = '#1b2036'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(54, 0); ctx.stroke();
        ctx.strokeStyle = '#f5c442'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(54, 0); ctx.stroke();
        ctx.fillStyle = '#f5c442'; traceDiamond(ctx, 54, 0, 10, 9); ctx.fill();
        ctx.fillStyle = '#c084fc'; traceDiamond(ctx, 54, 0, 4, 4); ctx.fill();
      } else if (d.weapon === 'scythe') {
        ctx.strokeStyle = '#9d174d'; ctx.lineWidth = 3.8;
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(50, 0); ctx.stroke();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(52, 0); ctx.quadraticCurveTo(42, -28, 12, -32); ctx.quadraticCurveTo(32, -16, 44, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f5c442'; traceDiamond(ctx, 51, 0, 7, 6); ctx.fill();
      }
      ctx.restore();
      if (d.canPickup) {
        ctx.save();
        ctx.strokeStyle = d.weapon === 'scythe' ? 'rgba(255,77,166,0.55)' : 'rgba(245,196,66,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 4, 24 + Math.sin(t * 6) * 4, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawOverlay(ctx, fx, isLight) {
    if (!fx) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Bouncing rock debris
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < fx.debris.length; i++) {
      const b = fx.debris[i];
      const k = clamp(b.life / Math.min(0.45, b.maxLife), 0, 1);
      const vs = b.verts;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.globalAlpha = k * 0.96;
      ctx.beginPath();
      ctx.moveTo(vs[0].x, vs[0].y);
      for (let v = 1; v < vs.length; v++) ctx.lineTo(vs[v].x, vs[v].y);
      ctx.closePath();
      ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = Math.max(2.0, b.size * 0.24); ctx.stroke();
      ctx.fillStyle = b.color; ctx.fill();
      ctx.restore();
    }

    // 2. Local light blooms
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    const lMul = isLight ? 0.38 : 0.82;
    for (let i = 0; i < fx.lights.length; i++) {
      const lt = fx.lights[i];
      const k = clamp(lt.life / lt.maxLife, 0, 1);
      const fl = lt.flicker ? (0.72 + 0.28 * Math.sin(fx.time * 52 + lt.seed)) : 1;
      drawGlow(ctx, lt.x, lt.y, lt.r * (0.75 + k * 0.35), lt.color, lt.alpha * k * fl * lMul);
    }

    // 3. Cel-shade billowing explosions
    for (let i = 0; i < fx.explosions.length; i++) {
      const ex = fx.explosions[i];
      const u = 1 - clamp(ex.timer / Math.max(0.01, ex.maxTimer), 0, 1);
      const fade = 1 - u;
      const ease = 1 - Math.pow(1 - u, 3);
      const curR = ex.r * (0.28 + 0.88 * ease);
      const isDarkEl = ex.elem === 'shadow' || ex.elem === 'void';
      const isFireEl = ex.elem === 'fire';
      ctx.save();
      ctx.translate(ex.x, ex.y);
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      drawGlow(ctx, 0, 0, curR * 1.8, ex.color, 0.82 * fade);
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
        drawBillowPuffs(ctx, outPuffs, inkC, Math.max(2.2, curR * 0.038), baseC, null, null, cf * 0.94);
        if (midPuffs.length) drawBillowPuffs(ctx, midPuffs, null, 0, midC, null, hiC, clamp(1 - u / 0.66, 0, 1) * 0.96);
        if (corePuffs.length) drawBillowPuffs(ctx, corePuffs, null, 0, '#fffbeb', null, '#ffffff', clamp(1 - u / 0.42, 0, 1));
      }
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (let r = 0; r < ex.ringCount; r++) {
        const ru = clamp((u - r * 0.08) / 0.85, 0, 1);
        if (ru <= 0 || ru >= 1) continue;
        const rr = ex.r * (0.32 + ru * (1.28 - r * 0.2));
        ctx.globalAlpha = (1 - ru) * 0.88;
        ctx.strokeStyle = r === 0 ? '#ffffff' : (r === 1 ? ex.sec : ex.color);
        ctx.lineWidth = Math.max(1.2, (6.0 - r * 1.8) * (1 - ru));
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
      }
      if (u < 0.56) {
        const rf = 1 - u / 0.56;
        ctx.globalAlpha = rf * 0.88;
        ctx.strokeStyle = '#ffffff';
        for (let s = 0; s < ex.rays; s++) {
          const a = ex.rot + (s / ex.rays) * Math.PI * 2;
          const r0 = curR * (0.72 + u * 0.35);
          const r1 = ex.r * (s % 2 === 0 ? 1.45 : 1.02) * (0.55 + u * 1.0);
          ctx.lineWidth = (s % 2 === 0 ? 3.0 : 1.7) * rf;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.quadraticCurveTo(Math.cos(a + 0.06) * (r0 + r1) * 0.5, Math.sin(a + 0.06) * (r0 + r1) * 0.5, Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.stroke();
        }
      }
      ctx.restore();
      drawFloorLight(ctx, ex.x, fx.floorY, curR * 1.7, ex.color, 0.76 * fade, isLight);
    }

    // 4. Smears & slashes
    ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    for (let i = 0; i < fx.smears.length; i++) {
      const sm = fx.smears[i];
      const t = 1 - clamp(sm.life / sm.maxLife, 0, 1);
      const k = 1 - t;
      const steps = 14;
      const rOut = sm.radius * (0.90 + t * 0.22);
      const thick = sm.thickness * (0.30 + k * 0.88);
      const span = sm.endAngle - sm.startAngle;
      ctx.save(); ctx.translate(sm.x, sm.y);
      const drawArc = (col, alpha, wMul) => {
        ctx.fillStyle = col; ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const a = sm.startAngle + span * (s / steps);
          if (s === 0) ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
          else ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        }
        for (let s = steps; s >= 0; s--) {
          const u = s / steps;
          const a = sm.startAngle + span * u;
          const rr = Math.max(3, rOut - thick * wMul * Math.pow(Math.sin(u * Math.PI), 0.85));
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath(); ctx.fill();
      };
      drawArc(sm.color, k * 0.88, 1.0);
      drawArc('#ffffff', k * 0.94, 0.36);
      ctx.restore();
    }

    for (let i = 0; i < fx.slashes.length; i++) {
      const s = fx.slashes[i];
      const t = 1 - clamp(s.life / s.maxLife, 0, 1);
      const k = 1 - t;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.scale(1, s.flip);
      ctx.globalAlpha = k;
      const r = s.radius * (0.85 + t * 0.35);
      const half = s.arc * 0.5;
      const thick = s.thickness * (0.25 + k * 0.85);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(0, 0, r, -half, half);
      ctx.arc(-thick * 0.92, 0, Math.max(2, r - thick), half, -half, true);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.97, -half * 0.74, half * 0.74);
      ctx.arc(-thick * 0.42, 0, Math.max(1, r - thick * 0.42), half * 0.74, -half * 0.74, true);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 5. Re-seeded lightning bolts (~22 Hz)
    const strokePts = (pts) => {
      if (!pts || !pts.length) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    };
    const tick = Math.floor(fx.time * 22);
    for (let i = 0; i < fx.bolts.length; i++) {
      const b = fx.bolts[i];
      const k = clamp(b.life / b.maxLife, 0, 1);
      if (b.flicker && b.lastTick !== tick) {
        b.lastTick = tick;
        const bSeed = b.seed + tick * 13.7;
        b.pts = buildSeededBolt(b.x1, b.y1, b.x2, b.y2, b.disp, b.segs, bSeed);
        b.branches.length = 0;
        const dist = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
        const baseAng = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
        for (let bi = 0; bi < b.bCount; bi++) {
          const pIdx = 1 + Math.floor(hash01(bSeed + bi * 5.3) * Math.max(1, b.pts.length - 2));
          const sp = b.pts[pIdx];
          const ang = baseAng + (hash01(bSeed + bi * 9.7) * 2 - 1) * 1.15;
          const blen = dist * (0.18 + hash01(bSeed + bi * 14.1) * 0.28);
          b.branches.push(buildSeededBolt(sp.x, sp.y, sp.x + Math.cos(ang) * blen, sp.y + Math.sin(ang) * blen, b.disp * 0.45, 4, bSeed + bi * 37));
        }
      }
      const fl = b.flicker ? (0.64 + 0.36 * hash01(b.seed + tick * 7.9)) : 1;
      const lw = b.lw * (k > 0.65 ? (1.15 + (k - 0.65) * 1.5) : (0.38 + k * 0.9));
      ctx.globalAlpha = k * fl * 0.36; ctx.strokeStyle = isLight ? '#0b0a14' : b.color; ctx.lineWidth = lw * 3.8; strokePts(b.pts);
      ctx.globalAlpha = k * fl * 0.94; ctx.strokeStyle = b.color; ctx.lineWidth = lw * 1.8; strokePts(b.pts);
      ctx.globalAlpha = k * fl; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.0, lw * 0.72); strokePts(b.pts);
      for (let bi = 0; bi < b.branches.length; bi++) {
        ctx.globalAlpha = k * fl * 0.75; ctx.strokeStyle = b.color; ctx.lineWidth = Math.max(1.0, lw * 0.9); strokePts(b.branches[bi]);
        ctx.globalAlpha = k * fl * 0.92; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.65, lw * 0.4); strokePts(b.branches[bi]);
      }
    }

    // 6. Pooled particles (11 shapes + dust)
    for (let i = 0; i < fx.particles.length; i++) {
      const p = fx.particles[i];
      const k = clamp(p.life / p.maxLife, 0, 1);
      const sz = p.sizeEnd + (p.size - p.sizeEnd) * k;
      if (sz <= 0.25) continue;
      ctx.globalCompositeOperation = (p.kind === 'flame' || p.kind === 'smoke' || p.kind === 'drop' || p.kind === 'dust' || !p.glow || isLight)
        ? 'source-over' : 'lighter';
      ctx.globalAlpha = p.alpha * k;
      ctx.fillStyle = p.color;

      if (p.kind === 'dust') {
        drawCloudPuff(ctx, p.x, p.y, sz, p.color, isLight ? '#1e143c' : '#060410', 'rgba(11,10,20,0.52)', p.alpha * k);
      } else if (p.kind === 'flame') {
        const fl = 0.86 + 0.16 * Math.sin(fx.time * 30 + p.seed);
        const sway = Math.sin(fx.time * 22 + p.seed * 1.7) * sz * 0.44;
        const fh = sz * 2.1 * fl;
        const fw = sz * 0.96;
        ctx.save(); ctx.translate(p.x, p.y);
        traceFlame(ctx, 0, 0, fw, fh, sway, 0);
        if (sz >= 4.0) { ctx.strokeStyle = '#1c0503'; ctx.lineWidth = Math.max(1.8, sz * 0.30); ctx.stroke(); }
        ctx.fillStyle = k < 0.32 ? '#991b1b' : p.color; ctx.fill();
        traceFlame(ctx, 0, -fh * 0.04, fw * 0.66, fh * 0.72, sway * 0.68, 0);
        ctx.fillStyle = p.sec || '#facc15'; ctx.fill();
        ctx.restore();
      } else if (p.kind === 'bolt') {
        const seed = p.seed + Math.floor(fx.time * 48) * 5.3;
        const len = sz * 1.9;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + Math.sin(seed) * 0.4);
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.lineTo(-len * 0.15, Math.sin(seed * 1.7) * sz * 0.55);
        ctx.lineTo(len * 0.18, Math.cos(seed * 2.1) * sz * 0.55);
        ctx.lineTo(len * 0.55, 0);
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.8, sz * 0.36); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.85, sz * 0.16); ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'diamond') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        traceDiamond(ctx, 0, 0, sz * 0.72, sz * 1.25); ctx.fill();
        if (p.glow && sz >= 2.8) { ctx.fillStyle = '#ffffff'; traceDiamond(ctx, 0, 0, sz * 0.32, sz * 0.56); ctx.fill(); }
        ctx.restore();
      } else if (p.kind === 'cross') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.sec || p.color; traceStar4(ctx, 0, 0, sz * 1.35, sz * 1.35, sz * 0.16); ctx.fill();
        ctx.fillStyle = '#ffffff'; traceStar4(ctx, 0, 0, sz * 0.82, sz * 0.82, sz * 0.11); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'spark') {
        const ang = Math.atan2(p.vy, p.vx);
        const len = Math.max(sz * 2.4, Math.hypot(p.vx, p.vy) * 0.054);
        const hw = Math.max(0.85, sz * 0.36);
        const bend = Math.sin(p.seed + fx.time * 18) * hw * 1.3;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(hw * 0.9, 0);
        ctx.quadraticCurveTo(-len * 0.42, -hw + bend, -len, bend * 0.6);
        ctx.quadraticCurveTo(-len * 0.42, hw + bend, hw * 0.9, 0);
        ctx.closePath(); ctx.fillStyle = p.color; ctx.fill();
        if (sz >= 2.2) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(hw * 0.55, 0);
          ctx.quadraticCurveTo(-len * 0.25, -hw * 0.42 + bend * 0.5, -len * 0.56, bend * 0.3);
          ctx.quadraticCurveTo(-len * 0.25, hw * 0.42 + bend * 0.5, hw * 0.55, 0);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (p.kind === 'shard') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.moveTo(sz * 1.55, 0); ctx.lineTo(0, sz * 0.58); ctx.lineTo(-sz * 1.2, 0); ctx.lineTo(0, -sz * 0.58); ctx.closePath();
        ctx.fillStyle = p.color; ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.globalAlpha = p.alpha * k * 0.65;
        ctx.beginPath(); ctx.moveTo(sz * 1.55, 0); ctx.lineTo(0, -sz * 0.58); ctx.lineTo(-sz * 0.9, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'drop') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.beginPath();
        ctx.moveTo(sz * 1.15, 0); ctx.quadraticCurveTo(sz * 0.4, sz * 0.85, -sz * 1.45, 0); ctx.quadraticCurveTo(sz * 0.4, -sz * 0.85, sz * 1.15, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sz * 0.35, -sz * 0.22, Math.max(0.6, sz * 0.22), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'smoke') {
        drawCloudPuff(ctx, p.x, p.y, sz, p.color, '#060410', 'rgba(11,10,20,0.62)', p.alpha * k);
      } else if (p.kind === 'petal') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(sz * 1.4, 0); ctx.quadraticCurveTo(sz * 0.2, sz * 0.85, -sz * 1.2, 0); ctx.quadraticCurveTo(sz * 0.2, -sz * 0.85, sz * 1.4, 0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'star') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; traceStar4(ctx, 0, 0, sz * 1.55, sz * 1.55, sz * 0.38); ctx.fill();
        if (sz >= 2.6) { ctx.fillStyle = '#ffffff'; traceStar4(ctx, 0, 0, sz * 0.82, sz * 0.82, sz * 0.20); ctx.fill(); }
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 7. Floating combat texts (pop-in + thick outline)
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < fx.texts.length; i++) {
      const t = fx.texts[i];
      const k = clamp(t.life / t.maxLife, 0, 1);
      const u = 1 - k;
      const pop = u < 0.14 ? (0.58 + (u / 0.14) * 0.62) : (u < 0.28 ? (1.20 - ((u - 0.14) / 0.14) * 0.20) : 1.0);
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, k * 1.65);
      ctx.font = '800 ' + t.size + 'px ui-monospace, Menlo, system-ui, sans-serif';
      ctx.lineWidth = 4.4;
      ctx.strokeStyle = '#0b0a14';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWorldFx(ctx, fx, isLight) {
    drawOverlay(ctx, fx, isLight);
  }

  function drawScreenFX(ctx, fx, w, h) {
    if (!fx) return;
    ctx.save();
    const sl = fx.speedLines;
    if (sl.alpha > 0.02) {
      const count = 26;
      ctx.globalAlpha = sl.alpha * 0.42;
      ctx.fillStyle = sl.color;
      if (sl.mode === 'dir') {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(sl.angle);
        const diag = Math.hypot(w, h) * 0.66;
        for (let i = 0; i < count; i++) {
          const r1 = hash01(sl.seed + i * 12.98 + Math.floor(fx.time * 40));
          const y = (r1 * 2 - 1) * diag * 0.75;
          const len = diag * (0.42 + (i % 5) * 0.14);
          const x = ((i * 97 + fx.time * 2400) % (diag * 2)) - diag;
          const hw = 0.75 + (i % 3) * 0.65;
          ctx.beginPath();
          ctx.moveTo(x - len * 0.5, y - hw);
          ctx.lineTo(x + len * 0.5, y);
          ctx.lineTo(x - len * 0.5, y + hw);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.hypot(cx, cy) * 1.12;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.sin(sl.seed + i * 7.3 + Math.floor(fx.time * 36)) * 0.08;
          const inner = maxR * (0.34 + ((i * 31) % 10) * 0.032);
          const hw = 0.0042 + (i % 3) * 0.0028;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
          ctx.lineTo(cx + Math.cos(a - hw) * maxR, cy + Math.sin(a - hw) * maxR);
          ctx.lineTo(cx + Math.cos(a + hw) * maxR, cy + Math.sin(a + hw) * maxR);
          ctx.closePath(); ctx.fill();
        }
      }
    }
    if (fx.dimAlpha > 0.01) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(4,2,12,' + fx.dimAlpha.toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    if (fx.flashAlpha > 0.01 && !getImpactMode(fx)) {
      ctx.globalAlpha = fx.flashAlpha;
      ctx.fillStyle = fx.flashColor;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  function drawImpactOverlay(ctx, fx, viewW, viewH) {
    drawScreenFX(ctx, fx, viewW, viewH);
  }

  AHO.EffectsV2 = {
    MAX_PARTICLES,
    MAX_AFTERIMAGES,
    Gfx: {
      clamp, lerp, hash01, rgba,
      drawGlow, drawFloorLight,
      traceDiamond, traceStar4, tracePoly, traceFlame,
      drawBillowPuffs, drawCloudPuff, traceWavyStream,
      buildSeededBolt, elemShapeOf, getElemInfo
    },
    createSystem,
    clear,
    addShake,
    triggerImpactFrame,
    getImpactMode,
    addFlash,
    triggerDim,
    triggerSpeedLines,
    spawnParticle,
    spawnBurst,
    spawnRing,
    spawnSonicBoom,
    spawnLight,
    spawnZone,
    spawnSlash,
    spawnSmear,
    spawnBolt,
    spawnDebris,
    spawnCrater,
    spawnExplosion,
    spawnCast,
    spawnElementHit,
    spawnClash,
    spawnKO,
    spawnSparkBurst,
    spawnDust,
    spawnLandingDust,
    spawnDashDust,
    spawnGroundSlam,
    spawnText,
    spawnAfterimage,
    step,
    drawAfterimages,
    drawUnderlay,
    drawProjectiles,
    drawBeams,
    drawCastIndicators,
    drawDroppedWeapons,
    drawOverlay,
    drawWorldFx,
    drawScreenFX,
    drawImpactOverlay
  };
})(window);
