/* ==========================================================================
   AETHER HERO V6.0 — JS/AUDIO.JS
   Web Audio API SFX Synthesizer (Heavy/Kinetic V6) + Pemutar BGM Custom (IDB)
   ========================================================================== */

(function () {
  'use strict';
  const AH = (window.AH = window.AH || {});

  let ctx = null;
  let masterGain = null;
  let sfxBus = null;
  let compressor = null;
  let noiseBuffer = null;
  let brownNoiseBuffer = null;
  let crackleBuffer = null;
  let currentPan = 0;
  let microDuckTimer = 0;
  let microDuckActive = false;

  // V15.6: Ambient arena loop per tema
  let ambWanted = false;
  let ambTheme = 'galaxy';
  let ambOverdrive = 0;
  let ambPaused = false;
  let ambBus = null;
  let ambNodes = [];
  let ambNoiseFlt = null;
  let ambDroneGain = null;
  let ambDroneOsc = null;

  let sfxEnabled = true;
  let bgmEnabled = true;
  let bgmVolume = 0.5;
  let bgmDuck = 1.0;
  let bgmWanted = false;

  let bgmEl = null;
  let bgmUrl = null;
  let bgmName = '';

  // V7.2.1: Synthesized epic 7s VS Intro backsound nodes
  let introBus = null;
  let introNodes = [];
  let introStopTimer = 0;

  // V7.3: Lush ambient galaxy music loop for outer pages (Menu, Roster, Select, etc.)
  let menuBgmWanted = false;
  let menuBgmPlaying = false;
  let menuBus = null;
  let menuPadFilter = null;
  let menuLfo = null;
  let menuLfoGain = null;
  let menuDelay = null;
  let menuDelayFb = null;
  let menuDelayFlt = null;
  let menuScheduler = 0;
  let menuChordIdx = 0;
  let menuNextBarTime = 0;
  let menuActiveNodes = [];

  const lastPlayed = Object.create(null);

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          if (ctx && ctx.state === 'running' && menuBgmWanted && bgmEnabled && !menuBgmPlaying && !bgmWanted && !introBus) {
            tryPlayMenuBgm();
          }
          tryStartAmbient();
        }).catch(() => {});
      }
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.88;

      // V15.6: Soft-clipping WaveShaper hangat agar dentuman punchy di speaker HP tanpa pecah
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 1.05;
      if (typeof ctx.createWaveShaper === 'function') {
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        const k = 1.9;
        for (let i = 0; i < 256; i++) {
          const x = (i * 2) / 255 - 1;
          curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
        }
        shaper.curve = curve;
        shaper.oversample = 'none';
        sfxBus.connect(shaper);
        shaper.connect(masterGain);
      } else {
        sfxBus.connect(masterGain);
      }

      if (typeof ctx.createDynamicsCompressor === 'function') {
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -12;
        compressor.knee.value = 14;
        compressor.ratio.value = 6.5;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.15;
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }

      buildNoiseBuffer();
      buildReverb();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function buildNoiseBuffer() {
    if (!ctx) return;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.1);
    const wBuf = ctx.createBuffer(1, len, sr);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < len; i++) wData[i] = Math.random() * 2 - 1;
    noiseBuffer = wBuf;

    // Brown/rumble noise untuk kobaran api, meteor, guntur, & mesin jet
    const bLen = Math.floor(sr * 2.0);
    const bBuf = ctx.createBuffer(1, bLen, sr);
    const bData = bBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bLen; i++) {
      last = (last + 0.032 * (Math.random() * 2 - 1)) / 1.032;
      bData[i] = Math.max(-1, Math.min(1, last * 3.4));
    }
    brownNoiseBuffer = bBuf;

    // Crackle noise (letupan percikan acak untuk api berderak & listrik)
    const cBuf = ctx.createBuffer(1, len, sr);
    const cData = cBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const r = Math.random();
      cData[i] = r > 0.986 ? (Math.random() * 2 - 1) * 0.95 : (r < 0.008 ? (Math.random() * 2 - 1) * 0.65 : 0);
    }
    crackleBuffer = cBuf;
  }

  // ===== V7.2: gema arena, variasi, dan lapisan suara =====
  let durMul = 1;
  const lastVariant = Object.create(null);
  const COMBAT = ['basic', 'whoosh', 'slash', 'hit', 'thud', 'heavy', 'crit', 'slam', 'clash', 'block', 'guard',
    'jump', 'super_jump', 'land', 'dash', 'dodge', 'throw', 'catch', 'web', 'beam', 'sig', 'burst'];
  const VARIANTS = [[1, 1], [0.82, 1.18], [1.2, 0.85], [0.92, 1.06], [1.09, 0.93]]; // [nada, durasi]

  function buildReverb() {
    if (!ctx || typeof ctx.createConvolver !== 'function') return;
    const len = Math.floor(ctx.sampleRate * 0.9);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.14;
    masterGain.connect(conv);
    conv.connect(wet);
    wet.connect(compressor || ctx.destination);
  }

  // Pilih variasi yang berbeda dari sebelumnya
  function pickVariant(name) {
    const prev = lastVariant[name] || 0;
    const next = (prev + 1 + Math.floor(Math.random() * (VARIANTS.length - 1))) % VARIANTS.length;
    lastVariant[name] = next;
    return next;
  }

  const MATERIAL = {
    blade: (p, v) => { // logam berdesing
      const f = 1800 + Math.random() * 900;
      tone(f * p, f * 0.72 * p, 0.16, 'triangle', 0.07 * v);
      tone(f * 1.51 * p, f * 1.3 * p, 0.11, 'sine', 0.04 * v, 0.008);
      noise(0.09, 'highpass', 3800 * p, 6500, 0.12 * v);
    },
    blunt: (p, v) => { // palu: dentang berat
      tone(92 * p, 34 * p, 0.3, 'sine', 0.3 * v, 0, 0.002);
      tone(410 * p, 390 * p, 0.28, 'square', 0.035 * v, 0.004);
      tone(637 * p, 610 * p, 0.2, 'sine', 0.05 * v, 0.004);
    },
    claw: (p, v) => { // cakar: tiga sayatan cepat
      for (let i = 0; i < 3; i++) noise(0.045, 'bandpass', (3200 + i * 500) * p, 1400, 0.13 * v, i * 0.028, 3);
    },
    fist: (p, v) => { // tinju: daging
      noise(0.05, 'bandpass', 620 * p, 260, 0.2 * v, 0, 1.4);
      tone(130 * p, 60 * p, 0.09, 'sine', 0.16 * v, 0, 0.002);
    }
  };

  const ELEMENT = {
    burn: (p, v) => { for (let i = 0; i < 4; i++) noise(0.04, 'highpass', (1500 + Math.random() * 2500) * p, 900, 0.09 * v, 0.02 + i * 0.035 * Math.random()); },
    slow: (p, v) => { for (let i = 0; i < 3; i++) tone((2400 + i * 620) * p, (2100 + i * 500) * p, 0.1, 'sine', 0.045 * v, i * 0.03); },
    shock: (p, v) => { for (let i = 0; i < 4; i++) tone((180 + Math.random() * 1400) * p, 90 * p, 0.035, 'sawtooth', 0.08 * v, i * 0.022); },
    bleed: (p, v) => { noise(0.14, 'lowpass', 1100 * p, 180, 0.14 * v, 0.02, 4); },
    blind: (p, v) => { tone(880 * p, 1760 * p, 0.2, 'sine', 0.06 * v); tone(1320 * p, 2640 * p, 0.16, 'sine', 0.035 * v, 0.03); }
  };

  // V15.6: Lapisan audio organik per elemen (dipicu saat opts.elem dikirim)
  const ELEM_SFX = {
    fire: (p, v) => {
      noiseEx(brownNoiseBuffer, 0.38, 'bandpass', 240 * p, 680 * p, 0.34 * v, 0, 0.8);
      noiseEx(crackleBuffer, 0.34, 'highpass', 1800, 1200, 0.42 * v, 0.015, 0.7);
    },
    lightning: (p, v) => {
      noiseEx(noiseBuffer, 0.045, 'highpass', 2600, 6200, 0.42 * v, 0, 0.8);
      noiseEx(crackleBuffer, 0.24, 'bandpass', 2800 * p, 900, 0.50 * v, 0.01, 1.4);
      noiseEx(brownNoiseBuffer, 0.62, 'lowpass', 260, 58, 0.36 * v, 0.05, 0.7);
    },
    water: (p, v) => {
      noiseEx(noiseBuffer, 0.28, 'bandpass', 520 * p, 1650 * p, 0.26 * v, 0, 2.2);
      noiseEx(brownNoiseBuffer, 0.24, 'lowpass', 620, 180, 0.22 * v, 0.02, 0.9);
    },
    ice: (p, v) => {
      ring(p * 1.45, v * 0.55, 1950, 0.26);
      noiseEx(crackleBuffer, 0.16, 'highpass', 3400, 4800, 0.32 * v, 0.01, 1.2);
    },
    void: (p, v) => {
      tone(68 * p, 34, 0.46, 'sine', 0.34 * v, 0, 0.02);
      noiseEx(brownNoiseBuffer, 0.36, 'bandpass', 140, 880 * p, 0.26 * v, 0.01, 2.4);
    },
    shadow: (p, v) => {
      tone(92 * p, 42, 0.34, 'sawtooth', 0.09 * v, 0, 0.01);
      noiseEx(noiseBuffer, 0.26, 'bandpass', 920 * p, 240, 0.22 * v, 0, 1.8);
    },
    light: (p, v) => {
      tone(880 * p, 1760 * p, 0.22, 'sine', 0.10 * v, 0, 0.005);
      tone(1320 * p, 2640 * p, 0.18, 'triangle', 0.06 * v, 0.015, 0.005);
    },
    cosmic: (p, v) => {
      tone(110 * p, 55, 0.42, 'triangle', 0.20 * v, 0, 0.02);
      tone(660 * p, 1320 * p, 0.28, 'sine', 0.09 * v, 0.02);
    },
    wave: (p, v) => {
      tone(140 * p, 52, 0.28, 'sine', 0.24 * v, 0, 0.004);
      noiseEx(brownNoiseBuffer, 0.24, 'bandpass', 320, 980, 0.22 * v, 0, 1.1);
    },
    energy: (p, v) => {
      tone(320 * p, 640 * p, 0.16, 'triangle', 0.09 * v, 0, 0.004);
      noiseEx(noiseBuffer, 0.16, 'bandpass', 1400 * p, 520, 0.14 * v, 0, 2.0);
    },
    telekinesis: (p, v) => {
      tone(220 * p, 440 * p, 0.24, 'sine', 0.12 * v, 0, 0.02);
      tone(554 * p, 830 * p, 0.20, 'triangle', 0.06 * v, 0.02);
    }
  };

  function layers(name, opts, p, v) {
    if (!opts || (!opts.mat && !opts.status && !opts.elem)) return;
    if (!throttle('layer_' + name, 60)) return;
    if (MATERIAL[opts.mat]) MATERIAL[opts.mat](p, v);
    if (opts.elem && ELEM_SFX[opts.elem]) ELEM_SFX[opts.elem](p, v * 0.82);
    else if (ELEMENT[opts.status]) ELEMENT[opts.status](p, v);
  }

  // ===== V7.5: foley pertarungan (dentum rendah, tamparan, desir angin, denting) =====
  const thump = (p, v, f0, dur) => { // badan suara: frekuensi rendah
    tone(f0 * p, 36, dur, 'sine', 0.42 * v, 0, 0.002);
    noise(dur * 0.6, 'lowpass', 420 * p, 70, 0.26 * v, 0, 0.7);
    tone(f0 * 2.6 * p, f0 * p, dur * 0.45, 'triangle', 0.24 * v, 0, 0.002); // terdengar di speaker HP
    noise(0.028, 'bandpass', 2300 * p, 1100, 0.22 * v, 0, 0.8); // "plak" kontak
  };
  const slap = (p, v, f0) => noise(0.045, 'bandpass', f0 * p, f0 * 0.45, 0.2 * v, 0, 0.9);
  const swish = (p, v, f0, f1, dur) => noise(dur, 'bandpass', f0 * p, f1 * p, 0.13 * v, 0, 1.8);
  const ring = (p, v, f0, dur) => { // logam: nada tak selaras
    [1, 1.47, 2.09, 2.76].forEach((m, i) => tone(f0 * m * p, f0 * m * 0.995 * p, dur / (1 + i * 0.35), 'sine', (0.075 - i * 0.014) * v, 0, 0.001));
    noise(0.03, 'highpass', 4200, 3000, 0.16 * v);
  };
  const FOLEY = {
    basic: (p, v) => swish(p, v, 500, 1500, 0.11),
    whoosh: (p, v) => swish(p, v, 260, 950, 0.22),
    slash: (p, v) => { swish(p, v, 1400, 4200, 0.12); tone(2400 * p, 1700 * p, 0.09, 'sine', 0.022 * v); },
    throw: (p, v) => swish(p, v, 380, 1300, 0.2),
    catch: (p, v) => { slap(p, v * 0.7, 900); thump(p, v * 0.35, 120, 0.08); },
    hit: (p, v) => { thump(p, v, 130, 0.17); slap(p, v, 1100); },
    heavy: (p, v) => { thump(p, v * 1.25, 110, 0.36); slap(p, v * 1.1, 750); },
    crit: (p, v) => { thump(p, v * 1.3, 150, 0.4); slap(p, v * 1.3, 1800); noise(0.2, 'lowpass', 1600 * p, 120, 0.2 * v, 0.02); },
    thud: (p, v) => thump(p, v * 0.8, 95, 0.2),
    slam: (p, v) => { thump(p, v * 1.55, 92, 0.54); tone(74 * p, 24, 0.52, 'sine', 0.42 * v, 0, 0.002); noise(0.5, 'lowpass', 1400 * p, 65, 0.38 * v); },
    wall_splat: (p, v) => { thump(p, v * 1.2, 100, 0.35); slap(p, v, 600); },
    crumble: (p, v) => { for (let i = 0; i < 5; i++) noise(0.09, 'lowpass', (900 - i * 120) * p, 90, 0.17 * v, i * 0.055); },
    block: (p, v) => { thump(p, v * 0.7, 180, 0.09); slap(p, v * 0.8, 500); },
    guard: (p, v) => { thump(p, v * 0.5, 160, 0.08); slap(p, v * 0.5, 420); },
    parry: (p, v) => { thump(p, v * 0.6, 240, 0.07); slap(p, v * 1.2, 1600); },
    parry_blade: (p, v) => { ring(p, v, 1150, 0.42); thump(p, v * 0.45, 200, 0.07); },
    clash: (p, v) => { thump(p, v * 1.1, 140, 0.25); slap(p, v * 1.2, 1400); ring(p, v * 0.45, 620, 0.2); },
    jump: (p, v) => swish(p, v * 0.6, 240, 700, 0.13),
    super_jump: (p, v) => { thump(p, v * 0.6, 120, 0.14); swish(p, v, 250, 1400, 0.28); },
    land: (p, v) => { thump(p, v * 0.55, 100, 0.13); noise(0.1, 'lowpass', 600, 120, 0.1 * v); },
    dash: (p, v) => swish(p, v, 1100, 250, 0.2),
    dodge: (p, v) => swish(p, v * 0.8, 800, 2200, 0.12),
    cast: (p, v) => { swish(p, v * 1.2, 220, 1600, 0.32); tone(170 * p, 420 * p, 0.32, 'sine', 0.16 * v, 0, 0.08); tone(510 * p, 980 * p, 0.24, 'triangle', 0.06 * v, 0.04); },
    sig: (p, v) => { thump(p, v * 1.25, 132, 0.34); swish(p, v * 1.35, 2200, 260, 0.36); tone(320 * p, 140 * p, 0.22, 'sawtooth', 0.11 * v, 0, 0.004); },
    burst: (p, v) => { thump(p, v * 1.45, 112, 0.48); swish(p, v * 1.45, 220, 2800, 0.34); noise(0.28, 'lowpass', 2200, 140, 0.28 * v); },
    sorc_boom: (p, v) => {
      tone(98 * p, 22, 0.66, 'sine', 0.56 * v, 0, 0.002);
      tone(196 * p, 44, 0.38, 'triangle', 0.34 * v, 0, 0.002);
      tone(290 * p, 62, 0.28, 'sawtooth', 0.16 * v, 0.005, 0.003);
      noise(0.58, 'lowpass', 2800 * p, 75, 0.48 * v, 0, 0.8);
      noise(0.18, 'bandpass', 1900 * p, 420, 0.26 * v, 0.015, 0.9);
    },
    sorc_meteor: (p, v) => {
      noise(0.32, 'bandpass', 2400 * p, 220, 0.32 * v, 0, 1.4);
      tone(620 * p, 95 * p, 0.30, 'sawtooth', 0.12 * v, 0, 0.01);
    },
    sorc_pillar: (p, v) => {
      tone(110 * p, 36, 0.44, 'sine', 0.44 * v, 0, 0.003);
      noise(0.38, 'bandpass', 280 * p, 1900 * p, 0.36 * v, 0, 0.9);
      tone(260 * p, 520 * p, 0.2, 'triangle', 0.14 * v, 0.02);
    },
    web_trap: (p, v) => {
      noise(0.12, 'highpass', 3000 * p, 5800 * p, 0.28 * v);
      tone(640 * p, 260 * p, 0.16, 'triangle', 0.24 * v, 0, 0.002);
      tone(1280 * p, 920 * p, 0.10, 'sine', 0.12 * v, 0.02);
    },
    web_swing: (p, v) => {
      noise(0.10, 'highpass', 2800 * p, 5400 * p, 0.22 * v);
      swish(p, v * 1.4, 340, 1650, 0.32);
      tone(780 * p, 1340 * p, 0.10, 'triangle', 0.14 * v);
    },
    tk_grip: (p, v) => {
      tone(148 * p, 296 * p, 0.34, 'sine', 0.28 * v, 0, 0.03);
      tone(444 * p, 592 * p, 0.32, 'triangle', 0.14 * v, 0.02);
      tone(888 * p, 1180 * p, 0.26, 'sine', 0.08 * v, 0.04);
      noise(0.28, 'bandpass', 800 * p, 2400 * p, 0.14 * v, 0, 2.6);
    },
    tk_push: (p, v) => {
      tone(180 * p, 38, 0.42, 'sine', 0.50 * v, 0, 0.002);
      tone(540 * p, 160 * p, 0.24, 'triangle', 0.24 * v, 0, 0.003);
      noise(0.32, 'bandpass', 1600 * p, 220, 0.34 * v, 0, 1.1);
    },
    tk_deflect: (p, v) => {
      ring(p * 1.35, v * 0.95, 980, 0.34);
      tone(420 * p, 1260 * p, 0.14, 'triangle', 0.22 * v, 0, 0.002);
    },
    tk_slab: (p, v) => {
      thump(p * 0.85, v * 1.35, 86, 0.42);
      for (let i = 0; i < 4; i++) noise(0.08, 'lowpass', (1100 - i * 160) * p, 110, 0.24 * v, i * 0.045);
      tone(190 * p, 360 * p, 0.26, 'sine', 0.14 * v, 0.03);
    }
  };

  function throttle(key, minMs) {
    const now = performance.now();
    if (lastPlayed[key] && now - lastPlayed[key] < minMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  function tone(freqStart, freqEnd, dur, type, vol, delay = 0, attack = 0.01) {
    if (!ctx || !masterGain) return;
    dur *= durMul;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(18, freqStart), t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), t0 + dur);
    }
    const atk = Math.min(attack, dur * 0.35);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.max(0.002, atk));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(getOutNode(currentPan));
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  function getOutNode(panVal) {
    const dest = sfxBus || masterGain;
    if (!ctx || !dest) return dest;
    const pv = Math.max(-0.88, Math.min(0.88, Number(panVal) || 0));
    if (Math.abs(pv) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const pn = ctx.createStereoPanner();
      pn.pan.value = pv;
      pn.connect(dest);
      return pn;
    }
    return dest;
  }

  function noiseEx(buf, dur, filterType, freqStart, freqEnd, vol, delay = 0, q = 1, panVal) {
    if (!ctx || !masterGain || !buf) return;
    dur *= durMul;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = dur > 0.75;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(36, freqStart), t0);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(36, freqEnd), t0 + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(getOutNode(panVal !== undefined ? panVal : currentPan));
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  function noise(dur, filterType, freqStart, freqEnd, vol, delay = 0, q = 1) {
    noiseEx(noiseBuffer, dur, filterType, freqStart, freqEnd, vol, delay, q);
  }

  function microDuckBgm(factor = 0.36, holdSec = 0.55) {
    clearTimeout(microDuckTimer);
    microDuckActive = true;
    bgmDuck = Math.max(0.15, Math.min(bgmDuck, factor));
    applyBgmVolume();
    microDuckTimer = setTimeout(() => {
      microDuckActive = false;
      bgmDuck = 1.0;
      applyBgmVolume();
    }, Math.round(holdSec * 1000));
  }

  // V15.6: Ambient halus per tema arena (angin, dengung kosmik, kota senja, eskalasi overdrive)
  const AMBIENT_CFG = {
    galaxy:  { cut: 210, q: 1.4, nVol: 0.028, drone: 55, dType: 'sine',     dVol: 0.026 },
    crimson: { cut: 290, q: 1.0, nVol: 0.038, drone: 46, dType: 'triangle', dVol: 0.022 },
    void:    { cut: 540, q: 2.6, nVol: 0.022, drone: 110, dType: 'sine',    dVol: 0.016 },
    golden:  { cut: 360, q: 1.6, nVol: 0.028, drone: 73.4, dType: 'sine',   dVol: 0.024 },
    city:    { cut: 340, q: 0.85, nVol: 0.044, drone: 62, dType: 'sine',    dVol: 0.018 }
  };

  function tearDownAmbient(immediate) {
    const bus = ambBus;
    const nodes = ambNodes;
    ambBus = null;
    ambNodes = [];
    ambNoiseFlt = null;
    ambDroneGain = null;
    ambDroneOsc = null;
    if (!bus) return;
    try {
      if (ctx && !immediate && ctx.state === 'running') {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        setTimeout(() => {
          for (const n of nodes) { try { n.stop(); n.disconnect(); } catch (_) {} }
          try { bus.disconnect(); } catch (_) {}
        }, 360);
        return;
      }
    } catch (_) {}
    for (const n of nodes) { try { n.stop(); n.disconnect(); } catch (_) {} }
    try { bus.disconnect(); } catch (_) {}
  }

  function applyAmbientState() {
    if (!ctx || !ambBus) return;
    const cfg = AMBIENT_CFG[ambTheme] || AMBIENT_CFG.galaxy;
    const od = ambOverdrive || 0;
    const target = (sfxEnabled && !ambPaused && ambWanted) ? (1.0 + od * 0.35) : 0.0001;
    const now = ctx.currentTime;
    try {
      ambBus.gain.setTargetAtTime(target, now, 0.22);
      if (ambNoiseFlt) ambNoiseFlt.frequency.setTargetAtTime(cfg.cut * (1 + od * 0.45), now, 0.25);
      if (ambDroneGain) ambDroneGain.gain.setTargetAtTime(cfg.dVol * (1 + od * 0.4), now, 0.25);
      if (ambDroneOsc) ambDroneOsc.frequency.setTargetAtTime(cfg.drone * (od >= 2 ? 1.12 : 1.0), now, 0.3);
    } catch (_) {}
  }

  function tryStartAmbient() {
    if (!ambWanted || !sfxEnabled || ambPaused) return;
    if (!ctx || ctx.state !== 'running' || !brownNoiseBuffer || !masterGain) return;
    if (ambBus) { applyAmbientState(); return; }
    const cfg = AMBIENT_CFG[ambTheme] || AMBIENT_CFG.galaxy;
    try {
      ambBus = ctx.createGain();
      ambBus.gain.setValueAtTime(0.0001, ctx.currentTime);
      ambBus.connect(masterGain);

      const src = ctx.createBufferSource();
      src.buffer = brownNoiseBuffer;
      src.loop = true;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.Q.value = cfg.q;
      flt.frequency.value = cfg.cut;
      const ng = ctx.createGain();
      ng.gain.value = cfg.nVol;
      src.connect(flt); flt.connect(ng); ng.connect(ambBus);
      src.start();
      ambNoiseFlt = flt;
      ambNodes.push(src);

      const osc = ctx.createOscillator();
      osc.type = cfg.dType;
      osc.frequency.value = cfg.drone;
      const dg = ctx.createGain();
      dg.gain.value = cfg.dVol;
      osc.connect(dg); dg.connect(ambBus);
      osc.start();
      ambDroneOsc = osc;
      ambDroneGain = dg;
      ambNodes.push(osc);

      applyAmbientState();
    } catch (_) {
      tearDownAmbient(true);
    }
  }

  function ensureBgmEl() {
    if (bgmEl) return bgmEl;
    bgmEl = document.createElement('audio');
    bgmEl.loop = true;
    bgmEl.preload = 'auto';
    bgmEl.playsInline = true;
    bgmEl.volume = bgmVolume * bgmDuck;
    return bgmEl;
  }

  function applyBgmVolume() {
    if (!bgmEl) return;
    bgmEl.volume = Math.max(0, Math.min(1, bgmVolume * bgmDuck));
  }

  function tryPlayBgm() {
    if (!bgmEl || !bgmUrl || !bgmEnabled || !bgmWanted) return;
    applyBgmVolume();
    if (bgmEl.paused) {
      bgmEl.play().catch(() => {});
    }
  }
  // V7.3: Progresi 4 akor galaksi (Am9 -> Fmaj9 -> Cmaj9 -> G6), 4 detik per akor = loop 16 detik
  const GALAXY_CHORDS = [
    { bass: 55.00, pad: [110.00, 164.81, 246.94, 261.63, 392.00], chimes: [523.25, 659.25, 783.99, 987.77, 1046.50] },
    { bass: 43.65, pad: [87.31,  130.81, 196.00, 220.00, 329.63], chimes: [523.25, 659.25, 783.99, 880.00, 1318.51] },
    { bass: 65.41, pad: [130.81, 196.00, 293.66, 329.63, 493.88], chimes: [587.33, 659.25, 783.99, 987.77, 1174.66] },
    { bass: 49.00, pad: [98.00,  146.83, 246.94, 329.63, 440.00], chimes: [587.33, 659.25, 880.00, 987.77, 1318.51] }
  ];

  function menuTargetVol() {
    return Math.max(0.0001, Math.min(0.72, bgmVolume * bgmDuck * 0.58));
  }

  function pruneMenuNodes() {
    if (!ctx) return;
    const now = ctx.currentTime;
    menuActiveNodes = menuActiveNodes.filter((item) => item.end > now);
  }

  function scheduleGalaxyBar(startT) {
    if (!ctx || !menuBgmPlaying || !menuBus || !menuPadFilter) return;
    const barDur = 4.0;
    const ch = GALAXY_CHORDS[menuChordIdx % GALAXY_CHORDS.length];
    menuChordIdx = (menuChordIdx + 1) % GALAXY_CHORDS.length;
    pruneMenuNodes();

    const reg = (node, endT) => {
      menuActiveNodes.push({ node, end: endT });
      return node;
    };

    // 1. Velvety sub-bass
    const sub = reg(ctx.createOscillator(), startT + barDur + 1.2);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(ch.bass, startT);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.0001, startT);
    subG.gain.linearRampToValueAtTime(0.26, startT + 1.1);
    subG.gain.setValueAtTime(0.24, startT + barDur - 0.6);
    subG.gain.exponentialRampToValueAtTime(0.0001, startT + barDur + 1.0);
    sub.connect(subG);
    subG.connect(menuBus);
    sub.start(startT);
    sub.stop(startT + barDur + 1.08);

    // 2. Warm detuned cosmic pad (overlapping crossfade for seamless float)
    ch.pad.forEach((freq, idx) => {
      const detunes = idx < 3 ? [-0.35, 0.35] : [0];
      detunes.forEach((det) => {
        const osc = reg(ctx.createOscillator(), startT + barDur + 1.6);
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq + det, startT);
        const g = ctx.createGain();
        const peak = idx === 0 ? 0.11 : (idx >= 3 ? 0.045 : 0.068);
        g.gain.setValueAtTime(0.0001, startT);
        g.gain.linearRampToValueAtTime(peak, startT + 1.55);
        g.gain.setValueAtTime(peak * 0.92, startT + barDur - 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, startT + barDur + 1.45);
        osc.connect(g);
        g.connect(menuPadFilter);
        osc.start(startT);
        osc.stop(startT + barDur + 1.52);
      });
    });

    // 3. Crystalline starlight chimes / sparse floating arpeggio
    const slots = [0.25, 1.35, 2.30, 3.25];
    slots.forEach((off, i) => {
      if (i === 2 && Math.random() < 0.35) return; // beri ruang bernapas
      const nt = startT + off;
      const freq = ch.chimes[(i + Math.floor(Math.random() * 2)) % ch.chimes.length];
      const o1 = reg(ctx.createOscillator(), nt + 2.0);
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, nt);
      const o2 = reg(ctx.createOscillator(), nt + 1.2);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2, nt);
      const g1 = ctx.createGain();
      const amp = 0.048 + Math.random() * 0.022;
      g1.gain.setValueAtTime(0.0001, nt);
      g1.gain.linearRampToValueAtTime(amp, nt + 0.025);
      g1.gain.exponentialRampToValueAtTime(0.0001, nt + 1.85);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, nt);
      g2.gain.linearRampToValueAtTime(amp * 0.22, nt + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, nt + 1.0);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(menuBus);
      g2.connect(menuBus);
      if (menuDelay) {
        g1.connect(menuDelay);
      }
      o1.start(nt);
      o1.stop(nt + 1.92);
      o2.start(nt);
      o2.stop(nt + 1.08);
    });

    // 4. Ultra-soft nebula breeze shimmer
    if (noiseBuffer) {
      const src = reg(ctx.createBufferSource(), startT + barDur + 1.2);
      src.buffer = noiseBuffer;
      src.loop = true;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.Q.value = 1.6;
      flt.frequency.setValueAtTime(520, startT);
      flt.frequency.exponentialRampToValueAtTime(1180, startT + barDur * 0.55);
      flt.frequency.exponentialRampToValueAtTime(580, startT + barDur + 1.0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, startT);
      ng.gain.linearRampToValueAtTime(0.016, startT + 1.6);
      ng.gain.exponentialRampToValueAtTime(0.0001, startT + barDur + 1.0);
      src.connect(flt);
      flt.connect(ng);
      ng.connect(menuBus);
      src.start(startT);
      src.stop(startT + barDur + 1.08);
    }
  }

  function tryPlayMenuBgm() {
    if (!menuBgmWanted || !bgmEnabled || menuBgmPlaying || bgmWanted || introBus) return;
    if (!ensureContext()) return;
    if (ctx.state !== 'running') return;

    menuBgmPlaying = true;
    const now = ctx.currentTime + 0.04;

    menuBus = ctx.createGain();
    menuBus.gain.setValueAtTime(0.0001, now);
    menuBus.gain.exponentialRampToValueAtTime(menuTargetVol(), now + 1.4);
    menuBus.connect(compressor || ctx.destination);

    menuPadFilter = ctx.createBiquadFilter();
    menuPadFilter.type = 'lowpass';
    menuPadFilter.frequency.setValueAtTime(520, now);
    menuPadFilter.Q.value = 0.9;
    menuPadFilter.connect(menuBus);

    // Slow LFO filter sweep for breathing galaxy texture
    menuLfo = ctx.createOscillator();
    menuLfo.type = 'sine';
    menuLfo.frequency.setValueAtTime(0.065, now);
    menuLfoGain = ctx.createGain();
    menuLfoGain.gain.setValueAtTime(220, now);
    menuLfo.connect(menuLfoGain);
    menuLfoGain.connect(menuPadFilter.frequency);
    menuLfo.start(now);

    // Gentle feedback delay for floating starlight chimes
    try {
      menuDelay = ctx.createDelay(1.0);
      menuDelay.delayTime.setValueAtTime(0.42, now);
      menuDelayFb = ctx.createGain();
      menuDelayFb.gain.setValueAtTime(0.38, now);
      menuDelayFlt = ctx.createBiquadFilter();
      menuDelayFlt.type = 'lowpass';
      menuDelayFlt.frequency.setValueAtTime(1650, now);
      menuDelay.connect(menuDelayFlt);
      menuDelayFlt.connect(menuDelayFb);
      menuDelayFb.connect(menuDelay);
      menuDelayFlt.connect(menuBus);
    } catch (_) {
      menuDelay = null;
    }

    menuNextBarTime = now;
    scheduleGalaxyBar(menuNextBarTime);
    menuNextBarTime += 4.0;
    scheduleGalaxyBar(menuNextBarTime);
    menuNextBarTime += 4.0;

    menuScheduler = window.setInterval(() => {
      if (!menuBgmPlaying || !ctx || ctx.state !== 'running') return;
      while (menuNextBarTime < ctx.currentTime + 4.5) {
        scheduleGalaxyBar(menuNextBarTime);
        menuNextBarTime += 4.0;
      }
    }, 900);
  }

  function tearDownMenuBgm(immediate) {
    if (menuScheduler) {
      clearInterval(menuScheduler);
      menuScheduler = 0;
    }
    const wasPlaying = menuBgmPlaying;
    menuBgmPlaying = false;
    const bus = menuBus;
    const nodes = menuActiveNodes;
    const lfo = menuLfo;
    const extras = [menuPadFilter, menuLfoGain, menuDelay, menuDelayFb, menuDelayFlt];
    menuBus = null;
    menuPadFilter = null;
    menuLfo = null;
    menuLfoGain = null;
    menuDelay = null;
    menuDelayFb = null;
    menuDelayFlt = null;
    menuActiveNodes = [];
    if (!wasPlaying || !bus) return;

    const cleanup = () => {
      if (lfo) { try { lfo.stop(); lfo.disconnect(); } catch (_) {} }
      for (const item of nodes) { try { item.node.stop(); item.node.disconnect(); } catch (_) {} }
      for (const ex of extras) { if (ex) { try { ex.disconnect(); } catch (_) {} } }
      try { bus.disconnect(); } catch (_) {}
    };

    try {
      if (ctx && !immediate && ctx.state === 'running') {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        setTimeout(cleanup, 480);
        return;
      }
    } catch (_) {}
    cleanup();
  }

  const Audio = {
    async init() {
      const s = AH.Storage ? AH.Storage.getSettings() : null;
      if (s) {
        sfxEnabled = s.sfx !== false;
        bgmEnabled = s.bgm !== false;
        bgmVolume = Number.isFinite(Number(s.bgmVolume)) ? Number(s.bgmVolume) : 0.5;
      }

      const unlockOnce = () => { this.unlock(); };
      window.addEventListener('pointerdown', unlockOnce, { passive: true });
      window.addEventListener('keydown', unlockOnce, { passive: true });
      window.addEventListener('touchstart', unlockOnce, { passive: true });

      if (AH.Storage) {
        const saved = await AH.Storage.loadBgm();
        if (saved && saved.blob) {
          this.setBgmRecord(saved);
        }
      }
    },

    unlock() {
      ensureContext();
      tryPlayBgm();
      tryPlayMenuBgm();
    },

    setSfxEnabled(val) {
      sfxEnabled = Boolean(val);
      if (!sfxEnabled && !bgmEnabled) this.stopIntroBgm();
      if (!sfxEnabled) tearDownAmbient(true);
      else tryStartAmbient();
    },

    startArenaAmbient(themeId) {
      const next = themeId || 'galaxy';
      const changed = next !== ambTheme;
      ambTheme = next;
      ambWanted = true;
      ambPaused = false;
      if (changed && ambBus) tearDownAmbient(true);
      ensureContext();
      tryStartAmbient();
    },

    stopArenaAmbient(immediate = false) {
      ambWanted = false;
      ambPaused = false;
      tearDownAmbient(Boolean(immediate));
    },

    setArenaAmbientPaused(val) {
      ambPaused = Boolean(val);
      if (ambPaused) applyAmbientState();
      else tryStartAmbient();
    },

    setArenaAmbientOverdrive(lv) {
      ambOverdrive = Math.max(0, Math.min(2, Number(lv) || 0));
      applyAmbientState();
    },

    isSfxEnabled() {
      return sfxEnabled;
    },

    setBgmEnabled(val) {
      bgmEnabled = Boolean(val);
      if (!bgmEnabled) {
        if (bgmEl) bgmEl.pause();
        tearDownMenuBgm(false);
      } else {
        tryPlayBgm();
        tryPlayMenuBgm();
      }
      if (!sfxEnabled && !bgmEnabled) this.stopIntroBgm();
    },

    isBgmEnabled() {
      return bgmEnabled;
    },

    setBgmVolume(val) {
      bgmVolume = Math.max(0, Math.min(1, Number(val) || 0));
      applyBgmVolume();
      if (ctx && menuBus && menuBgmPlaying) {
        try {
          menuBus.gain.setTargetAtTime(menuTargetVol(), ctx.currentTime, 0.08);
        } catch (_) {}
      }
    },

    setBgmDuck(factor) {
      bgmDuck = Math.max(0.1, Math.min(1, Number(factor) || 1));
      applyBgmVolume();
      if (ctx && menuBus && menuBgmPlaying) {
        try {
          menuBus.gain.setTargetAtTime(menuTargetVol(), ctx.currentTime, 0.08);
        } catch (_) {}
      }
    },

    setBgmRecord(rec) {
      this.clearBgm();
      if (!rec || !rec.blob) return;
      bgmName = rec.name || 'bgm_custom.mp3';
      try {
        bgmUrl = URL.createObjectURL(rec.blob);
        const el = ensureBgmEl();
        el.src = bgmUrl;
        el.load();
        tryPlayBgm();
      } catch (_) {
        bgmUrl = null;
        bgmName = '';
      }
    },

    clearBgm() {
      if (bgmEl) {
        bgmEl.pause();
        bgmEl.removeAttribute('src');
        bgmEl.load();
      }
      if (bgmUrl) {
        try { URL.revokeObjectURL(bgmUrl); } catch (_) {}
      }
      bgmUrl = null;
      bgmName = '';
    },

    getBgmName() {
      return bgmName;
    },

    startBgm() {
      bgmWanted = true;
      tearDownMenuBgm(false);
      tryPlayBgm();
    },

    startMenuBgm() {
      menuBgmWanted = true;
      tryPlayMenuBgm();
    },

    stopMenuBgm(immediate = false) {
      menuBgmWanted = false;
      tearDownMenuBgm(Boolean(immediate));
    },

    pauseMenuBgm() {
      tearDownMenuBgm(true);
    },

    resumeMenuBgm() {
      if (menuBgmWanted && bgmEnabled && !bgmWanted && !introBus) {
        tryPlayMenuBgm();
      }
    },

    pauseBgm() {
      if (bgmEl && !bgmEl.paused) bgmEl.pause();
    },

    stopBgm() {
      bgmWanted = false;
      if (bgmEl) {
        bgmEl.pause();
        try { bgmEl.currentTime = 0; } catch (_) {}
      }
    },

    resumeBgm() {
      if (bgmWanted && bgmEnabled) tryPlayBgm();
    },

    // V7.2.1: Backsound epik prosedural 7 detik untuk halaman VS Intro (100% offline Web Audio)
    startIntroBgm(durSec = 7.0) {
      this.stopIntroBgm(true);
      tearDownMenuBgm(false);
      if (!sfxEnabled && !bgmEnabled) return;
      if (!ensureContext() || !masterGain) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const dur = Math.max(2.0, Number(durSec) || 7.0);
      const sc = dur / 7.0; // Skala proporsional saat durasi intro dipangkas (mis. 7s -> 5s)
      const t0 = ctx.currentTime + 0.02;
      const at = (sec) => t0 + sec * sc;
      const lenS = (sec) => Math.max(0.06, sec * sc);
      const clashT = at(3.25);
      const nodes = [];
      const vol = bgmEnabled ? Math.max(0.32, Math.min(0.85, bgmVolume * 1.15)) : 0.42;

      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, t0);
      bus.gain.linearRampToValueAtTime(vol, at(0.35));
      bus.gain.setValueAtTime(vol, t0 + Math.max(0.4, dur - lenS(0.75)));
      bus.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      bus.connect(masterGain);
      introBus = bus;

      const track = (n) => { nodes.push(n); return n; };

      // Helper: nada panjang terfilter untuk drone & brass pad
      const padTone = (type, f1, f2, start, len, gainVal, cut1, cut2, qVal = 1.2, atk = 0.08, rel = 0.25) => {
        const osc = track(ctx.createOscillator());
        osc.type = type;
        osc.frequency.setValueAtTime(f1, start);
        if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(f2, start + len);
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = qVal;
        flt.frequency.setValueAtTime(Math.max(40, cut1), start);
        if (cut2 !== cut1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, cut2), start + len);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), start + Math.min(atk, len * 0.45));
        const relStart = Math.max(start + atk, start + len - rel);
        g.gain.setValueAtTime(Math.max(0.0002, gainVal), relStart);
        g.gain.exponentialRampToValueAtTime(0.0001, start + len);
        osc.connect(flt);
        flt.connect(g);
        g.connect(bus);
        osc.start(start);
        osc.stop(start + len + 0.04);
      };

      // Helper: drum taiko sinematik
      const taiko = (at, amp, pitchMul = 1.0) => {
        const osc = track(ctx.createOscillator());
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118 * pitchMul, at);
        osc.frequency.exponentialRampToValueAtTime(38 * pitchMul, at + 0.34);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(amp, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
        osc.connect(g);
        g.connect(bus);
        osc.start(at);
        osc.stop(at + 0.46);

        if (noiseBuffer) {
          const src = track(ctx.createBufferSource());
          src.buffer = noiseBuffer;
          const flt = ctx.createBiquadFilter();
          flt.type = 'bandpass';
          flt.frequency.setValueAtTime(680 * pitchMul, at);
          flt.frequency.exponentialRampToValueAtTime(190, at + 0.14);
          flt.Q.value = 1.4;
          const ng = ctx.createGain();
          ng.gain.setValueAtTime(0.0001, at);
          ng.gain.linearRampToValueAtTime(amp * 0.36, at + 0.004);
          ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
          src.connect(flt);
          flt.connect(ng);
          ng.connect(bus);
          src.start(at);
          src.stop(at + 0.22);
        }
      };

      // 1. Sub-bass drone gelap (D1 & D2)
      padTone('sine', 36.71, 36.71, t0, lenS(3.18), 0.34, 140, 180, 0.7, lenS(0.25), lenS(0.12));
      padTone('triangle', 73.42, 73.42, t0, lenS(3.18), 0.14, 160, 420, 1.0, lenS(0.4), lenS(0.12));

      // 2. Rising brass tension pad menuju VS CLASH (lalu jeda napas singkat!)
      padTone('sawtooth', 146.83, 146.83, at(0.18), lenS(3.01), 0.09, 170, 2600, 2.2, lenS(1.2), 0.04);
      padTone('sawtooth', 147.6, 147.6, at(0.18), lenS(3.01), 0.08, 170, 2400, 2.0, lenS(1.2), 0.04);
      padTone('sawtooth', 220.0, 220.0, at(0.55), lenS(2.64), 0.075, 220, 3000, 2.1, lenS(1.0), 0.04);
      padTone('triangle', 174.61, 174.61, at(1.2), lenS(1.99), 0.065, 280, 2200, 1.6, lenS(0.8), 0.04);

      // 3. White-noise sweep riser
      if (noiseBuffer) {
        const src = track(ctx.createBufferSource());
        src.buffer = noiseBuffer;
        src.loop = true;
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.Q.value = 1.8;
        flt.frequency.setValueAtTime(240, at(1.65));
        flt.frequency.exponentialRampToValueAtTime(5200, at(3.20));
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, at(1.65));
        ng.gain.exponentialRampToValueAtTime(0.28, at(3.16));
        ng.gain.exponentialRampToValueAtTime(0.0001, at(3.22));
        src.connect(flt);
        flt.connect(ng);
        ng.connect(bus);
        src.start(at(1.65));
        src.stop(at(3.26));
      }

      // 4. Taiko pulse & accelerating roll menuju clash
      taiko(at(0.08), 0.42, 0.96);
      taiko(at(0.88), 0.36, 0.92);
      taiko(at(1.12), 0.46, 1.04);
      taiko(at(1.75), 0.40, 0.98);
      taiko(at(2.18), 0.44, 1.02);
      taiko(at(2.52), 0.46, 1.08);
      taiko(at(2.78), 0.50, 1.14);
      taiko(at(2.96), 0.54, 1.20);
      taiko(at(3.10), 0.58, 1.28);

      // 5. VS CLASH: sub-drop + power chord D minor epik + shimmer
      padTone('sine', 108, 36.71, clashT, lenS(0.85), 0.52, 220, 90, 0.7, 0.004, lenS(0.35));
      taiko(clashT, 0.65, 0.82);

      // Power chord standoff (Dm -> Bb -> A)
      const chords = [
        { s: 3.25 * sc, l: 1.55 * sc, notes: [73.42, 110.0, 146.83, 174.61] },
        { s: 4.80 * sc, l: 0.95 * sc, notes: [58.27, 116.54, 146.83, 174.61] },
        { s: 5.75 * sc, l: 1.20 * sc, notes: [55.00, 110.0, 138.59, 164.81] }
      ];
      for (const ch of chords) {
        if (ch.s >= dur - 0.1) continue;
        const cl = Math.min(ch.l, dur - ch.s);
        ch.notes.forEach((freq, idx) => {
          const isBass = idx === 0;
          padTone(
            isBass ? 'triangle' : 'sawtooth',
            freq, freq,
            t0 + ch.s, cl + 0.05,
            isBass ? 0.28 : 0.085,
            isBass ? 240 : 1550,
            isBass ? 140 : 480,
            1.4, 0.025, lenS(0.22)
          );
        });
      }
      // Subtle high heroic shimmer
      padTone('sine', 587.33, 587.33, clashT + 0.04, Math.max(0.4, dur - 3.5 * sc), 0.06, 2200, 900, 0.7, 0.12, lenS(0.7));
      padTone('sine', 880.0, 880.0, clashT + 0.12, Math.max(0.4, dur - 3.7 * sc), 0.04, 2400, 1000, 0.7, 0.18, lenS(0.8));

      // 6. Standoff rhythmic war drums
      const beats = [3.85, 4.45, 4.80, 5.15, 5.50, 5.75, 6.10, 6.45];
      beats.forEach((b, i) => {
        const bs = b * sc;
        if (bs < dur - 0.2) taiko(t0 + bs, i % 2 === 0 ? 0.44 : 0.32, i === 2 || i === 5 ? 0.9 : 1.05);
      });

      introNodes = nodes;
      introStopTimer = window.setTimeout(() => {
        this.stopIntroBgm(true);
      }, Math.ceil((dur + 0.18) * 1000));
    },

    stopIntroBgm(immediate = false) {
      if (introStopTimer) {
        clearTimeout(introStopTimer);
        introStopTimer = 0;
      }
      const bus = introBus;
      const nodes = introNodes;
      introBus = null;
      introNodes = [];
      if (!bus) return;
      try {
        if (ctx && !immediate && ctx.state === 'running') {
          const now = ctx.currentTime;
          bus.gain.cancelScheduledValues(now);
          bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
          bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
          setTimeout(() => {
            for (const n of nodes) { try { n.stop(); n.disconnect(); } catch (_) {} }
            try { bus.disconnect(); } catch (_) {}
          }, 150);
          return;
        }
      } catch (_) {}
      for (const n of nodes) { try { n.stop(); n.disconnect(); } catch (_) {} }
      try { bus.disconnect(); } catch (_) {}
    },

    play(name, opts) {
      // (V7.5: suara pertarungan ada di FOLEY)
      if (!sfxEnabled) return;
      if (!ctx || ctx.state !== 'running') {
        if (!ensureContext() || ctx.state !== 'running') return;
      }

      const pitch = (opts && opts.pitch) || 1;
      const jitter = 0.93 + Math.random() * 0.14;
      const vr = COMBAT.includes(name) ? VARIANTS[pickVariant(name)] : VARIANTS[0];
      const p = pitch * jitter * vr[0];
      const v = (opts && opts.vol) || 1;
      currentPan = (opts && Number.isFinite(opts.pan)) ? opts.pan : 0;
      durMul = vr[1];
      const hasFoley = Boolean(FOLEY[name]);
      layers(name, opts, p, hasFoley ? v * 0.62 : v);
      if (hasFoley) {
        if (throttle('f_' + name, 45)) FOLEY[name](p, v);
        return;
      }

      switch (name) {
        // --- UI ---
        case 'click':
          if (!throttle('click', 35)) return;
          tone(580 * p, 820 * p, 0.055, 'triangle', 0.16 * v);
          tone(1160 * p, 920 * p, 0.04, 'sine', 0.06 * v, 0.01);
          break;

        case 'back':
          if (!throttle('back', 40)) return;
          tone(460 * p, 280 * p, 0.07, 'triangle', 0.14 * v);
          break;

        case 'start':
          if (!throttle('start', 120)) return;
          tone(330, 440, 0.1, 'triangle', 0.22 * v, 0);
          tone(440, 660, 0.12, 'triangle', 0.24 * v, 0.07);
          tone(660, 990, 0.24, 'sawtooth', 0.14 * v, 0.14);
          noise(0.18, 'bandpass', 900, 2600, 0.14 * v, 0.12);
          break;

        // --- SERANGAN & BENTURAN ---

        case 'windup':
          if (!throttle('windup', 95)) return;
          tone(180 * p, 420 * p, 0.14, 'triangle', 0.14 * v, 0, 0.03);
          noise(0.12, 'bandpass', 600, 1800, 0.08 * v, 0, 1.8);
          break;

        case 'skid':
          if (!throttle('skid', 110)) return;
          noise(0.22, 'bandpass', 1400 * p, 480 * p, 0.16 * v, 0, 1.4);
          break;

        case 'splatter':
          if (!throttle('splatter', 65)) return;
          noise(0.14, 'bandpass', 1800 * p, 420 * p, 0.18 * v, 0, 2.2);
          tone(280 * p, 90 * p, 0.09, 'sine', 0.14 * v);
          break;

        // --- CLASH & GUARD ---

        // --- GERAK, TERBANG, VANISH & JARING ---

        case 'sonic_boom':
          if (!throttle('sonic_boom', 110)) return;
          tone(180 * p, 38 * p, 0.32, 'sine', 0.44 * v, 0, 0.003);
          noise(0.28, 'bandpass', 2600, 320, 0.34 * v, 0.01, 0.8);
          tone(680 * p, 1420 * p, 0.09, 'triangle', 0.12 * v);
          break;

        case 'blitz':
          if (!throttle('blitz', 70)) return;
          noise(0.15, 'highpass', 1400, 4400, 0.24 * v);
          tone(760 * p, 1680 * p, 0.1, 'sawtooth', 0.1 * v);
          break;

        case 'vanish':
          if (!throttle('vanish', 70)) return;
          tone(1480 * p, 240 * p, 0.09, 'sine', 0.26 * v, 0, 0.002);
          noise(0.09, 'highpass', 3000, 900, 0.22 * v);
          tone(520 * p, 1920 * p, 0.06, 'triangle', 0.14 * v, 0.03);
          break;

        case 'web':
          if (!throttle('web', 75)) return;
          noise(0.15, 'highpass', 2600 * p, 5600 * p, 0.28 * v);
          tone(880 * p, 1640 * p, 0.11, 'triangle', 0.20 * v);
          tone(220 * p, 120 * p, 0.06, 'sine', 0.14 * v);
          break;

        // --- JURUS & ENERGI ---

        case 'beam':
          if (!throttle('beam', 110)) return;
          tone(110 * p, 48, 0.42, 'sine', 0.36 * v, 0, 0.003);
          tone(280 * p, 560 * p, 0.18, 'sawtooth', 0.24 * v);
          tone(560 * p, 190 * p, 0.38, 'triangle', 0.26 * v, 0.06);
          noise(0.42, 'bandpass', 2200, 620, 0.30 * v, 0.02, 1.0);
          break;

        case 'struggle':
          if (!throttle('struggle', 140)) return;
          tone(140 * p, 220 * p, 0.22, 'sawtooth', 0.16 * v);
          tone(420 * p, 540 * p, 0.2, 'triangle', 0.12 * v);
          noise(0.22, 'bandpass', 1500, 2600, 0.16 * v, 0, 1.5);
          break;

        case 'ult':
          if (!throttle('ult', 200)) return;
          microDuckBgm(0.36, 0.62);
          tone(96, 22, 0.82, 'sine', 0.62 * v, 0, 0.002);
          tone(115, 32, 0.68, 'sawtooth', 0.32 * v);
          tone(240, 980, 0.28, 'triangle', 0.26 * v);
          tone(980, 140, 0.50, 'sine', 0.34 * v, 0.18);
          noiseEx(brownNoiseBuffer, 0.72, 'lowpass', 1800, 75, 0.52 * v, 0.04);
          noise(0.54, 'bandpass', 2800, 240, 0.30 * v, 0.06);
          break;

        case 'charge':
          if (!throttle('charge', 165)) return;
          tone(210 * p, 330 * p, 0.16, 'sine', 0.085 * v);
          tone(420 * p, 600 * p, 0.14, 'triangle', 0.045 * v);
          break;

        case 'overdrive':
          if (!throttle('overdrive', 300)) return;
          tone(180, 720, 0.36, 'sawtooth', 0.26 * v);
          tone(270, 1080, 0.4, 'triangle', 0.22 * v, 0.05);
          noise(0.4, 'bandpass', 900, 3600, 0.26 * v);
          break;

        case 'totem':
          if (!throttle('totem', 180)) return;
          tone(523, 784, 0.16, 'triangle', 0.24 * v);
          tone(784, 1046, 0.26, 'sine', 0.24 * v, 0.1);
          break;

        case 'win':
          if (!throttle('win', 400)) return;
          tone(392, 392, 0.14, 'triangle', 0.22 * v, 0);
          tone(523, 523, 0.14, 'triangle', 0.24 * v, 0.12);
          tone(659, 659, 0.16, 'triangle', 0.24 * v, 0.24);
          tone(784, 1046, 0.44, 'sine', 0.28 * v, 0.36);
          break;

        case 'ko':
          if (!throttle('ko', 280)) return;
          microDuckBgm(0.28, 0.90);
          tone(120, 24, 0.78, 'sine', 0.62 * v, 0, 0.002);
          noiseEx(brownNoiseBuffer, 0.74, 'lowpass', 1600, 62, 0.54 * v, 0.02);
          noise(0.45, 'highpass', 1200, 320, 0.24 * v, 0.04);
          tone(420, 72, 0.46, 'sawtooth', 0.22 * v);
          break;

        // --- V15.6: SFX ARENA & LINGKUNGAN (SIAP V15.6.1) ---
        case 'rock_crack':
          if (!throttle('rock_crack', 90)) return;
          noiseEx(brownNoiseBuffer, 0.16, 'lowpass', 620 * p, 110, 0.34 * v);
          noiseEx(crackleBuffer, 0.18, 'bandpass', 1800 * p, 600, 0.42 * v, 0.01);
          tone(140 * p, 58, 0.14, 'triangle', 0.22 * v, 0, 0.002);
          break;

        case 'rock_break':
          if (!throttle('rock_break', 120)) return;
          tone(104 * p, 28, 0.46, 'sine', 0.48 * v, 0, 0.002);
          noiseEx(brownNoiseBuffer, 0.52, 'lowpass', 920 * p, 72, 0.50 * v, 0.01);
          noiseEx(crackleBuffer, 0.46, 'bandpass', 1400 * p, 420, 0.48 * v, 0.02);
          for (let i = 0; i < 4; i++) noise(0.08, 'lowpass', (880 - i * 140) * p, 95, 0.20 * v, 0.06 + i * 0.055);
          break;

        case 'glass_break':
          if (!throttle('glass_break', 110)) return;
          tone(110 * p, 38, 0.30, 'sine', 0.42 * v, 0, 0.002);
          noiseEx(crackleBuffer, 0.42, 'highpass', 3200 * p, 1800, 0.56 * v, 0.01);
          noise(0.18, 'highpass', 4200 * p, 2400, 0.32 * v);
          for (let i = 0; i < 4; i++) {
            const gf = (2600 + i * 680 + Math.random() * 420) * p;
            tone(gf, gf * 0.92, 0.14 + i * 0.03, 'sine', 0.065 * v, 0.015 + i * 0.035, 0.001);
          }
          break;

        case 'jet_flyby': {
          if (!throttle('jet_flyby', 900)) return;
          const dir = (opts && opts.dir) === -1 ? -1 : 1;
          const dur = (opts && opts.dur) || 2.1;
          const t0 = ctx.currentTime;
          if (brownNoiseBuffer) {
            const src = ctx.createBufferSource();
            src.buffer = brownNoiseBuffer; src.loop = true;
            const flt = ctx.createBiquadFilter();
            flt.type = 'bandpass'; flt.Q.value = 1.1;
            flt.frequency.setValueAtTime(640, t0);
            flt.frequency.exponentialRampToValueAtTime(1450, t0 + dur * 0.42);
            flt.frequency.exponentialRampToValueAtTime(220, t0 + dur);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.32 * v, t0 + dur * 0.42);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            src.connect(flt); flt.connect(g);
            if (typeof ctx.createStereoPanner === 'function') {
              const pn = ctx.createStereoPanner();
              pn.pan.setValueAtTime(-0.82 * dir, t0);
              pn.pan.linearRampToValueAtTime(0.82 * dir, t0 + dur);
              g.connect(pn); pn.connect(sfxBus || masterGain);
            } else {
              g.connect(sfxBus || masterGain);
            }
            src.start(t0); src.stop(t0 + dur + 0.05);
          }
          tone(520 * p, 240 * p, dur * 0.85, 'sawtooth', 0.045 * v, 0.05, 0.25);
          break;
        }

        case 'jet_explode':
          if (!throttle('jet_explode', 220)) return;
          microDuckBgm(0.45, 0.50);
          tone(92, 22, 0.82, 'sine', 0.62 * v, 0, 0.002);
          noiseEx(brownNoiseBuffer, 0.88, 'lowpass', 1900, 58, 0.58 * v);
          noiseEx(crackleBuffer, 0.55, 'bandpass', 2200, 620, 0.44 * v, 0.04);
          ring(0.75 * p, 0.42 * v, 680, 0.46);
          break;

        case 'hydrant':
          if (!throttle('hydrant', 180)) return;
          ring(1.2 * p, 0.35 * v, 840, 0.18);
          noiseEx(noiseBuffer, 0.65, 'bandpass', 1400 * p, 920 * p, 0.30 * v, 0.02, 1.8);
          break;

        case 'bird_flap':
          if (!throttle('bird_flap', 350)) return;
          for (let i = 0; i < 4; i++) noise(0.06, 'bandpass', 900 + i * 180, 420, 0.07 * v, i * 0.055, 2.0);
          break;

        case 'distant_thunder':
          if (!throttle('distant_thunder', 1200)) return;
          noiseEx(brownNoiseBuffer, 1.35, 'lowpass', 240 * p, 48, 0.34 * v, 0.02);
          noiseEx(crackleBuffer, 0.28, 'bandpass', 1200, 380, 0.16 * v, 0.0);
          break;

        // --- V7.2: VS INTRO, COUNTDOWN & WINNER ---
        case 'vs_whoosh':
          if (!throttle('vs_whoosh', 120)) return;
          noise(0.32, 'bandpass', 420 * p, 2400 * p, 0.3 * v, 0, 0.9);
          tone(140 * p, 52 * p, 0.28, 'sine', 0.34 * v, 0.04, 0.004);
          tone(320 * p, 180 * p, 0.18, 'triangle', 0.18 * v, 0.02);
          break;

        case 'vs_clash':
          if (!throttle('vs_clash', 220)) return;
          tone(120, 28, 0.62, 'sine', 0.56 * v, 0, 0.002);
          tone(240, 64, 0.38, 'sawtooth', 0.2 * v, 0, 0.004);
          tone(1320, 520, 0.26, 'triangle', 0.26 * v, 0.01);
          tone(1980, 880, 0.2, 'sine', 0.16 * v, 0.02);
          noise(0.45, 'lowpass', 3200, 180, 0.42 * v);
          break;

        case 'countdown':
          if (!throttle('countdown', 180)) return;
          tone(520 * p, 520 * p, 0.16, 'triangle', 0.32 * v, 0, 0.005);
          tone(1040 * p, 880 * p, 0.12, 'sine', 0.14 * v, 0.01, 0.004);
          tone(130 * p, 58 * p, 0.14, 'sine', 0.26 * v, 0, 0.003);
          break;

        case 'fight':
          if (!throttle('fight', 260)) return;
          tone(146, 36, 0.48, 'sine', 0.52 * v, 0, 0.002);
          tone(440, 880, 0.22, 'sawtooth', 0.2 * v, 0, 0.006);
          tone(660, 990, 0.28, 'triangle', 0.24 * v, 0.02, 0.006);
          tone(880, 1320, 0.36, 'triangle', 0.18 * v, 0.04, 0.008);
          noise(0.32, 'bandpass', 1800, 520, 0.32 * v, 0, 0.9);
          break;

        case 'win_fanfare':
          if (!throttle('win_fanfare', 500)) return;
          tone(523, 523, 0.16, 'triangle', 0.24 * v, 0);
          tone(659, 659, 0.16, 'triangle', 0.24 * v, 0.13);
          tone(784, 784, 0.18, 'triangle', 0.26 * v, 0.26);
          tone(1046, 1046, 0.48, 'triangle', 0.3 * v, 0.40);
          tone(523, 523, 0.52, 'sine', 0.22 * v, 0.40);
          tone(1568, 1568, 0.38, 'sine', 0.12 * v, 0.44);
          noise(0.24, 'highpass', 2800, 5200, 0.1 * v, 0.40);
          break;

        default:
          break;
      }
    }
  };

  AH.Audio = Audio;
})();
