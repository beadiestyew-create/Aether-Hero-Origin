/**
 * js/render-hero-v2.js — Aether Hero: Origin (Tahap 5A-Rev)
 * Gaya Opsi A: Recolor Anatomi + Aksesori Minimalis.
 *
 * Seluruh siluet torso, bahu, lengan, kaki, sepatu, & tangan mengikuti
 * `RenderBodyV2.parts` secara langsung (form-fitting — tanpa kotak baju kaku).
 *
 * Tema 'classic':
 *   - Kain slate indigo-navy terangkat (#252242 depan, #1b1833 belakang) + rim emas pucat.
 *   - Aksen emas muted (#d4a942) & putih gading (#f0ece4) super minimalis (<10% area).
 *   - Kulit putih hangat (#f7e6d8) ber-shading peach lembut & lineart hangat (#5c4038).
 *   - Rambut short_spiky ramping memeluk headR (1.08–1.14×) + sirklet ramping dekat dahi.
 *   - Jubah Verlet lembut berlapis dalam muted gold (#b88f35).
 *
 * Tema 'shadow':
 *   - 100% siluet obsidian bersih (#090b12 depan, #05060a belakang).
 *   - NOL garis jahitan/kerah putih/kotak kuning di dalam badan.
 *   - Hanya rim light tipis emas pucat di tepi luar + 1 mata emas hangat menyala.
 *
 * 0 ctx.shadowBlur. 0 createLinearGradient(). Balanced ctx.save()/ctx.restore().
 * Global namespace: window.AHO.RenderHeroV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const RC = AHO.RenderCoreV2;
  const RB = AHO.RenderBodyV2;
  const Roster = AHO.RosterV2;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function makePal(opts) {
    return {
      id: opts.id || 'hero_pal',
      skin: opts.base,
      skinShade: opts.shade,
      skinDeep: opts.deep || opts.shade,
      skinHighlight: opts.rim,
      backSkin: opts.backBase || opts.shade,
      backShade: opts.backShade || opts.deep || opts.shade,
      rim: opts.rim,
      rimAlpha: opts.rimAlpha != null ? opts.rimAlpha : 0.65,
      lineart: opts.line,
      backLineart: opts.backLine || opts.line,
      aoColor: opts.ao || 'rgba(10, 8, 20, 0.28)',
      eyeIris: opts.eyeIris || '#1c243d',
      eyeIrisHi: opts.eyeIrisHi || '#f5c442',
      eyeWhite: opts.eyeWhite || '#fcfaf8',
      mouthFill: opts.mouthFill || '#7d4a44',
      mouthLine: opts.mouthLine || '#613c37',
      shadowInner: 'rgba(6, 10, 22, 0.48)',
      shadowOuter: 'rgba(6, 10, 22, 0.20)',
      seamHint: opts.seamHint || 'rgba(92, 64, 56, 0.22)',
      isShadow: Boolean(opts.isShadow)
    };
  }

  function getAndrePalette(themeId, hero) {
    const isShadow = themeId === 'shadow';
    if (isShadow) {
      return {
        isShadow: true,
        // Pure obsidian silhouette — zero interior costume lines
        bodyPal: makePal({
          id: 'andre_shadow_body',
          base: '#090b12',
          shade: '#07090f',
          deep: '#05060a',
          backBase: '#05060a',
          backShade: '#030407',
          rim: '#f5d273',
          rimAlpha: 0.88,
          line: '#0c101b',
          backLine: '#06080e',
          ao: 'rgba(0,0,0,0.45)',
          eyeIris: '#ffe066',
          eyeIrisHi: '#fff5b8',
          eyeWhite: '#ffe066',
          mouthFill: '#ffe066',
          mouthLine: '#ffe066',
          seamHint: 'rgba(245, 196, 66, 0.08)',
          isShadow: true
        }),
        hair: '#090b12',
        hairShade: '#06080d',
        hairHi: '#1c2030',
        hairInk: '#0b0e17',
        rimOuter: '#f5d273',
        gold: '#e5c165',
        goldShade: '#9e7a2b',
        goldHi: '#fff1b8',
        goldInk: '#2b200a',
        capeOut: '#080a10',
        capeIn: '#06080d',
        eyeGlow: '#ffe066'
      };
    }

    const baseSkin = (hero && hero.skinColor) || '#f7e6d8';
    return {
      isShadow: false,
      // Warm porcelain/ivory skin with soft peach shading & warm lineart
      skin: baseSkin,
      neckShade: '#d4b09c',
      skinPal: makePal({
        id: 'andre_skin',
        base: baseSkin,
        shade: '#e8cbb8',
        deep: '#dfc0ac',
        backBase: '#e4c6b2',
        backShade: '#d4b09c',
        rim: '#fffaf3',
        rimAlpha: 0.72,
        line: '#5c4038',
        backLine: '#6e4f46',
        ao: 'rgba(182, 126, 102, 0.30)',
        eyeIris: '#1c243d',
        eyeIrisHi: '#f5c442', // warm gold stoic_glow accent
        eyeWhite: '#fcfaf8',
        mouthFill: '#87514b',
        mouthLine: '#663f3a',
        seamHint: 'rgba(130, 86, 70, 0.24)',
        isShadow: false
      }),
      // Lifted slate indigo-navy cloth (never vanishes against navy arena)
      clothPal: makePal({
        id: 'andre_cloth',
        base: '#252242',
        shade: '#18162e',
        deep: '#121024',
        backBase: '#1b1833',
        backShade: '#121024',
        rim: '#e8d090',
        rimAlpha: 0.62,
        line: '#0e0c1c',
        backLine: '#0a0814',
        ao: 'rgba(10, 8, 22, 0.32)',
        seamHint: 'rgba(232, 208, 144, 0.14)',
        isShadow: false
      }),
      bootPal: makePal({
        id: 'andre_boot',
        base: '#1d1a30',
        shade: '#12101f',
        deep: '#0d0b17',
        backBase: '#161426',
        backShade: '#0e0c18',
        rim: '#e8d090',
        rimAlpha: 0.56,
        line: '#0c0a16',
        backLine: '#090710',
        ao: 'rgba(8, 6, 16, 0.36)',
        seamHint: 'rgba(232, 208, 144, 0.12)',
        isShadow: false
      }),
      offWhite: '#f0ece4',
      offWhiteShade: '#d4cec4',
      gold: '#d4a942',
      goldBright: '#e5c165',
      goldShade: '#9e7a2b',
      goldHi: '#f6e3a4',
      goldInk: '#4e3912',
      hair: '#1e1d28',
      hairShade: '#12111a',
      hairHi: '#3c3a4f',
      hairInk: '#0f0e16',
      rimOuter: '#e8d090',
      capeOut: '#1c1933',
      capeShade: '#131124',
      capeIn: '#b88f35',
      capeTrim: '#e5c165'
    };
  }

  /**
   * Smooth slender flowing cape following SkeletonV2 capeChain Verlet spring.
   * Clamped safely above floorY. Clean obsidian + rim edge in Shadow mode.
   */
  function drawCape(ctx, s, col, capeChain, floorY, lineW) {
    const h = s.worldHeight || 124;
    const f = s.facing === -1 ? -1 : 1;
    const fy = floorY != null ? floorY : s.root.y;
    const ax = s.chest.x - f * h * 0.028;
    const ay = s.neck.y + h * 0.024;

    let p1x = ax - f * h * 0.078;
    let p1y = Math.min(fy - 3, ay + h * 0.16);
    let p2x = ax - f * h * 0.155;
    let p2y = Math.min(fy - 3, ay + h * 0.34);
    let p3x = ax - f * h * 0.21;
    let p3y = Math.min(fy - 3, ay + h * 0.47);

    if (capeChain && capeChain.nodes && capeChain.nodes.length >= 4) {
      const nd = capeChain.nodes;
      const last = nd.length - 1;
      const mid = Math.max(1, Math.floor(last * 0.52));
      p1x = clamp(nd[1].x, ax - h * 0.16, ax + h * 0.16);
      p1y = clamp(nd[1].y + h * 0.02, ay + h * 0.04, Math.min(fy - 3, ay + h * 0.24));
      p2x = clamp(nd[mid].x - f * h * 0.022, ax - h * 0.26, ax + h * 0.26);
      p2y = clamp(nd[mid].y + h * 0.05, ay + h * 0.14, Math.min(fy - 3, ay + h * 0.42));
      p3x = clamp(nd[last].x - f * h * 0.05, ax - h * 0.34, ax + h * 0.34);
      p3y = clamp(nd[last].y + h * 0.09, ay + h * 0.22, Math.min(fy - 3, ay + h * 0.54));
    }

    const hemLeadX = clamp(p3x + f * h * 0.15, p3x - h * 0.20, p3x + h * 0.20);
    const hemLeadY = Math.min(fy - 2, p3y + h * 0.02);
    const backHemX = p3x - f * h * 0.04;
    const backHemY = Math.min(fy - 2, p3y - h * 0.025);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (col.isShadow) {
      // Pure obsidian silhouette cape + thin pale-gold outer edge rim only
      ctx.fillStyle = col.capeOut;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(p1x - f * h * 0.025, p1y, backHemX, backHemY);
      ctx.quadraticCurveTo((backHemX + hemLeadX) * 0.5, Math.min(fy - 2, hemLeadY + h * 0.015), hemLeadX, hemLeadY);
      ctx.quadraticCurveTo(p2x + f * h * 0.09, p2y, ax + f * h * 0.01, ay + h * 0.06);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = RC.withAlpha(col.rimOuter, 0.80);
      ctx.lineWidth = Math.max(1.0, lineW * 0.82);
      ctx.beginPath();
      ctx.moveTo(ax - f * h * 0.008, ay + h * 0.004);
      ctx.quadraticCurveTo(p1x - f * h * 0.025, p1y, backHemX, backHemY);
      ctx.stroke();
    } else {
      // 1. Muted gold inner lining (soft organic sweep)
      ctx.fillStyle = col.capeIn;
      ctx.strokeStyle = col.goldInk;
      ctx.lineWidth = lineW * 0.78;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(p1x - f * h * 0.018, p1y, backHemX, backHemY);
      ctx.quadraticCurveTo((backHemX + hemLeadX) * 0.5, Math.min(fy - 2, hemLeadY + h * 0.022), hemLeadX, hemLeadY);
      ctx.quadraticCurveTo(p2x + f * h * 0.10, p2y + h * 0.01, s.pelvis.x - f * h * 0.018, s.pelvis.y + h * 0.01);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Dark indigo-navy outer drape covering upper back half
      ctx.fillStyle = col.capeOut;
      ctx.strokeStyle = '#0e0c1c';
      ctx.lineWidth = lineW * 0.88;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(p1x - f * h * 0.036, p1y - h * 0.014, backHemX - f * h * 0.02, Math.min(fy - 2, backHemY - h * 0.035));
      ctx.quadraticCurveTo((backHemX + hemLeadX) * 0.42, Math.min(fy - 2, backHemY - h * 0.01), (backHemX + hemLeadX) * 0.68, Math.min(fy - 2, (backHemY + hemLeadY) * 0.45 - h * 0.04));
      ctx.quadraticCurveTo(p2x + f * h * 0.02, p2y - h * 0.04, ax + f * h * 0.012, ay + h * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thin pale-gold outer edge rim (no thick flat bar)
      ctx.strokeStyle = RC.withAlpha(col.rimOuter, 0.62);
      ctx.lineWidth = Math.max(0.9, lineW * 0.72);
      ctx.beginPath();
      ctx.moveTo(ax - f * h * 0.008, ay + h * 0.004);
      ctx.quadraticCurveTo(p1x - f * h * 0.035, p1y - h * 0.014, backHemX - f * h * 0.018, Math.min(fy - 2, backHemY - h * 0.034));
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Warm fair porcelain neck drawn over the cloth-colored torso neck stub,
   * with soft warm peach-brown under-chin shading (replaces hard black shadow).
   */
  function drawWarmNeck(ctx, s, col, lineW) {
    const h = s.worldHeight || 124;
    const f = s.facing === -1 ? -1 : 1;
    const nx = s.neck.x;
    const ny = s.neck.y;
    const topX = nx + (s.head.x - nx) * 0.66;
    const topY = ny + (s.head.y - ny) * 0.66;
    const dx = topX - nx;
    const dy = topY - ny;
    const ang = Math.atan2(dy, dx) + Math.PI * 0.5;
    const len = Math.hypot(dx, dy);
    const halfW = h * 0.026;

    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(ang);

    ctx.fillStyle = col.skin;
    ctx.strokeStyle = col.skinPal.lineart;
    ctx.lineWidth = lineW * 0.85;
    ctx.beginPath();
    ctx.moveTo(-halfW * 1.04, 2);
    ctx.lineTo(-halfW * 0.88, -len);
    ctx.lineTo(halfW * 0.88, -len);
    ctx.lineTo(halfW * 1.02, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft warm peach-brown chin AO shadow (NOT black!)
    ctx.fillStyle = col.neckShade;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.90, -len);
    ctx.lineTo(halfW * 0.90, -len);
    ctx.quadraticCurveTo(f * halfW * 0.2, -len * 0.48, -f * halfW * 0.88, -len * 0.34);
    ctx.closePath();
    ctx.fill();

    // Gentle back-side neck shadow
    ctx.fillStyle = RC.withAlpha(col.neckShade, 0.55);
    ctx.beginPath();
    ctx.moveTo(-f * halfW * 0.98, 2);
    ctx.lineTo(-f * halfW * 0.86, -len);
    ctx.lineTo(-f * halfW * 0.18, -len);
    ctx.lineTo(-f * halfW * 0.28, 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Minimalist fitted coat accents (<10% gold/off-white area):
   *   - Snug off-white high collar hugging neck base
   *   - Thin center placket vertical trim + 1 tiny gold diamond/star clasp on chest
   *   - Slim waist belt with tiny buckle
   */
  function drawFittedCoatAccents(ctx, s, col, lineW) {
    const h = s.worldHeight || 124;
    const f = s.facing === -1 ? -1 : 1;
    const pel = s.pelvis;
    const ch = s.chest;
    const nk = s.neck;
    const dx = ch.x - pel.x;
    const dy = ch.y - pel.y;
    const torsoAng = Math.atan2(dy, dx) + Math.PI * 0.5;
    const torsoLen = Math.hypot(dx, dy);

    ctx.save();
    ctx.translate(pel.x, pel.y);
    ctx.rotate(torsoAng);

    const frontX = f * h * 0.032;
    const topY = -torsoLen - h * 0.072;
    const beltY = -torsoLen * 0.06;

    // 1. Thin vertical front placket seam (muted gold, ~1.2px scaled)
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(1.0, lineW * 0.92);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontX, topY);
    ctx.lineTo(frontX * 0.88, beltY);
    ctx.stroke();

    // Subtle secondary off-white inner seam sliver right beside placket
    ctx.strokeStyle = RC.withAlpha(col.offWhite, 0.85);
    ctx.lineWidth = Math.max(0.8, lineW * 0.65);
    ctx.beginPath();
    ctx.moveTo(frontX - f * h * 0.008, topY + h * 0.008);
    ctx.lineTo(frontX * 0.88 - f * h * 0.007, beltY - h * 0.01);
    ctx.stroke();

    // 2. Single tiny gold 4-point star clasp on chest (NOT wide white slab!)
    const cy = topY + (beltY - topY) * 0.34;
    const sr = h * 0.020;
    ctx.fillStyle = col.goldBright;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = Math.max(0.65, lineW * 0.55);
    ctx.beginPath();
    ctx.moveTo(frontX, cy - sr * 1.15);
    ctx.lineTo(frontX + sr * 0.32, cy - sr * 0.28);
    ctx.lineTo(frontX + sr * 0.92, cy);
    ctx.lineTo(frontX + sr * 0.32, cy + sr * 0.28);
    ctx.lineTo(frontX, cy + sr * 1.15);
    ctx.lineTo(frontX - sr * 0.32, cy + sr * 0.28);
    ctx.lineTo(frontX - sr * 0.92, cy);
    ctx.lineTo(frontX - sr * 0.32, cy - sr * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Slim fitted waist belt with tiny diamond clasp
    const beltW = h * 0.098;
    const beltH = Math.max(2.6, h * 0.018);
    ctx.fillStyle = col.gold;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = Math.max(0.65, lineW * 0.55);
    ctx.beginPath();
    ctx.roundRect(-beltW * 0.5, beltY - beltH * 0.5, beltW, beltH, 1.5);
    ctx.fill();
    ctx.stroke();

    // Tiny center diamond buckle
    ctx.fillStyle = col.goldHi;
    ctx.beginPath();
    ctx.moveTo(frontX * 0.90 + h * 0.014, beltY);
    ctx.lineTo(frontX * 0.90, beltY - beltH * 0.85);
    ctx.lineTo(frontX * 0.90 - h * 0.014, beltY);
    ctx.lineTo(frontX * 0.90, beltY + beltH * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Snug off-white high collar hugging neck base
    ctx.save();
    ctx.translate(nk.x, nk.y + h * 0.014);
    ctx.rotate(s.chestAngle * 0.55);
    const cw = h * 0.090;
    const chH = h * 0.042;
    ctx.fillStyle = col.offWhite;
    ctx.strokeStyle = '#6c6560';
    ctx.lineWidth = lineW * 0.78;
    ctx.beginPath();
    ctx.moveTo(-f * cw * 0.56, -chH * 0.54);
    ctx.quadraticCurveTo(0, -chH * 0.30, f * cw * 0.52, -chH * 0.38);
    ctx.quadraticCurveTo(f * cw * 0.58, chH * 0.20, f * cw * 0.42, chH * 0.54);
    ctx.quadraticCurveTo(0, chH * 0.68, -f * cw * 0.54, chH * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft collar fold shade
    ctx.strokeStyle = col.offWhiteShade;
    ctx.lineWidth = Math.max(0.8, lineW * 0.72);
    ctx.beginPath();
    ctx.moveTo(-f * cw * 0.42, chH * 0.04);
    ctx.quadraticCurveTo(0, chH * 0.20, f * cw * 0.40, chH * 0.08);
    ctx.stroke();

    // Ultra-thin muted gold upper rim on collar
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(0.85, lineW * 0.70);
    ctx.beginPath();
    ctx.moveTo(-f * cw * 0.54, -chH * 0.52);
    ctx.quadraticCurveTo(0, -chH * 0.28, f * cw * 0.50, -chH * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Short-medium slim tapered coat tail following hip/thigh gently (no flaring box!).
   */
  function drawSlimCoatTail(ctx, hip, knee, h, f, col, isBack, lineW) {
    const legAng = Math.atan2(knee.y - hip.y, knee.x - hip.x);
    const sway = clamp((legAng - Math.PI * 0.5) * 0.50, -0.58, 0.58);
    const ang = Math.PI * 0.5 + sway + (isBack ? -f * 0.28 : f * 0.05);
    const len = h * (isBack ? 0.125 : 0.135);
    const wTop = h * 0.036;
    const wBot = h * 0.044;

    ctx.save();
    ctx.translate(hip.x + (isBack ? -f * h * 0.018 : f * h * 0.008), hip.y - h * 0.008);
    ctx.rotate(ang - Math.PI * 0.5);

    ctx.fillStyle = col.isShadow ? (isBack ? '#05060a' : '#090b12') : (isBack ? '#1b1833' : '#252242');
    ctx.strokeStyle = col.isShadow ? '#0c101b' : '#0e0c1c';
    ctx.lineWidth = lineW * 0.85;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-wTop * 0.65, 0);
    ctx.lineTo(wTop * 0.72, 0);
    ctx.quadraticCurveTo(wBot * 0.80, len * 0.62, wBot * 0.64, len);
    ctx.lineTo(-wBot * 0.58, len * 0.90);
    ctx.quadraticCurveTo(-wBot * 0.68, len * 0.52, -wTop * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (col.isShadow) {
      if (!isBack) {
        ctx.strokeStyle = RC.withAlpha(col.rimOuter, 0.72);
        ctx.lineWidth = Math.max(0.85, lineW * 0.70);
        ctx.beginPath();
        ctx.moveTo(wTop * 0.70, 0);
        ctx.quadraticCurveTo(wBot * 0.78, len * 0.62, wBot * 0.62, len);
        ctx.stroke();
      }
    } else {
      // Single ultra-thin muted gold hem trim
      ctx.strokeStyle = col.gold;
      ctx.lineWidth = Math.max(0.95, lineW * 0.78);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-wBot * 0.56, len * 0.89);
      ctx.lineTo(wBot * 0.62, len * 0.99);
      if (!isBack) {
        ctx.moveTo(wTop * 0.70, 0);
        ctx.quadraticCurveTo(wBot * 0.78, len * 0.62, wBot * 0.62, len * 0.99);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Single thin gold wrist cuff line (classic only).
   */
  function drawThinWristCuff(ctx, elbow, wrist, h, col, lineW) {
    const dx = wrist.x - elbow.x;
    const dy = wrist.y - elbow.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const cx = wrist.x - (dx / len) * h * 0.022;
    const cy = wrist.y - (dy / len) * h * 0.022;
    const r = h * 0.019;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(1.1, lineW * 0.95);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Subtle single V-accent trim at top of boots (NO floating calf/thigh yellow blocks).
   */
  function drawBootTopTrim(ctx, knee, ankle, h, col, isBack, lineW) {
    const dx = ankle.x - knee.x;
    const dy = ankle.y - knee.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const tx = knee.x + (dx / len) * (len * 0.56);
    const ty = knee.y + (dy / len) * (len * 0.56);
    const w = h * 0.024;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang - Math.PI * 0.5);
    ctx.strokeStyle = isBack ? col.goldShade : col.gold;
    ctx.lineWidth = Math.max(0.95, lineW * 0.85);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-w, -h * 0.004);
    ctx.lineTo(0, h * 0.008);
    ctx.lineTo(w, -h * 0.004);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Sleek short_spiky back wisps hugging nape (no big stiff rear triangle fins).
   */
  function drawHairBack(ctx, s, col, lineW) {
    const r = s.headR;
    const f = s.facing === -1 ? -1 : 1;

    ctx.save();
    ctx.translate(s.head.x, s.head.y);
    ctx.rotate(s.headAngle);

    ctx.fillStyle = col.hairShade;
    ctx.strokeStyle = col.hairInk;
    ctx.lineWidth = lineW * 0.85;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(f * r * 0.08, -r * 1.06);
    ctx.quadraticCurveTo(-f * r * 0.82, -r * 1.12, -f * r * 1.08, -r * 0.52);
    // Subtle tapered nape wisps following neck smoothly downward
    ctx.quadraticCurveTo(-f * r * 1.14, -r * 0.08, -f * r * 1.04, r * 0.34);
    ctx.quadraticCurveTo(-f * r * 1.12, r * 0.56, -f * r * 0.96, r * 0.78);
    ctx.quadraticCurveTo(-f * r * 0.78, r * 0.66, -f * r * 0.68, r * 0.58);
    ctx.quadraticCurveTo(-f * r * 0.66, r * 0.82, -f * r * 0.50, r * 0.92);
    ctx.quadraticCurveTo(-f * r * 0.36, r * 0.78, -f * r * 0.24, r * 0.68);
    ctx.lineTo(f * r * 0.02, r * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thin outer rim along back cranium
    ctx.strokeStyle = RC.withAlpha(col.rimOuter, col.isShadow ? 0.88 : 0.45);
    ctx.lineWidth = Math.max(0.85, lineW * 0.72);
    ctx.beginPath();
    ctx.moveTo(-f * r * 0.46, -r * 1.02);
    ctx.quadraticCurveTo(-f * r * 1.00, -r * 0.86, -f * r * 1.08, -r * 0.28);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Sleek short_spiky front hair hugging skull tightly (outer ~1.08–1.14 × headR):
   * 5 feathered varied bangs draping near eyebrow, natural sideburn, zero dome bloat, zero solo ahoge.
   */
  function drawHairFront(ctx, s, col, lineW) {
    const r = s.headR;
    const f = s.facing === -1 ? -1 : 1;

    ctx.save();
    ctx.translate(s.head.x, s.head.y);
    ctx.rotate(s.headAngle);

    // Faint warm forehead shadow beneath bangs (classic only)
    if (!col.isShadow) {
      ctx.fillStyle = 'rgba(182, 126, 102, 0.20)';
      ctx.beginPath();
      ctx.moveTo(-f * r * 0.06, -r * 0.56);
      ctx.lineTo(f * r * 0.90, -r * 0.36);
      ctx.lineTo(f * r * 0.82, -r * 0.06);
      ctx.lineTo(f * r * 0.52, -r * 0.14);
      ctx.lineTo(f * r * 0.24, -r * 0.02);
      ctx.lineTo(-f * r * 0.04, -r * 0.18);
      ctx.closePath();
      ctx.fill();
    }

    // Main snug skull-hugging hair contour (~1.08–1.13 × headR)
    ctx.fillStyle = col.hair;
    ctx.strokeStyle = col.hairInk;
    ctx.lineWidth = lineW * 0.88;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-f * r * 1.02, -r * 0.22);
    ctx.quadraticCurveTo(-f * r * 1.06, -r * 0.88, -f * r * 0.42, -r * 1.12);
    ctx.quadraticCurveTo(f * r * 0.18, -r * 1.15, f * r * 0.66, -r * 0.94);
    ctx.quadraticCurveTo(f * r * 0.98, -r * 0.74, f * r * 1.06, -r * 0.42);
    // 1. Front outer feathered lock near brow edge
    ctx.quadraticCurveTo(f * r * 1.02, -r * 0.16, f * r * 0.94, -r * 0.04);
    ctx.quadraticCurveTo(f * r * 0.84, -r * 0.22, f * r * 0.74, -r * 0.30);
    // 2. Slim sharp lock over outer eye
    ctx.quadraticCurveTo(f * r * 0.68, -r * 0.02, f * r * 0.56, r * 0.12);
    ctx.quadraticCurveTo(f * r * 0.50, -r * 0.10, f * r * 0.44, -r * 0.26);
    // 3. Longer mid-brow feathered wisp
    ctx.quadraticCurveTo(f * r * 0.36, 0.0, f * r * 0.24, r * 0.16);
    ctx.quadraticCurveTo(f * r * 0.18, -r * 0.08, f * r * 0.12, -r * 0.26);
    // 4. Short temple tuft
    ctx.quadraticCurveTo(f * r * 0.04, -r * 0.06, -f * r * 0.02, r * 0.04);
    ctx.quadraticCurveTo(-f * r * 0.08, -r * 0.10, -f * r * 0.12, -r * 0.22);
    // 5. Sleek sideburn framing front of ear down along cheek
    ctx.quadraticCurveTo(-f * r * 0.14, r * 0.18, -f * r * 0.08, r * 0.50);
    ctx.quadraticCurveTo(-f * r * 0.22, r * 0.34, -f * r * 0.30, r * 0.06);
    // Smooth nape tuck cleanly around the back of ear
    ctx.quadraticCurveTo(-f * r * 0.52, r * 0.06, -f * r * 0.68, r * 0.52);
    ctx.quadraticCurveTo(-f * r * 0.86, r * 0.68, -f * r * 0.98, r * 0.36);
    ctx.quadraticCurveTo(-f * r * 1.06, r * 0.04, -f * r * 1.02, -r * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!col.isShadow) {
      // Soft matte sheen arc (anti-flat helmet!)
      ctx.strokeStyle = col.hairHi;
      ctx.lineWidth = Math.max(1.1, r * 0.10);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-f * r * 0.52, -r * 0.68);
      ctx.quadraticCurveTo(f * r * 0.08, -r * 0.88, f * r * 0.64, -r * 0.66);
      ctx.stroke();

      // Delicate internal strand lines separating bangs
      ctx.strokeStyle = RC.withAlpha(col.hairInk, 0.65);
      ctx.lineWidth = Math.max(0.55, lineW * 0.48);
      ctx.beginPath();
      ctx.moveTo(f * r * 0.32, -r * 0.80);
      ctx.quadraticCurveTo(f * r * 0.50, -r * 0.50, f * r * 0.56, -r * 0.16);
      ctx.moveTo(f * r * 0.02, -r * 0.86);
      ctx.quadraticCurveTo(f * r * 0.16, -r * 0.52, f * r * 0.22, -r * 0.16);
      ctx.stroke();
    }

    // Crisp outer top rim highlight (both classic & shadow)
    ctx.strokeStyle = RC.withAlpha(col.rimOuter, col.isShadow ? 0.90 : 0.65);
    ctx.lineWidth = Math.max(0.85, lineW * 0.72);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-f * r * 0.62, -r * 0.98);
    ctx.quadraticCurveTo(f * r * 0.10, -r * 1.18, f * r * 0.84, -r * 0.80);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Sleek minimalist royal circlet sitting snug right above hairline
   * (height ~0.28 × headR, tiny ±0.015 × headR bobbing).
   */
  function drawCirclet(ctx, s, col, time, lineW) {
    const r = s.headR;
    const f = s.facing === -1 ? -1 : 1;
    const bob = Math.sin((Number(time) || 0) * 3.0) * (r * 0.015);

    ctx.save();
    ctx.translate(s.head.x + f * r * 0.04, s.head.y - r * 1.16 + bob);
    ctx.rotate(s.headAngle * 0.96 + f * 0.04);

    const cw = r * 1.06;
    const ch = r * 0.28; // sleek low-profile circlet!

    ctx.fillStyle = col.isShadow ? '#090b12' : col.gold;
    ctx.strokeStyle = col.isShadow ? col.rimOuter : col.goldInk;
    ctx.lineWidth = Math.max(0.85, lineW * (col.isShadow ? 0.92 : 0.78));
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-cw * 0.56, ch * 0.22);
    ctx.lineTo(-cw * 0.48, -ch * 0.55);
    ctx.lineTo(-cw * 0.24, -ch * 0.08);
    ctx.lineTo(0, -ch * 1.05); // slim center royal peak
    ctx.lineTo(cw * 0.24, -ch * 0.08);
    ctx.lineTo(cw * 0.48, -ch * 0.55);
    ctx.lineTo(cw * 0.56, ch * 0.22);
    ctx.quadraticCurveTo(0, ch * 0.48, -cw * 0.56, ch * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!col.isShadow) {
      // Subtle highlight glint on center peak
      ctx.fillStyle = col.goldHi;
      ctx.beginPath();
      ctx.moveTo(0, -ch * 0.96);
      ctx.lineTo(cw * 0.14, -ch * 0.02);
      ctx.lineTo(0, ch * 0.16);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renders sleek Andre (Base) directly onto SkeletonV2 anatomy.
   */
  function drawAndreBase(ctx, skel, opts, hero) {
    const o = opts || {};
    const theme = o.theme === 'shadow' ? 'shadow' : 'classic';
    const col = getAndrePalette(theme, hero);
    const P = RB.parts;
    const h = skel.worldHeight;
    const f = skel.facing === -1 ? -1 : 1;
    const floorY = o.floorY != null ? o.floorY : skel.root.y;
    const lineW = RC.clamp(h * 0.0042, 1.15, 1.65);
    const specs = P.getLimbSpecs(h, false);
    const showSpring = o.showSpring !== false;

    const torsoPal = col.isShadow ? col.bodyPal : col.clothPal;
    const bootPal = col.isShadow ? col.bodyPal : col.bootPal;
    const headPal = col.isShadow ? col.bodyPal : col.skinPal;

    // 1. Ground contact shadow (0 shadowBlur)
    RC.drawGroundShadow(
      ctx,
      skel.pelvis.x,
      floorY,
      h * 0.19,
      Math.max(4.5, h * 0.019),
      headPal.shadowInner,
      headPal.shadowOuter
    );

    // 2. Smooth flowing cape behind body
    drawCape(ctx, skel, col, showSpring ? o.capeChain : null, floorY, lineW);

    // 3. Back leg (B) — form-fitting dark indigo cloth + boot
    P.drawFoot(ctx, skel.ankleB, skel.ballB, skel.toeB, h, bootPal, true, lineW * 0.94, f);
    P.drawContinuousLimb(ctx, skel.hipB, skel.kneeB, skel.ankleB, specs.leg, torsoPal, true, lineW * 0.94, f);
    if (!col.isShadow) drawBootTopTrim(ctx, skel.kneeB, skel.ankleB, h, col, true, lineW);

    // 4. Back arm (B) — fitted sleeve + thin cuff + gloved hand
    P.drawShoulderBridge(ctx, skel.neck, skel.shoulderB, specs.arm.rAF, h, torsoPal, true, lineW * 0.92);
    P.drawContinuousLimb(ctx, skel.shoulderB, skel.elbowB, skel.wristB, specs.arm, torsoPal, true, lineW * 0.92, f);
    if (!col.isShadow) drawThinWristCuff(ctx, skel.elbowB, skel.wristB, h, col, lineW * 0.9);
    P.drawHand(ctx, skel.wristB, skel.handB, skel.handPoseB, h, bootPal, true, lineW * 0.92, f);

    // 5. Rear slim coat tail behind hip
    drawSlimCoatTail(ctx, skel.hipB, skel.kneeB, h, f, col, true, lineW);

    // 6. Torso recolored directly via RenderBodyV2 (100% V-taper & S-curve preserved!)
    P.drawTorsoAndNeck(ctx, skel, torsoPal, false, lineW, 0, null);
    if (!col.isShadow) {
      drawWarmNeck(ctx, skel, col, lineW);
      drawFittedCoatAccents(ctx, skel, col, lineW);
    }

    // 7. Back wisps -> 3/4 head (warm ivory #f7e6d8 in classic / obsidian + gold eye in shadow) -> sleek bangs -> snug circlet
    drawHairBack(ctx, skel, col, lineW);
    P.drawHead(ctx, skel, headPal, false, lineW);
    drawHairFront(ctx, skel, col, lineW);
    drawCirclet(ctx, skel, col, o.time || 0, lineW);

    // 8. Front leg (F) — form-fitting dark indigo cloth + boot + seamless hip bridge
    P.drawFoot(ctx, skel.ankleF, skel.ballF, skel.toeF, h, bootPal, false, lineW, f);
    P.drawContinuousLimb(ctx, skel.hipF, skel.kneeF, skel.ankleF, specs.leg, torsoPal, false, lineW, f);
    if (!col.isShadow) drawBootTopTrim(ctx, skel.kneeF, skel.ankleF, h, col, false, lineW);
    P.drawHipBridge(ctx, skel, specs.leg, torsoPal, false, lineW);

    // 9. Front slim coat tail
    drawSlimCoatTail(ctx, skel.hipF, skel.kneeF, h, f, col, false, lineW);

    // 10. Front arm (F) — fitted sleeve + thin cuff + gloved hand
    P.drawShoulderBridge(ctx, skel.neck, skel.shoulderF, specs.arm.rAF, h, torsoPal, false, lineW);
    P.drawContinuousLimb(ctx, skel.shoulderF, skel.elbowF, skel.wristF, specs.arm, torsoPal, false, lineW, f);
    if (!col.isShadow) drawThinWristCuff(ctx, skel.elbowF, skel.wristF, h, col, lineW);
    P.drawHand(ctx, skel.wristF, skel.handF, skel.handPoseF, h, bootPal, false, lineW, f);
  }

  /**
   * Entry point modular RenderHeroV2.
   * Fallback otomatis ke RenderBodyV2.drawMannequin bila hero belum dirakit (mis. yaya_killer di 5A).
   */
  function drawHero(ctx, skel, heroOrId, opts) {
    if (!ctx || !skel) return false;
    const hero = (heroOrId && typeof heroOrId === 'object')
      ? heroOrId
      : (Roster && heroOrId ? Roster.getHero(heroOrId) : null);
    const id = hero ? hero.id : (typeof heroOrId === 'string' ? heroOrId : '');

    if (id === 'andre') {
      drawAndreBase(ctx, skel, opts, hero);
      return true;
    }

    RB.drawMannequin(ctx, skel, opts);
    return false;
  }

  function hasCustomRenderer(heroId) {
    return heroId === 'andre';
  }

  AHO.RenderHeroV2 = {
    drawHero,
    drawAndreBase,
    hasCustomRenderer
  };
})(window);
