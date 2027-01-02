/**
 * js/audio-v2.js — Aether Hero: Origin (Fase 4: Heavy/Kinetic Audio Engine)
 * Diadaptasi dari Aether Hero 1 (js/audio.js) — 100% offline Web Audio API.
 * Fitur:
 *   - Mastering chain: WaveShaper soft-clip + DynamicsCompressor + stereo Convolver reverb
 *   - 3 noise buffer: white, brown (rumble api/meteor/guntur), crackle (percikan)
 *   - Stereo panning (opts.pan), 5 variasi pitch/durasi anti-ulang, throttle & polyphony guard
 *   - Foley pertarungan + 4 material (blade, blunt, claw, fist) + 12 lapisan elemen (11 + tech)
 *   - Ambient arena loop halus dengan eskalasi Overdrive (0/1/2)
 *   - Kompatibel penuh dengan SFX_ALIAS klip & aman no-op di Node VM / headless
 *
 * Global namespace: window.AHO.AudioV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const MAX_VOICES = 14;
  let _ctx = null;
  let _masterGain = null;
  let _sfxBus = null;
  let _compressor = null;
  let _noiseBuf = null;
  let _brownBuf = null;
  let _crackleBuf = null;

  let _muted = false;
  let _volume = 0.75;
  let _activeVoices = 0;
  let _currentPan = 0;
  let _durMul = 1;

  // Ambient arena state
  let _ambWanted = false;
  let _ambTheme = 'galaxy';
  let _ambOverdrive = 0;
  let _ambPaused = false;
  let _ambBus = null;
  let _ambNodes = [];
  let _ambNoiseFlt = null;
  let _ambDroneGain = null;
  let _ambDroneOsc = null;

  const _lastPlayed = Object.create(null);
  const _lastVariant = Object.create(null);

  const VARIANTS = [
    [1.0, 1.0],
    [0.84, 1.16],
    [1.18, 0.86],
    [0.92, 1.06],
    [1.09, 0.93]
  ];

  const COMBAT_SET = {
    basic: 1, whoosh: 1, slash: 1, hit: 1, thud: 1, heavy: 1, crit: 1, slam: 1,
    clash: 1, block: 1, guard: 1, jump: 1, super_jump: 1, land: 1, dash: 1,
    dodge: 1, throw: 1, catch: 1, beam: 1, sig: 1, burst: 1
  };

  const SFX_ALIAS = Object.freeze({
    swing: 'basic',
    whoosh_jab: 'basic',
    whoosh_hook: 'whoosh',
    whoosh_heavy: 'whoosh',
    whoosh_kick: 'whoosh',
    staff_thrust: 'whoosh',
    staff_sweep: 'whoosh',
    staff_slam: 'slam',
    scythe_slash: 'slash',
    scythe_sweep: 'slash',
    scythe_leap: 'jump',
    kip_up: 'jump',
    body_slam: 'slam',
    knockdown: 'slam',
    dash_burst: 'dash',
    parry_deflect: 'parry',
    hit_recoil: 'hit',
    pickup: 'catch'
  });

  const AMBIENT_CFG = {
    galaxy:  { cut: 210, q: 1.4, nVol: 0.026, drone: 55,   dType: 'sine',     dVol: 0.024 },
    crimson: { cut: 290, q: 1.0, nVol: 0.034, drone: 46,   dType: 'triangle', dVol: 0.020 },
    void:    { cut: 540, q: 2.6, nVol: 0.020, drone: 110,  dType: 'sine',     dVol: 0.015 },
    golden:  { cut: 360, q: 1.6, nVol: 0.026, drone: 73.4, dType: 'sine',     dVol: 0.022 },
    shadow:  { cut: 420, q: 2.0, nVol: 0.022, drone: 65.4, dType: 'sine',     dVol: 0.016 }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function nowMs() {
    if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function throttle(key, minMs) {
    const t = nowMs();
    const prev = _lastPlayed[key];
    if (prev !== undefined && t >= prev && (t - prev) < minMs) return false;
    _lastPlayed[key] = t;
    return true;
  }

  function pickVariant(name) {
    const prev = _lastVariant[name] || 0;
    const next = (prev + 1 + Math.floor(Math.random() * (VARIANTS.length - 1))) % VARIANTS.length;
    _lastVariant[name] = next;
    return next;
  }

  function getAudioCtor() {
    return global.AudioContext || global.webkitAudioContext || null;
  }

  function applyMasterVol() {
    if (!_masterGain || !_ctx) return;
    const val = _muted ? 0.0001 : Math.max(0.0001, _volume * 0.88);
    try {
      _masterGain.gain.setTargetAtTime(val, _ctx.currentTime, 0.02);
    } catch (_) {
      _masterGain.gain.value = val;
    }
  }

  function buildNoiseBuffers(ctx) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.1);
    const wBuf = ctx.createBuffer(1, len, sr);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < len; i++) wData[i] = Math.random() * 2 - 1;
    _noiseBuf = wBuf;

    const bLen = Math.floor(sr * 2.0);
    const bBuf = ctx.createBuffer(1, bLen, sr);
    const bData = bBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bLen; i++) {
      last = (last + 0.032 * (Math.random() * 2 - 1)) / 1.032;
      bData[i] = clamp(last * 3.4, -1, 1);
    }
    _brownBuf = bBuf;

    const cBuf = ctx.createBuffer(1, len, sr);
    const cData = cBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const r = Math.random();
      cData[i] = r > 0.986 ? (Math.random() * 2 - 1) * 0.95 : (r < 0.008 ? (Math.random() * 2 - 1) * 0.65 : 0);
    }
    _crackleBuf = cBuf;
  }

  function buildReverb(ctx) {
    if (typeof ctx.createConvolver !== 'function') return;
    try {
      const len = Math.floor(ctx.sampleRate * 0.85);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;
      const wet = ctx.createGain();
      wet.gain.value = 0.14;
      _masterGain.connect(conv);
      conv.connect(wet);
      wet.connect(_compressor || ctx.destination);
    } catch (_) {}
  }

  function ensureContext() {
    if (_ctx) {
      if (_ctx.state === 'suspended' && typeof _ctx.resume === 'function') {
        _ctx.resume().then(() => { tryStartAmbient(); }).catch(() => {});
      }
      return _ctx;
    }
    const Ctor = getAudioCtor();
    if (!Ctor) return null;
    try {
      _ctx = new Ctor();
      _masterGain = _ctx.createGain();
      _masterGain.gain.value = _muted ? 0.0001 : Math.max(0.0001, _volume * 0.88);

      _sfxBus = _ctx.createGain();
      _sfxBus.gain.value = 1.05;
      if (typeof _ctx.createWaveShaper === 'function') {
        const shaper = _ctx.createWaveShaper();
        const curve = new Float32Array(256);
        const k = 1.9;
        for (let i = 0; i < 256; i++) {
          const x = (i * 2) / 255 - 1;
          curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
        }
        shaper.curve = curve;
        shaper.oversample = 'none';
        _sfxBus.connect(shaper);
        shaper.connect(_masterGain);
      } else {
        _sfxBus.connect(_masterGain);
      }

      if (typeof _ctx.createDynamicsCompressor === 'function') {
        _compressor = _ctx.createDynamicsCompressor();
        _compressor.threshold.value = -12;
        _compressor.knee.value = 14;
        _compressor.ratio.value = 6.5;
        _compressor.attack.value = 0.003;
        _compressor.release.value = 0.15;
        _masterGain.connect(_compressor);
        _compressor.connect(_ctx.destination);
      } else {
        _masterGain.connect(_ctx.destination);
      }

      buildNoiseBuffers(_ctx);
      buildReverb(_ctx);
      return _ctx;
    } catch (_) {
      return null;
    }
  }

  function getOutNode(panVal) {
    const dest = _sfxBus || _masterGain;
    if (!_ctx || !dest) return dest;
    const pv = clamp(Number(panVal) || 0, -0.88, 0.88);
    if (Math.abs(pv) > 0.02 && typeof _ctx.createStereoPanner === 'function') {
      const pn = _ctx.createStereoPanner();
      pn.pan.value = pv;
      pn.connect(dest);
      return pn;
    }
    return dest;
  }

  function tone(freqStart, freqEnd, dur, type, vol, delay, attack) {
    if (!_ctx || !_masterGain || _activeVoices >= MAX_VOICES) return;
    const d = (dur || 0.1) * _durMul;
    const t0 = _ctx.currentTime + (delay || 0);
    const osc = _ctx.createOscillator();
    const g = _ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(18, freqStart), t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), t0 + d);
    }
    const atk = Math.min(attack != null ? attack : 0.01, d * 0.35);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.max(0.002, atk));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    const out = getOutNode(_currentPan);
    osc.connect(g);
    g.connect(out);
    _activeVoices += 1;
    let alive = true;
    const rel = () => {
      if (alive) { alive = false; _activeVoices = _activeVoices > 0 ? _activeVoices - 1 : 0; }
      try { osc.disconnect(); } catch (_) {}
      try { g.disconnect(); } catch (_) {}
      if (out && out !== _sfxBus && out !== _masterGain) { try { out.disconnect(); } catch (_) {} }
    };
    osc.onended = rel;
    try {
      osc.start(t0);
      osc.stop(t0 + d + 0.025);
    } catch (_) {
      rel();
    }
  }

  function noiseEx(buf, dur, filterType, freqStart, freqEnd, vol, delay, q, panVal) {
    if (!_ctx || !_masterGain || !buf || _activeVoices >= MAX_VOICES) return;
    const d = (dur || 0.1) * _durMul;
    const t0 = _ctx.currentTime + (delay || 0);
    const src = _ctx.createBufferSource();
    src.buffer = buf;
    src.loop = d > 0.75;
    const flt = _ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.Q.value = q != null ? q : 1;
    flt.frequency.setValueAtTime(Math.max(36, freqStart), t0);
    if (freqEnd !== freqStart) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(36, freqEnd), t0 + d);
    }
    const g = _ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.014, d * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    const out = getOutNode(panVal !== undefined ? panVal : _currentPan);
    src.connect(flt);
    flt.connect(g);
    g.connect(out);
    _activeVoices += 1;
    let alive = true;
    const rel = () => {
      if (alive) { alive = false; _activeVoices = _activeVoices > 0 ? _activeVoices - 1 : 0; }
      try { src.disconnect(); } catch (_) {}
      try { flt.disconnect(); } catch (_) {}
      try { g.disconnect(); } catch (_) {}
      if (out && out !== _sfxBus && out !== _masterGain) { try { out.disconnect(); } catch (_) {} }
    };
    src.onended = rel;
    try {
      src.start(t0);
      src.stop(t0 + d + 0.03);
    } catch (_) {
      rel();
    }
  }

  function noise(dur, filterType, freqStart, freqEnd, vol, delay, q) {
    noiseEx(_noiseBuf, dur, filterType, freqStart, freqEnd, vol, delay, q);
  }

  // ==================== FOLEY PRIMITIVES ====================
  const thump = (p, v, f0, dur) => {
    tone(f0 * p, 36, dur, 'sine', 0.42 * v, 0, 0.002);
    noise(dur * 0.6, 'lowpass', 420 * p, 70, 0.26 * v, 0, 0.7);
    tone(f0 * 2.6 * p, f0 * p, dur * 0.45, 'triangle', 0.24 * v, 0, 0.002);
    noise(0.028, 'bandpass', 2300 * p, 1100, 0.22 * v, 0, 0.8);
  };
  const slap = (p, v, f0) => noise(0.045, 'bandpass', f0 * p, f0 * 0.45, 0.20 * v, 0, 0.9);
  const swish = (p, v, f0, f1, dur) => noise(dur, 'bandpass', f0 * p, f1 * p, 0.13 * v, 0, 1.8);
  const ring = (p, v, f0, dur) => {
    const ratios = [1, 1.47, 2.09, 2.76];
    for (let i = 0; i < ratios.length; i++) {
      const m = ratios[i];
      tone(f0 * m * p, f0 * m * 0.995 * p, dur / (1 + i * 0.35), 'sine', (0.075 - i * 0.014) * v, 0, 0.001);
    }
    noise(0.03, 'highpass', 4200, 3000, 0.16 * v);
  };

  const MATERIAL = {
    blade: (p, v) => {
      const f = 1800 + Math.random() * 900;
      tone(f * p, f * 0.72 * p, 0.16, 'triangle', 0.07 * v);
      tone(f * 1.51 * p, f * 1.3 * p, 0.11, 'sine', 0.04 * v, 0.008);
      noise(0.09, 'highpass', 3800 * p, 6500, 0.12 * v);
    },
    blunt: (p, v) => {
      tone(92 * p, 34 * p, 0.30, 'sine', 0.30 * v, 0, 0.002);
      tone(410 * p, 390 * p, 0.28, 'square', 0.035 * v, 0.004);
      tone(637 * p, 610 * p, 0.20, 'sine', 0.05 * v, 0.004);
    },
    claw: (p, v) => {
      for (let i = 0; i < 3; i++) noise(0.045, 'bandpass', (3200 + i * 500) * p, 1400, 0.13 * v, i * 0.028, 3);
    },
    fist: (p, v) => {
      noise(0.05, 'bandpass', 620 * p, 260, 0.20 * v, 0, 1.4);
      tone(130 * p, 60 * p, 0.09, 'sine', 0.16 * v, 0, 0.002);
    }
  };

  const ELEM_SFX = {
    fire: (p, v) => {
      noiseEx(_brownBuf, 0.36, 'bandpass', 240 * p, 680 * p, 0.32 * v, 0, 0.8);
      noiseEx(_crackleBuf, 0.32, 'highpass', 1800, 1200, 0.38 * v, 0.015, 0.7);
    },
    lightning: (p, v) => {
      noiseEx(_noiseBuf, 0.045, 'highpass', 2600, 6200, 0.40 * v, 0, 0.8);
      noiseEx(_crackleBuf, 0.24, 'bandpass', 2800 * p, 900, 0.46 * v, 0.01, 1.4);
      noiseEx(_brownBuf, 0.56, 'lowpass', 260, 58, 0.34 * v, 0.05, 0.7);
    },
    water: (p, v) => {
      noiseEx(_noiseBuf, 0.28, 'bandpass', 520 * p, 1650 * p, 0.26 * v, 0, 2.2);
      noiseEx(_brownBuf, 0.24, 'lowpass', 620, 180, 0.22 * v, 0.02, 0.9);
    },
    ice: (p, v) => {
      ring(p * 1.45, v * 0.55, 1950, 0.26);
      noiseEx(_crackleBuf, 0.16, 'highpass', 3400, 4800, 0.32 * v, 0.01, 1.2);
    },
    void: (p, v) => {
      tone(68 * p, 34, 0.46, 'sine', 0.34 * v, 0, 0.02);
      noiseEx(_brownBuf, 0.36, 'bandpass', 140, 880 * p, 0.26 * v, 0.01, 2.4);
    },
    shadow: (p, v) => {
      tone(92 * p, 42, 0.34, 'sawtooth', 0.09 * v, 0, 0.01);
      noiseEx(_noiseBuf, 0.26, 'bandpass', 920 * p, 240, 0.22 * v, 0, 1.8);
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
      noiseEx(_brownBuf, 0.24, 'bandpass', 320, 980, 0.22 * v, 0, 1.1);
    },
    energy: (p, v) => {
      tone(320 * p, 640 * p, 0.16, 'triangle', 0.09 * v, 0, 0.004);
      noiseEx(_noiseBuf, 0.16, 'bandpass', 1400 * p, 520, 0.14 * v, 0, 2.0);
    },
    telekinesis: (p, v) => {
      tone(220 * p, 440 * p, 0.24, 'sine', 0.12 * v, 0, 0.02);
      tone(554 * p, 830 * p, 0.20, 'triangle', 0.06 * v, 0.02);
    },
    tech: (p, v) => {
      tone(520 * p, 1280 * p, 0.14, 'sawtooth', 0.09 * v, 0, 0.003);
      tone(980 * p, 420 * p, 0.12, 'triangle', 0.08 * v, 0.03, 0.003);
      noiseEx(_noiseBuf, 0.10, 'highpass', 2200, 4800, 0.12 * v);
    }
  };

  const FOLEY = {
    basic: (p, v) => swish(p, v, 500, 1500, 0.11),
    whoosh: (p, v) => swish(p, v, 260, 950, 0.22),
    slash: (p, v) => { swish(p, v, 1400, 4200, 0.12); tone(2400 * p, 1700 * p, 0.09, 'sine', 0.022 * v); },
    throw: (p, v) => swish(p, v, 380, 1300, 0.20),
    catch: (p, v) => { slap(p, v * 0.7, 900); thump(p, v * 0.35, 120, 0.08); },
    hit: (p, v) => { thump(p, v, 130, 0.17); slap(p, v, 1100); },
    heavy: (p, v) => { thump(p, v * 1.25, 110, 0.36); slap(p, v * 1.1, 750); },
    crit: (p, v) => { thump(p, v * 1.3, 150, 0.40); slap(p, v * 1.3, 1800); noise(0.20, 'lowpass', 1600 * p, 120, 0.20 * v, 0.02); },
    thud: (p, v) => thump(p, v * 0.8, 95, 0.20),
    slam: (p, v) => { thump(p, v * 1.5, 92, 0.50); tone(74 * p, 24, 0.48, 'sine', 0.40 * v, 0, 0.002); noise(0.46, 'lowpass', 1400 * p, 65, 0.36 * v); },
    block: (p, v) => { thump(p, v * 0.7, 180, 0.09); slap(p, v * 0.8, 500); },
    guard: (p, v) => { thump(p, v * 0.5, 160, 0.08); slap(p, v * 0.5, 420); },
    parry: (p, v) => { thump(p, v * 0.6, 240, 0.07); slap(p, v * 1.2, 1600); },
    parry_blade: (p, v) => { ring(p, v, 1150, 0.42); thump(p, v * 0.45, 200, 0.07); },
    clash: (p, v) => { thump(p, v * 1.1, 140, 0.25); slap(p, v * 1.2, 1400); ring(p, v * 0.45, 620, 0.20); },
    jump: (p, v) => swish(p, v * 0.6, 240, 700, 0.13),
    super_jump: (p, v) => { thump(p, v * 0.6, 120, 0.14); swish(p, v, 250, 1400, 0.28); },
    land: (p, v) => { thump(p, v * 0.55, 100, 0.13); noise(0.10, 'lowpass', 600, 120, 0.10 * v); },
    dash: (p, v) => swish(p, v, 1100, 250, 0.20),
    dodge: (p, v) => swish(p, v * 0.8, 800, 2200, 0.12),
    cast: (p, v) => { swish(p, v * 1.2, 220, 1600, 0.30); tone(170 * p, 420 * p, 0.30, 'sine', 0.16 * v, 0, 0.06); tone(510 * p, 980 * p, 0.22, 'triangle', 0.06 * v, 0.04); },
    sig: (p, v) => { thump(p, v * 1.25, 132, 0.34); swish(p, v * 1.35, 2200, 260, 0.36); tone(320 * p, 140 * p, 0.22, 'sawtooth', 0.11 * v, 0, 0.004); },
    burst: (p, v) => { thump(p, v * 1.45, 112, 0.46); swish(p, v * 1.45, 220, 2800, 0.34); noise(0.28, 'lowpass', 2200, 140, 0.28 * v); },
    sorc_boom: (p, v) => {
      tone(98 * p, 22, 0.62, 'sine', 0.52 * v, 0, 0.002);
      tone(196 * p, 44, 0.36, 'triangle', 0.32 * v, 0, 0.002);
      noise(0.54, 'lowpass', 2800 * p, 75, 0.44 * v, 0, 0.8);
    },
    tk_deflect: (p, v) => { ring(p * 1.35, v * 0.95, 980, 0.34); tone(420 * p, 1260 * p, 0.14, 'triangle', 0.22 * v, 0, 0.002); }
  };

  function playLayers(name, opts, p, v) {
    if (!opts || (!opts.mat && !opts.elem)) return;
    if (!throttle('layer_' + name, 60)) return;
    if (opts.mat && MATERIAL[opts.mat]) MATERIAL[opts.mat](p, v);
    if (opts.elem && ELEM_SFX[opts.elem]) ELEM_SFX[opts.elem](p, v * 0.82);
  }

  // ==================== AMBIENT ARENA LOOP ====================
  function tearDownAmbient(immediate) {
    const bus = _ambBus;
    const nodes = _ambNodes;
    _ambBus = null;
    _ambNodes = [];
    _ambNoiseFlt = null;
    _ambDroneGain = null;
    _ambDroneOsc = null;
    if (!bus) return;
    try {
      if (_ctx && !immediate && _ctx.state === 'running') {
        const now = _ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
        setTimeout(() => {
          for (let i = 0; i < nodes.length; i++) { try { nodes[i].stop(); nodes[i].disconnect(); } catch (_) {} }
          try { bus.disconnect(); } catch (_) {}
        }, 340);
        return;
      }
    } catch (_) {}
    for (let i = 0; i < nodes.length; i++) { try { nodes[i].stop(); nodes[i].disconnect(); } catch (_) {} }
    try { bus.disconnect(); } catch (_) {}
  }

  function applyAmbientState() {
    if (!_ctx || !_ambBus) return;
    const cfg = AMBIENT_CFG[_ambTheme] || AMBIENT_CFG.galaxy;
    const od = _ambOverdrive || 0;
    const target = (!_muted && _volume > 0.001 && !_ambPaused && _ambWanted) ? (1.0 + od * 0.35) : 0.0001;
    const now = _ctx.currentTime;
    try {
      _ambBus.gain.setTargetAtTime(target, now, 0.22);
      if (_ambNoiseFlt) _ambNoiseFlt.frequency.setTargetAtTime(cfg.cut * (1 + od * 0.45), now, 0.25);
      if (_ambDroneGain) _ambDroneGain.gain.setTargetAtTime(cfg.dVol * (1 + od * 0.40), now, 0.25);
      if (_ambDroneOsc) _ambDroneOsc.frequency.setTargetAtTime(cfg.drone * (od >= 2 ? 1.12 : 1.0), now, 0.30);
    } catch (_) {}
  }

  function tryStartAmbient() {
    if (!_ambWanted || _muted || _volume <= 0.001 || _ambPaused) return;
    if (!_ctx || _ctx.state !== 'running' || !_brownBuf || !_masterGain) return;
    if (_ambBus) { applyAmbientState(); return; }
    const cfg = AMBIENT_CFG[_ambTheme] || AMBIENT_CFG.galaxy;
    try {
      _ambBus = _ctx.createGain();
      _ambBus.gain.setValueAtTime(0.0001, _ctx.currentTime);
      _ambBus.connect(_masterGain);

      const src = _ctx.createBufferSource();
      src.buffer = _brownBuf;
      src.loop = true;
      const flt = _ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.Q.value = cfg.q;
      flt.frequency.value = cfg.cut;
      const ng = _ctx.createGain();
      ng.gain.value = cfg.nVol;
      src.connect(flt); flt.connect(ng); ng.connect(_ambBus);
      src.start();
      _ambNoiseFlt = flt;
      _ambNodes.push(src);

      const osc = _ctx.createOscillator();
      osc.type = cfg.dType;
      osc.frequency.value = cfg.drone;
      const dg = _ctx.createGain();
      dg.gain.value = cfg.dVol;
      osc.connect(dg); dg.connect(_ambBus);
      osc.start();
      _ambDroneOsc = osc;
      _ambDroneGain = dg;
      _ambNodes.push(osc);

      applyAmbientState();
    } catch (_) {
      tearDownAmbient(true);
    }
  }

  // ==================== PUBLIC API ====================
  function unlock() {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'running') tryStartAmbient();
      return true;
    } catch (_) {
      return false;
    }
  }

  function play(rawName, opts) {
    if (_muted || _volume <= 0.001 || !rawName) return false;
    const name = SFX_ALIAS[rawName] || rawName;
    if (!_ctx || _ctx.state !== 'running') {
      if (!ensureContext() || _ctx.state !== 'running') return false;
    }
    const o = opts || {};
    const pitch = Number.isFinite(o.pitch) ? o.pitch : 1;
    const jitter = 0.93 + Math.random() * 0.14;
    const vr = COMBAT_SET[name] ? VARIANTS[pickVariant(name)] : VARIANTS[0];
    const p = pitch * jitter * vr[0];
    const v = Number.isFinite(o.vol) ? o.vol : 1;
    _currentPan = Number.isFinite(o.pan) ? o.pan : 0;
    _durMul = vr[1];

    const hasFoley = Boolean(FOLEY[name]);
    playLayers(name, o, p, hasFoley ? v * 0.62 : v);
    if (hasFoley) {
      if (!throttle('f_' + name, 45)) return false;
      FOLEY[name](p, v);
      return true;
    }

    switch (name) {
      case 'beam':
        if (!throttle('beam', 110)) return false;
        tone(110 * p, 48, 0.42, 'sine', 0.36 * v, 0, 0.003);
        tone(280 * p, 560 * p, 0.18, 'sawtooth', 0.24 * v);
        tone(560 * p, 190 * p, 0.38, 'triangle', 0.26 * v, 0.06);
        noise(0.42, 'bandpass', 2200, 620, 0.30 * v, 0.02, 1.0);
        return true;
      case 'struggle':
        if (!throttle('struggle', 140)) return false;
        tone(140 * p, 220 * p, 0.22, 'sawtooth', 0.16 * v);
        tone(420 * p, 540 * p, 0.20, 'triangle', 0.12 * v);
        noise(0.22, 'bandpass', 1500, 2600, 0.16 * v, 0, 1.5);
        return true;
      case 'ult':
        if (!throttle('ult', 200)) return false;
        tone(96, 22, 0.78, 'sine', 0.56 * v, 0, 0.002);
        tone(115, 32, 0.64, 'sawtooth', 0.28 * v);
        tone(240, 980, 0.26, 'triangle', 0.24 * v);
        noiseEx(_brownBuf, 0.68, 'lowpass', 1800, 75, 0.48 * v, 0.04);
        return true;
      case 'overdrive':
        if (!throttle('overdrive', 300)) return false;
        tone(180, 720, 0.36, 'sawtooth', 0.26 * v);
        tone(270, 1080, 0.40, 'triangle', 0.22 * v, 0.05);
        noise(0.40, 'bandpass', 900, 3600, 0.26 * v);
        return true;
      case 'totem':
        if (!throttle('totem', 180)) return false;
        tone(523, 784, 0.16, 'triangle', 0.24 * v);
        tone(784, 1046, 0.26, 'sine', 0.24 * v, 0.10);
        return true;
      case 'disarm':
        if (!throttle('disarm', 120)) return false;
        ring(1.1 * p, 0.85 * v, 980, 0.32);
        tone(760, 260, 0.14, 'triangle', 0.14 * v, 0.04);
        return true;
      case 'ko':
        if (!throttle('ko', 280)) return false;
        tone(120, 24, 0.78, 'sine', 0.58 * v, 0, 0.002);
        noiseEx(_brownBuf, 0.72, 'lowpass', 1600, 62, 0.52 * v, 0.02);
        noise(0.44, 'highpass', 1200, 320, 0.24 * v, 0.04);
        tone(420, 72, 0.46, 'sawtooth', 0.22 * v);
        return true;
      case 'countdown':
        if (!throttle('countdown', 180)) return false;
        tone(520 * p, 520 * p, 0.16, 'triangle', 0.30 * v, 0, 0.005);
        tone(130 * p, 58 * p, 0.14, 'sine', 0.24 * v, 0, 0.003);
        return true;
      case 'fight':
        if (!throttle('fight', 260)) return false;
        tone(146, 36, 0.46, 'sine', 0.48 * v, 0, 0.002);
        tone(440, 880, 0.22, 'sawtooth', 0.18 * v, 0, 0.006);
        tone(660, 990, 0.28, 'triangle', 0.22 * v, 0.02, 0.006);
        noise(0.30, 'bandpass', 1800, 520, 0.30 * v, 0, 0.9);
        return true;
      case 'win_fanfare':
        if (!throttle('win_fanfare', 500)) return false;
        tone(523, 523, 0.16, 'triangle', 0.24 * v, 0);
        tone(659, 659, 0.16, 'triangle', 0.24 * v, 0.13);
        tone(784, 784, 0.18, 'triangle', 0.26 * v, 0.26);
        tone(1046, 1046, 0.46, 'triangle', 0.30 * v, 0.40);
        tone(523, 523, 0.50, 'sine', 0.22 * v, 0.40);
        return true;
      default:
        return false;
    }
  }

  function setVolume(v) {
    const n = Number(v);
    if (Number.isFinite(n)) _volume = clamp(n, 0, 1);
    applyMasterVol();
    applyAmbientState();
    return _volume;
  }

  function getVolume() { return _volume; }

  function setMuted(flag) {
    _muted = Boolean(flag);
    applyMasterVol();
    if (_muted) tearDownAmbient(true);
    else tryStartAmbient();
    return _muted;
  }

  function isMuted() { return _muted; }

  function startAmbient(themeId) {
    const next = themeId || 'galaxy';
    const changed = next !== _ambTheme;
    _ambTheme = next;
    _ambWanted = true;
    _ambPaused = false;
    if (changed && _ambBus) tearDownAmbient(true);
    ensureContext();
    tryStartAmbient();
  }

  function stopAmbient(immediate) {
    _ambWanted = false;
    _ambPaused = false;
    tearDownAmbient(Boolean(immediate));
  }

  function setAmbientPaused(val) {
    _ambPaused = Boolean(val);
    if (_ambPaused) applyAmbientState();
    else tryStartAmbient();
  }

  function setAmbientOverdrive(lv) {
    _ambOverdrive = clamp(Number(lv) || 0, 0, 2);
    applyAmbientState();
  }

  AHO.AudioV2 = {
    unlock,
    play,
    setVolume,
    getVolume,
    setMuted,
    isMuted,
    startAmbient,
    stopAmbient,
    setAmbientPaused,
    setAmbientOverdrive
  };
})(window);
