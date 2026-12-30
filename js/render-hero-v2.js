/**
 * js/render-hero-v2.js — Aether Hero: Origin (Tahap 5A)
 * Pembungkus modular di atas RenderBodyV2 yang menggambar hero berdasarkan
 * data RosterV2 (`heroId` / `hero`), dengan fallback otomatis ke manekin
 * `RenderBodyV2.drawMannequin` bagi hero yang belum dirakit (mis. yaya_killer di 5A).
 *
 * Saat ini lengkap:
 *   - Andre (Base): kulit putih hangat #f7e6d8, rambut short_spiky anti-"helm",
 *     ekspresi stoic_glow, mahkota emas melayang, kerah putih tinggi, mantel coat
 *     navy-putih-emas dengan lambang bintang 4-titik, jubah emas Verlet spring,
 *     cuff lengan emas, greaves & armor boots.
 *
 * Dukung 2 tema: 'classic' dan 'shadow' (rim highlight tajam + mata menyala).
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

  function makeAndreSkinPalette(themeId, hero) {
    if (themeId === 'shadow') {
      return RB.PALETTES.shadow;
    }
    const baseSkin = (hero && hero.skinColor) || '#f7e6d8';
    return {
      id: 'andre_skin',
      skin: baseSkin,
      skinShade: '#ecd0ba',       // warm peach-cream shade (stays bright & fair)
      skinDeep: '#dfb99e',
      skinHighlight: '#fffaf4',
      backSkin: '#e6cbb5',
      backShade: '#d5b298',
      rim: '#fffaf2',
      rimAlpha: 0.72,
      lineart: '#8a6252',         // soft warm colored lineart
      backLineart: '#9b7362',
      aoColor: 'rgba(148, 92, 74, 0.24)',
      eyeIris: '#262b40',         // stoic cool dark slate iris
      eyeIrisHi: '#cbd5e1',       // icy silver-lavender glow glint
      eyeWhite: '#fcfaf8',
      mouthFill: '#7a4542',
      mouthLine: '#6e423c',
      shadowInner: 'rgba(6, 10, 22, 0.48)',
      shadowOuter: 'rgba(6, 10, 22, 0.20)',
      seamHint: 'rgba(145, 96, 80, 0.24)',
      isShadow: false
    };
  }

  function makeClothPalette(baseHex, shadeHex, rimHex, lineHex, isShadow, eyeGlow) {
    return {
      id: isShadow ? 'shadow_cloth' : 'classic_cloth',
      skin: baseHex,
      skinShade: shadeHex,
      skinDeep: shadeHex,
      skinHighlight: rimHex,
      backSkin: isShadow ? '#080e1c' : shadeHex,
      backShade: isShadow ? '#040812' : '#0a0814',
      rim: rimHex,
      rimAlpha: isShadow ? 0.90 : 0.65,
      lineart: lineHex,
      backLineart: isShadow ? '#1c2b4a' : lineHex,
      aoColor: isShadow ? 'rgba(0,0,0,0.45)' : 'rgba(8,6,18,0.34)',
      eyeIris: eyeGlow || '#ffe58f',
      eyeIrisHi: '#ffffff',
      eyeWhite: eyeGlow || '#ffe58f',
      mouthFill: '#ffe58f',
      mouthLine: '#ffe58f',
      shadowInner: 'rgba(6, 10, 22, 0.50)',
      shadowOuter: 'rgba(6, 10, 22, 0.20)',
      seamHint: 'rgba(255, 229, 143, 0.14)',
      isShadow: Boolean(isShadow)
    };
  }

  function getAndreColors(themeId, hero) {
    const isShadow = themeId === 'shadow';
    if (isShadow) {
      return {
        isShadow: true,
        coat: '#0e1628',
        coatShade: '#060a14',
        coatRim: '#ffd86b',
        coatInk: '#273a61',
        white: '#1b2640',
        whiteShade: '#0e1628',
        gold: '#ffd86b',
        goldShade: '#b47b1e',
        goldHi: '#fff5c2',
        goldInk: '#3d2d0f',
        hair: '#0c1222',
        hairShade: '#060912',
        hairHi: '#3d517a',
        hairRim: '#ffd86b',
        hairInk: '#2a3d66',
        glove: '#0d1424',
        gloveShade: '#060912',
        capeOut: '#09101f',
        capeIn: '#6e5218',
        capeTrim: '#ffd86b',
        skinPal: makeAndreSkinPalette('shadow', hero),
        coatPal: makeClothPalette('#0e1628', '#060a14', '#ffd86b', '#273a61', true, '#ffe58f'),
        pantsPal: makeClothPalette('#0b1222', '#050912', '#ffd86b', '#223254', true, '#ffe58f'),
        glovePal: makeClothPalette('#0e1628', '#060912', '#ffe58f', '#273a61', true, '#ffe58f')
      };
    }

    const gold = (hero && hero.secondary) || '#f5b841';
    const goldHi = (hero && hero.accent) || '#ffe58f';
    return {
      isShadow: false,
      coat: '#18152b',          // lifted dark navy-obsidian so folds read on navy BG
      coatShade: '#0e0b1a',
      coatRim: '#626f99',
      coatInk: '#0b0816',
      white: '#f4f5f9',
      whiteShade: '#cfd5e3',
      gold,
      goldShade: '#c48619',
      goldHi,
      goldInk: '#5c3c09',
      hair: '#20212b',          // rich dark charcoal (lifted slightly so it pops off navy)
      hairShade: '#13131a',
      hairHi: '#42475e',
      hairRim: '#7582a8',
      hairInk: '#0d0d14',
      glove: '#1e1b2f',
      gloveShade: '#100d1c',
      capeOut: '#161229',
      capeIn: gold,
      capeTrim: goldHi,
      skinPal: makeAndreSkinPalette('classic', hero),
      coatPal: makeClothPalette('#18152b', '#0e0b1a', '#5f6c96', '#0b0816', false),
      pantsPal: makeClothPalette('#141124', '#0b0916', '#4d587d', '#090714', false),
      glovePal: makeClothPalette('#1e1b2f', '#100d1c', '#58648c', '#0b0816', false)
    };
  }

  /**
   * Flowing royal cape following SkeletonV2 capeChain Verlet spring:
   * navy-black outer side + golden inner lining (andre_full.webp),
   * safely clamped above floorY.
   */
  function drawAndreCape(ctx, s, col, capeChain, floorY, lineW) {
    const h = s.worldHeight || 124;
    const f = s.facing === -1 ? -1 : 1;
    const fy = floorY != null ? floorY : s.root.y;
    const anchorX = s.chest.x - f * h * 0.025;
    const anchorY = s.neck.y + h * 0.020;

    let p1x = anchorX - f * h * 0.095;
    let p1y = Math.min(fy - 3, anchorY + h * 0.16);
    let p2x = anchorX - f * h * 0.19;
    let p2y = Math.min(fy - 3, anchorY + h * 0.34);
    let p3x = anchorX - f * h * 0.25;
    let p3y = Math.min(fy - 3, anchorY + h * 0.48);

    if (capeChain && capeChain.nodes && capeChain.nodes.length >= 4) {
      const nd = capeChain.nodes;
      const nLast = nd.length - 1;
      const nMid = Math.max(1, Math.floor(nLast * 0.5));
      p1x = nd[1].x; p1y = Math.min(fy - 3, nd[1].y + h * 0.02);
      p2x = nd[nMid].x - f * h * 0.03; p2y = Math.min(fy - 3, nd[nMid].y + h * 0.05);
      p3x = nd[nLast].x - f * h * 0.07; p3y = Math.min(fy - 3, nd[nLast].y + h * 0.10);
    }

    const hemLeadX = clamp(p3x + f * h * 0.16, p3x - h * 0.22, p3x + h * 0.22);
    const hemLeadY = Math.min(fy - 2, p3y + h * 0.02);
    const backHemX = p3x - f * h * 0.05;
    const backHemY = Math.min(fy - 2, p3y - h * 0.035);

    ctx.save();
    // 1. Golden inner lining (sweeping slightly forward/down for clear royal peek)
    ctx.fillStyle = col.capeIn;
    ctx.strokeStyle = col.isShadow ? col.gold : col.goldInk;
    ctx.lineWidth = lineW * 0.9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.quadraticCurveTo(p1x - f * h * 0.02, p1y, backHemX, backHemY);
    ctx.quadraticCurveTo((backHemX + hemLeadX) * 0.5, Math.min(fy - 1, hemLeadY + h * 0.025), hemLeadX, hemLeadY);
    ctx.quadraticCurveTo(p2x + f * h * 0.11, p2y, s.pelvis.x - f * h * 0.02, s.pelvis.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner lining highlight fold
    ctx.strokeStyle = RC.withAlpha(col.capeTrim, col.isShadow ? 0.85 : 0.72);
    ctx.lineWidth = Math.max(1.0, lineW * 0.85);
    ctx.beginPath();
    ctx.moveTo(backHemX, backHemY);
    ctx.quadraticCurveTo((backHemX + hemLeadX) * 0.5, Math.min(fy - 1, hemLeadY + h * 0.022), hemLeadX, hemLeadY);
    ctx.stroke();

    // 2. Dark navy-black outer cape face covering back half
    ctx.fillStyle = col.capeOut;
    ctx.strokeStyle = col.coatInk;
    ctx.lineWidth = lineW * 0.95;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.quadraticCurveTo(p1x - f * h * 0.045, p1y - h * 0.015, backHemX - f * h * 0.025, backHemY - h * 0.015);
    ctx.quadraticCurveTo((backHemX + hemLeadX) * 0.45, Math.min(fy - 2, backHemY + h * 0.02), (backHemX + hemLeadX) * 0.72, Math.min(fy - 2, (backHemY + hemLeadY) * 0.5 - h * 0.02));
    ctx.quadraticCurveTo(p2x + f * h * 0.03, p2y - h * 0.04, anchorX + f * h * 0.015, anchorY + h * 0.045);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outer cape crisp top rim highlight
    ctx.strokeStyle = RC.withAlpha(col.coatRim, col.isShadow ? 0.92 : 0.62);
    ctx.lineWidth = Math.max(0.9, lineW * 0.78);
    ctx.beginPath();
    ctx.moveTo(anchorX - f * h * 0.01, anchorY + h * 0.005);
    ctx.quadraticCurveTo(p1x - f * h * 0.042, p1y - h * 0.014, backHemX - f * h * 0.022, backHemY - h * 0.014);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Tailored split coat tail / tasset panel fanning over upper thigh.
   */
  function drawCoatTail(ctx, hip, knee, h, f, col, isBack, lineW) {
    const dx = knee.x - hip.x;
    const dy = knee.y - hip.y;
    const legAng = Math.atan2(dy, dx);
    const sway = clamp((legAng - Math.PI * 0.5) * 0.48, -0.55, 0.55);
    const ang = Math.PI * 0.5 + sway + (isBack ? -f * 0.34 : f * 0.08);
    const len = h * (isBack ? 0.165 : 0.175);
    const wTop = h * 0.046;
    const wBot = h * 0.068;

    ctx.save();
    ctx.translate(hip.x + (isBack ? -f * h * 0.022 : f * h * 0.012), hip.y - h * 0.015);
    ctx.rotate(ang - Math.PI * 0.5);

    ctx.fillStyle = isBack ? col.coatShade : col.coat;
    ctx.strokeStyle = col.coatInk;
    ctx.lineWidth = lineW * 0.95;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-wTop * 0.7, 0);
    ctx.lineTo(wTop * 0.7, 0);
    ctx.quadraticCurveTo(wBot * 0.85, len * 0.65, wBot * 0.88, len);
    ctx.lineTo(-wBot * 0.65, len * 0.96);
    ctx.quadraticCurveTo(-wBot * 0.72, len * 0.58, -wTop * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isBack) {
      // Crisp white vertical inner stripe (andre_full.webp)
      ctx.fillStyle = col.white;
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.25, h * 0.008);
      ctx.lineTo(wTop * 0.38, h * 0.008);
      ctx.lineTo(wBot * 0.54, len * 0.92);
      ctx.lineTo(-wBot * 0.10, len * 0.92);
      ctx.closePath();
      ctx.fill();

      // Center dark navy notch flap
      ctx.fillStyle = col.coat;
      ctx.beginPath();
      ctx.moveTo(wTop * 0.02, h * 0.005);
      ctx.lineTo(wTop * 0.30, h * 0.005);
      ctx.lineTo(wBot * 0.34, len * 0.76);
      ctx.lineTo(wBot * 0.06, len * 0.76);
      ctx.closePath();
      ctx.fill();
    }

    // Gold border trim along hem & leading edge
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(1.3, h * 0.011);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-wBot * 0.64, len * 0.95);
    ctx.lineTo(wBot * 0.86, len * 0.99);
    if (!isBack) {
      ctx.moveTo(wTop * 0.68, h * 0.006);
      ctx.lineTo(wBot * 0.84, len * 0.98);
    }
    ctx.stroke();

    ctx.restore();
  }

  /**
   * High white/ivory scarf-collar, white chest panel with gold trim & 4-point star emblem,
   * and gold waist belt with diamond buckle.
   */
  function drawAndreCoatDetails(ctx, s, col, lineW) {
    const h = s.worldHeight || 124;
    const f = s.facing === -1 ? -1 : 1;
    const pel = s.pelvis;
    const ch = s.chest;
    const nk = s.neck;

    // 1. Torso white chest panel & gold frame aligned along pelvis -> chest
    const dx = ch.x - pel.x;
    const dy = ch.y - pel.y;
    const torsoAng = Math.atan2(dy, dx) + Math.PI * 0.5;
    const torsoLen = Math.hypot(dx, dy);

    ctx.save();
    ctx.translate(pel.x, pel.y);
    ctx.rotate(torsoAng);

    const panelW = h * 0.095;
    const panelTop = -torsoLen - h * 0.062;
    const panelBot = -torsoLen * 0.08;
    const frontShift = f * h * 0.028;

    // White chest vest inset
    ctx.fillStyle = col.white;
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(1.4, h * 0.012);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(frontShift - panelW * 0.52, panelTop);
    ctx.lineTo(frontShift + panelW * 0.52, panelTop);
    ctx.lineTo(frontShift + panelW * 0.42, panelBot);
    ctx.lineTo(frontShift - panelW * 0.40, panelBot);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle side shadow on white chest vest
    if (!col.isShadow) {
      ctx.fillStyle = col.whiteShade;
      ctx.beginPath();
      ctx.moveTo(frontShift - panelW * 0.50, panelTop + 2);
      ctx.lineTo(frontShift - panelW * 0.10, panelTop + 2);
      ctx.lineTo(frontShift - panelW * 0.08, panelBot - 2);
      ctx.lineTo(frontShift - panelW * 0.38, panelBot - 2);
      ctx.closePath();
      ctx.fill();
    }

    // Center dark diamond crest housing the gold 4-point star
    const sy = panelTop + (panelBot - panelTop) * 0.42;
    ctx.fillStyle = col.coat;
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(1.1, h * 0.0085);
    ctx.beginPath();
    ctx.moveTo(frontShift - panelW * 0.24, panelTop + h * 0.015);
    ctx.lineTo(frontShift + panelW * 0.28, panelTop + h * 0.015);
    ctx.lineTo(frontShift + panelW * 0.20, sy + h * 0.048);
    ctx.lineTo(frontShift - panelW * 0.16, sy + h * 0.048);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold 4-point star emblem on chest
    const sr = h * 0.028;
    const scx = frontShift + panelW * 0.04;
    ctx.fillStyle = col.gold;
    ctx.beginPath();
    ctx.moveTo(scx, sy - sr * 1.15);
    ctx.lineTo(scx + sr * 0.30, sy - sr * 0.30);
    ctx.lineTo(scx + sr * 0.92, sy);
    ctx.lineTo(scx + sr * 0.30, sy + sr * 0.30);
    ctx.lineTo(scx, sy + sr * 1.15);
    ctx.lineTo(scx - sr * 0.30, sy + sr * 0.30);
    ctx.lineTo(scx - sr * 0.92, sy);
    ctx.lineTo(scx - sr * 0.30, sy - sr * 0.30);
    ctx.closePath();
    ctx.fill();

    // 2. Gold waist belt with diamond buckle
    const beltY = -torsoLen * 0.06;
    const beltW = h * 0.125;
    const beltH = Math.max(3.6, h * 0.028);
    ctx.fillStyle = col.gold;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = lineW * 0.85;
    ctx.beginPath();
    ctx.roundRect(-beltW * 0.52, beltY - beltH * 0.5, beltW, beltH, 2);
    ctx.fill();
    ctx.stroke();

    // Belt buckle diamond
    const bx = frontShift + f * h * 0.008;
    ctx.fillStyle = col.goldHi;
    ctx.beginPath();
    ctx.moveTo(bx + h * 0.026, beltY);
    ctx.lineTo(bx, beltY - beltH * 0.72);
    ctx.lineTo(bx - h * 0.026, beltY);
    ctx.lineTo(bx, beltY + beltH * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. High white rolled scarf-collar around neck (andre_full.webp)
    ctx.save();
    ctx.translate(nk.x, nk.y + h * 0.012);
    ctx.rotate(s.chestAngle * 0.65);

    const cw = h * 0.118;
    const chH = h * 0.056;
    ctx.fillStyle = col.white;
    ctx.strokeStyle = col.isShadow ? col.gold : '#64748b';
    ctx.lineWidth = lineW * 0.9;
    ctx.beginPath();
    ctx.moveTo(-f * cw * 0.58, -chH * 0.62);
    ctx.quadraticCurveTo(0, -chH * 0.28, f * cw * 0.52, -chH * 0.42);
    ctx.quadraticCurveTo(f * cw * 0.62, chH * 0.22, f * cw * 0.44, chH * 0.56);
    ctx.quadraticCurveTo(0, chH * 0.72, -f * cw * 0.56, chH * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle scarf fold line
    ctx.strokeStyle = RC.withAlpha(col.isShadow ? col.gold : col.whiteShade, col.isShadow ? 0.55 : 0.95);
    ctx.lineWidth = Math.max(0.9, lineW * 0.85);
    ctx.beginPath();
    ctx.moveTo(-f * cw * 0.44, -chH * 0.02);
    ctx.quadraticCurveTo(0, chH * 0.18, f * cw * 0.44, chH * 0.05);
    ctx.stroke();

    // Gold upper-rim highlight on collar back
    ctx.strokeStyle = col.gold;
    ctx.lineWidth = Math.max(1.2, h * 0.009);
    ctx.beginPath();
    ctx.moveTo(-f * cw * 0.56, -chH * 0.60);
    ctx.quadraticCurveTo(0, -chH * 0.28, f * cw * 0.48, -chH * 0.40);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Double gold wrist cuff band around forearm near wrist.
   */
  function drawWristCuff(ctx, elbow, wrist, h, col, lineW) {
    const dx = wrist.x - elbow.x;
    const dy = wrist.y - elbow.y;
    const ang = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy) || 1;
    const cx = wrist.x - (dx / len) * h * 0.028;
    const cy = wrist.y - (dy / len) * h * 0.028;
    const cuffH = h * 0.044;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = col.gold;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = lineW * 0.72;
    ctx.fillRect(-h * 0.011, -cuffH * 0.5, h * 0.016, cuffH);
    ctx.strokeRect(-h * 0.011, -cuffH * 0.5, h * 0.016, cuffH);
    ctx.fillRect(h * 0.010, -cuffH * 0.48, h * 0.010, cuffH * 0.96);
    ctx.restore();
  }

  /**
   * Shin greave cuff & diagonal gold ankle strap over dark boots (andre_full.webp).
   */
  function drawGreaveTrim(ctx, knee, ankle, h, col, isBack, lineW) {
    const dx = ankle.x - knee.x;
    const dy = ankle.y - knee.y;
    const ang = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy) || 1;

    // Upper boot cuff (~42% down shin)
    const ux = knee.x + (dx / len) * (len * 0.42);
    const uy = knee.y + (dy / len) * (len * 0.42);
    const cuffW = h * 0.062;

    ctx.save();
    ctx.translate(ux, uy);
    ctx.rotate(ang - Math.PI * 0.5);
    ctx.fillStyle = isBack ? col.goldShade : col.gold;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = lineW * 0.75;
    ctx.fillRect(-cuffW * 0.5, -h * 0.015, cuffW, h * 0.026);
    ctx.strokeRect(-cuffW * 0.5, -h * 0.015, cuffW, h * 0.026);
    if (!col.isShadow && !isBack) {
      ctx.fillStyle = col.goldHi;
      ctx.fillRect(-cuffW * 0.44, -h * 0.012, cuffW * 0.42, h * 0.008);
    }
    ctx.restore();

    // Lower diagonal gold ankle strap
    const ax = knee.x + (dx / len) * (len * 0.80);
    const ay = knee.y + (dy / len) * (len * 0.80);
    const ankleW = h * 0.044;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang - Math.PI * 0.5 + 0.20);
    ctx.fillStyle = isBack ? col.goldShade : col.gold;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = lineW * 0.7;
    ctx.fillRect(-ankleW * 0.5, -h * 0.008, ankleW, h * 0.015);
    ctx.restore();
  }

  /**
   * Back layer of Andre's short_spiky anime hair (sweeping spiky tufts behind head/nape).
   */
  function drawAndreHairBack(ctx, s, col, lineW) {
    const r = s.headR;
    const f = s.facing === -1 ? -1 : 1;

    ctx.save();
    ctx.translate(s.head.x, s.head.y);
    ctx.rotate(s.headAngle);

    ctx.fillStyle = col.hairShade;
    ctx.strokeStyle = col.hairInk;
    ctx.lineWidth = lineW * 0.9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Start well over the crown top so zero scalp ever peeks through
    ctx.moveTo(f * r * 0.15, -r * 1.12);
    ctx.quadraticCurveTo(-f * r * 0.85, -r * 1.24, -f * r * 1.16, -r * 0.72);
    // Upper back sweeping spike
    ctx.quadraticCurveTo(-f * r * 1.48, -r * 0.56, -f * r * 1.66, -r * 0.34);
    ctx.quadraticCurveTo(-f * r * 1.28, -r * 0.24, -f * r * 1.12, -r * 0.10);
    // Mid-rear fluffy spike
    ctx.quadraticCurveTo(-f * r * 1.52, r * 0.02, -f * r * 1.72, r * 0.28);
    ctx.quadraticCurveTo(-f * r * 1.30, r * 0.40, -f * r * 1.10, r * 0.46);
    // Nape spikes tucking neatly above collar
    ctx.quadraticCurveTo(-f * r * 1.30, r * 0.72, -f * r * 1.14, r * 0.96);
    ctx.quadraticCurveTo(-f * r * 0.78, r * 0.92, -f * r * 0.58, r * 0.80);
    ctx.quadraticCurveTo(-f * r * 0.38, r * 1.00, -f * r * 0.18, r * 0.94);
    ctx.lineTo(f * r * 0.08, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim highlight on rear upper spikes
    ctx.strokeStyle = RC.withAlpha(col.hairRim, col.isShadow ? 0.92 : 0.72);
    ctx.lineWidth = Math.max(0.85, lineW * 0.72);
    ctx.beginPath();
    ctx.moveTo(-f * r * 0.58, -r * 1.08);
    ctx.quadraticCurveTo(-f * r * 1.20, -r * 0.86, -f * r * 1.62, -r * 0.36);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Front/top layer of Andre's short_spiky anime hair (anti-"helm"):
   * full rounded crown volume, ahoge flick, feathered bangs draping near eyebrow, sideburns,
   * forehead bang shadow, and crisp sheen strokes.
   */
  function drawAndreHairFront(ctx, s, col, lineW) {
    const r = s.headR;
    const f = s.facing === -1 ? -1 : 1;

    ctx.save();
    ctx.translate(s.head.x, s.head.y);
    ctx.rotate(s.headAngle);

    // Faint warm shadow cast by bangs across forehead (classic only)
    if (!col.isShadow) {
      ctx.fillStyle = 'rgba(155, 98, 82, 0.18)';
      ctx.beginPath();
      ctx.moveTo(-f * r * 0.05, -r * 0.56);
      ctx.lineTo(f * r * 0.92, -r * 0.34);
      ctx.lineTo(f * r * 0.82, -r * 0.08);
      ctx.lineTo(f * r * 0.54, -r * 0.16);
      ctx.lineTo(f * r * 0.30, -r * 0.04);
      ctx.lineTo(f * r * 0.04, -r * 0.18);
      ctx.closePath();
      ctx.fill();
    }

    // Main sculpted hair cap (full overlap across crown back so zero scalp shows!)
    ctx.fillStyle = col.hair;
    ctx.strokeStyle = col.hairInk;
    ctx.lineWidth = lineW * 0.92;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-f * r * 1.08, -r * 0.28);
    // Smooth full upper-back crown curve wrapping cleanly beyond skull radius
    ctx.quadraticCurveTo(-f * r * 1.12, -r * 1.02, -f * r * 0.42, -r * 1.24);
    ctx.quadraticCurveTo(f * r * 0.18, -r * 1.28, f * r * 0.68, -r * 1.08);
    // Forward upper bang sweep
    ctx.quadraticCurveTo(f * r * 1.06, -r * 0.86, f * r * 1.18, -r * 0.58);
    // Outer sweeping tip near eyebrow
    ctx.quadraticCurveTo(f * r * 1.02, -r * 0.42, f * r * 1.12, -r * 0.20);
    ctx.quadraticCurveTo(f * r * 0.86, -r * 0.28, f * r * 0.74, -r * 0.14);
    // Sharp center bang lock draping between brow & eye
    ctx.quadraticCurveTo(f * r * 0.62, r * 0.0, f * r * 0.48, r * 0.08);
    ctx.quadraticCurveTo(f * r * 0.42, -r * 0.14, f * r * 0.32, -r * 0.26);
    // Mid feathered lock
    ctx.quadraticCurveTo(f * r * 0.22, -r * 0.02, f * r * 0.12, r * 0.14);
    ctx.quadraticCurveTo(f * r * 0.04, -r * 0.12, -f * r * 0.05, -r * 0.26);
    // Sideburn lock framing front of ear down along cheek
    ctx.quadraticCurveTo(-f * r * 0.16, r * 0.14, -f * r * 0.08, r * 0.56);
    ctx.quadraticCurveTo(-f * r * 0.32, r * 0.34, -f * r * 0.38, r * 0.06);
    // Tuck neatly above/around ear & blend into rear hair
    ctx.quadraticCurveTo(-f * r * 0.64, r * 0.08, -f * r * 0.88, r * 0.62);
    ctx.quadraticCurveTo(-f * r * 1.14, r * 0.24, -f * r * 1.08, -r * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dynamic top ahoge flick (iconic Andre silhouette from andre_full.webp)
    ctx.fillStyle = col.hair;
    ctx.beginPath();
    ctx.moveTo(-f * r * 0.10, -r * 1.14);
    ctx.quadraticCurveTo(f * r * 0.24, -r * 1.62, f * r * 0.54, -r * 1.42);
    ctx.quadraticCurveTo(f * r * 0.24, -r * 1.36, f * r * 0.12, -r * 1.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle mid-tone hair sheen band
    ctx.strokeStyle = col.hairHi;
    ctx.lineWidth = Math.max(1.2, r * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-f * r * 0.62, -r * 0.72);
    ctx.quadraticCurveTo(f * r * 0.06, -r * 0.96, f * r * 0.68, -r * 0.76);
    ctx.stroke();

    // Sharp outer top rim highlight (pops cleanly in both classic & shadow!)
    ctx.strokeStyle = RC.withAlpha(col.hairRim, col.isShadow ? 0.96 : 0.78);
    ctx.lineWidth = Math.max(0.85, lineW * 0.75);
    ctx.beginPath();
    ctx.moveTo(-f * r * 0.78, -r * 0.98);
    ctx.quadraticCurveTo(f * r * 0.08, -r * 1.30, f * r * 0.92, -r * 0.90);
    ctx.moveTo(-f * r * 0.04, -r * 1.20);
    ctx.quadraticCurveTo(f * r * 0.26, -r * 1.58, f * r * 0.52, -r * 1.42);
    ctx.stroke();

    // Thin internal strand separators for feathered anti-"helm" feel
    ctx.strokeStyle = RC.withAlpha(col.hairInk, 0.72);
    ctx.lineWidth = Math.max(0.6, lineW * 0.55);
    ctx.beginPath();
    ctx.moveTo(f * r * 0.22, -r * 0.92);
    ctx.quadraticCurveTo(f * r * 0.44, -r * 0.56, f * r * 0.52, -r * 0.18);
    ctx.moveTo(-f * r * 0.06, -r * 0.96);
    ctx.quadraticCurveTo(f * r * 0.10, -r * 0.54, f * r * 0.16, -r * 0.18);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Iconic floating royal gold crown with gentle visual bobbing (0 hitbox change).
   */
  function drawAndreCrown(ctx, s, col, time, lineW) {
    const r = s.headR;
    const f = s.facing === -1 ? -1 : 1;
    const bob = Math.sin((Number(time) || 0) * 3.2) * (r * 0.14);

    ctx.save();
    ctx.translate(s.head.x + f * r * 0.04, s.head.y - r * 1.98 + bob);
    ctx.rotate(s.headAngle * 0.85 + f * 0.12);

    const cw = r * 1.24;
    const ch = r * 0.96;

    // Dark inside underside opening ellipse
    ctx.fillStyle = col.isShadow ? '#2d220a' : '#784e0c';
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = lineW * 0.85;
    ctx.beginPath();
    ctx.ellipse(0, ch * 0.28, cw * 0.50, ch * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 5-peak sculpted gold crown band (tall center peak matching andre_full.webp)
    ctx.fillStyle = col.gold;
    ctx.strokeStyle = col.goldInk;
    ctx.lineWidth = lineW * 0.90;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-cw * 0.50, ch * 0.28);
    ctx.lineTo(-cw * 0.58, -ch * 0.42);
    ctx.lineTo(-cw * 0.28, -ch * 0.06);
    ctx.lineTo(-cw * 0.18, -ch * 0.58);
    ctx.lineTo(0, -ch * 0.10);
    ctx.lineTo(f * cw * 0.02, -ch * 0.96); // tall central royal spike
    ctx.lineTo(cw * 0.24, -ch * 0.08);
    ctx.lineTo(cw * 0.36, -ch * 0.56);
    ctx.lineTo(cw * 0.44, -ch * 0.08);
    ctx.lineTo(cw * 0.58, -ch * 0.38);
    ctx.lineTo(cw * 0.50, ch * 0.28);
    ctx.quadraticCurveTo(0, ch * 0.42, -cw * 0.50, ch * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shading facet on back half
    ctx.fillStyle = col.goldShade;
    ctx.beginPath();
    ctx.moveTo(-cw * 0.50, ch * 0.28);
    ctx.lineTo(-cw * 0.58, -ch * 0.42);
    ctx.lineTo(-cw * 0.28, -ch * 0.06);
    ctx.lineTo(-cw * 0.18, -ch * 0.58);
    ctx.lineTo(0, ch * 0.34);
    ctx.closePath();
    ctx.fill();

    // Bright bevel highlight on front central peak & band rim
    ctx.fillStyle = col.goldHi;
    ctx.beginPath();
    ctx.moveTo(f * cw * 0.02, -ch * 0.90);
    ctx.lineTo(cw * 0.18, -ch * 0.06);
    ctx.lineTo(f * cw * 0.02, ch * 0.18);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = col.goldHi;
    ctx.lineWidth = Math.max(0.85, lineW * 0.72);
    ctx.beginPath();
    ctx.moveTo(-cw * 0.44, ch * 0.18);
    ctx.quadraticCurveTo(0, ch * 0.30, cw * 0.44, ch * 0.18);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Renders full Andre (Base) directly onto SkeletonV2 coordinates.
   */
  function drawAndreBase(ctx, skel, opts, hero) {
    const o = opts || {};
    const theme = o.theme === 'shadow' ? 'shadow' : 'classic';
    const col = getAndreColors(theme, hero);
    const P = RB.parts;
    const h = skel.worldHeight;
    const f = skel.facing === -1 ? -1 : 1;
    const floorY = o.floorY != null ? o.floorY : skel.root.y;
    const lineW = RC.clamp(h * 0.0042, 1.15, 1.65);
    const specs = P.getLimbSpecs(h, false);
    const showSpring = o.showSpring !== false;

    // 1. Ground contact shadow (0 shadowBlur)
    RC.drawGroundShadow(
      ctx,
      skel.pelvis.x,
      floorY,
      h * 0.19,
      Math.max(4.5, h * 0.019),
      col.skinPal.shadowInner,
      col.skinPal.shadowOuter
    );

    // 2. Flowing gold-lined cape behind body
    drawAndreCape(ctx, skel, col, showSpring ? o.capeChain : null, floorY, lineW);

    // 3. Back leg (B) — dark trousers + greave gold trim + armor boot
    P.drawFoot(ctx, skel.ankleB, skel.ballB, skel.toeB, h, col.pantsPal, true, lineW * 0.94, f);
    P.drawContinuousLimb(ctx, skel.hipB, skel.kneeB, skel.ankleB, specs.leg, col.pantsPal, true, lineW * 0.94, f);
    drawGreaveTrim(ctx, skel.kneeB, skel.ankleB, h, col, true, lineW * 0.92);

    // 4. Back arm (B) — coat sleeve + gold wrist cuffs + dark gloved hand
    P.drawShoulderBridge(ctx, skel.neck, skel.shoulderB, specs.arm.rAF, h, col.coatPal, true, lineW * 0.92);
    P.drawContinuousLimb(ctx, skel.shoulderB, skel.elbowB, skel.wristB, specs.arm, col.coatPal, true, lineW * 0.92, f);
    drawWristCuff(ctx, skel.elbowB, skel.wristB, h, col, lineW * 0.9);
    P.drawHand(ctx, skel.wristB, skel.handB, skel.handPoseB, h, col.glovePal, true, lineW * 0.92, f);

    // 5. Rear coat tail behind hip
    drawCoatTail(ctx, skel.hipB, skel.kneeB, h, f, col, true, lineW);

    // 6. Torso coat base + white/gold chest panel + belt + high white collar
    P.drawTorsoAndNeck(ctx, skel, col.coatPal, false, lineW, 0, null);
    drawAndreCoatDetails(ctx, skel, col, lineW);

    // 7. Back spiky hair -> warm ivory 3/4 head (stoic_glow) -> feathered front hair -> floating crown
    drawAndreHairBack(ctx, skel, col, lineW);
    P.drawHead(ctx, skel, col.skinPal, false, lineW);
    drawAndreHairFront(ctx, skel, col, lineW);
    drawAndreCrown(ctx, skel, col, o.time || 0, lineW);

    // 8. Front leg (F) — dark trousers + greave gold trim + armor boot + seamless coat hip
    P.drawFoot(ctx, skel.ankleF, skel.ballF, skel.toeF, h, col.pantsPal, false, lineW, f);
    P.drawContinuousLimb(ctx, skel.hipF, skel.kneeF, skel.ankleF, specs.leg, col.pantsPal, false, lineW, f);
    drawGreaveTrim(ctx, skel.kneeF, skel.ankleF, h, col, false, lineW);
    P.drawHipBridge(ctx, skel, specs.leg, col.pantsPal, false, lineW);

    // 9. Front split coat tail overlapping upper thigh cleanly
    drawCoatTail(ctx, skel.hipF, skel.kneeF, h, f, col, false, lineW);

    // 10. Front arm (F) — coat sleeve + gold wrist cuffs + dark gloved hand
    P.drawShoulderBridge(ctx, skel.neck, skel.shoulderF, specs.arm.rAF, h, col.coatPal, false, lineW);
    P.drawContinuousLimb(ctx, skel.shoulderF, skel.elbowF, skel.wristF, specs.arm, col.coatPal, false, lineW, f);
    drawWristCuff(ctx, skel.elbowF, skel.wristF, h, col, lineW);
    P.drawHand(ctx, skel.wristF, skel.handF, skel.handPoseF, h, col.glovePal, false, lineW, f);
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

    // Fallback ke manekin anatomi V2 sampai Tahap 5B (Yaya Killer)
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
