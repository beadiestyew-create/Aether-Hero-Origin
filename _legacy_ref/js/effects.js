/* ==========================================================================
   AETHER HERO V6.0 — JS/EFFECTS.JS
   Side-View Kinetic VFX: Hitstop, Inverted Impact Frame, Jagged Smears,
   Skeletal Afterimages, Dust Clouds, Permanent Craters/Skids/Wall Cracks,
   Bouncing Debris, Speed Lines, Sonic Boom, Vanish, 12 Elements & Brutal FX
   ========================================================================== */

(function () {
  'use strict';
  const AH = (window.AH = window.AH || {});

  const QUALITY_CFG = {
    low: {
      maxParticles: 150, mult: 0.48, maxAfter: 8, maxDebris: 18,
      maxDust: 18, maxCraters: 8, maxSkids: 14, maxWallCracks: 6, maxStains: 14
    },
    normal: {
      maxParticles: 340, mult: 0.85, maxAfter: 18, maxDebris: 42,
      maxDust: 36, maxCraters: 16, maxSkids: 28, maxWallCracks: 10, maxStains: 28
    },
    epic: {
      maxParticles: 620, mult: 1.28, maxAfter: 32, maxDebris: 78,
      maxDust: 60, maxCraters: 26, maxSkids: 44, maxWallCracks: 16, maxStains: 48
    }
  };

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function getElem(id) {
    return AH.Roster ? AH.Roster.getElement(id) : { id: 'energy', color: '#7c5cff', sec: '#93c5fd' };
  }

  function buildBoltPoints(x1, y1, x2, y2, disp, depth) {
    let pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    let d = disp;
    for (let iter = 0; iter < depth; iter++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const off = (Math.random() * 2 - 1) * d;
        next.push({ x: mx + (-dy / len) * off, y: my + (dx / len) * off });
        next.push(b);
      }
      pts = next;
      d *= 0.55;
    }
    return pts;
  }

  function drawGlowFast(ctx, x, y, r, color, alpha) {
    if (r <= 0.5 || alpha <= 0.005) return;
    if (AH.Render && AH.Render.drawGlow) {
      AH.Render.drawGlow(ctx, x, y, r, color, alpha);
      return;
    }
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * alpha * 0.4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = prev;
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

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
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

  // Lidah api anime 2D organik (S-curve lentik, pangkal membulat — bukan segitiga!)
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

  // Gumpalan awan 3-lobe anime 2D dengan 2-pass unified dark outline & crescent cel-shade
  function drawCloudPuff(ctx, x, y, r, fillCol, shadeCol, outlineCol, alpha) {
    const l1x = x - r * 0.48, l1y = y + r * 0.18, l1r = r * 0.68;
    const l2x = x + r * 0.46, l2y = y + r * 0.20, l2r = r * 0.64;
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

  // Pantulan cahaya dinamis di permukaan lantai (0 shadowBlur, memakai cached glow sprite)
  function drawFloorLight(ctx, x, floorY, r, color, alpha, isLight) {
    if (r <= 2 || alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, floorY + 2);
    ctx.scale(1, 0.23);
    drawGlowFast(ctx, 0, 0, r * 1.08, color, alpha * (isLight ? 0.36 : 0.86));
    ctx.restore();
  }

  function elemParticleShape(elemId) {
    if (elemId === 'fire') return 'flame';
    if (elemId === 'lightning') return 'bolt';
    if (elemId === 'ice') return 'shard';
    if (elemId === 'water') return 'drop';
    if (elemId === 'cosmic' || elemId === 'magic' || elemId === 'light') return 'star';
    if (elemId === 'void' || elemId === 'shadow' || elemId === 'telekinesis' || elemId === 'tech' || elemId === 'webbing') return 'diamond';
    return 'spark';
  }

  function drawRunePolygon(ctx, r, sides, rot) {
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.rotate(Math.PI / sides);
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const px = Math.cos(a) * r * 0.72;
      const py = Math.sin(a) * r * 0.72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function clonePt(p) {
    return p ? { x: p.x, y: p.y } : { x: 0, y: 0 };
  }

  function snapshotSkeleton(skel) {
    if (!skel || !skel.hip || !skel.head) return null;
    return {
      headR: skel.headR || 10,
      thick: skel.thick || 1,
      scale: skel.scale || 1,
      hip: clonePt(skel.hip),
      chest: clonePt(skel.chest),
      head: clonePt(skel.head),
      shoulderF: clonePt(skel.shoulderF || skel.chest),
      shoulderB: clonePt(skel.shoulderB || skel.chest),
      elbowF: clonePt(skel.elbowF),
      handF: clonePt(skel.handF),
      elbowB: clonePt(skel.elbowB),
      handB: clonePt(skel.handB),
      hipF: clonePt(skel.hipF || skel.hip),
      hipB: clonePt(skel.hipB || skel.hip),
      kneeF: clonePt(skel.kneeF),
      footF: clonePt(skel.footF),
      kneeB: clonePt(skel.kneeB),
      footB: clonePt(skel.footB)
    };
  }

  class EffectManager {
    constructor(opts) {
      const o = opts || {};
      this.quality = o.quality || 'normal';
      this.reduceFlash = Boolean(o.reduceFlash);
      this.brutalFx = Boolean(o.brutalFx);
      this.hitstopEnabled = o.hitstop !== false;
      this.floorY = Number.isFinite(o.floorY) ? o.floorY : 900;

      // Dynamic pooled particles
      this.pool = [];
      this.particles = [];

      // Transient VFX
      this.rings = [];
      this.ovalRings = [];
      this.zones = [];
      this.slashes = [];
      this.smears = [];
      this.bolts = [];
      this.beams = [];
      this.afterimages = [];
      this.dust = [];
      this.debris = [];
      this.cracks = []; // shield cracks
      this.webLines = [];
      this.texts = [];
      this.impulses = [];
      this.lights = [];

      // Persistent arena decals (capped per quality)
      this.craters = [];
      this.skids = [];
      this.wallCracks = [];
      this.stains = [];

      // Screen & camera feel
      this.shake = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.kickX = 0;
      this.kickY = 0;
      this.hitstopTimer = 0;

      this.flashAlpha = 0;
      this.flashColor = '#ffffff';
      this.impactTimer = 0;
      this.impactMax = 0;
      this.impactInvert = true; // true = bg hitam + siluet putih, false = bg putih + siluet hitam
      this.dimAlpha = 0;
      this.dimTarget = 0;
      this.dimHold = 0;

      // Speed lines (radial atau directional untuk knockback ekstrem)
      this.speedLines = {
        alpha: 0,
        target: 0,
        hold: 0,
        mode: 'radial', // radial | dir
        angle: 0,
        color: '#ffffff',
        seed: 0
      };

      this.time = 0;
    }

    setOptions(opts) {
      if (!opts) return;
      if (opts.quality && QUALITY_CFG[opts.quality]) this.quality = opts.quality;
      if (typeof opts.reduceFlash === 'boolean') this.reduceFlash = opts.reduceFlash;
      if (typeof opts.brutalFx === 'boolean') this.brutalFx = opts.brutalFx;
      if (typeof opts.hitstop === 'boolean') this.hitstopEnabled = opts.hitstop;
      if (Number.isFinite(opts.floorY)) this.floorY = opts.floorY;
    }

    setFloorY(y) {
      if (Number.isFinite(y)) this.floorY = y;
    }

    getCfg() {
      return QUALITY_CFG[this.quality] || QUALITY_CFG.normal;
    }

    reset() {
      while (this.particles.length) this.pool.push(this.particles.pop());
      this.rings.length = 0;
      this.ovalRings.length = 0;
      this.zones.length = 0;
      this.slashes.length = 0;
      this.smears.length = 0;
      this.bolts.length = 0;
      this.beams.length = 0;
      this.afterimages.length = 0;
      this.dust.length = 0;
      this.debris.length = 0;
      this.cracks.length = 0;
      this.webLines.length = 0;
      this.texts.length = 0;
      this.impulses.length = 0;
      this.lights.length = 0;

      this.craters.length = 0;
      this.skids.length = 0;
      this.wallCracks.length = 0;
      this.stains.length = 0;

      this.shake = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.kickX = 0;
      this.kickY = 0;
      this.hitstopTimer = 0;
      this.flashAlpha = 0;
      this.impactTimer = 0;
      this.impactMax = 0;
      this.dimAlpha = 0;
      this.dimTarget = 0;
      this.dimHold = 0;
      this.speedLines.alpha = 0;
      this.speedLines.target = 0;
      this.speedLines.hold = 0;
    }

    // ==================== HITSTOP, SHAKE & IMPACT FRAME ====================
    addHitstop(sec) {
      sec *= 0.45; // V7.6: jeda hantaman dipersingkat agar tidak patah-patah
      if (!this.hitstopEnabled) return;
      const d = clamp(Number(sec) || 0, 0, 0.16);
      this.hitstopTimer = Math.max(this.hitstopTimer, d);
    }

    isHitstopped() {
      return this.hitstopTimer > 0.0005;
    }

    // Dipanggil engine di loop sebelum step simulasi; return true jika frame dibekukan
    tickHitstop(rawDt) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
        // Tetap update getaran mikro selama hitstop biar hantaman terasa "berdenyut"
        this._updateShake(rawDt, true);
        if (this.impactTimer > 0) this.impactTimer = Math.max(0, this.impactTimer - rawDt * 0.7);
        return true;
      }
      return false;
    }

    addShake(amount, dirX, dirY) {
      const cap = this.reduceFlash ? 13 : 28;
      const a = Math.abs(amount || 0) * (this.reduceFlash ? 0.55 : 1);
      this.shake = Math.min(cap, Math.max(this.shake, a));
      if (dirX || dirY) {
        const len = Math.hypot(dirX || 0, dirY || 0) || 1;
        const kick = Math.min(18, a * 0.75);
        this.kickX += ((dirX || 0) / len) * kick;
        this.kickY += ((dirY || 0) / len) * kick;
      }
    }

    addFlash(color, alpha, isImpact) {
      if (this.reduceFlash) {
        if (isImpact) return;
        this.flashColor = color || '#ffffff';
        this.flashAlpha = Math.max(this.flashAlpha, Math.min(0.14, (alpha || 0.2) * 0.25));
        return;
      }
      this.flashColor = color || '#ffffff';
      this.flashAlpha = Math.max(this.flashAlpha, clamp(alpha || 0.3, 0, 0.78));
      if (isImpact) {
        this.triggerImpactFrame(0.055, true);
      }
    }

    // Inverted Impact Frame ala animasi stickman (1-3 frame kontras hitam-putih)
    triggerImpactFrame(dur, darkBg) {
      if (this.reduceFlash) return;
      const d = clamp(dur || 0.052, 0.025, 0.11);
      this.impactTimer = Math.max(this.impactTimer, d);
      this.impactMax = Math.max(this.impactMax, d);
      this.impactInvert = darkBg !== false;
    }

    // Dipakai engine/render untuk menggambar siluet stickman kontras saat impact frame
    getImpactMode() {
      if (this.reduceFlash || this.impactTimer <= 0.001) return null;
      // Balik cepat dari putih->hitam->putih jika durasi cukup panjang
      const elapsed = Math.max(0, this.impactMax - this.impactTimer);
      const flip = elapsed < 0.018 ? !this.impactInvert : this.impactInvert;
      return flip ? 'dark' : 'light'; // 'dark' = bg hitam + siluet putih
    }

    triggerDim(alpha, holdSec) {
      this.dimTarget = Math.max(this.dimTarget, clamp(alpha, 0, 0.72));
      this.dimHold = Math.max(this.dimHold, holdSec || 0.45);
    }

    triggerSpeedLines(opts) {
      if (this.quality === 'low' && this.reduceFlash) return;
      const o = opts || {};
      const sl = this.speedLines;
      sl.mode = o.mode === 'dir' ? 'dir' : 'radial';
      sl.angle = o.angle || 0;
      sl.color = o.color || '#ffffff';
      sl.target = Math.max(sl.target, clamp(o.alpha || 0.55, 0.1, this.reduceFlash ? 0.32 : 0.82));
      sl.hold = Math.max(sl.hold, o.hold || 0.22);
      sl.seed = Math.random() * 1000;
    }

    addImpulse(x, y, strength, radius) {
      if (this.impulses.length < 18) {
        this.impulses.push({ x, y, strength, radius: radius || 200 });
      }
    }

    consumeImpulses() {
      if (!this.impulses.length) return null;
      const out = this.impulses.slice();
      this.impulses.length = 0;
      return out;
    }

    // ==================== PARTICLES (OBJECT-POOLED) ====================
    spawnParticle(o) {
      const cfg = this.getCfg();
      if (this.particles.length >= cfg.maxParticles) {
        const old = this.particles.shift();
        if (this.pool.length < cfg.maxParticles * 2) this.pool.push(old);
      }
      const p = this.pool.pop() || {};
      p.x = o.x || 0;
      p.y = o.y || 0;
      p.vx = o.vx || 0;
      p.vy = o.vy || 0;
      p.ax = o.ax || 0;
      p.ay = o.ay || 0;
      p.drag = o.drag !== undefined ? o.drag : 0.93;
      p.size = o.size || 3;
      p.sizeEnd = o.sizeEnd !== undefined ? o.sizeEnd : 0;
      p.color = o.color || '#ffffff';
      p.sec = o.sec || null;
      p.seed = o.seed !== undefined ? o.seed : Math.random() * 100;
      p.alpha = o.alpha !== undefined ? o.alpha : 1;
      p.life = o.life || 0.45;
      p.maxLife = p.life;
      p.shape = o.shape || 'dot'; // dot | spark | shard | petal | star | smoke | drop
      p.rot = o.rot !== undefined ? o.rot : Math.random() * Math.PI * 2;
      p.vrot = o.vrot || 0;
      p.glow = o.glow !== false;
      p.bounce = o.bounce || 0; // 0 = no floor bounce, >0 = restitution
      p.stainOnFloor = Boolean(o.stainOnFloor);
      this.particles.push(p);
    }

    spawnBurst(x, y, color, sec, count, opts) {
      const o = opts || {};
      const cfg = this.getCfg();
      const n = Math.max(1, Math.round(count * cfg.mult));
      const excess = this.particles.length + n - cfg.maxParticles;
      if (excess > 0) {
        const drop = Math.min(this.particles.length, excess);
        const removed = this.particles.splice(0, drop);
        const maxPool = cfg.maxParticles * 2;
        for (let i = 0; i < removed.length && this.pool.length < maxPool; i++) {
          this.pool.push(removed[i]);
        }
      }
      const spdMin = o.spdMin !== undefined ? o.spdMin : 60;
      const spdMax = o.spdMax !== undefined ? o.spdMax : 280;
      const baseAngle = o.angle !== undefined ? o.angle : 0;
      const spread = o.spread !== undefined ? o.spread : Math.PI * 2;

      for (let i = 0; i < n; i++) {
        const a = baseAngle + (Math.random() - 0.5) * spread;
        const spd = rand(spdMin, spdMax);
        this.spawnParticle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          ay: o.ay || 0,
          drag: o.drag !== undefined ? o.drag : 0.92,
          size: rand(o.sizeMin || 2, o.sizeMax || 5.8),
          sizeEnd: o.sizeEnd !== undefined ? o.sizeEnd : 0,
          color: i % 3 === 0 && sec ? sec : color,
          sec: o.shape === 'flame' ? (sec || '#ffd166') : (sec || '#ffffff'),
          alpha: o.alpha !== undefined ? o.alpha : 0.95,
          life: rand(o.lifeMin || 0.22, o.lifeMax || 0.58),
          shape: o.shape || 'spark',
          rot: a,
          vrot: o.vrot || 0,
          glow: o.glow !== false,
          bounce: o.bounce || 0,
          stainOnFloor: o.stainOnFloor
        });
      }
    }

    // ==================== KINETIC V6: SMEAR, DUST, DEBRIS, DECALS ====================
    // Busur smear bergerigi ala animasi stickman (detik 00:02 video)
    spawnSmear(x, y, startAngle, endAngle, radius, color, sec, opts) {
      const o = opts || {};
      if (this.smears.length > 36) this.smears.shift();
      const teeth = o.teeth !== undefined ? o.teeth : (this.quality === 'low' ? 6 : 12);
      const jitter = [];
      for (let i = 0; i <= teeth; i++) {
        jitter.push(0.84 + Math.random() * 0.34);
      }
      this.smears.push({
        x, y,
        startAngle,
        endAngle,
        radius: radius || 64,
        thickness: o.thickness || 24,
        color: color || '#ffffff',
        sec: sec || '#ffffff',
        darkEdge: o.darkEdge !== false,
        life: o.life || 0.16,
        maxLife: o.life || 0.16,
        jitter
      });
    }

    spawnDustPuff(o) {
      const cfg = this.getCfg();
      if (this.dust.length >= cfg.maxDust) this.dust.shift();
      this.dust.push({
        x: o.x,
        y: o.y,
        vx: o.vx || 0,
        vy: o.vy || 0,
        r0: o.r0 || 8,
        r1: o.r1 || 30,
        color: o.color || null, // null = ikut theme.dustCol
        outline: o.outline !== false,
        alpha: o.alpha !== undefined ? o.alpha : 0.8,
        life: o.life || 0.42,
        maxLife: o.life || 0.42,
        layer: o.layer || 'under'
      });
    }

    spawnLandingDust(x, y, scale, color) {
      const s = clamp(scale || 1, 0.5, 2.8);
      const pairs = Math.max(2, Math.round(4 * s * this.getCfg().mult));
      for (let i = 0; i < pairs; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const spd = rand(55, 210) * s;
        this.spawnDustPuff({
          x: x + dir * rand(4, 18) * s,
          y: y - rand(2, 8) * s,
          vx: dir * spd,
          vy: -rand(15, 75) * s,
          r0: rand(7, 13) * s,
          r1: rand(24, 48) * s,
          color: color || null,
          life: rand(0.32, 0.62)
        });
      }
    }

    spawnDashDust(x, y, dirX, dirY, scale, color) {
      const s = clamp(scale || 1, 0.5, 2.2);
      const n = Math.max(2, Math.round(5 * this.getCfg().mult));
      for (let i = 0; i < n; i++) {
        this.spawnDustPuff({
          x: x + rand(-8, 8),
          y: y + rand(-10, 4),
          vx: -dirX * rand(80, 240) * s + rand(-40, 40),
          vy: -dirY * rand(40, 120) * s - rand(10, 60),
          r0: rand(6, 12) * s,
          r1: rand(22, 42) * s,
          color: color || null,
          life: rand(0.26, 0.48)
        });
      }
    }

    spawnDebris(x, y, count, opts) {
      const o = opts || {};
      const cfg = this.getCfg();
      const n = Math.max(1, Math.round(count * cfg.mult));
      const baseAngle = o.angle !== undefined ? o.angle : -Math.PI * 0.5;
      const spread = o.spread !== undefined ? o.spread : Math.PI * 0.85;

      for (let i = 0; i < n; i++) {
        if (this.debris.length >= cfg.maxDebris) this.debris.shift();
        const a = baseAngle + (Math.random() - 0.5) * spread;
        const spd = rand(o.spdMin || 180, o.spdMax || 560);
        const sz = rand(o.sizeMin || 4, o.sizeMax || 12);
        const sides = Math.floor(rand(4, 7));
        const verts = [];
        for (let k = 0; k < sides; k++) {
          const va = (k / sides) * Math.PI * 2;
          const vr = sz * rand(0.62, 1.18);
          verts.push({ x: Math.cos(va) * vr, y: Math.sin(va) * vr });
        }
        this.debris.push({
          x: x + rand(-10, 10),
          y: y + rand(-6, 4),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          gravity: o.gravity !== undefined ? o.gravity : 1450,
          rot: Math.random() * Math.PI * 2,
          vrot: rand(-14, 14),
          size: sz,
          verts,
          color: o.color || null, // null = ikut theme.debrisCol
          edgeColor: o.edgeColor || null,
          bounce: o.bounce !== undefined ? o.bounce : 0.42,
          life: rand(o.lifeMin || 0.75, o.lifeMax || 1.65),
          maxLife: 1.65,
          floating: Boolean(o.floating)
        });
      }
    }

    // Kawah permanen + retakan + bongkahan batu mencuat di lantai
    spawnCrater(x, y, radius, opts) {
      const o = opts || {};
      const cfg = this.getCfg();
      if (this.craters.length >= cfg.maxCraters) this.craters.shift();
      const r = clamp(radius || 70, 26, 210);
      const crackCount = this.quality === 'low' ? 5 : Math.min(12, Math.round(5 + r * 0.045));
      const cracks = [];
      for (let i = 0; i < crackCount; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const len = r * rand(0.55, 1.35);
        const segs = [];
        let cx = rand(-r * 0.22, r * 0.22);
        let cy = rand(0, 4);
        segs.push({ x: cx, y: cy });
        for (let s = 1; s <= 3; s++) {
          cx += side * (len / 3) * rand(0.75, 1.25);
          cy += rand(3, 13) * (s === 1 ? 0.8 : 1.15);
          segs.push({ x: cx, y: cy });
        }
        cracks.push({ segs, w: rand(1.4, 3.0) });
      }

      const chunks = [];
      const chunkCount = this.quality === 'low' ? 3 : Math.min(8, Math.round(3 + r * 0.03));
      for (let i = 0; i < chunkCount; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        chunks.push({
          ox: dir * r * rand(0.28, 0.78),
          w: rand(8, 18) * (r / 80),
          h: rand(6, 16) * (r / 80),
          tilt: dir * rand(0.25, 0.85)
        });
      }

      this.craters.push({
        x, y, r,
        glowColor: o.glowColor || null,
        glowLife: o.glowColor ? 2.2 : 0,
        glowMax: 2.2,
        cracks,
        chunks,
        alpha: 0.92
      });
    }

    // Goresan panjang saat musuh terseret / ngerem di lantai
    spawnSkid(x1, x2, y, width) {
      const cfg = this.getCfg();
      if (this.skids.length >= cfg.maxSkids) this.skids.shift();
      this.skids.push({
        x1, x2, y,
        w: width || rand(3, 6.5),
        alpha: 0.72
      });
    }

    // Retakan radial di dinding kiri/kanan arena saat wall-splat
    spawnWallCrack(x, y, side, radius, glowColor) {
      const cfg = this.getCfg();
      if (this.wallCracks.length >= cfg.maxWallCracks) this.wallCracks.shift();
      const r = clamp(radius || 64, 30, 150);
      const rays = [];
      const n = this.quality === 'low' ? 5 : 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
        const len = r * rand(0.45, 1.15);
        rays.push({
          x1: Math.cos(a) * len * 0.25 * 0.4,
          y1: Math.sin(a) * len * 0.5,
          x2: Math.cos(a) * len * 0.25,
          y2: Math.sin(a) * len
        });
      }
      this.wallCracks.push({
        x, y, side: side === 'left' ? -1 : 1, r, rays,
        glowColor: glowColor || null,
        glowLife: 1.5,
        glowMax: 1.5
      });
    }

    // Cincin lonjong miring (sonic boom saat fly-dash / knockback cepat)
    spawnSonicBoom(x, y, angle, color, scale) {
      const s = clamp(scale || 1, 0.5, 2.4);
      if (this.ovalRings.length > 24) this.ovalRings.shift();
      this.ovalRings.push({
        x, y, angle,
        rx0: 6 * s, rx1: 18 * s,
        ry0: 18 * s, ry1: 72 * s,
        color: color || '#ffffff',
        lw: 3.5 * s,
        life: 0.26,
        maxLife: 0.26
      });
    }

    // Efek teleport instan ala DBZ
    spawnVanish(x, y, color, skel) {
      if (skel) {
        this.spawnAfterimage(skel, color || '#ffffff', { life: 0.22, isVanish: true });
      }
      this.spawnRing({ x, y, r0: 4, r1: 58, color: '#ffffff', lw: 3.2, life: 0.16 });
      this.spawnRing({ x, y, r0: 10, r1: 40, color: color || '#5ce1ff', lw: 2, life: 0.14 });
      this.spawnBurst(x, y, '#ffffff', color || '#5ce1ff', 10, {
        spdMin: 120, spdMax: 360, shape: 'spark', sizeMax: 4, lifeMax: 0.2
      });
      // Garis vertikal tipis khas snap vanish
      this.spawnBeam(x, y - 55, x, y + 55, 8, color || '#ffffff', '#ffffff', 0.1);
    }

    // Ground Slam kombo lengkap (kawah + debu + puing + hitstop + impact frame)
    spawnGroundSlam(x, y, scale, color) {
      const s = clamp(scale || 1, 0.6, 2.6);
      const col = color || '#f5b841';
      this.spawnCrater(x, y, 68 * s, { glowColor: col });
      this.spawnLandingDust(x, y, s * 1.45);
      this.spawnDebris(x, y, Math.round(14 * s), {
        spdMin: 220 * s, spdMax: 680 * s, sizeMin: 5, sizeMax: 14 * s, spread: Math.PI * 0.9
      });
      this.spawnRing({ x, y: y - 4, r0: 10, r1: 130 * s, color: '#ffffff', lw: 4.5, life: 0.32 });
      this.spawnRing({ x, y: y - 4, r0: 8, r1: 95 * s, color: col, lw: 3, life: 0.28 });
      this.spawnBurst(x, y - 6, col, '#ffffff', 16 * s, {
        angle: -Math.PI * 0.5, spread: Math.PI, spdMin: 140, spdMax: 460 * s, shape: 'spark'
      });
      this.addShake(15 * s, 0, 1);
      this.addHitstop(Math.min(0.11, 0.055 * s));
      if (s >= 1.15) {
        this.triggerImpactFrame(0.055, true);
        this.triggerSpeedLines({ mode: 'radial', alpha: 0.55, hold: 0.18, color: '#ffffff' });
      }
      this.addImpulse(x, y, 360 * s, 300 * s);
    }

    spawnWallSplat(x, y, side, scale, color) {
      const s = clamp(scale || 1, 0.6, 2.2);
      const dirIn = side === 'left' ? 1 : -1;
      this.spawnWallCrack(x, y, side, 62 * s, color);
      this.spawnDebris(x + dirIn * 6, y, Math.round(12 * s), {
        angle: dirIn === 1 ? 0 : Math.PI,
        spread: Math.PI * 0.85,
        spdMin: 160 * s, spdMax: 520 * s, sizeMin: 4, sizeMax: 12 * s
      });
      this.spawnDashDust(x + dirIn * 4, y, -dirIn, 0, s * 1.3);
      this.spawnRing({ x, y, r0: 8, r1: 92 * s, color: color || '#ffffff', lw: 4, life: 0.26 });
      this.addShake(13 * s, -dirIn, 0);
      this.addHitstop(0.06);
      if (s >= 1.1) this.triggerImpactFrame(0.045, true);
    }

    // Opsional: percikan merah gelap saat toggle Percikan Brutal aktif
    spawnBrutalSplatter(x, y, angle, scale) {
      if (!this.brutalFx) return;
      const s = clamp(scale || 1, 0.6, 2.5);
      const n = Math.max(4, Math.round(14 * s * this.getCfg().mult));
      for (let i = 0; i < n; i++) {
        const a = (angle !== undefined ? angle : -Math.PI * 0.5) + (Math.random() - 0.5) * 1.45;
        const spd = rand(140, 480) * s;
        this.spawnParticle({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - rand(20, 110),
          ay: 1180,
          drag: 0.985,
          size: rand(2.5, 6.2) * s,
          sizeEnd: 1.2,
          color: i % 3 === 0 ? '#7f1d1d' : '#b91c1c',
          alpha: 0.92,
          life: rand(0.45, 1.05),
          shape: 'drop',
          glow: false,
          stainOnFloor: true
        });
      }
      if (Math.abs(y - this.floorY) < 90) {
        this._addFloorStain(x + rand(-24, 24), this.floorY, rand(10, 26) * s);
      }
    }

    _addFloorStain(x, y, r) {
      if (!this.brutalFx) return;
      const cfg = this.getCfg();
      if (this.stains.length >= cfg.maxStains) this.stains.shift();
      this.stains.push({ x, y, rx: r, ry: Math.max(2, r * 0.22), alpha: rand(0.55, 0.85) });
    }

    spawnWebLine(x1, y1, x2, y2, life) {
      if (this.webLines.length > 16) this.webLines.shift();
      this.webLines.push({ x1, y1, x2, y2, life: life || 0.2, maxLife: life || 0.2 });
    }

    // ==================== RING, ZONE, SLASH, BOLT, BEAM, AFTERIMAGE ====================
    spawnRing(o) {
      if (this.rings.length > 64) this.rings.shift();
      this.rings.push({
        x: o.x,
        y: o.y,
        r0: o.r0 || 6,
        r1: o.r1 || 64,
        color: o.color || '#ffffff',
        sec: o.sec || null,
        lw: o.lw || 3,
        life: o.life || 0.35,
        maxLife: o.life || 0.35,
        dashed: Boolean(o.dashed),
        rot: o.rot || 0,
        spin: o.spin || 0,
        runeSides: o.runeSides || 0,
        cardinals: Boolean(o.cardinals),
        alpha: o.alpha !== undefined ? o.alpha : 0.9
      });
    }

    spawnLight(x, y, r, color, life, alpha, opts) {
      if (this.quality === 'low' && this.lights.length >= 10) return;
      if (this.lights.length >= 28) this.lights.shift();
      const o = opts || {};
      this.lights.push({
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

    spawnZone(o) {
      if (this.zones.length > 20) this.zones.shift();
      this.zones.push({
        x: o.x,
        y: o.y,
        r: o.r || 42,
        color: o.color || '#9d4edd',
        sec: o.sec || '#ffffff',
        kind: o.kind || 'scorch', // scorch | vortex | frost | rune | crack
        life: o.life || 1.2,
        maxLife: o.life || 1.2,
        rot: Math.random() * Math.PI * 2,
        spin: o.spin || 1.8
      });
    }

    spawnSlash(x, y, angle, radius, color, sec, opts) {
      const o = opts || {};
      if (this.slashes.length > 42) this.slashes.shift();
      this.slashes.push({
        x, y, angle,
        radius: radius || 52,
        arc: o.arc || Math.PI * 0.82,
        thickness: o.thickness || 12,
        color: color || '#ff4da6',
        sec: sec || '#ffffff',
        life: o.life || 0.2,
        maxLife: o.life || 0.2,
        flip: o.flip ? -1 : 1
      });
    }

    spawnBolt(x1, y1, x2, y2, color, sec, opts) {
      const o = opts || {};
      if (this.bolts.length > 36) this.bolts.shift();
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const disp = o.disp || Math.min(38, dist * 0.22 + 8);
      const pts = buildBoltPoints(x1, y1, x2, y2, disp, this.quality === 'low' ? 3 : 4);
      const branches = [];
      const bCount = o.branches !== undefined ? o.branches : (this.quality === 'low' ? 0 : 2);
      for (let i = 0; i < bCount; i++) {
        const idx = Math.floor(rand(1, Math.max(2, pts.length - 1)));
        const p = pts[idx];
        const ang = Math.atan2(y2 - y1, x2 - x1) + rand(-1.05, 1.05);
        const blen = dist * rand(0.18, 0.42);
        branches.push(buildBoltPoints(p.x, p.y, p.x + Math.cos(ang) * blen, p.y + Math.sin(ang) * blen, disp * 0.45, 2));
      }
      this.bolts.push({
        x1, y1, x2, y2, disp,
        pts, branches,
        color: color || '#5ce1ff',
        sec: sec || '#ffffff',
        lw: o.lw || 3.2,
        life: o.life || 0.2,
        maxLife: o.life || 0.2,
        flicker: o.flicker !== false,
        bCount,
        segs: this.quality === 'low' ? 6 : 8,
        lastTick: -1,
        seed: Math.random() * 80
      });
      // Pencahayaan petir dinamis di pangkal & titik sambar
      const lr = Math.min(210, Math.max(58, (o.lw || 3.2) * 20));
      this.spawnLight(x2, y2, lr, color || '#5ce1ff', Math.max(0.14, (o.life || 0.2) * 0.95), 0.72, {
        sec: '#ffffff', flicker: true, floor: true
      });
      if (dist > 90) {
        this.spawnLight(x1, y1, lr * 0.65, color || '#5ce1ff', Math.max(0.10, (o.life || 0.2) * 0.7), 0.48, {
          flicker: true, floor: false
        });
      }
    }

    spawnBeam(x1, y1, x2, y2, width, color, sec, life, opts) {
      if (this.beams.length > 16) this.beams.shift();
      const o = opts || {};
      const w = width || 16;
      const dur = life || 0.32;
      this.beams.push({
        x1, y1, x2, y2,
        width: w,
        color: color || '#ffe58f',
        sec: sec || '#ffffff',
        life: dur,
        maxLife: dur,
        elem: o.elem || null,
        noFlare: Boolean(o.noFlare || w <= 9)
      });
      if (w > 9) {
        this.spawnLight(x1, y1, w * 4.4, color || '#ffe58f', dur, 0.58, { sec: '#ffffff', flicker: true, floor: true });
        this.spawnLight(x2, y2, w * 5.2, color || '#ffe58f', dur, 0.68, { sec: '#ffffff', flicker: true, floor: true });
      }
    }

    // Mendukung 2 bentuk pemanggilan:
    //   V6: spawnAfterimage(skeleton, color, opts)
    //   V5 fallback: spawnAfterimage(x, y, r, angle, color, isHex)
    spawnAfterimage(a, b, c, d, e, f) {
      const cfg = this.getCfg();
      if (this.afterimages.length >= cfg.maxAfter) this.afterimages.shift();

      if (a && typeof a === 'object' && a.hip) {
        const snap = snapshotSkeleton(a);
        if (!snap) return;
        const o = c || {};
        this.afterimages.push({
          kind: 'skel',
          skel: snap,
          color: b || '#5ce1ff',
          alpha: o.alpha || 0.42,
          isVanish: Boolean(o.isVanish),
          life: o.life || 0.22,
          maxLife: o.life || 0.22
        });
      } else {
        this.afterimages.push({
          kind: 'circle',
          x: a || 0, y: b || 0, r: c || 22, angle: d || 0,
          color: e || '#5ce1ff', isHex: Boolean(f),
          alpha: 0.34, life: 0.22, maxLife: 0.22
        });
      }
    }

    spawnShieldCrack(x, y, angle, r, color) {
      this.cracks.push({
        x, y, angle,
        r: (r || 26) + 10,
        color: color || '#5ce1ff',
        life: 0.35,
        maxLife: 0.35
      });
      this.spawnBurst(x + Math.cos(angle) * (r || 18), y + Math.sin(angle) * (r || 18), color || '#5ce1ff', '#ffffff', 8, {
        angle, spread: 1.5, spdMin: 80, spdMax: 220, shape: 'shard', sizeMax: 4.5
      });
    }

    // Saat Charge di dekat lantai, kerikil ikut melayang naik ala DBZ!
    spawnCharge(x, y, color, radius, isGrounded) {
      const n = this.quality === 'low' ? 2 : 4;
      const r = radius || 38;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const dist = r + rand(18, 56);
        const life = rand(0.24, 0.44);
        this.spawnParticle({
          x: x + Math.cos(a) * dist,
          y: y + Math.sin(a) * dist,
          vx: (-Math.cos(a) * (dist - 8)) / life,
          vy: (-Math.sin(a) * (dist - 8)) / life - 35,
          drag: 1,
          size: rand(2, 4),
          sizeEnd: 0.5,
          color: color || '#c084fc',
          alpha: 0.88,
          life,
          sec: '#ffffff',
          shape: i % 2 === 0 ? 'diamond' : 'spark'
        });
      }
      if (Math.random() < 0.35) {
        this.spawnLight(x, y, r * 1.9, color || '#c084fc', 0.16, 0.32, { flicker: true, floor: isGrounded });
      }
      if (isGrounded && Math.random() < 0.45 && this.quality !== 'low') {
        this.spawnDebris(x + rand(-56, 56), this.floorY - 2, 1, {
          angle: -Math.PI * 0.5,
          spread: 0.3,
          spdMin: 35,
          spdMax: 110,
          gravity: -90,
          sizeMin: 2.5,
          sizeMax: 6,
          lifeMin: 0.55,
          lifeMax: 1.0,
          bounce: 0,
          floating: true
        });
      }
    }

    // ==================== FASE 1: CAST / ANTISIPASI ====================
    spawnCast(x, y, elemId, tier, radius) {
      const el = getElem(elemId);
      const isUlt = tier === 'ult';
      const r = (radius || 34) * (isUlt ? 2.5 : 1.55);

      const runeSides = (elemId === 'magic' || elemId === 'void' || elemId === 'cosmic')
        ? (isUlt ? 6 : 4)
        : (elemId === 'light' || elemId === 'tech' ? 4 : 3);

      this.spawnRing({
        x, y,
        r0: r * 1.45,
        r1: r * 0.42,
        color: el.color,
        sec: el.sec,
        lw: isUlt ? 4 : 2.4,
        life: isUlt ? 0.46 : 0.28,
        dashed: !isUlt,
        spin: isUlt ? 4.4 : 2.8,
        runeSides: isUlt || elemId === 'magic' || elemId === 'void' ? runeSides : 0,
        alpha: 0.92
      });

      if (isUlt) {
        this.triggerDim(0.52, 0.55);
        this.triggerSpeedLines({ mode: 'radial', alpha: 0.45, hold: 0.42, color: el.sec });
        this.spawnRing({
          x, y,
          r0: r * 0.3,
          r1: r * 2.1,
          color: el.sec,
          lw: 2.2,
          life: 0.44,
          dashed: true,
          spin: -3.5,
          alpha: 0.72
        });
        this.addImpulse(x, y, -200, 260);
      }

      const count = isUlt ? 18 : 8;
      const n = Math.max(2, Math.round(count * this.getCfg().mult));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const dist = rand(r * 0.85, r * 1.8);
        const life = isUlt ? 0.38 : 0.24;
        this.spawnParticle({
          x: x + Math.cos(a) * dist,
          y: y + Math.sin(a) * dist,
          vx: (-Math.cos(a) * dist) / life,
          vy: (-Math.sin(a) * dist) / life,
          drag: 1,
          size: rand(2, isUlt ? 5 : 3.4),
          color: i % 2 === 0 ? el.color : el.sec,
          sec: el.sec || '#ffffff',
          life,
          shape: i % 3 === 0 ? elemParticleShape(elemId) : 'diamond'
        });
      }
      this.spawnLight(x, y, r * (isUlt ? 1.85 : 1.35), el.color, isUlt ? 0.44 : 0.24, isUlt ? 0.68 : 0.45, {
        sec: el.sec, flicker: elemId === 'fire' || elemId === 'lightning', floor: true
      });
      if (elemId === 'lightning' && this.quality !== 'low') {
        const a = Math.random() * Math.PI * 2;
        const bl = r * (isUlt ? 1.15 : 0.72);
        this.spawnBolt(x + Math.cos(a) * bl, y + Math.sin(a) * bl, x, y, el.color, '#ffffff', {
          lw: isUlt ? 3.2 : 2.0, branches: isUlt ? 2 : 0, life: 0.15
        });
      }
    }

    // ==================== FASE 2 & 3: HIT KHAS 13 ELEMEN (V15.5 HIDUP & BERCAHAYA) ====================
    spawnElementHit(x, y, elemId, scale, angle) {
      const el = getElem(elemId);
      const s = clamp(scale || 1, 0.5, 2.8);
      const ang = angle !== undefined ? angle : Math.random() * Math.PI * 2;

      switch (elemId) {
        case 'fire':
          this.spawnLight(x, y, 108 * s, '#ff6b2b', 0.34, 0.78, { sec: '#ffd166', flicker: true, floor: true });
          this.spawnBurst(x, y, '#ff4500', '#ffd166', 11 * s, {
            angle: -Math.PI * 0.5, spread: Math.PI * 1.35, spdMin: 55, spdMax: 210 * s,
            ay: -140, drag: 0.94, sizeMin: 5.5 * s, sizeMax: 12.5 * s, lifeMin: 0.24, lifeMax: 0.52, shape: 'flame'
          });
          this.spawnBurst(x, y, '#ff9f1c', '#fff3b0', 10 * s, {
            spdMin: 30, spdMax: 165 * s, ay: -155, drag: 0.97,
            lifeMin: 0.45, lifeMax: 0.95, sizeMin: 2.0, sizeMax: 4.6, shape: 'diamond'
          });
          this.spawnBurst(x, y, '#3b1508', '#1c0a04', 5 * s, {
            angle: -Math.PI * 0.5, spread: 1.7, spdMin: 25, spdMax: 95 * s, ay: -75,
            sizeMin: 6.5 * s, sizeMax: 14 * s, alpha: 0.62, glow: false, lifeMax: 0.58, shape: 'smoke'
          });
          this.spawnRing({ x, y, r0: 8, r1: 62 * s, color: '#ff6b2b', sec: '#ffd166', lw: 3.4 * s, life: 0.28, cardinals: true });
          this.spawnRing({ x, y, r0: 4, r1: 38 * s, color: '#ffd166', lw: 2.2 * s, life: 0.20 });
          this.spawnParticle({ x, y, size: 15 * s, sizeEnd: 0, color: '#fff3b0', sec: '#ffffff', life: 0.14, shape: 'cross', rot: rand(0, Math.PI) });
          break;

        case 'lightning': {
          this.spawnLight(x, y, 132 * s, '#5ce1ff', 0.24, 0.90, { sec: '#ffffff', flicker: true, floor: true });
          const bolts = s >= 1.4 ? 5 : 3;
          for (let i = 0; i < bolts; i++) {
            const a = ang + rand(-Math.PI, Math.PI);
            const len = rand(42, 102) * s;
            this.spawnBolt(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, el.color, '#ffffff', {
              lw: 2.6 * s, branches: s >= 1.2 ? 2 : 1, life: 0.22
            });
          }
          this.spawnBurst(x, y, '#5ce1ff', '#ffffff', 9 * s, {
            spdMin: 120, spdMax: 360 * s, lifeMax: 0.26, sizeMin: 4, sizeMax: 9 * s, shape: 'bolt'
          });
          this.spawnBurst(x, y, '#ffffff', '#5ce1ff', 10 * s, {
            spdMin: 140, spdMax: 390 * s, lifeMax: 0.28, sizeMax: 5.2 * s, shape: 'spark'
          });
          this.spawnRing({ x, y, r0: 6, r1: 52 * s, color: '#ffffff', sec: '#5ce1ff', lw: 2.6 * s, life: 0.20, cardinals: true });
          this.spawnParticle({ x, y, size: 22 * s, sizeEnd: 0, color: '#ffffff', sec: '#5ce1ff', life: 0.14, shape: 'cross', rot: rand(0, Math.PI) });
          if (y > this.floorY - 140 && this.quality !== 'low') {
            for (const dir of [-1, 1]) {
              this.spawnBolt(x, this.floorY - 4, x + dir * rand(38, 92) * s, this.floorY - 3, el.color, '#ffffff', {
                lw: 2.0 * s, branches: 0, life: 0.16, disp: 14
              });
            }
          }
          if (s >= 1.35 && !this.reduceFlash) {
            this.addFlash('#e0f2fe', 0.12, false);
          }
          break;
        }

        case 'water':
          this.spawnLight(x, y, 86 * s, el.color, 0.28, 0.56, { sec: '#bae6fd', floor: true });
          this.spawnBurst(x, y, el.color, '#ffffff', 14 * s, {
            angle: ang, spread: Math.PI * 1.4, spdMin: 90, spdMax: 310 * s,
            ay: 460, drag: 0.95, sizeMin: 2.8, sizeMax: 6.8 * s, lifeMax: 0.52, shape: 'drop'
          });
          this.spawnBurst(x, y, '#e0f2fe', '#ffffff', 8 * s, {
            spdMin: 60, spdMax: 210 * s, sizeMax: 4.0 * s, lifeMax: 0.34, shape: 'diamond'
          });
          this.spawnRing({ x, y, r0: 8, r1: 60 * s, color: el.color, sec: '#ffffff', lw: 3.0 * s, life: 0.30 });
          this.spawnRing({ x, y, r0: 4, r1: 38 * s, color: '#bae6fd', lw: 1.8 * s, life: 0.22 });
          break;

        case 'ice':
          this.spawnLight(x, y, 92 * s, el.color, 0.30, 0.62, { sec: '#ffffff', floor: true });
          this.spawnBurst(x, y, el.color, '#ffffff', 14 * s, {
            spdMin: 85, spdMax: 295 * s, shape: 'shard', sizeMin: 3.2, sizeMax: 8.2 * s,
            vrot: 6, lifeMax: 0.56, ay: 340, bounce: 0.32
          });
          this.spawnBurst(x, y, '#ffffff', el.sec, 6 * s, {
            spdMin: 40, spdMax: 180 * s, shape: 'cross', sizeMin: 4, sizeMax: 8.5 * s, lifeMax: 0.34
          });
          this.spawnRing({ x, y, r0: 6, r1: 52 * s, color: el.color, sec: '#ffffff', lw: 2.6, life: 0.34, runeSides: 6, cardinals: true });
          break;

        case 'slash':
          this.spawnLight(x, y, 78 * s, el.color, 0.20, 0.55, { floor: false });
          this.spawnSlash(x, y, ang + rand(-0.35, 0.35), 46 * s, el.color, el.sec, { thickness: 10 * s, life: 0.20 });
          if (s >= 1.15) {
            this.spawnSlash(x, y, ang + Math.PI * 0.55, 54 * s, el.color, '#ffffff', { thickness: 11 * s, life: 0.24, flip: true });
          }
          this.spawnBurst(x, y, el.color, '#ffffff', 10 * s, {
            angle: ang, spread: 1.7, spdMax: 340 * s, shape: s >= 1.2 ? 'petal' : 'spark', vrot: 5
          });
          this.spawnParticle({ x, y, size: 16 * s, sizeEnd: 0, color: '#ffffff', sec: el.color, life: 0.14, shape: 'cross', rot: ang });
          break;

        case 'void':
          this.spawnLight(x, y, 102 * s, el.color, 0.32, 0.65, { floor: true });
          this.spawnRing({ x, y, r0: 66 * s, r1: 6, color: el.color, sec: el.sec, lw: 3.4, life: 0.28, runeSides: 4, spin: 5.2, cardinals: true });
          this.spawnBurst(x, y, '#18042c', el.color, 12 * s, { spdMin: 45, spdMax: 210 * s, shape: 'diamond', sizeMax: 6.5 * s, glow: false });
          this.spawnBurst(x, y, el.sec, '#ffffff', 7 * s, { spdMin: 95, spdMax: 260 * s, shape: 'star', sizeMax: 6.2 * s });
          break;

        case 'magic':
          this.spawnLight(x, y, 96 * s, el.color, 0.32, 0.65, { sec: el.sec, floor: true });
          this.spawnRing({ x, y, r0: 10, r1: 60 * s, color: el.color, sec: el.sec, lw: 2.6, life: 0.38, runeSides: 5, spin: -4, cardinals: true });
          this.spawnRing({ x, y, r0: 4, r1: 38 * s, color: el.sec, lw: 1.8, life: 0.28, runeSides: 4, spin: 5 });
          this.spawnBurst(x, y, el.color, '#ffffff', 12 * s, { shape: 'star', spdMax: 250 * s, sizeMax: 6.8 * s, vrot: 4 });
          break;

        case 'light':
          this.spawnLight(x, y, 138 * s, '#ffe58f', 0.28, 0.88, { sec: '#ffffff', floor: true });
          this.spawnRing({ x, y, r0: 6, r1: 72 * s, color: '#ffffff', sec: el.color, lw: 3.6, life: 0.24, cardinals: true });
          this.spawnBurst(x, y, '#ffffff', el.color, 13 * s, { spdMin: 140, spdMax: 380 * s, shape: 'spark', sizeMax: 5.5 * s, lifeMax: 0.32 });
          this.spawnBurst(x, y, '#ffe58f', '#ffffff', 7 * s, { spdMin: 60, spdMax: 240 * s, shape: 'star', sizeMax: 7.0 * s, lifeMax: 0.36 });
          this.spawnParticle({ x, y, size: 30 * s, sizeEnd: 0, color: '#ffffff', sec: '#ffe58f', life: 0.16, shape: 'cross', rot: 0 });
          this.spawnParticle({ x, y, size: 18 * s, sizeEnd: 0, color: '#ffe58f', sec: '#ffffff', life: 0.14, shape: 'cross', rot: Math.PI * 0.25 });
          break;

        case 'tech':
          this.spawnLight(x, y, 88 * s, el.color, 0.26, 0.62, { sec: el.sec, floor: true });
          this.spawnRing({ x, y, r0: 8, r1: 52 * s, color: el.color, sec: el.sec, lw: 2.8, life: 0.26, runeSides: 6, dashed: true, cardinals: true });
          this.spawnBurst(x, y, el.sec, el.color, 12 * s, { spdMax: 310 * s, shape: 'diamond', sizeMax: 5.2 * s });
          this.spawnBurst(x, y, '#ffffff', el.sec, 6 * s, { spdMin: 140, spdMax: 340 * s, shape: 'spark', sizeMax: 4.0 });
          this.spawnDustPuff({ x, y, vx: Math.cos(ang) * 40, vy: -30, r0: 6 * s, r1: 22 * s, life: 0.42, alpha: 0.52 });
          break;

        case 'wave':
          this.spawnLight(x, y, 98 * s, el.color, 0.28, 0.58, { floor: true });
          this.spawnRing({ x, y, r0: 8, r1: 82 * s, color: el.color, sec: '#ffffff', lw: 4.2, life: 0.30, cardinals: true });
          this.spawnRing({ x, y, r0: 4, r1: 56 * s, color: '#ffffff', lw: 2.4, life: 0.22 });
          this.spawnBurst(x, y, el.color, '#ffffff', 10 * s, { spdMin: 130, spdMax: 340 * s, shape: 'spark' });
          break;

        case 'cosmic':
          this.spawnLight(x, y, 120 * s, el.color, 0.36, 0.78, { sec: el.sec, floor: true });
          this.spawnRing({ x, y, r0: 10, r1: 76 * s, color: el.color, sec: el.sec, lw: 3.2, life: 0.38, runeSides: 6, spin: 3.2, cardinals: true });
          this.spawnRing({ x, y, r0: 4, r1: 48 * s, color: el.sec, lw: 2.0, life: 0.28, runeSides: 4, spin: -4.5 });
          this.spawnBurst(x, y, el.color, el.sec, 14 * s, { shape: 'star', spdMax: 320 * s, sizeMax: 7.8 * s, vrot: 5, lifeMax: 0.65 });
          this.spawnBurst(x, y, '#ffffff', el.color, 8 * s, { shape: 'diamond', spdMax: 240 * s, sizeMax: 4.2 * s, lifeMax: 0.52 });
          break;

        case 'shadow':
          this.spawnLight(x, y, 88 * s, el.color, 0.28, 0.52, { floor: true });
          this.spawnBurst(x, y, '#0f031c', el.color, 11 * s, { spdMax: 240 * s, shape: 'smoke', sizeMin: 5, sizeMax: 13 * s, alpha: 0.76, glow: false, lifeMax: 0.52 });
          this.spawnBurst(x, y, el.color, '#0f031c', 8 * s, { spdMin: 100, spdMax: 290 * s, shape: 'diamond', sizeMax: 6.2 * s, lifeMax: 0.34 });
          this.spawnSlash(x, y, ang + rand(-0.4, 0.4), 48 * s, el.color, '#4c1d95', { thickness: 11 * s, life: 0.22 });
          break;

        case 'telekinesis':
          this.spawnLight(x, y, 94 * s, el.color, 0.30, 0.64, { sec: el.sec, floor: true });
          this.spawnRing({ x, y, r0: 56 * s, r1: 10, color: el.sec, lw: 2.2, life: 0.22, runeSides: 6, spin: -4.5 });
          this.spawnRing({ x, y, r0: 8, r1: 64 * s, color: el.color, sec: '#ffffff', lw: 3.0, life: 0.30, runeSides: 6, spin: 3.5, cardinals: true });
          this.spawnBurst(x, y, el.color, '#ffffff', 12 * s, { spdMin: 90, spdMax: 290 * s, shape: 'diamond', sizeMax: 6.0 * s });
          break;

        case 'webbing': {
          this.spawnLight(x, y, 56 * s, '#e0f2fe', 0.18, 0.34, { floor: false });
          this.spawnRing({ x, y, r0: 6, r1: 42 * s, color: '#f8fafc', sec: '#38bdf8', lw: 2.2, life: 0.24, runeSides: 8 });
          const strands = s >= 1.3 ? 5 : 3;
          for (let i = 0; i < strands; i++) {
            const a = ang + rand(-Math.PI, Math.PI);
            const len = rand(24, 52) * s;
            this.spawnWebLine(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.22);
          }
          this.spawnBurst(x, y, '#f8fafc', '#cbd5e1', 8 * s, { spdMin: 70, spdMax: 220 * s, shape: 'diamond', sizeMax: 3.8 * s, glow: false });
          break;
        }

        case 'energy':
        default:
          this.spawnLight(x, y, 92 * s, el.color, 0.26, 0.62, { sec: el.sec, floor: true });
          this.spawnRing({ x, y, r0: 8, r1: 58 * s, color: el.color, sec: '#ffffff', lw: 3.2, life: 0.28, cardinals: true });
          this.spawnRing({ x, y, r0: 4, r1: 34 * s, color: '#ffffff', lw: 1.8, life: 0.18 });
          this.spawnBurst(x, y, el.color, el.sec, 10 * s, { spdMax: 290 * s, shape: 'spark', sizeMax: 5.8 * s });
          this.spawnBurst(x, y, '#ffffff', el.color, 5 * s, { spdMax: 200 * s, shape: 'diamond', sizeMax: 4.5 * s });
          break;
      }

      if (s >= 1.1) {
        this.spawnBurst(x, y, '#ffffff', el.color, 6 * s, {
          angle: ang, spread: 0.72, spdMin: 270, spdMax: 540 * s, shape: 'spark', sizeMax: 4.2, lifeMax: 0.20
        });
        this.spawnParticle({ x, y, size: 18 * s, sizeEnd: 0, color: '#ffffff', sec: el.color, life: 0.12, shape: 'cross', rot: ang + Math.PI * 0.25 });
      }

      if (s >= 1.2) {
        this.spawnAftermath(x, y, elemId, s);
      }
      if (this.brutalFx && s >= 0.85) {
        this.spawnBrutalSplatter(x, y, ang, s * 0.9);
      }
      this.addImpulse(x, y, 160 * s, 180 * s);
    }

    spawnAftermath(x, y, elemId, scale) {
      const el = getElem(elemId);
      const s = scale || 1;
      const r = 38 * s;
      if (elemId === 'fire' || elemId === 'tech') {
        this.spawnZone({ x, y, r, color: el.color, sec: el.sec, kind: 'scorch', life: 1.45 });
      } else if (elemId === 'lightning') {
        this.spawnZone({ x, y, r, color: el.color, sec: '#ffffff', kind: 'static', life: 1.0, spin: 4.0 });
      } else if (elemId === 'water') {
        this.spawnZone({ x, y, r: r * 1.1, color: el.color, sec: '#bae6fd', kind: 'puddle', life: 1.35, spin: 0.6 });
      } else if (elemId === 'void' || elemId === 'cosmic') {
        this.spawnZone({ x, y, r: r * 1.15, color: el.color, sec: el.sec, kind: 'vortex', life: 1.4, spin: 3.4 });
      } else if (elemId === 'ice') {
        this.spawnZone({ x, y, r, color: el.color, sec: el.sec, kind: 'frost', life: 1.5, spin: 0.2 });
      } else if (elemId === 'magic' || elemId === 'light' || elemId === 'telekinesis') {
        this.spawnZone({ x, y, r, color: el.color, sec: el.sec, kind: 'rune', life: 1.05, spin: 1.8 });
      } else {
        this.spawnZone({ x, y, r: r * 0.9, color: el.color, sec: el.sec, kind: 'crack', life: 1.1, spin: 0 });
      }
    }

    spawnClash(x, y, c1, c2) {
      this.spawnLight(x, y, 165, '#ffffff', 0.26, 0.92, { sec: c1 || '#5ce1ff', flicker: true, floor: true });
      this.spawnRing({ x, y, r0: 8, r1: 102, color: '#ffffff', lw: 5, life: 0.26, cardinals: true });
      this.spawnRing({ x, y, r0: 6, r1: 72, color: c1 || '#5ce1ff', lw: 3, life: 0.22 });
      this.spawnBurst(x, y, c1 || '#5ce1ff', '#ffffff', 14, { spdMin: 150, spdMax: 410, shape: 'spark', sizeMax: 5.8 });
      this.spawnBurst(x, y, c2 || '#ff4da6', '#ffffff', 14, { spdMin: 150, spdMax: 410, shape: 'spark', sizeMax: 5.8 });
      this.spawnBurst(x, y, '#ffffff', '#ffe58f', 6, { spdMin: 80, spdMax: 240, shape: 'diamond', sizeMax: 4.8 });
      this.spawnParticle({ x, y, size: 34, sizeEnd: 0, color: '#ffffff', sec: '#ffe58f', life: 0.16, shape: 'cross', rot: 0 });
      this.spawnParticle({ x, y, size: 24, sizeEnd: 0, color: c1 || '#5ce1ff', sec: '#ffffff', life: 0.14, shape: 'cross', rot: Math.PI * 0.25 });
      this.addShake(11);
      this.addHitstop(0.045);
      this.addFlash('#ffffff', 0.3, false);
      this.addImpulse(x, y, 260, 260);
      this.spawnText(x, y - 24, 'CLASH!', '#ffe58f', { size: 18, life: 0.72 });
    }

    spawnKO(x, y, color) {
      const col = color || '#f5b841';
      this.spawnLight(x, y, 290, '#ffffff', 0.55, 0.95, { sec: col, floor: true });
      this.spawnRing({ x, y, r0: 12, r1: 255, color: '#ffffff', lw: 7, life: 0.65, cardinals: true });
      this.spawnRing({ x, y, r0: 8, r1: 190, color: col, lw: 5, life: 0.55, cardinals: true });
      this.spawnRing({ x, y, r0: 4, r1: 138, color: col, lw: 3.5, life: 0.45, runeSides: 6, spin: 4 });
      this.spawnBurst(x, y, col, '#ffffff', 42, { spdMin: 90, spdMax: 520, sizeMin: 3.5, sizeMax: 9.5, shape: 'star', vrot: 6, lifeMin: 0.45, lifeMax: 1.2 });
      this.spawnBurst(x, y, '#ffffff', col, 30, { spdMin: 170, spdMax: 600, sizeMax: 5.8, shape: 'spark', lifeMax: 0.75 });
      this.spawnBurst(x, y, col, '#ffffff', 16, { spdMin: 120, spdMax: 380, sizeMax: 5.5, shape: 'diamond', lifeMax: 0.9 });
      this.spawnParticle({ x, y, size: 58, sizeEnd: 0, color: '#ffffff', sec: col, life: 0.26, shape: 'cross', rot: 0 });
      this.spawnDebris(x, Math.min(y + 10, this.floorY - 4), 16, { spdMin: 180, spdMax: 620, sizeMin: 5, sizeMax: 14 });
      if (this.brutalFx) this.spawnBrutalSplatter(x, y, -Math.PI * 0.5, 2.2);
      this.addShake(24);
      this.addHitstop(0.14);
      this.triggerImpactFrame(0.095, true);
      this.triggerDim(0.55, 0.75);
      this.triggerSpeedLines({ mode: 'radial', alpha: 0.75, hold: 0.45, color: '#ffffff' });
      this.addImpulse(x, y, 480, 440);
    }

    spawnText(x, y, text, color, opts) {
      const o = opts || {};
      if (this.texts.length > 30) this.texts.shift();
      this.texts.push({
        x: x + rand(-10, 10),
        y,
        vy: o.vy !== undefined ? o.vy : -56,
        text: String(text),
        color: color || '#ffffff',
        size: o.size || 14,
        life: o.life || 0.75,
        maxLife: o.life || 0.75,
        bold: o.bold !== false
      });
    }

    // ==================== UPDATE ====================
    _updateShake(d, inHitstop) {
      const decay = inHitstop ? Math.pow(0.08, d) : Math.pow(0.0008, d);
      if (this.shake > 0.1 || Math.abs(this.kickX) > 0.1 || Math.abs(this.kickY) > 0.1) {
        const jx = (Math.random() * 2 - 1) * this.shake;
        const jy = (Math.random() * 2 - 1) * this.shake;
        this.shakeX = jx + this.kickX;
        this.shakeY = jy + this.kickY;
        this.shake *= decay;
        const kDecay = Math.pow(0.0004, d);
        this.kickX *= kDecay;
        this.kickY *= kDecay;
      } else {
        this.shake = 0;
        this.shakeX = 0;
        this.shakeY = 0;
        this.kickX = 0;
        this.kickY = 0;
      }
    }

    update(dt, floorY) {
      const d = Math.min(dt, 0.05);
      if (Number.isFinite(floorY)) this.floorY = floorY;
      this.time += d;

      this._updateShake(d, false);

      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - d * 2.4);
      if (this.impactTimer > 0) this.impactTimer = Math.max(0, this.impactTimer - d);

      if (this.dimHold > 0) {
        this.dimHold -= d;
        this.dimAlpha += (this.dimTarget - this.dimAlpha) * Math.min(1, d * 12);
      } else {
        this.dimTarget = 0;
        this.dimAlpha = Math.max(0, this.dimAlpha - d * 1.9);
      }

      // Speed lines
      const sl = this.speedLines;
      if (sl.hold > 0) {
        sl.hold -= d;
        sl.alpha += (sl.target - sl.alpha) * Math.min(1, d * 18);
      } else {
        sl.target = 0;
        sl.alpha = Math.max(0, sl.alpha - d * 4.2);
      }

      // Fade glow on craters & wall cracks
      for (const c of this.craters) {
        if (c.glowLife > 0) c.glowLife = Math.max(0, c.glowLife - d);
      }
      for (const wc of this.wallCracks) {
        if (wc.glowLife > 0) wc.glowLife = Math.max(0, wc.glowLife - d);
      }

      const fy = this.floorY;
      const maxPool = this.getCfg().maxParticles * 2;

      // Particles (order-preserving O(n) in-place compaction)
      let pWrite = 0;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.life -= d;
        if (p.life <= 0) {
          if (this.pool.length < maxPool) this.pool.push(p);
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

        if (p.y >= fy) {
          if (p.stainOnFloor) {
            this._addFloorStain(p.x, fy, rand(4, 12));
            if (this.pool.length < maxPool) this.pool.push(p);
            continue;
          }
          if (p.bounce > 0) {
            p.y = fy - 0.5;
            p.vy = -Math.abs(p.vy) * p.bounce;
            p.vx *= 0.72;
          }
        }
        this.particles[pWrite++] = p;
      }
      this.particles.length = pWrite;

      // Bouncing rock debris
      let bWrite = 0;
      for (let i = 0; i < this.debris.length; i++) {
        const b = this.debris[i];
        b.life -= d;
        if (b.life <= 0) continue;
        b.vy += b.gravity * d;
        b.x += b.vx * d;
        b.y += b.vy * d;
        b.rot += b.vrot * d;
        if (!b.floating && b.y >= fy - b.size * 0.35 && b.vy > 0) {
          b.y = fy - b.size * 0.35;
          b.vy = -b.vy * b.bounce;
          b.vx *= 0.68;
          b.vrot *= 0.7;
          if (Math.abs(b.vy) < 40) {
            b.vy = 0;
            b.vx *= 0.5;
            b.vrot = 0;
          }
        }
        this.debris[bWrite++] = b;
      }
      this.debris.length = bWrite;

      // Dust puffs
      const dustDrag = Math.pow(0.88, d * 60);
      let uWrite = 0;
      for (let i = 0; i < this.dust.length; i++) {
        const u = this.dust[i];
        u.life -= d;
        if (u.life <= 0) continue;
        u.x += u.vx * d;
        u.y += u.vy * d;
        u.vx *= dustDrag;
        u.vy *= dustDrag;
        this.dust[uWrite++] = u;
      }
      this.dust.length = uWrite;

      const tickArr = (arr, fn) => {
        let w = 0;
        for (let i = 0; i < arr.length; i++) {
          const it = arr[i];
          it.life -= d;
          if (it.life <= 0) continue;
          if (fn) fn(it);
          arr[w++] = it;
        }
        arr.length = w;
      };

      tickArr(this.rings, (r) => { r.rot += r.spin * d; });
      tickArr(this.ovalRings);
      const isLowQ = this.quality === 'low';
      tickArr(this.zones, (z) => {
        z.rot += z.spin * d;
        if (isLowQ || z.life < 0.22) return;
        const rate = z.kind === 'scorch' ? 7.5 : (z.kind === 'static' ? 8.0 : (z.kind === 'frost' ? 4.0 : 3.5));
        if (Math.random() < rate * d) {
          const ox = z.x + rand(-z.r * 0.65, z.r * 0.65);
          const oy = z.y + rand(-6, 4);
          if (z.kind === 'scorch') {
            this.spawnParticle({
              x: ox, y: oy, vx: rand(-18, 18), vy: rand(-55, -25), ay: -65, drag: 0.96,
              size: rand(3.5, 7.2), sizeEnd: 0.4, color: '#ff6b2b', sec: '#ffd166',
              life: rand(0.24, 0.46), shape: Math.random() < 0.55 ? 'flame' : 'diamond'
            });
          } else if (z.kind === 'static') {
            this.spawnParticle({
              x: ox, y: oy, vx: rand(-45, 45), vy: rand(-45, 25), drag: 0.92,
              size: rand(3.5, 7.0), sizeEnd: 0, color: '#5ce1ff', sec: '#ffffff',
              life: rand(0.10, 0.20), shape: 'bolt'
            });
          } else if (z.kind === 'frost') {
            this.spawnParticle({
              x: ox, y: oy, vx: rand(-12, 12), vy: rand(-28, -10), drag: 0.96,
              size: rand(3.0, 6.0), sizeEnd: 0, color: '#ffffff', sec: z.color,
              life: rand(0.25, 0.48), shape: 'cross'
            });
          } else if (z.kind === 'vortex' || z.kind === 'rune') {
            this.spawnParticle({
              x: ox, y: oy, vx: (z.x - ox) * 1.4, vy: rand(-42, -16), drag: 0.96,
              size: rand(2.2, 4.4), sizeEnd: 0, color: z.sec, sec: '#ffffff',
              life: rand(0.24, 0.44), shape: 'diamond'
            });
          }
        }
      });
      tickArr(this.lights);
      tickArr(this.slashes);
      tickArr(this.smears);
      tickArr(this.bolts);
      tickArr(this.beams);
      tickArr(this.afterimages);
      tickArr(this.cracks);
      tickArr(this.webLines);
      tickArr(this.texts, (t) => {
        t.y += t.vy * d;
        t.vy *= Math.pow(0.24, d);
      });
    }

    // ==================== DRAW: DECALS (FLOOR & WALL) ====================
    drawDecals(ctx, theme) {
      const crackCol = (theme && theme.crackCol) || '#060410';
      const debrisCol = (theme && theme.debrisCol) || '#2e2266';
      const lineCol = (theme && theme.floorLine) || '#7c5cff';

      ctx.save();

      // Skid marks
      for (const s of this.skids) {
        ctx.globalAlpha = s.alpha * 0.55;
        ctx.strokeStyle = crackCol;
        ctx.lineWidth = s.w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y + 1.5);
        ctx.lineTo(s.x2, s.y + 1.5);
        ctx.stroke();
      }

      // Brutal floor stains
      for (const st of this.stains) {
        ctx.globalAlpha = st.alpha;
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.ellipse(st.x, st.y + 1.5, st.rx, st.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Craters & jutting rock chunks
      for (const c of this.craters) {
        ctx.save();
        ctx.translate(c.x, c.y);

        // Dark depression ellipse
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = crackCol;
        ctx.beginPath();
        ctx.ellipse(0, 2, c.r * 0.62, Math.max(4, c.r * 0.1), 0, 0, Math.PI * 2);
        ctx.fill();

        // Residual ember glow
        if (c.glowLife > 0 && c.glowColor) {
          const gk = c.glowLife / c.glowMax;
          drawGlowFast(ctx, 0, 2, c.r * 0.72, c.glowColor, gk * 0.55);
        }

        // Branching floor cracks
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = crackCol;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const cr of c.cracks) {
          ctx.lineWidth = cr.w;
          ctx.beginPath();
          ctx.moveTo(cr.segs[0].x, cr.segs[0].y);
          for (let i = 1; i < cr.segs.length; i++) {
            ctx.lineTo(cr.segs[i].x, cr.segs[i].y);
          }
          ctx.stroke();
        }

        // Jutting rock chunks around crater rim
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = debrisCol;
        ctx.strokeStyle = crackCol;
        ctx.lineWidth = 1.4;
        for (const ch of c.chunks) {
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

      // Wall cracks
      for (const wc of this.wallCracks) {
        ctx.save();
        ctx.translate(wc.x, wc.y);
        if (wc.glowLife > 0 && wc.glowColor) {
          drawGlowFast(ctx, 0, 0, wc.r * 0.8, wc.glowColor, (wc.glowLife / wc.glowMax) * 0.5);
        }
        ctx.globalAlpha = 0.82;
        ctx.strokeStyle = wc.glowColor || lineCol;
        ctx.lineWidth = 2.2;
        for (const ray of wc.rays) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(ray.x1 * -wc.side, ray.y1);
          ctx.lineTo(ray.x2 * -wc.side, ray.y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    _drawSkelAfterimage(ctx, sk, color, alpha, isVanish) {
      if (!sk || !sk.hip || !sk.chest || !sk.head) return;
      const s = sk.scale || 1;
      const th = sk.thick || 1;
      const facing = sk.facing === -1 ? -1 : 1;
      const fill = isVanish ? '#ffffff' : color;
      const rHead = (sk.headR || 8 * s) * 0.90;

      // Fast closed tapered limb quad (zero stroke overhead, zero shadowBlur)
      const limb = (a, b, r0, r1) => {
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 0.5) return;
        const nx = -dy / len;
        const ny = dx / len;
        const ang = Math.atan2(dy, dx);
        ctx.beginPath();
        ctx.moveTo(a.x + nx * r0, a.y + ny * r0);
        ctx.lineTo(b.x + nx * r1, b.y + ny * r1);
        ctx.arc(b.x, b.y, r1, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
        ctx.lineTo(a.x - nx * r0, a.y - ny * r0);
        ctx.arc(a.x, a.y, r0, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
        ctx.closePath();
        ctx.fill();
      };

      const base = (3.4 + (th - 1) * 2.2) * s;
      const spDx = sk.chest.x - sk.hip.x;
      const spDy = sk.chest.y - sk.hip.y;
      const spLen = Math.max(0.5, Math.hypot(spDx, spDy));
      const snx = -spDy / spLen;
      const sny = spDx / spLen;
      const shW = base * 1.65;
      const waW = base * 1.02;
      const hiW = base * 1.28;
      const waistPt = sk.waist || {
        x: (sk.hip.x + sk.chest.x) * 0.5,
        y: (sk.hip.y + sk.chest.y) * 0.5
      };

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;

      // Back limbs (slightly slimmer for silhouette depth)
      limb(sk.hipB, sk.kneeB, base * 0.96, base * 0.64);
      limb(sk.kneeB, sk.footB, base * 0.66, base * 0.36);
      limb(sk.shoulderB, sk.elbowB, base * 0.64, base * 0.48);
      limb(sk.elbowB, sk.handB, base * 0.48, base * 0.34);

      // Volume torso trapezoid with slight waist taper
      ctx.beginPath();
      ctx.moveTo(sk.chest.x + snx * shW, sk.chest.y + sny * shW);
      ctx.quadraticCurveTo(waistPt.x + snx * waW, waistPt.y + sny * waW, sk.hip.x + snx * hiW, sk.hip.y + sny * hiW);
      ctx.lineTo(sk.hip.x - snx * hiW, sk.hip.y - sny * hiW);
      ctx.quadraticCurveTo(waistPt.x - snx * waW, waistPt.y - sny * waW, sk.chest.x - snx * shW, sk.chest.y - sny * shW);
      ctx.closePath();
      ctx.fill();

      // Front limbs
      limb(sk.hipF, sk.kneeF, base * 1.06, base * 0.70);
      limb(sk.kneeF, sk.footF, base * 0.72, base * 0.38);
      limb(sk.shoulderF, sk.elbowF, base * 0.70, base * 0.52);
      limb(sk.elbowF, sk.handF, base * 0.52, base * 0.36);

      // Neck bridge
      limb(sk.chest, sk.head, base * 0.62, base * 0.52);

      // Stylized anime head + brief swept hair crest silhouette
      const upAng = (sk.headAngle || 0) + Math.PI * 0.5;
      ctx.translate(sk.head.x, sk.head.y);
      ctx.rotate(upAng);
      ctx.scale(facing, 1);
      ctx.beginPath();
      // Back lower hair sweep -> spiky crown -> brow/jaw taper
      ctx.moveTo(-rHead * 0.78, rHead * 0.56);
      ctx.quadraticCurveTo(-rHead * 1.48, rHead * 0.34, -rHead * 1.38, -rHead * 0.08);
      ctx.quadraticCurveTo(-rHead * 1.54, -rHead * 0.58, -rHead * 0.88, -rHead * 0.92);
      ctx.quadraticCurveTo(-rHead * 0.30, -rHead * 1.34, rHead * 0.34, -rHead * 1.04);
      ctx.quadraticCurveTo(rHead * 0.92, -rHead * 0.88, rHead * 0.96, -rHead * 0.22);
      ctx.quadraticCurveTo(rHead * 0.98, rHead * 0.34, rHead * 0.52, rHead * 0.92);
      ctx.quadraticCurveTo(rHead * 0.22, rHead * 1.08, -rHead * 0.42, rHead * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // ==================== DRAW: UNDERLAY (WORLD SPACE) ====================
    drawUnderlay(ctx, isLight, theme) {
      this.drawDecals(ctx, theme);

      ctx.save();
      const dustColDefault = (theme && theme.dustCol) || 'rgba(210, 200, 255, 0.5)';

      // V15.5: Pantulan cahaya dinamis di lantai arena (0 shadowBlur)
      const fy = this.floorY;
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (const lt of this.lights) {
        if (!lt.floor) continue;
        const alt = Math.max(0, fy - lt.y);
        if (alt > 460) continue;
        const k = clamp(lt.life / lt.maxLife, 0, 1);
        const fl = lt.flicker ? (0.72 + 0.28 * Math.sin(this.time * 48 + lt.seed)) : 1;
        const fall = 1 - alt / 460;
        drawFloorLight(ctx, lt.x, fy, lt.r * (0.95 + fall * 0.45), lt.color, lt.alpha * k * fall * fl * 0.72, isLight);
      }

      // Dust clouds (V15.5.1: gumpalan awan 3-lobe anime 2D bertepi tegas)
      ctx.globalCompositeOperation = 'source-over';
      for (const u of this.dust) {
        const t = 1 - clamp(u.life / u.maxLife, 0, 1);
        const ease = 1 - Math.pow(1 - t, 2.5);
        const r = u.r0 + (u.r1 - u.r0) * ease;
        const a = (1 - t) * u.alpha;
        const fillC = u.color || dustColDefault;
        const shadeC = isLight ? '#1e143c' : '#060410';
        const olC = (this.quality !== 'low' && u.outline) ? (isLight ? 'rgba(11,10,20,0.48)' : 'rgba(11,10,20,0.62)') : null;
        if (this.quality === 'low') {
          ctx.globalAlpha = a;
          ctx.fillStyle = fillC;
          ctx.beginPath(); ctx.arc(u.x, u.y, r, 0, Math.PI * 2); ctx.fill();
        } else {
          drawCloudPuff(ctx, u.x, u.y, r, fillC, shadeC, olC, a);
        }
      }

      // Aftermath zones (V15.5: scorch berkedip, static, puddle, vortex, frost, rune)
      for (const z of this.zones) {
        const k = clamp(z.life / z.maxLife, 0, 1);
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(z.rot);
        ctx.globalAlpha = k * 0.55;
        if (z.kind === 'scorch') {
          const fl = 0.78 + 0.22 * Math.sin(this.time * 28 + z.x);
          drawGlowFast(ctx, 0, 0, z.r, '#140804', k * 0.65);
          drawGlowFast(ctx, 0, 0, z.r * 0.68, z.color, k * 0.42 * fl);
        } else if (z.kind === 'static') {
          drawGlowFast(ctx, 0, 0, z.r * 0.85, z.color, k * 0.48);
          ctx.strokeStyle = z.sec;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 7]);
          ctx.beginPath(); ctx.arc(0, 0, z.r * 0.72, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        } else if (z.kind === 'puddle') {
          ctx.scale(1, 0.35);
          ctx.strokeStyle = z.sec;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(0, 0, z.r * (0.7 + (1 - k) * 0.35), 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = z.color;
          ctx.beginPath(); ctx.arc(0, 0, z.r * 0.48, 0, Math.PI * 2); ctx.stroke();
        } else if (z.kind === 'vortex') {
          drawGlowFast(ctx, 0, 0, z.r, z.color, k * 0.55);
          ctx.strokeStyle = z.sec;
          ctx.lineWidth = 2;
          ctx.setLineDash([10, 8]);
          ctx.beginPath(); ctx.arc(0, 0, z.r * 0.72, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          drawRunePolygon(ctx, z.r * 0.52, 4, -z.rot * 1.5);
        } else if (z.kind === 'frost') {
          drawGlowFast(ctx, 0, 0, z.r, z.color, k * 0.42);
          ctx.strokeStyle = z.sec;
          ctx.lineWidth = 1.6;
          drawRunePolygon(ctx, z.r * 0.85, 6, 0);
        } else if (z.kind === 'rune') {
          ctx.strokeStyle = z.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(0, 0, z.r, 0, Math.PI * 2); ctx.stroke();
          drawRunePolygon(ctx, z.r * 0.82, 5, 0);
        }
        ctx.restore();
      }

      // Skeletal & fallback afterimages
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (const ai of this.afterimages) {
        const k = clamp(ai.life / ai.maxLife, 0, 1);
        if (ai.kind === 'skel') {
          this._drawSkelAfterimage(ctx, ai.skel, ai.color, k * ai.alpha, ai.isVanish);
        } else {
          ctx.save();
          ctx.translate(ai.x, ai.y);
          ctx.globalAlpha = k * ai.alpha;
          ctx.fillStyle = ai.color;
          ctx.beginPath();
          ctx.arc(0, 0, ai.r * (0.85 + k * 0.15), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Expanding rings & cast runes (V15.5: double-layer rim + 4 titik belah ketupat)
      for (const r of this.rings) {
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
        ctx.beginPath();
        ctx.arc(0, 0, curR, 0, Math.PI * 2);
        ctx.stroke();
        if (!r.dashed && lw >= 2.0 && !isLight) {
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = a * 0.65;
          ctx.lineWidth = Math.max(0.7, lw * 0.34);
          ctx.beginPath();
          ctx.arc(0, 0, curR, 0, Math.PI * 2);
          ctx.stroke();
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

      // Sonic boom oval rings (V15.5: double crisp rim)
      for (const ov of this.ovalRings) {
        const t = 1 - clamp(ov.life / ov.maxLife, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        const rx = ov.rx0 + (ov.rx1 - ov.rx0) * ease;
        const ry = ov.ry0 + (ov.ry1 - ov.ry0) * ease;
        const lw = Math.max(1, ov.lw * (1 - t * 0.7));
        ctx.save();
        ctx.translate(ov.x, ov.y);
        ctx.rotate(ov.angle);
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.strokeStyle = ov.color;
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = (1 - t) * 0.7;
        ctx.lineWidth = Math.max(0.65, lw * 0.34);
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Transient web lines (V15.5: 2-pass outline #0b0a14 + inti putih tajam)
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineCap = 'round';
      for (const wl of this.webLines) {
        const k = clamp(wl.life / wl.maxLife, 0, 1);
        ctx.globalAlpha = k * 0.96;
        ctx.strokeStyle = '#0b0a14';
        ctx.lineWidth = 3.2 * k + 1.2;
        ctx.beginPath(); ctx.moveTo(wl.x1, wl.y1); ctx.lineTo(wl.x2, wl.y2); ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.7 * k + 0.6;
        ctx.beginPath(); ctx.moveTo(wl.x1, wl.y1); ctx.lineTo(wl.x2, wl.y2); ctx.stroke();
      }

      ctx.restore();
    }

    // ==================== DRAW: OVERLAY (WORLD SPACE) ====================
    drawOverlay(ctx, isLight, theme) {
      const debrisColDefault = (theme && theme.debrisCol) || '#2e2266';
      const crackCol = (theme && theme.crackCol) || '#060410';

      ctx.save();

      // Bouncing rock debris (V15.5: 2-nada flat cel-shade + bold #0b0a14 outline)
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineJoin = 'round';
      for (const b of this.debris) {
        const k = clamp(b.life / Math.min(0.45, b.maxLife), 0, 1);
        const vs = b.verts;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.globalAlpha = k * 0.96;
        ctx.beginPath();
        ctx.moveTo(vs[0].x, vs[0].y);
        for (let i = 1; i < vs.length; i++) ctx.lineTo(vs[i].x, vs[i].y);
        ctx.closePath();
        ctx.strokeStyle = '#0b0a14';
        ctx.lineWidth = Math.max(2.0, b.size * 0.24);
        ctx.stroke();
        ctx.fillStyle = b.color || debrisColDefault;
        ctx.fill();
        if (vs.length >= 4 && this.quality !== 'low') {
          ctx.fillStyle = 'rgba(255,255,255,0.20)';
          ctx.beginPath();
          ctx.moveTo(0, 0); ctx.lineTo(vs[0].x, vs[0].y); ctx.lineTo(vs[1].x, vs[1].y); ctx.lineTo(vs[2].x, vs[2].y);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      // Dynamic local light bloom (V15.5: 0 shadowBlur, cached glow sprite)
      const lightAlphaMul = this.reduceFlash ? 0.45 : (isLight ? 0.40 : 0.84);
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      for (const lt of this.lights) {
        const k = clamp(lt.life / lt.maxLife, 0, 1);
        const fl = lt.flicker ? (0.72 + 0.28 * Math.sin(this.time * 52 + lt.seed)) : 1;
        drawGlowFast(ctx, lt.x, lt.y, lt.r * (0.75 + k * 0.35), lt.color, lt.alpha * k * fl * lightAlphaMul);
        if (lt.sec && k > 0.35) {
          drawGlowFast(ctx, lt.x, lt.y, lt.r * 0.42, lt.sec, lt.alpha * (k - 0.35) * 1.4 * fl * lightAlphaMul);
        }
      }

      // Smears (V15.5: pita sabit vektor 2 lapis meruncing halus ala anime RPG)
      for (const sm of this.smears) {
        const t = 1 - clamp(sm.life / sm.maxLife, 0, 1);
        const k = 1 - t;
        const steps = this.quality === 'low' ? 10 : 16;
        const rOut = sm.radius * (0.90 + t * 0.22);
        const thick = sm.thickness * (0.30 + k * 0.88);
        const span = sm.endAngle - sm.startAngle;

        ctx.save();
        ctx.translate(sm.x, sm.y);
        ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

        const drawArcRibbon = (col, alpha, wMul, startFrac, endFrac) => {
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const frac = startFrac + (endFrac - startFrac) * u;
            const a = sm.startAngle + span * frac;
            const px = Math.cos(a) * rOut;
            const py = Math.sin(a) * rOut;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          for (let i = steps; i >= 0; i--) {
            const u = i / steps;
            const frac = startFrac + (endFrac - startFrac) * u;
            const a = sm.startAngle + span * frac;
            const taper = Math.pow(Math.sin(u * Math.PI), 0.85);
            const rr = Math.max(3, rOut - thick * wMul * taper);
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
        };

        drawArcRibbon(sm.color, k * 0.88, 1.0, 0, 1);
        if (sm.darkEdge && isLight) {
          ctx.strokeStyle = '#0b0a14';
          ctx.lineWidth = 2.0;
          ctx.globalAlpha = k * 0.8;
          ctx.stroke();
        }
        drawArcRibbon('#ffffff', k * 0.95, 0.36, 0.14, 0.96);

        if (k > 0.35 && this.quality !== 'low') {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = k * 0.9;
          for (const gf of [0.35, 0.72]) {
            const ga = sm.startAngle + span * gf;
            const gx = Math.cos(ga) * (rOut + 2);
            const gy = Math.sin(ga) * (rOut + 2);
            ctx.save();
            ctx.translate(gx, gy);
            ctx.rotate(ga + Math.PI * 0.5);
            traceDiamond(ctx, 0, 0, 4.2 * k, 1.8 * k);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
      }

      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

      // Beams (V15.5: sharp flat 3-pass + traveling shock rings + 4-point star muzzle/impact flare)
      const fy = this.floorY;
      for (const b of this.beams) {
        const k = clamp(b.life / b.maxLife, 0, 1);
        const pulse = 1 + Math.sin(this.time * 38) * 0.09;
        const w = b.width * (0.40 + k * 0.82) * pulse;
        const dx = b.x2 - b.x1;
        const dy = b.y2 - b.y1;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const ang = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(b.x1, b.y1);
        ctx.rotate(ang);

        if (isLight) {
          ctx.globalAlpha = k * 0.82;
          ctx.fillStyle = '#0b0a14';
          ctx.fillRect(0, -w * 0.68, len, w * 1.36);
        } else {
          ctx.globalAlpha = k * 0.34;
          ctx.fillStyle = b.color;
          ctx.fillRect(0, -w * 1.02, len, w * 2.04);
        }

        if (!b.noFlare && len > 60 && this.quality !== 'low') {
          const steps = 10;
          const ph = this.time * 24;
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = k * 0.96;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.moveTo(0, -w * 0.48);
          for (let si = 1; si <= steps; si++) {
            const u = si / steps;
            const rip = Math.sin(u * 14 - ph) * w * 0.14 * Math.sin(u * Math.PI);
            ctx.lineTo(u * len, -w * 0.48 + rip);
          }
          for (let si = steps; si >= 0; si--) {
            const u = si / steps;
            const rip = Math.cos(u * 14 + ph) * w * 0.14 * Math.sin(u * Math.PI);
            ctx.lineTo(u * len, w * 0.48 + rip);
          }
          ctx.closePath();
          ctx.strokeStyle = '#0b0a14'; ctx.lineWidth = Math.max(2.0, w * 0.14); ctx.stroke();
          ctx.fill();
          ctx.fillStyle = b.sec || '#ffffff';
          ctx.fillRect(0, -w * 0.20, len, w * 0.40);
          ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
        } else {
          ctx.globalAlpha = k * 0.95;
          ctx.fillStyle = b.color;
          ctx.fillRect(0, -w * 0.50, len, w);
          ctx.globalAlpha = k;
          ctx.fillStyle = b.sec || '#ffffff';
          ctx.fillRect(0, -w * 0.21, len, w * 0.42);
        }

        if (!b.noFlare && len > 45 && this.quality !== 'low') {
          const rCnt = len > 240 ? 3 : 2;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.2, w * 0.09);
          for (let ri = 0; ri < rCnt; ri++) {
            const ph = (this.time * 4.8 + ri / rCnt) % 1;
            const rx = ph * len;
            ctx.globalAlpha = k * (1 - Math.abs(ph - 0.5) * 1.35) * 0.85;
            ctx.beginPath();
            ctx.ellipse(rx, 0, w * 0.22, w * 0.68, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          const fR = w * 1.15;
          for (const fx of [0, len]) {
            ctx.globalAlpha = k * 0.94;
            ctx.fillStyle = b.color;
            traceStar4(ctx, fx, 0, fR * 0.88, fR * 1.25, fR * 0.25);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            traceStar4(ctx, fx, 0, fR * 0.48, fR * 0.72, fR * 0.14);
            ctx.fill();
          }
        }
        ctx.restore();

        if (!b.noFlare && Math.min(b.y1, b.y2) > fy - 320 && this.quality !== 'low') {
          drawFloorLight(ctx, (b.x1 + b.x2) * 0.5, fy, Math.min(260, len * 0.45), b.color, k * 0.42, isLight);
        }
      }

      // Slashes (V15.5: sabit vektor 2 lapis super tajam + glint bintang di puncak)
      for (const s of this.slashes) {
        const t = 1 - clamp(s.life / s.maxLife, 0, 1);
        const k = 1 - t;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.scale(1, s.flip);
        ctx.globalAlpha = k;
        const r = s.radius * (0.85 + t * 0.35);
        const half = s.arc * 0.5;
        const thick = s.thickness * (0.25 + k * 0.85);

        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, r, -half, half);
        ctx.arc(-thick * 0.92, 0, Math.max(2, r - thick), half, -half, true);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.97, -half * 0.74, half * 0.74);
        ctx.arc(-thick * 0.42, 0, Math.max(1, r - thick * 0.42), half * 0.74, -half * 0.74, true);
        ctx.closePath();
        ctx.fill();

        if (k > 0.3) {
          ctx.fillStyle = '#ffffff';
          traceStar4(ctx, r * 0.96, 0, thick * 0.9, thick * 1.4, thick * 0.22);
          ctx.fill();
        }
        ctx.restore();
      }

      // Lightning bolts (V15.5.1: jalur liar re-seed tiap ~0.045s + kontras ketebalan dramatis + bloom kuat!)
      const strokePts = (pts) => {
        if (!pts || !pts.length) return;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      };
      for (const b of this.bolts) {
        const k = clamp(b.life / b.maxLife, 0, 1);
        const tick = Math.floor(this.time * 22);
        if (b.flicker && b.lastTick !== tick && b.x1 !== undefined) {
          b.lastTick = tick;
          const bSeed = b.seed + tick * 13.7;
          b.pts = buildSeededBolt(b.x1, b.y1, b.x2, b.y2, b.disp || 24, b.segs || 8, bSeed);
          const bc = b.bCount || 0;
          b.branches.length = 0;
          const dist = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
          const baseAng = Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
          for (let bi = 0; bi < bc; bi++) {
            const pIdx = 1 + Math.floor(hash01(bSeed + bi * 5.3) * Math.max(1, b.pts.length - 2));
            const sp = b.pts[pIdx];
            const ang = baseAng + (hash01(bSeed + bi * 9.7) * 2 - 1) * 1.15;
            const blen = dist * (0.18 + hash01(bSeed + bi * 14.1) * 0.28);
            b.branches.push(buildSeededBolt(sp.x, sp.y, sp.x + Math.cos(ang) * blen, sp.y + Math.sin(ang) * blen, (b.disp || 24) * 0.45, 4, bSeed + bi * 37));
          }
        }
        const fl = b.flicker ? (0.64 + 0.36 * hash01(b.seed + tick * 7.9)) : 1;
        const thickMul = k > 0.65 ? (1.15 + (k - 0.65) * 1.6) : (0.38 + k * 0.92);
        const lw = b.lw * thickMul;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (!isLight && b.pts.length >= 2) {
          const tip = b.pts[b.pts.length - 1];
          const mid = b.pts[Math.floor(b.pts.length * 0.5)];
          drawGlowFast(ctx, tip.x, tip.y, lw * 10.5, b.color, k * fl * 0.78);
          drawGlowFast(ctx, mid.x, mid.y, lw * 6.8, b.color, k * fl * 0.44);
        }

        ctx.globalAlpha = k * fl * 0.36;
        ctx.strokeStyle = isLight ? '#0b0a14' : b.color;
        ctx.lineWidth = lw * 4.2;
        strokePts(b.pts);

        ctx.globalAlpha = k * fl * 0.94;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = lw * 1.9;
        strokePts(b.pts);

        ctx.globalAlpha = k * fl;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.0, lw * 0.78);
        strokePts(b.pts);

        for (let bi = 0; bi < b.branches.length; bi++) {
          const br = b.branches[bi];
          const bFl = 0.52 + 0.48 * hash01(b.seed + tick * 5.3 + bi * 11.1);
          ctx.globalAlpha = k * bFl * 0.78;
          ctx.strokeStyle = b.color;
          ctx.lineWidth = Math.max(1.0, lw * 0.95);
          strokePts(br);
          ctx.globalAlpha = k * bFl * 0.95;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(0.65, lw * 0.42);
          strokePts(br);
        }

        if (b.pts.length >= 2) {
          const tip = b.pts[b.pts.length - 1];
          const fr = Math.max(6, lw * 3.8) * k * fl;
          ctx.globalAlpha = k * fl;
          ctx.fillStyle = b.color;
          traceStar4(ctx, tip.x, tip.y, fr, fr, fr * 0.24);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          traceStar4(ctx, tip.x, tip.y, fr * 0.58, fr * 0.58, fr * 0.14);
          ctx.fill();
        }
      }

      // Shield cracks (V15.5: retakan + glint bintang)
      for (const c of this.cracks) {
        const k = clamp(c.life / c.maxLife, 0, 1);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        ctx.globalAlpha = k;
        ctx.strokeStyle = c.color || '#5ce1ff';
        ctx.lineWidth = 3.8 * k;
        ctx.beginPath();
        ctx.moveTo(c.r, -13); ctx.lineTo(c.r - 4, -2); ctx.lineTo(c.r + 3, 5); ctx.lineTo(c.r - 3, 15);
        ctx.moveTo(c.r - 4, -2); ctx.lineTo(c.r + 8, -7);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8 * k;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        traceStar4(ctx, c.r - 2, 0, 6.5 * k, 6.5 * k, 1.8 * k);
        ctx.fill();
        ctx.restore();
      }

      // Particles (V15.5: flame, bolt, diamond, cross, tapered spark, faceted shard, cel smoke, teardrop, 4pt star)
      for (const p of this.particles) {
        const k = clamp(p.life / p.maxLife, 0, 1);
        const sz = p.sizeEnd + (p.size - p.sizeEnd) * k;
        if (sz <= 0.25) continue;

        ctx.globalCompositeOperation = (p.shape === 'flame' || p.shape === 'smoke' || p.shape === 'drop' || !p.glow || isLight)
          ? 'source-over' : 'lighter';
        ctx.globalAlpha = p.alpha * k;
        ctx.fillStyle = p.color;

        if (p.shape === 'flame') {
          const fl = 0.86 + 0.16 * Math.sin(this.time * 30 + p.seed);
          const sway = Math.sin(this.time * 22 + p.seed * 1.7) * sz * 0.44;
          const curl = Math.cos(this.time * 16 + p.seed * 2.3) * sz * 0.28;
          const fh = sz * 2.1 * fl;
          const fw = sz * 0.96;
          const ang = Math.atan2(p.vy - 95, p.vx) + Math.PI * 0.5;
          if (!isLight && sz >= 6.5 && k > 0.3) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            drawGlowFast(ctx, p.x, p.y - fh * 0.3, sz * 2.8, '#ff5a1f', p.alpha * k * 0.34);
            ctx.restore();
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang * 0.45);
          ctx.lineJoin = 'round';
          traceFlame(ctx, 0, 0, fw, fh, sway, curl);
          if (sz >= 4.0) {
            ctx.strokeStyle = '#1c0503';
            ctx.lineWidth = Math.max(1.8, sz * 0.32);
            ctx.stroke();
          }
          ctx.fillStyle = k < 0.32 ? '#991b1b' : p.color;
          ctx.fill();
          traceFlame(ctx, 0, -fh * 0.04, fw * 0.66, fh * 0.72, sway * 0.68, curl * 0.6);
          ctx.fillStyle = p.sec || '#facc15';
          ctx.fill();
          if (sz >= 4.5 && k > 0.30) {
            traceFlame(ctx, 0, -fh * 0.06, fw * 0.32, fh * 0.40, sway * 0.35, 0);
            ctx.fillStyle = '#fffbeb';
            ctx.fill();
          }
          ctx.restore();
        } else if (p.shape === 'bolt') {
          const seed = p.seed + Math.floor(this.time * 48) * 5.3;
          const ang = p.rot + Math.sin(seed) * 0.4;
          const len = sz * 1.9;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-len * 0.5, 0);
          ctx.lineTo(-len * 0.15, Math.sin(seed * 1.7) * sz * 0.55);
          ctx.lineTo(len * 0.18, Math.cos(seed * 2.1) * sz * 0.55);
          ctx.lineTo(len * 0.55, 0);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.8, sz * 0.36);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(0.85, sz * 0.16);
          ctx.stroke();
          ctx.restore();
        } else if (p.shape === 'diamond') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          traceDiamond(ctx, 0, 0, sz * 0.72, sz * 1.25);
          ctx.fill();
          if (p.glow && sz >= 2.8) {
            ctx.fillStyle = '#ffffff';
            traceDiamond(ctx, 0, 0, sz * 0.32, sz * 0.56);
            ctx.fill();
          }
          ctx.restore();
        } else if (p.shape === 'cross') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          traceStar4(ctx, 0, 0, sz * 1.35, sz * 1.35, sz * 0.16);
          ctx.fillStyle = p.sec || p.color;
          ctx.fill();
          traceStar4(ctx, 0, 0, sz * 0.82, sz * 0.82, sz * 0.11);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.restore();
        } else if (p.shape === 'spark') {
          const ang = Math.atan2(p.vy, p.vx);
          const len = Math.max(sz * 2.4, Math.hypot(p.vx, p.vy) * 0.056);
          const hw = Math.max(0.85, sz * 0.36);
          const bend = Math.sin(p.seed + this.time * 18) * hw * 1.4;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(hw * 0.9, 0);
          ctx.quadraticCurveTo(-len * 0.42, -hw + bend, -len, bend * 0.6);
          ctx.quadraticCurveTo(-len * 0.42, hw + bend, hw * 0.9, 0);
          ctx.closePath();
          ctx.fillStyle = p.color;
          ctx.fill();
          if (sz >= 2.2) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(hw * 0.55, 0);
            ctx.quadraticCurveTo(-len * 0.25, -hw * 0.42 + bend * 0.5, -len * 0.56, bend * 0.3);
            ctx.quadraticCurveTo(-len * 0.25, hw * 0.42 + bend * 0.5, hw * 0.55, 0);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        } else if (p.shape === 'shard') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(sz * 1.55, 0); ctx.lineTo(0, sz * 0.58); ctx.lineTo(-sz * 1.2, 0); ctx.lineTo(0, -sz * 0.58);
          ctx.closePath();
          ctx.fillStyle = p.color;
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = p.alpha * k * 0.65;
          ctx.beginPath();
          ctx.moveTo(sz * 1.55, 0); ctx.lineTo(0, -sz * 0.58); ctx.lineTo(-sz * 0.9, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (p.shape === 'drop') {
          const ang = Math.atan2(p.vy, p.vx);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(sz * 1.15, 0);
          ctx.quadraticCurveTo(sz * 0.4, sz * 0.85, -sz * 1.45, 0);
          ctx.quadraticCurveTo(sz * 0.4, -sz * 0.85, sz * 1.15, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(sz * 0.35, -sz * 0.22, Math.max(0.6, sz * 0.22), 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (p.shape === 'smoke') {
          if (this.quality === 'low' || sz < 4.5) {
            ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, Math.PI * 2); ctx.fill();
          } else {
            drawCloudPuff(ctx, p.x, p.y, sz, p.color, '#060410', 'rgba(11,10,20,0.68)', p.alpha * k);
          }
        } else if (p.shape === 'dot') {
          ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, Math.PI * 2); ctx.fill();
          if (p.glow && sz >= 2.2) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(p.x, p.y, sz * 0.44, 0, Math.PI * 2); ctx.fill();
          }
        } else if (p.shape === 'petal') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(sz * 1.4, 0);
          ctx.quadraticCurveTo(sz * 0.2, sz * 0.85, -sz * 1.2, 0);
          ctx.quadraticCurveTo(sz * 0.2, -sz * 0.85, sz * 1.4, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (p.shape === 'star') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          traceStar4(ctx, 0, 0, sz * 1.55, sz * 1.55, sz * 0.38);
          ctx.fillStyle = p.color;
          ctx.fill();
          if (sz >= 2.6) {
            traceStar4(ctx, 0, 0, sz * 0.82, sz * 0.82, sz * 0.20);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Floating combat texts (V15.5: font Oxanium + pop-in scale + outline tebal #0b0a14)
      ctx.globalCompositeOperation = 'source-over';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const t of this.texts) {
        const k = clamp(t.life / t.maxLife, 0, 1);
        const u = 1 - k;
        const pop = u < 0.14 ? (0.58 + (u / 0.14) * 0.62) : (u < 0.28 ? (1.20 - ((u - 0.14) / 0.14) * 0.20) : 1.0);
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.scale(pop, pop);
        ctx.globalAlpha = Math.min(1, k * 1.65);
        ctx.font = `${t.bold ? '800 ' : '700 '}${t.size}px 'Oxanium', 'Segoe UI', system-ui, sans-serif`;
        ctx.lineWidth = 4.6;
        ctx.strokeStyle = '#0b0a14';
        ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();
    }

    // ==================== DRAW: SCREEN FX (SCREEN SPACE) ====================
    drawScreenFX(ctx, w, h) {
      ctx.save();

      // Speed lines (V15.5.1: goresan kecepatan anime ramping & lebih halus)
      const sl = this.speedLines;
      if (sl.alpha > 0.02) {
        const count = this.quality === 'low' ? 16 : (this.quality === 'epic' ? 42 : 28);
        ctx.globalAlpha = sl.alpha * 0.44;
        ctx.fillStyle = sl.color;

        if (sl.mode === 'dir') {
          ctx.save();
          ctx.translate(w * 0.5, h * 0.5);
          ctx.rotate(sl.angle);
          const diag = Math.hypot(w, h) * 0.66;
          for (let i = 0; i < count; i++) {
            const h1 = Math.sin(sl.seed + i * 12.9898 + Math.floor(this.time * 40)) * 43758.5453;
            const r1 = h1 - Math.floor(h1);
            const y = (r1 * 2 - 1) * diag * 0.75;
            const len = diag * (0.42 + (i % 5) * 0.14);
            const x = ((i * 97 + this.time * 2400) % (diag * 2)) - diag;
            const hw = 0.75 + (i % 3) * 0.65;
            ctx.beginPath();
            ctx.moveTo(x - len * 0.5, y - hw);
            ctx.lineTo(x + len * 0.5, y);
            ctx.lineTo(x - len * 0.5, y + hw);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        } else {
          const cx = w * 0.5;
          const cy = h * 0.5;
          const maxR = Math.hypot(cx, cy) * 1.12;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + Math.sin(sl.seed + i * 7.3 + Math.floor(this.time * 36)) * 0.08;
            const inner = maxR * (0.34 + ((i * 31) % 10) * 0.032);
            const hw = 0.0042 + (i % 3) * 0.0028;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
            ctx.lineTo(cx + Math.cos(a - hw) * maxR, cy + Math.sin(a - hw) * maxR);
            ctx.lineTo(cx + Math.cos(a + hw) * maxR, cy + Math.sin(a + hw) * maxR);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Ultimate dim overlay
      if (this.dimAlpha > 0.01) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(4, 2, 12, ${this.dimAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Standard flash (impact frame utama ditangani oleh engine/render via getImpactMode)
      if (this.flashAlpha > 0.01 && !this.getImpactMode()) {
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }
  }

  AH.Effects = {
    EffectManager,
    create(opts) {
      return new EffectManager(opts);
    }
  };
})();
