/**
 * js/audio-v2.js — Aether Hero: Origin (Tahap 4C)
 * Synthesizer SFX ringkas berbasis Web Audio API (100% offline, tanpa file MP3 eksternal).
 * Aman dipanggil di Node VM / headless (otomatis no-op bila AudioContext tidak tersedia).
 *
 * Global namespace: window.AHO.AudioV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const SFX_COOLDOWN_MS = 45;
  const MAX_VOICES = 8;
  const lastPlayed = Object.create(null);
  let _activeVoices = 0;

  let _ctx = null;
  let _noiseBuf = null;
  let _muted = false;
  let _volume = 0.75;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function getAudioCtor() {
    return global.AudioContext || global.webkitAudioContext || null;
  }

  function ensureContext() {
    if (_ctx) return _ctx;
    const Ctor = getAudioCtor();
    if (!Ctor) return null;
    try {
      _ctx = new Ctor();
    } catch (_) {
      return null;
    }
    return _ctx;
  }

  function unlock() {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function getNoiseBuffer(ctx) {
    if (_noiseBuf) return _noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    _noiseBuf = buf;
    return buf;
  }

  function tone(ctx, freq0, freq1, dur, type, gainPeak, delay) {
    if (_activeVoices >= MAX_VOICES) return false;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(Math.max(30, freq0), t0);
    if (freq1 && freq1 !== freq0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq1), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak * _volume, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    _activeVoices += 1;
    let counted = true;
    const release = () => {
      if (counted) {
        counted = false;
        _activeVoices = _activeVoices > 0 ? _activeVoices - 1 : 0;
      }
      try { osc.disconnect(); } catch (_) {}
      try { g.disconnect(); } catch (_) {}
    };
    osc.onended = release;
    try {
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (_) {
      release();
      return false;
    }
    return true;
  }

  function noise(ctx, dur, filterFreq, gainPeak, delay) {
    if (_activeVoices >= MAX_VOICES) return false;
    const t0 = ctx.currentTime + (delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq || 1200, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak * _volume, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    _activeVoices += 1;
    let counted = true;
    const release = () => {
      if (counted) {
        counted = false;
        _activeVoices = _activeVoices > 0 ? _activeVoices - 1 : 0;
      }
      try { src.disconnect(); } catch (_) {}
      try { flt.disconnect(); } catch (_) {}
      try { g.disconnect(); } catch (_) {}
    };
    src.onended = release;
    try {
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (_) {
      release();
      return false;
    }
    return true;
  }

  const SFX_ALIAS = Object.freeze({
    whoosh: 'swing',
    whoosh_jab: 'swing',
    whoosh_hook: 'swing',
    whoosh_heavy: 'swing',
    whoosh_kick: 'swing',
    staff_thrust: 'swing',
    staff_sweep: 'swing',
    staff_slam: 'knockdown',
    scythe_slash: 'swing',
    scythe_sweep: 'swing',
    scythe_leap: 'jump',
    kip_up: 'jump',
    body_slam: 'knockdown',
    dash_burst: 'dash',
    parry_deflect: 'parry',
    hit_recoil: 'hit'
  });

  function play(rawName, _opts) {
    const name = SFX_ALIAS[rawName] || rawName;
    if (_muted || _volume <= 0.001 || !name || _activeVoices >= MAX_VOICES) return false;
    const ctx = ensureContext();
    if (!ctx || ctx.state === 'closed') return false;
    const nowMs = (typeof performance !== 'undefined' && performance && typeof performance.now === 'function')
      ? performance.now()
      : Date.now();
    const prevMs = lastPlayed[name];
    if (prevMs !== undefined && nowMs >= prevMs && (nowMs - prevMs) < SFX_COOLDOWN_MS) return false;
    try {
      switch (name) {
        case 'swing':
          noise(ctx, 0.09, 1400, 0.14);
          tone(ctx, 280, 120, 0.08, 'sine', 0.07);
          break;
        case 'hit':
          noise(ctx, 0.08, 700, 0.22);
          tone(ctx, 180, 58, 0.11, 'triangle', 0.24);
          break;
        case 'crit':
          noise(ctx, 0.12, 1100, 0.28);
          tone(ctx, 320, 72, 0.18, 'sawtooth', 0.22);
          tone(ctx, 640, 260, 0.12, 'triangle', 0.14, 0.01);
          break;
        case 'guard':
          tone(ctx, 420, 240, 0.08, 'square', 0.10);
          noise(ctx, 0.05, 1900, 0.12);
          break;
        case 'parry':
          tone(ctx, 1320, 880, 0.16, 'triangle', 0.22);
          tone(ctx, 1760, 1120, 0.12, 'sine', 0.14, 0.02);
          break;
        case 'clash':
          tone(ctx, 980, 420, 0.18, 'sawtooth', 0.18);
          noise(ctx, 0.14, 2400, 0.24);
          break;
        case 'dash':
          noise(ctx, 0.11, 2100, 0.13);
          tone(ctx, 360, 190, 0.09, 'sine', 0.06);
          break;
        case 'jump':
          tone(ctx, 180, 390, 0.10, 'sine', 0.10);
          break;
        case 'knockdown':
          noise(ctx, 0.16, 360, 0.26);
          tone(ctx, 120, 42, 0.22, 'triangle', 0.28);
          break;
        case 'cast':
          tone(ctx, 420, 860, 0.16, 'sine', 0.16);
          noise(ctx, 0.12, 2600, 0.10);
          break;
        case 'beam':
          tone(ctx, 220, 520, 0.24, 'sawtooth', 0.18);
          tone(ctx, 440, 180, 0.34, 'triangle', 0.16, 0.06);
          noise(ctx, 0.28, 1600, 0.16);
          break;
        case 'disarm':
          tone(ctx, 1100, 320, 0.18, 'square', 0.14);
          tone(ctx, 760, 260, 0.14, 'triangle', 0.12, 0.04);
          break;
        case 'ko':
          tone(ctx, 220, 48, 0.48, 'sawtooth', 0.26);
          noise(ctx, 0.32, 420, 0.28);
          break;
        case 'overdrive':
          tone(ctx, 330, 660, 0.22, 'triangle', 0.18);
          tone(ctx, 495, 990, 0.22, 'triangle', 0.16, 0.10);
          break;
        default:
          return false;
      }
      lastPlayed[name] = nowMs;
      return true;
    } catch (_) {
      return false;
    }
  }

  function setVolume(v) {
    const n = Number(v);
    if (Number.isFinite(n)) _volume = clamp(n, 0, 1);
    return _volume;
  }

  function getVolume() {
    return _volume;
  }

  function setMuted(flag) {
    _muted = Boolean(flag);
    return _muted;
  }

  function isMuted() {
    return _muted;
  }

  AHO.AudioV2 = {
    unlock,
    play,
    setVolume,
    getVolume,
    setMuted,
    isMuted
  };
})(window);
