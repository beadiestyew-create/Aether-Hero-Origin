/**
 * js/effects-v2.js — Aether Hero: Origin (Tahap 4C)
 * Sistem VFX Canvas 2D ringan (0 ctx.shadowBlur, 0 createLinearGradient()):
 *   - Percikan hit / crit / guard / parry / clash (shard sparks + 4-pt star flash + ring)
 *   - Debu lantai (dash, mendarat, knockdown)
 *   - Afterimage siluet anime dari snapshot RigAdapter.getSnapshotPose(f)
 *   - Impact frame & screen shake terredam
 *   - Floating damage text anti-tumpuk
 *   - Render proyektil, beam, beamStruggle, & senjata jatuh
 *
 * Global namespace: window.AHO.EffectsV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const MAX_PARTICLES = 120;
  const MAX_AFTERIMAGES = 16;
  const MAX_RINGS = 28;
  const MAX_TEXTS = 36;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* Slot partikel dipakai ulang (pool) -> spawn debu/spark = 0 alokasi. */
  function createParticleSlot() {
    return {
      kind: 'spark',
      x: 0, y: 0, vx: 0, vy: 0,
      len: 10, color: '#ffffff', size: 1.7,
      life: 0, maxLife: 0.36,
      inUse: false
    };
  }

  function createSystem() {
    const pool = [];
    for (let i = 0; i < MAX_PARTICLES; i++) pool.push(createParticleSlot());
    return {
      particles: [],
      particlePool: pool,
      particleCursor: 0,
      rings: [],
      afterimages: [],
      texts: [],
      impactTimer: 0,
      impactMax: 0.05,
      impactDark: true,
      shake: 0,
      shakeX: 0,
      shakeY: 0
    };
  }

  function clear(fx) {
    if (!fx) return;
    if (fx.particlePool) {
      for (let i = 0; i < fx.particlePool.length; i++) fx.particlePool[i].inUse = false;
    }
    fx.particles.length = 0;
    fx.rings.length = 0;
    fx.afterimages.length = 0;
    fx.texts.length = 0;
    fx.impactTimer = 0;
    fx.shake = 0;
    fx.shakeX = 0;
    fx.shakeY = 0;
  }

  function addShake(fx, amt) {
    if (!fx) return;
    fx.shake = Math.min(14, fx.shake + Math.max(0, Number(amt) || 0));
  }

  function triggerImpactFrame(fx, dur, dark) {
    if (!fx) return;
    fx.impactMax = Math.max(0.03, Number(dur) || 0.05);
    fx.impactTimer = Math.max(fx.impactTimer, fx.impactMax);
    fx.impactDark = dark !== false;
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
      // Daur ulang partikel tertua: objek yang sama dipakai lagi.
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

  function spawnRing(fx, x, y, color, r0, r1, life, lw) {
    if (!fx) return;
    if (fx.rings.length >= MAX_RINGS) fx.rings.shift();
    fx.rings.push({
      x, y,
      color: color || '#ffffff',
      r0: r0 || 8,
      r1: r1 || 56,
      life: life || 0.28,
      maxLife: life || 0.28,
      lw: lw || 2.0
    });
  }

  function spawnSparkBurst(fx, x, y, color, count, speed, isCrit, coreColor) {
    if (!fx) return;
    const n = Math.min(20, count || 10);
    const spdBase = speed || 260;
    const core = coreColor || '#ffffff';
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      const spd = spdBase * (0.55 + Math.random() * 0.85);
      const p = acquireParticle(fx);
      p.kind = 'spark';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.len = (isCrit ? 15 : 10) * (0.6 + Math.random() * 0.7);
      p.color = i % 3 === 0 ? core : (color || '#f5c442');
      p.size = isCrit ? 2.4 : 1.7;
      p.life = 0.22 + Math.random() * 0.16;
      p.maxLife = 0.36;
    }
    // 4-point star flash at impact core
    const star = acquireParticle(fx);
    star.kind = 'star';
    star.x = x;
    star.y = y;
    star.vx = 0;
    star.vy = 0;
    star.len = 0;
    star.color = isCrit ? '#fff3b8' : core;
    star.size = isCrit ? 28 : 18;
    star.life = 0.11;
    star.maxLife = 0.11;
  }

  function spawnDust(fx, x, y, dirX, count) {
    if (!fx) return;
    const n = Math.min(10, count || 5);
    for (let i = 0; i < n; i++) {
      const p = acquireParticle(fx);
      p.kind = 'dust';
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y - 3 - Math.random() * 6;
      p.vx = (dirX || 0) * (40 + Math.random() * 90) + (Math.random() - 0.5) * 60;
      p.vy = -18 - Math.random() * 44;
      p.len = 0;
      p.size = 4 + Math.random() * 5; // partikel kecil (debu ringan)
      p.color = '#cbd5e1';
      p.life = 0.24 + Math.random() * 0.16;
      p.maxLife = 0.40;
    }
  }

  function spawnText(fx, x, y, text, color, size) {
    if (!fx) return;
    if (fx.texts.length >= MAX_TEXTS) fx.texts.shift();
    let ny = y;
    for (let i = 0; i < fx.texts.length; i++) {
      const ft = fx.texts[i];
      if (Math.abs(ft.x - x) < 72 && Math.abs(ft.y - ny) < 22) {
        ny = ft.y - 24;
      }
    }
    fx.texts.push({
      x, y: ny,
      vy: -56,
      text: String(text),
      color: color || '#ffffff',
      size: size || 16,
      life: 0.70,
      maxLife: 0.70
    });
  }

  /**
   * Spawn silhouette afterimage from RigAdapter.getSnapshotPose(f) (NEVER raw f.skel).
   */
  function spawnAfterimage(fx, snap, color, opts) {
    if (!fx || !snap || !snap.pelvis || !snap.head) return;
    if (fx.afterimages.length >= MAX_AFTERIMAGES) fx.afterimages.shift();
    const life = (opts && opts.life) || 0.28;
    fx.afterimages.push({
      snap,
      color: color || '#38bdf8',
      life,
      maxLife: life
    });
  }

  function step(fx, dt, paused) {
    if (!fx || paused || dt <= 0) return;

    fx.impactTimer = Math.max(0, fx.impactTimer - dt);

    if (fx.shake > 0.12) {
      fx.shakeX = (Math.random() - 0.5) * 2 * fx.shake;
      fx.shakeY = (Math.random() - 0.5) * 2 * fx.shake;
      fx.shake *= Math.pow(0.008, dt);
    } else {
      fx.shake = 0;
      fx.shakeX = 0;
      fx.shakeY = 0;
    }

    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.inUse = false;
        fx.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'spark') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.08, dt);
      } else if (p.kind === 'dust') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.2, dt);
        p.size += 12 * dt;
      }
    }

    for (let i = fx.rings.length - 1; i >= 0; i--) {
      const r = fx.rings[i];
      r.life -= dt;
      if (r.life <= 0) fx.rings.splice(i, 1);
    }

    for (let i = fx.afterimages.length - 1; i >= 0; i--) {
      const a = fx.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) fx.afterimages.splice(i, 1);
    }

    for (let i = fx.texts.length - 1; i >= 0; i--) {
      const t = fx.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.2, dt);
      if (t.life <= 0) fx.texts.splice(i, 1);
    }
  }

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

      // Back limbs
      strokeLimb(ctx, s.hipB, s.kneeB, hr * 0.95);
      strokeLimb(ctx, s.kneeB, s.ankleB, hr * 0.72);
      strokeLimb(ctx, s.shoulderB, s.elbowB, hr * 0.68);
      strokeLimb(ctx, s.elbowB, s.handB, hr * 0.56);

      // Torso volumetric spine
      strokeLimb(ctx, s.pelvis, s.chest, hr * 1.65);
      strokeLimb(ctx, s.chest, s.neck, hr * 0.72);

      // Head
      ctx.beginPath();
      ctx.arc(s.head.x, s.head.y, hr * 0.96, 0, Math.PI * 2);
      ctx.fill();

      // Front limbs
      strokeLimb(ctx, s.hipF, s.kneeF, hr * 0.98);
      strokeLimb(ctx, s.kneeF, s.ankleF, hr * 0.76);
      strokeLimb(ctx, s.shoulderF, s.elbowF, hr * 0.70);
      strokeLimb(ctx, s.elbowF, s.handF, hr * 0.58);
      ctx.restore();
    }
  }

  function drawProjectiles(ctx, projectiles, time, floorY) {
    if (!projectiles || !projectiles.length) return;
    const t = Number(time) || 0;
    const fy = floorY != null ? floorY : 900;
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (p.pattern !== 'G1' && p.delay && p.delay > 0) continue;
      const pal = p.pal || { core: '#fff', mid: '#f5c442', edge: '#6d28d9' };
      ctx.save();
      if (p.pattern === 'G1') {
        // Rising ground pillar clamped cleanly to FLOOR_Y
        const u = clamp(1 - p.life / p.maxLife, 0, 1);
        const warn = p.delay && p.delay > 0;
        if (warn) {
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = pal.mid;
          ctx.fillRect(p.x - p.radius * 0.85, fy - 4, p.radius * 1.7, 6);
        } else {
          const w = p.radius * (1.25 - u * 0.45);
          const topY = Math.min(fy - 10, p.y - 6);
          const h = Math.max(10, Math.min(p.pillarH, fy - topY));
          ctx.globalAlpha = clamp(1 - u * 0.65, 0.2, 0.95);
          ctx.fillStyle = pal.edge;
          ctx.fillRect(p.x - w, topY, w * 2, h);
          ctx.fillStyle = pal.mid;
          ctx.fillRect(p.x - w * 0.68, topY, w * 1.36, h);
          ctx.fillStyle = pal.core;
          ctx.fillRect(p.x - w * 0.30, topY, w * 0.60, h);
        }
      } else {
        // Trailing tapered streak behind orb
        const spd = Math.hypot(p.vx, p.vy) || 1;
        const nx = p.vx / spd;
        const ny = p.vy / spd;
        ctx.strokeStyle = pal.mid;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = p.radius * 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - nx * p.radius * 2.6, p.y - ny * p.radius * 2.6);
        ctx.stroke();

        // Outer ring
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = pal.edge;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (1.0 + Math.sin(t * 28 + i) * 0.06), 0, Math.PI * 2);
        ctx.fill();

        // Mid body
        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.78, 0, Math.PI * 2);
        ctx.fill();

        // Bright core
        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(p.x + nx * p.radius * 0.12, p.y + ny * p.radius * 0.12, p.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBeams(ctx, beams, beamStruggle, time) {
    const t = Number(time) || 0;
    if (beams && beams.length) {
      for (let i = 0; i < beams.length; i++) {
        const b = beams[i];
        const pal = b.pal || { core: '#fff', mid: '#f5c442', edge: '#6d28d9' };
        const pulse = 1 + Math.sin(t * 42 + i) * 0.12;
        const w = b.width * pulse * (b.inStruggle ? 1.1 : clamp(b.life / 0.35, 0.2, 1.0));
        const ex = b.x + Math.cos(b.angle) * b.length;
        const ey = b.y + Math.sin(b.angle) * b.length;

        ctx.save();
        ctx.lineCap = 'round';
        // Outer aura band (0 shadowBlur)
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = pal.edge;
        ctx.lineWidth = w * 1.48;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Mid beam
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = pal.mid;
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Bright white core
        ctx.globalAlpha = 1;
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = w * 0.42;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Origin flare disc
        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(b.x, b.y, w * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (beamStruggle) {
      const r = 46 + Math.sin(t * 48) * 9;
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#ffe58f';
      ctx.beginPath();
      ctx.arc(beamStruggle.cx, beamStruggle.cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(beamStruggle.cx, beamStruggle.cy, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      // Crisp 4-point collision star
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const s = r * 1.65;
      ctx.moveTo(beamStruggle.cx - s, beamStruggle.cy);
      ctx.lineTo(beamStruggle.cx + s, beamStruggle.cy);
      ctx.moveTo(beamStruggle.cx, beamStruggle.cy - s * 0.85);
      ctx.lineTo(beamStruggle.cx, beamStruggle.cy + s * 0.85);
      ctx.stroke();
      ctx.restore();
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
        ctx.strokeStyle = '#1b2036';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(54, 0); ctx.stroke();
        ctx.strokeStyle = '#f5c442';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(54, 0); ctx.stroke();
        // Diamond star finial
        ctx.fillStyle = '#f5c442';
        ctx.beginPath();
        ctx.moveTo(64, 0); ctx.lineTo(54, -9); ctx.lineTo(44, 0); ctx.lineTo(54, 9);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.moveTo(58, 0); ctx.lineTo(54, -4); ctx.lineTo(50, 0); ctx.lineTo(54, 4);
        ctx.closePath(); ctx.fill();
      } else if (d.weapon === 'scythe') {
        ctx.strokeStyle = '#9d174d';
        ctx.lineWidth = 3.8;
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(50, 0); ctx.stroke();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(52, 0);
        ctx.quadraticCurveTo(42, -28, 12, -32);
        ctx.quadraticCurveTo(32, -16, 44, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5c442';
        ctx.beginPath();
        ctx.moveTo(58, 0); ctx.lineTo(51, -6); ctx.lineTo(44, 0); ctx.lineTo(51, 6);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // Pickup indicator ring on floor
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

  function drawWorldFx(ctx, fx) {
    if (!fx) return;

    // Rings
    for (let i = 0; i < fx.rings.length; i++) {
      const r = fx.rings[i];
      const u = 1 - r.life / r.maxLife;
      const rad = r.r0 + (r.r1 - r.r0) * u;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.5, r.lw * (1 - u));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < fx.particles.length; i++) {
      const p = fx.particles[i];
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = p.kind === 'dust' ? alpha * 0.42 : alpha;
      if (p.kind === 'spark') {
        const spd = Math.hypot(p.vx, p.vy) || 1;
        const dx = (p.vx / spd) * p.len;
        const dy = (p.vy / spd) * p.len;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - dx, p.y - dy);
        ctx.lineTo(p.x + dx * 0.4, p.y + dy * 0.4);
        ctx.stroke();
      } else if (p.kind === 'star') {
        const s = p.size * (0.4 + alpha * 0.6);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.22, p.y - s * 0.22);
        ctx.lineTo(p.x + s, p.y);
        ctx.lineTo(p.x + s * 0.22, p.y + s * 0.22);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.22, p.y + s * 0.22);
        ctx.lineTo(p.x - s, p.y);
        ctx.lineTo(p.x - s * 0.22, p.y - s * 0.22);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating damage text
    for (let i = 0; i < fx.texts.length; i++) {
      const t = fx.texts[i];
      const alpha = clamp((t.life / t.maxLife) * 1.4, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${t.size}px ui-monospace, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(7, 13, 28, 0.92)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function drawImpactOverlay(ctx, fx, viewW, viewH) {
    if (!fx || fx.impactTimer <= 0) return;
    const u = clamp(fx.impactTimer / Math.max(0.01, fx.impactMax), 0, 1);
    ctx.save();
    ctx.globalAlpha = u * 0.34;
    ctx.fillStyle = fx.impactDark ? '#ffffff' : '#ffe58f';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  AHO.EffectsV2 = {
    MAX_PARTICLES,
    MAX_AFTERIMAGES,
    createSystem,
    clear,
    addShake,
    triggerImpactFrame,
    spawnRing,
    spawnSparkBurst,
    spawnDust,
    spawnText,
    spawnAfterimage,
    step,
    drawAfterimages,
    drawProjectiles,
    drawBeams,
    drawDroppedWeapons,
    drawWorldFx,
    drawImpactOverlay
  };
})(window);
