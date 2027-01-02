/**
 * js/render-core-v2.js — Aether Hero: Origin
 * Utilitas rendering ringan untuk Skeleton V2:
 *   - Color math untuk colored lineart & cel-shading 2 tingkat (cache Map berbatas)
 *   - Cache linear gradient berbatas berbasis WeakMap per ctx (0 alokasi array literal)
 *   - Helper geometri sculpted bezier, continuous limb, ground shadow, spring ribbon
 *
 * 0 ctx.shadowBlur. Tanpa bundler/framework. Global namespace: window.AHO.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const MAX_COLOR_CACHE = 256;
  const MAX_GRAD_CACHE = 128;

  const _colorCache = new Map();
  const _gradWeakMap = new WeakMap();

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function cacheColorSet(key, value) {
    if (_colorCache.size >= MAX_COLOR_CACHE) {
      const oldest = _colorCache.keys().next().value;
      _colorCache.delete(oldest);
    }
    _colorCache.set(key, value);
    return value;
  }

  function parseHex(hex) {
    const clean = (hex || '#e2e8f0').replace('#', '').trim();
    const full =
      clean.length === 3
        ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
        : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    if (!Number.isFinite(n)) return { r: 226, g: 232, b: 240 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function toHexByte(v) {
    const n = clamp(Math.round(v), 0, 255);
    return n < 16 ? '0' + n.toString(16) : n.toString(16);
  }

  function rgbToHex(r, g, b) {
    return '#' + toHexByte(r) + toHexByte(g) + toHexByte(b);
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) * 0.5;
    const d = max - min;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      else if (max === gn) h = ((bn - rn) / d + 2) / 6;
      else h = ((rn - gn) / d + 4) / 6;
    }
    return { h, s, l };
  }

  function hueToRgb(p, q, t) {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  }

  function hslToHex(h, s, l) {
    const hh = ((h % 1) + 1) % 1;
    const ss = clamp(s, 0, 1);
    const ll = clamp(l, 0, 1);
    if (ss === 0) {
      const v = ll * 255;
      return rgbToHex(v, v, v);
    }
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    return rgbToHex(
      hueToRgb(p, q, hh + 1 / 3) * 255,
      hueToRgb(p, q, hh) * 255,
      hueToRgb(p, q, hh - 1 / 3) * 255
    );
  }

  /**
   * Menghasilkan warna colored lineart (menggelapkan & sedikit menggeser hue ke ungu/dingin)
   * sehingga outline terasa hidup dan menyatu dengan permukaan, bukan #000000 mati.
   */
  function makeLineart(baseHex, darken, hueShift, satBoost) {
    const d = darken != null ? darken : 0.42;
    const hs = hueShift != null ? hueShift : -0.055;
    const sb = satBoost != null ? satBoost : 0.08;
    const key = 'L|' + baseHex + '|' + d + '|' + hs + '|' + sb;
    const cached = _colorCache.get(key);
    if (cached) return cached;
    const rgb = parseHex(baseHex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const out = hslToHex(
      hsl.h + hs,
      clamp(hsl.s + sb, 0.14, 0.56),
      clamp(hsl.l * (1 - d) - 0.06, 0.07, 0.40)
    );
    return cacheColorSet(key, out);
  }

  /**
   * Menghasilkan warna bayangan cel-shading (lebih gelap & sedikit dingin).
   */
  function makeShade(baseHex, amount, hueShift) {
    const a = amount != null ? amount : 0.18;
    const hs = hueShift != null ? hueShift : -0.035;
    const key = 'S|' + baseHex + '|' + a + '|' + hs;
    const cached = _colorCache.get(key);
    if (cached) return cached;
    const rgb = parseHex(baseHex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const out = hslToHex(
      hsl.h + hs,
      clamp(hsl.s + a * 0.18, 0.05, 0.85),
      clamp(hsl.l - a, 0.03, 0.96)
    );
    return cacheColorSet(key, out);
  }

  /**
   * Menghasilkan warna rim highlight tipis searah cahaya.
   */
  function makeHighlight(baseHex, amount, hueShift) {
    const a = amount != null ? amount : 0.14;
    const hs = hueShift != null ? hueShift : 0.015;
    const key = 'H|' + baseHex + '|' + a + '|' + hs;
    const cached = _colorCache.get(key);
    if (cached) return cached;
    const rgb = parseHex(baseHex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const out = hslToHex(
      hsl.h + hs,
      clamp(hsl.s - a * 0.15, 0.02, 0.90),
      clamp(hsl.l + a, 0.06, 0.99)
    );
    return cacheColorSet(key, out);
  }

  function mixColor(hexA, hexB, t) {
    const tt = clamp(t, 0, 1);
    const key = 'M|' + hexA + '|' + hexB + '|' + Math.round(tt * 100);
    const cached = _colorCache.get(key);
    if (cached) return cached;
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    const out = rgbToHex(lerp(a.r, b.r, tt), lerp(a.g, b.g, tt), lerp(a.b, b.b, tt));
    return cacheColorSet(key, out);
  }

  function withAlpha(hex, alpha) {
    const a = clamp(alpha, 0, 1);
    const key = 'A|' + hex + '|' + Math.round(a * 100);
    const cached = _colorCache.get(key);
    if (cached) return cached;
    const c = parseHex(hex);
    const out = 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a.toFixed(2) + ')';
    return cacheColorSet(key, out);
  }

  function getCtxGradMap(ctx) {
    let map = _gradWeakMap.get(ctx);
    if (!map) {
      map = new Map();
      _gradWeakMap.set(ctx, map);
    }
    return map;
  }

  function q(v) {
    return Math.round(v * 0.5) * 2;
  }

  /**
   * Cache linear gradient 3 stop (tanpa alokasi array sementara).
   */
  function getCachedLinearGrad3(ctx, tag, x0, y0, x1, y1, c0, c1, c2) {
    const qx0 = q(x0), qy0 = q(y0), qx1 = q(x1), qy1 = q(y1);
    const key = tag + '|' + qx0 + '|' + qy0 + '|' + qx1 + '|' + qy1 + '|' + c0 + '|' + c1 + '|' + c2;
    const map = getCtxGradMap(ctx);
    let g = map.get(key);
    if (g) return g;
    if (map.size >= MAX_GRAD_CACHE) {
      map.clear();
    }
    g = ctx.createLinearGradient(qx0, qy0, qx1, qy1);
    g.addColorStop(0, c0);
    g.addColorStop(0.54, c1);
    g.addColorStop(1, c2);
    map.set(key, g);
    return g;
  }

  /**
   * Cache linear gradient 4 stop (tanpa alokasi array sementara).
   */
  function getCachedLinearGrad4(ctx, tag, x0, y0, x1, y1, c0, c1, c2, c3, s1, s2) {
    const qx0 = q(x0), qy0 = q(y0), qx1 = q(x1), qy1 = q(y1);
    const st1 = s1 != null ? s1 : 0.34;
    const st2 = s2 != null ? s2 : 0.72;
    const key = tag + '|' + qx0 + '|' + qy0 + '|' + qx1 + '|' + qy1 + '|' + c0 + '|' + c1 + '|' + c2 + '|' + c3;
    const map = getCtxGradMap(ctx);
    let g = map.get(key);
    if (g) return g;
    if (map.size >= MAX_GRAD_CACHE) {
      map.clear();
    }
    g = ctx.createLinearGradient(qx0, qy0, qx1, qy1);
    g.addColorStop(0, c0);
    g.addColorStop(st1, c1);
    g.addColorStop(st2, c2);
    g.addColorStop(1, c3);
    map.set(key, g);
    return g;
  }

  /**
   * Ground contact shadow datar berlapis tanpa shadowBlur.
   */
  function drawGroundShadow(ctx, x, floorY, rx, ry, innerColor, outerColor) {
    ctx.save();
    ctx.fillStyle = outerColor || 'rgba(4, 9, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, floorY + 2, rx * 1.24, ry * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = innerColor || 'rgba(3, 7, 16, 0.50)';
    ctx.beginPath();
    ctx.ellipse(x, floorY + 1.5, rx * 0.86, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* Scratch internal untuk traceSculptedSegment (sekali pakai, tanpa simpan referensi). */
  const _SEG_SCRATCH = { tx: 0, ty: 0, nx: 0, ny: 0, len: 0 };

  /**
   * Menghitung vektor normal menghadap depan (+1) relatif terhadap segmen (ax,ay)->(bx,by).
   * `out` opsional: isi objek milik pemanggil agar 0 alokasi. Pemanggil yang menyimpan
   * dua hasil sekaligus (mis. render-body-v2 f1 & f2) WAJIB memakai `out` berbeda atau
   * membiarkan default (objek baru) — jangan berbagi satu scratch berurutan.
   */
  function segmentFrame(ax, ay, bx, by, facing, out) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    // Rotate tangent CCW in screen coords -> (-ty, tx) points left when going down.
    // Multiply by -facing so normal points toward character's front when limb hangs down.
    const f = facing === -1 ? -1 : 1;
    const nx = ty * f;
    const ny = -tx * f;
    if (out) {
      out.tx = tx;
      out.ty = ty;
      out.nx = nx;
      out.ny = ny;
      out.len = len;
      return out;
    }
    return { tx, ty, nx, ny, len };
  }

  /**
   * Menggambar segmen anggota gerak sculpted bezier tunggal (untuk preview / fallback).
   */
  function traceSculptedSegment(ctx, ax, ay, bx, by, r0F, r0B, rmF, rmB, r1F, r1B, facing, midT) {
    const fr = segmentFrame(ax, ay, bx, by, facing, _SEG_SCRATCH);
    const t = midT != null ? midT : 0.42;
    const mx = ax + (bx - ax) * t;
    const my = ay + (by - ay) * t;
    const f0x = ax + fr.nx * r0F, f0y = ay + fr.ny * r0F;
    const fmx = mx + fr.nx * rmF, fmy = my + fr.ny * rmF;
    const f1x = bx + fr.nx * r1F, f1y = by + fr.ny * r1F;
    const b1x = bx - fr.nx * r1B, b1y = by - fr.ny * r1B;
    const bmx = mx - fr.nx * rmB, bmy = my - fr.ny * rmB;
    const b0x = ax - fr.nx * r0B, b0y = ay - fr.ny * r0B;

    ctx.beginPath();
    ctx.moveTo(f0x, f0y);
    ctx.quadraticCurveTo(fmx, fmy, f1x, f1y);
    ctx.lineTo(b1x, b1y);
    ctx.quadraticCurveTo(bmx, bmy, b0x, b0y);
    ctx.closePath();
  }

  /**
   * Menggambar untai physics sekunder (Verlet spring chain) sebagai pita meruncing mulus.
   */
  function drawSpringRibbon(ctx, chain, baseW, tipW, fillColor, shadeColor, lineColor, lineW) {
    if (!chain || !chain.initialized || chain.nodes.length < 2) return;
    const nodes = chain.nodes;
    const n = nodes.length;

    // Build path manually without creating temporary arrays in tight loop (max 5 nodes)
    ctx.save();
    ctx.beginPath();

    // Forward edge (smooth curve)
    for (let i = 0; i < n; i++) {
      const p = nodes[i];
      const prev = nodes[i > 0 ? i - 1 : 0];
      const next = nodes[i < n - 1 ? i + 1 : n - 1];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const t = i / (n - 1);
      const w = lerp(baseW, tipW, t * t * 0.55 + t * 0.45);
      const x = p.x + nx * w;
      const y = p.y + ny * w;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        const pxPrev = prev.x + nx * lerp(baseW, tipW, ((i - 1) / (n - 1)));
        const pyPrev = prev.y + ny * lerp(baseW, tipW, ((i - 1) / (n - 1)));
        ctx.quadraticCurveTo((pxPrev + x) * 0.5, (pyPrev + y) * 0.5, x, y);
      }
    }

    // Back edge reversed (closed tapered smooth ribbon)
    for (let i = n - 1; i >= 0; i--) {
      const p = nodes[i];
      const prev = nodes[i > 0 ? i - 1 : 0];
      const next = nodes[i < n - 1 ? i + 1 : n - 1];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const t = i / (n - 1);
      const w = lerp(baseW, tipW, t * t * 0.55 + t * 0.45);
      ctx.lineTo(p.x - nx * w, p.y - ny * w);
    }
    ctx.closePath();

    const first = nodes[0];
    const last = nodes[n - 1];
    ctx.fillStyle = getCachedLinearGrad3(
      ctx,
      'ribbon',
      first.x,
      first.y,
      last.x,
      last.y,
      fillColor,
      fillColor,
      shadeColor
    );
    ctx.fill();

    if (lineColor && lineW > 0) {
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = lineW;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  AHO.RenderCoreV2 = {
    clamp,
    lerp,
    parseHex,
    rgbToHsl,
    hslToHex,
    makeLineart,
    makeShade,
    makeHighlight,
    mixColor,
    withAlpha,
    getCachedLinearGrad3,
    getCachedLinearGrad4,
    drawGroundShadow,
    segmentFrame,
    traceSculptedSegment,
    drawSpringRibbon
  };
})(window);
