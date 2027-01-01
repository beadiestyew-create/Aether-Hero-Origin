/**
 * js/clips-core-v2.js — Aether Hero: Origin (Tahap 3A)
 * 12 klip inti bela diri V2 (Locomotion, Defense & Reaction):
 *   Gerak & Postur (7): idle_stance, walk_fwd, walk_back, run_fwd, dash_fwd, jump_air, crouch_hold
 *   Pertahanan & Reaksi (5): guard_hold, parry_snap, hit_stagger, knockdown, getup_flip
 *
 * Prinsip: anticipation -> snap -> recovery, leading with the pelvis,
 * lengkungan 3 ruas spine, clavicle shrug, ikWeight + footRoll.
 * Global namespace: window.AHO.ClipsCoreV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const Anim = AHO.AnimV2;

  const LOCOMOTION_IDS = Object.freeze([
    'idle_stance',
    'walk_fwd',
    'walk_back',
    'run_fwd',
    'dash_fwd',
    'jump_air',
    'crouch_hold',
    'float_idle',
    'fly_dash'
  ]);

  const DEFENSE_IDS = Object.freeze([
    'guard_hold',
    'parry_snap',
    'hit_stagger',
    'knockdown',
    'getup_flip'
  ]);

  const CLIPS = [
    /* 1. IDLE STANCE — kuda-kuda bela diri siap tempur (lebih rendah & hidup) */
    {
      id: 'idle_stance',
      label: 'Idle Stance',
      duration: 1.6,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 0.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.068, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            clavicleF: 0.14, shoulderF: 0.62, elbowF: 1.54, wristF: 0.08,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88, wristB: 0.10
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.022, y: 0.09, rot: 0.16 },
          angles: {
            spineLower: 0.08, spineMid: 0.09, spineUpper: 0.05,
            neck: -0.17, head: -0.13,
            clavicleF: 0.22, shoulderF: 0.68, elbowF: 1.48, wristF: 0.12,
            clavicleB: 0.16, shoulderB: 0.28, elbowB: 1.82, wristB: 0.12
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.28 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.068, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            clavicleF: 0.14, shoulderF: 0.62, elbowF: 1.54, wristF: 0.08,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88, wristB: 0.10
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: []
    },

    /* 2. WALK FWD — langkah maju mantap dengan foot roll & counter-rotation bahu */
    {
      id: 'walk_fwd',
      label: 'Walk Fwd',
      duration: 0.86,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 1.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.062, rot: 0.13 },
          angles: {
            spineLower: 0.07, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.08, shoulderF: 0.18, elbowF: 1.48,
            clavicleB: 0.14, shoulderB: 0.66, elbowB: 1.58
          },
          ikF: { w: 1, x: 0.155, y: 0, roll: -0.18 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.68 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.25,
          ease: 'easeInOutSine',
          hip: { x: 0.02, y: 0.036, rot: 0.10 },
          angles: {
            spineLower: 0.05, spineMid: 0.05, spineUpper: 0.03,
            neck: -0.11, head: -0.08,
            shoulderF: 0.44, elbowF: 1.52,
            shoulderB: 0.42, elbowB: 1.50
          },
          ikF: { w: 1, x: 0.022, y: 0, roll: 0.04 },
          ikB: { w: 1, x: -0.042, y: -0.062, roll: 0.40 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.062, rot: 0.13 },
          angles: {
            spineLower: 0.07, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.14, shoulderF: 0.66, elbowF: 1.58,
            clavicleB: 0.08, shoulderB: 0.18, elbowB: 1.48
          },
          ikF: { w: 1, x: -0.148, y: 0, roll: 0.68 },
          ikB: { w: 1, x: 0.155, y: 0, roll: -0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.75,
          ease: 'easeInOutSine',
          hip: { x: 0.02, y: 0.036, rot: 0.10 },
          angles: {
            spineLower: 0.05, spineMid: 0.05, spineUpper: 0.03,
            neck: -0.11, head: -0.08,
            shoulderF: 0.42, elbowF: 1.50,
            shoulderB: 0.44, elbowB: 1.52
          },
          ikF: { w: 1, x: -0.042, y: -0.062, roll: 0.40 },
          ikB: { w: 1, x: 0.022, y: 0, roll: 0.04 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.062, rot: 0.13 },
          angles: {
            spineLower: 0.07, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.08, shoulderF: 0.18, elbowF: 1.48,
            clavicleB: 0.14, shoulderB: 0.66, elbowB: 1.58
          },
          ikF: { w: 1, x: 0.155, y: 0, roll: -0.18 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.68 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.06, type: 'step', data: { foot: 'F' } },
        { t: 0.56, type: 'step', data: { foot: 'B' } }
      ]
    },

    /* 3. WALK BACK — langkah mundur waspada, guard tetap siap */
    {
      id: 'walk_back',
      label: 'Walk Back',
      duration: 0.94,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 1.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: -0.018, y: 0.072, rot: 0.10 },
          angles: {
            spineLower: 0.08, spineMid: 0.07, spineUpper: 0.05,
            neck: -0.14, head: -0.11,
            clavicleF: 0.18, shoulderF: 0.72, elbowF: 1.52,
            clavicleB: 0.14, shoulderB: 0.30, elbowB: 1.80
          },
          ikF: { w: 1, x: 0.148, y: 0, roll: 0.34 },
          ikB: { w: 1, x: -0.140, y: 0, roll: -0.08 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.25,
          ease: 'easeInOutSine',
          hip: { x: -0.025, y: 0.050, rot: 0.08 },
          angles: {
            spineLower: 0.07, spineMid: 0.06, spineUpper: 0.04,
            neck: -0.12, head: -0.09,
            clavicleF: 0.20, shoulderF: 0.64, elbowF: 1.58,
            clavicleB: 0.16, shoulderB: 0.36, elbowB: 1.76
          },
          ikF: { w: 1, x: 0.065, y: -0.050, roll: 0.26 },
          ikB: { w: 1, x: -0.015, y: 0, roll: 0.0 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: -0.018, y: 0.072, rot: 0.10 },
          angles: {
            spineLower: 0.08, spineMid: 0.07, spineUpper: 0.05,
            neck: -0.14, head: -0.11,
            clavicleF: 0.16, shoulderF: 0.66, elbowF: 1.56,
            clavicleB: 0.14, shoulderB: 0.26, elbowB: 1.84
          },
          ikF: { w: 1, x: -0.140, y: 0, roll: -0.08 },
          ikB: { w: 1, x: 0.148, y: 0, roll: 0.34 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.75,
          ease: 'easeInOutSine',
          hip: { x: -0.025, y: 0.050, rot: 0.08 },
          angles: {
            spineLower: 0.07, spineMid: 0.06, spineUpper: 0.04,
            neck: -0.12, head: -0.09,
            clavicleF: 0.18, shoulderF: 0.70, elbowF: 1.52,
            clavicleB: 0.14, shoulderB: 0.32, elbowB: 1.78
          },
          ikF: { w: 1, x: -0.015, y: 0, roll: 0.0 },
          ikB: { w: 1, x: 0.065, y: -0.050, roll: 0.26 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: -0.018, y: 0.072, rot: 0.10 },
          angles: {
            spineLower: 0.08, spineMid: 0.07, spineUpper: 0.05,
            neck: -0.14, head: -0.11,
            clavicleF: 0.18, shoulderF: 0.72, elbowF: 1.52,
            clavicleB: 0.14, shoulderB: 0.30, elbowB: 1.80
          },
          ikF: { w: 1, x: 0.148, y: 0, roll: 0.34 },
          ikB: { w: 1, x: -0.140, y: 0, roll: -0.08 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.12, type: 'step', data: { foot: 'B' } },
        { t: 0.62, type: 'step', data: { foot: 'F' } }
      ]
    },

    /* 4. RUN FWD — lari cepat condong depan, dorongan kuat footRoll belakang & lutut tinggi */
    {
      id: 'run_fwd',
      label: 'Run Fwd',
      duration: 0.56,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 1.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.025, y: 0.078, rot: 0.28 },
          angles: {
            spineLower: 0.14, spineMid: 0.13, spineUpper: 0.06,
            neck: -0.26, head: -0.22,
            shoulderF: -0.78, elbowF: 1.42,
            shoulderB: 0.88, elbowB: 1.55,
            thighF: 1.15, shinF: -1.25
          },
          ikF: { w: 0.25, x: 0.185, y: -0.115, roll: -0.10 },
          ikB: { w: 1.0, x: -0.185, y: 0, roll: 0.86 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
        },
        {
          t: 0.25,
          ease: 'easeInOutSine',
          hip: { x: 0.032, y: 0.022, rot: 0.24 },
          angles: {
            spineLower: 0.12, spineMid: 0.11, spineUpper: 0.05,
            neck: -0.22, head: -0.19,
            shoulderF: 0.15, elbowF: 1.48,
            shoulderB: 0.18, elbowB: 1.48,
            thighF: 0.28, shinF: -0.45,
            thighB: -0.35, shinB: -1.35
          },
          ikF: { w: 1.0, x: 0.055, y: 0, roll: 0.08 },
          ikB: { w: 0.0, x: -0.12, y: -0.15, roll: 0.55 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.025, y: 0.078, rot: 0.28 },
          angles: {
            spineLower: 0.14, spineMid: 0.13, spineUpper: 0.06,
            neck: -0.26, head: -0.22,
            shoulderF: 0.88, elbowF: 1.55,
            shoulderB: -0.78, elbowB: 1.42,
            thighB: 1.15, shinB: -1.25
          },
          ikF: { w: 1.0, x: -0.185, y: 0, roll: 0.86 },
          ikB: { w: 0.25, x: 0.185, y: -0.115, roll: -0.10 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
        },
        {
          t: 0.75,
          ease: 'easeInOutSine',
          hip: { x: 0.032, y: 0.022, rot: 0.24 },
          angles: {
            spineLower: 0.12, spineMid: 0.11, spineUpper: 0.05,
            neck: -0.22, head: -0.19,
            shoulderF: 0.18, elbowF: 1.48,
            shoulderB: 0.15, elbowB: 1.48,
            thighB: 0.28, shinB: -0.45,
            thighF: -0.35, shinF: -1.35
          },
          ikF: { w: 0.0, x: -0.12, y: -0.15, roll: 0.55 },
          ikB: { w: 1.0, x: 0.055, y: 0, roll: 0.08 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.025, y: 0.078, rot: 0.28 },
          angles: {
            spineLower: 0.14, spineMid: 0.13, spineUpper: 0.06,
            neck: -0.26, head: -0.22,
            shoulderF: -0.78, elbowF: 1.42,
            shoulderB: 0.88, elbowB: 1.55,
            thighF: 1.15, shinF: -1.25
          },
          ikF: { w: 0.25, x: 0.185, y: -0.115, roll: -0.10 },
          ikB: { w: 1.0, x: -0.185, y: 0, roll: 0.86 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
        }
      ],
      events: [
        { t: 0.22, type: 'step', data: { foot: 'F', heavy: true } },
        { t: 0.72, type: 'step', data: { foot: 'B', heavy: true } }
      ]
    },

    /* 5. DASH FWD — merunduk singkat -> luncuran rendah horizontal -> rem/pijak */
    {
      id: 'dash_fwd',
      label: 'Dash Fwd',
      duration: 0.52,
      loop: false,
      phases: { anticipationEnd: 0.22, activeEnd: 0.62 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInBack',
          hip: { x: -0.045, y: 0.145, rot: 0.26 },
          angles: {
            spineLower: 0.16, spineMid: 0.14, spineUpper: 0.08,
            neck: -0.32, head: -0.26,
            clavicleF: 0.16, shoulderF: 0.42, elbowF: 1.48,
            shoulderB: -0.12, elbowB: 1.52
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.12 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.52 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 0.24,
          ease: 'easeOutExpo',
          hip: { x: 0.068, y: 0.118, rot: 0.44 },
          angles: {
            spineLower: 0.20, spineMid: 0.18, spineUpper: 0.12,
            neck: -0.44, head: -0.38,
            clavicleF: 0.12, shoulderF: -0.92, elbowF: 0.72,
            clavicleB: 0.08, shoulderB: -1.12, elbowB: 0.52,
            thighF: 0.72, shinF: -1.15,
            thighB: -0.98, shinB: -0.42, ankleB: 0.35
          },
          ikF: { w: 0.0, x: 0.15, y: -0.06, roll: 0.10 },
          ikB: { w: 0.0, x: -0.22, y: -0.08, roll: 0.85 },
          hands: { F: 'open', B: 'open' },
          expr: 'shout'
        },
        {
          t: 0.58,
          ease: 'easeInOutSine',
          hip: { x: 0.052, y: 0.108, rot: 0.36 },
          angles: {
            spineLower: 0.18, spineMid: 0.14, spineUpper: 0.08,
            neck: -0.38, head: -0.32,
            shoulderF: -0.68, elbowF: 0.92,
            shoulderB: -0.88, elbowB: 0.78,
            thighF: 0.84, shinF: -0.98,
            thighB: -0.82, shinB: -0.44
          },
          ikF: { w: 0.35, x: 0.195, y: -0.04, roll: -0.10 },
          ikB: { w: 0.25, x: -0.175, y: -0.03, roll: 0.65 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.82,
          ease: 'easeOutCubic',
          hip: { x: 0.014, y: 0.095, rot: 0.18 },
          angles: {
            spineLower: 0.09, spineMid: 0.08, spineUpper: 0.05,
            neck: -0.20, head: -0.15,
            shoulderF: 0.54, elbowF: 1.56,
            shoulderB: 0.18, elbowB: 1.82
          },
          ikF: { w: 1, x: 0.175, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.135, y: 0, roll: 0.32 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.068, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            shoulderF: 0.62, elbowF: 1.54,
            shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.18, type: 'sfx', data: { name: 'dash_burst' } },
        { t: 0.24, type: 'smearOn', data: { limb: 'body' } },
        { t: 0.62, type: 'smearOff', data: { limb: 'body' } },
        { t: 0.72, type: 'cancelOn', data: {} },
        { t: 0.80, type: 'step', data: { foot: 'F', note: 'brake' } }
      ]
    },

    /* 6. JUMP AIR — pose melayang dinamis di udara (FK murni kedua kaki) */
    {
      id: 'jump_air',
      label: 'Jump Air',
      duration: 0.90,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 1.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: -0.145, rot: 0.14 },
          angles: {
            spineLower: 0.06, spineMid: 0.05, spineUpper: 0.03,
            neck: -0.12, head: -0.06,
            clavicleF: 0.12, shoulderF: 0.82, elbowF: 1.38,
            clavicleB: 0.10, shoulderB: -0.46, elbowB: 1.24,
            thighF: 1.24, shinF: -1.62, ankleF: 0.26,
            thighB: -0.18, shinB: -0.78, ankleB: 0.30
          },
          ikF: { w: 0.0, x: 0.12, y: -0.26, roll: 0.0 },
          ikB: { w: 0.0, x: -0.12, y: -0.18, roll: 0.0 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.008, y: -0.175, rot: 0.08 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.08, head: -0.02,
            clavicleF: 0.18, shoulderF: 0.94, elbowF: 1.28,
            clavicleB: 0.14, shoulderB: -0.58, elbowB: 1.12,
            thighF: 1.36, shinF: -1.72, ankleF: 0.32,
            thighB: -0.28, shinB: -0.92, ankleB: 0.36
          },
          ikF: { w: 0.0, x: 0.12, y: -0.30, roll: 0.0 },
          ikB: { w: 0.0, x: -0.12, y: -0.22, roll: 0.0 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: -0.145, rot: 0.14 },
          angles: {
            spineLower: 0.06, spineMid: 0.05, spineUpper: 0.03,
            neck: -0.12, head: -0.06,
            clavicleF: 0.12, shoulderF: 0.82, elbowF: 1.38,
            clavicleB: 0.10, shoulderB: -0.46, elbowB: 1.24,
            thighF: 1.24, shinF: -1.62, ankleF: 0.26,
            thighB: -0.18, shinB: -0.78, ankleB: 0.30
          },
          ikF: { w: 0.0, x: 0.12, y: -0.26, roll: 0.0 },
          ikB: { w: 0.0, x: -0.12, y: -0.18, roll: 0.0 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        }
      ],
      events: []
    },

    /* 7. CROUCH HOLD — jongkok rendah siap menghindar/melompat, kaki IK terkunci lantai */
    {
      id: 'crouch_hold',
      label: 'Crouch Hold',
      duration: 1.5,
      loop: true,
      phases: { anticipationEnd: 0.18, activeEnd: 0.82 },
      keys: [
        {
          t: 0.0,
          ease: 'easeOutCubic',
          hip: { x: -0.014, y: 0.178, rot: 0.28 },
          angles: {
            spineLower: 0.18, spineMid: 0.15, spineUpper: 0.08,
            neck: -0.36, head: -0.30,
            clavicleF: 0.24, shoulderF: 0.36, elbowF: 1.48,
            clavicleB: 0.20, shoulderB: 0.04, elbowB: 1.68
          },
          ikF: { w: 1, x: 0.142, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.130, y: 0, roll: 0.48 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: -0.008, y: 0.198, rot: 0.31 },
          angles: {
            spineLower: 0.20, spineMid: 0.17, spineUpper: 0.09,
            neck: -0.40, head: -0.34,
            clavicleF: 0.28, shoulderF: 0.40, elbowF: 1.42,
            clavicleB: 0.22, shoulderB: 0.08, elbowB: 1.64
          },
          ikF: { w: 1, x: 0.148, y: 0, roll: 0.04 },
          ikB: { w: 1, x: -0.132, y: 0, roll: 0.56 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: -0.014, y: 0.178, rot: 0.28 },
          angles: {
            spineLower: 0.18, spineMid: 0.15, spineUpper: 0.08,
            neck: -0.36, head: -0.30,
            clavicleF: 0.24, shoulderF: 0.36, elbowF: 1.48,
            clavicleB: 0.20, shoulderB: 0.04, elbowB: 1.68
          },
          ikF: { w: 1, x: 0.142, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.130, y: 0, roll: 0.48 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        }
      ],
      events: []
    },

    /* 8. GUARD HOLD — bertahan rapat melindungi wajah & rusuk, clavicle shrug, dagu menunduk */
    {
      id: 'guard_hold',
      label: 'Guard Hold',
      duration: 1.4,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 1.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: -0.024, y: 0.088, rot: 0.18 },
          angles: {
            spineLower: 0.10, spineMid: 0.12, spineUpper: 0.08,
            neck: -0.18, head: -0.08,
            clavicleF: 0.46, shoulderF: 0.62, elbowF: 2.22, wristF: 0.18,
            clavicleB: 0.42, shoulderB: 0.48, elbowB: 2.28, wristB: 0.18
          },
          ikF: { w: 1, x: 0.132, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.26 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: -0.028, y: 0.096, rot: 0.20 },
          angles: {
            spineLower: 0.11, spineMid: 0.13, spineUpper: 0.09,
            neck: -0.19, head: -0.07,
            clavicleF: 0.52, shoulderF: 0.66, elbowF: 2.18, wristF: 0.20,
            clavicleB: 0.46, shoulderB: 0.52, elbowB: 2.24, wristB: 0.20
          },
          ikF: { w: 1, x: 0.132, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.30 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: -0.024, y: 0.088, rot: 0.18 },
          angles: {
            spineLower: 0.10, spineMid: 0.12, spineUpper: 0.08,
            neck: -0.18, head: -0.08,
            clavicleF: 0.46, shoulderF: 0.62, elbowF: 2.22, wristF: 0.18,
            clavicleB: 0.42, shoulderB: 0.48, elbowB: 2.28, wristB: 0.18
          },
          ikF: { w: 1, x: 0.132, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.26 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: []
    },

    /* 9. PARRY SNAP — tepisan tajam cepat (easeOutExpo) mengarah keluar-atas */
    {
      id: 'parry_snap',
      label: 'Parry Snap',
      duration: 0.48,
      loop: false,
      phases: { anticipationEnd: 0.20, activeEnd: 0.48 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: -0.020, y: 0.086, rot: 0.16 },
          angles: {
            spineLower: 0.08, spineMid: 0.10, spineUpper: 0.06,
            neck: -0.14, head: -0.10,
            clavicleF: 0.36, shoulderF: 0.56, elbowF: 2.15,
            clavicleB: 0.28, shoulderB: 0.32, elbowB: 2.08
          },
          ikF: { w: 1, x: 0.135, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.145, y: 0, roll: 0.24 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.18,
          ease: 'easeInBack',
          hip: { x: -0.036, y: 0.092, rot: 0.04 },
          angles: {
            spineLower: 0.05, spineMid: 0.04, spineUpper: 0.02,
            neck: -0.08, head: -0.06,
            clavicleF: 0.22, shoulderF: 0.18, elbowF: 1.98,
            clavicleB: 0.16, shoulderB: -0.08, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.135, y: 0, roll: 0.08 },
          ikB: { w: 1, x: -0.145, y: 0, roll: 0.32 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.32,
          ease: 'easeOutExpo',
          hip: { x: 0.022, y: 0.066, rot: -0.14 },
          angles: {
            spineLower: -0.04, spineMid: -0.08, spineUpper: -0.06,
            neck: 0.14, head: 0.10,
            clavicleF: 0.42, shoulderF: 1.82, elbowF: 0.92, wristF: -0.22,
            clavicleB: 0.10, shoulderB: -0.34, elbowB: 1.66
          },
          ikF: { w: 1, x: 0.155, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.138, y: 0, roll: 0.46 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.52,
          ease: 'easeInOutSine',
          hip: { x: 0.014, y: 0.072, rot: -0.08 },
          angles: {
            spineLower: -0.01, spineMid: -0.03, spineUpper: -0.02,
            neck: 0.05, head: 0.03,
            clavicleF: 0.34, shoulderF: 1.56, elbowF: 1.15,
            clavicleB: 0.12, shoulderB: -0.16, elbowB: 1.78
          },
          ikF: { w: 1, x: 0.150, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.34 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.068, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            clavicleF: 0.14, shoulderF: 0.62, elbowF: 1.54,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.24, type: 'sfx', data: { name: 'parry_deflect' } },
        { t: 0.28, type: 'smearOn', data: { limb: 'armF' } },
        { t: 0.44, type: 'smearOff', data: { limb: 'armF' } },
        { t: 0.48, type: 'cancelOn', data: {} }
      ]
    },

    /* 10. HIT STAGGER — dada terdorong mundur, punggung melengkung, kepala mendongak */
    {
      id: 'hit_stagger',
      label: 'Hit Stagger',
      duration: 0.58,
      loop: false,
      phases: { anticipationEnd: 0.12, activeEnd: 0.46 },
      keys: [
        {
          t: 0.0,
          ease: 'easeOutExpo',
          hip: { x: -0.048, y: 0.068, rot: -0.08 },
          angles: {
            spineLower: -0.08, spineMid: -0.09, spineUpper: -0.06,
            neck: -0.10, head: -0.10,
            clavicleF: -0.04, shoulderF: 0.08, elbowF: 1.24,
            clavicleB: -0.06, shoulderB: -0.28, elbowB: 1.18,
            thighF: 0.42, shinF: -0.35
          },
          ikF: { w: 1.0, x: 0.150, y: 0, roll: 0.08 },
          ikB: { w: 1.0, x: -0.148, y: 0, roll: 0.28 },
          hands: { F: 'open', B: 'open' },
          expr: 'hurt'
        },
        {
          t: 0.26,
          ease: 'easeOutCubic',
          hip: { x: -0.072, y: 0.088, rot: -0.12 },
          angles: {
            spineLower: -0.10, spineMid: -0.11, spineUpper: -0.08,
            neck: -0.12, head: -0.12,
            shoulderF: -0.06, elbowF: 1.10,
            shoulderB: -0.44, elbowB: 1.02,
            thighF: 0.48, shinF: -0.42
          },
          ikF: { w: 1.0, x: 0.162, y: 0, roll: 0.14 },
          ikB: { w: 1.0, x: -0.155, y: 0, roll: 0.34 },
          hands: { F: 'open', B: 'claw' },
          expr: 'hurt'
        },
        {
          t: 0.58,
          ease: 'easeInOutSine',
          hip: { x: -0.032, y: 0.092, rot: -0.04 },
          angles: {
            spineLower: 0.06, spineMid: 0.04, spineUpper: 0.02,
            neck: 0.04, head: 0.02,
            shoulderF: 0.32, elbowF: 1.44,
            shoulderB: 0.04, elbowB: 1.62
          },
          ikF: { w: 1.0, x: 0.148, y: 0, roll: 0.0 },
          ikB: { w: 1.0, x: -0.145, y: 0, roll: 0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'hurt'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.068, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            clavicleF: 0.14, shoulderF: 0.62, elbowF: 1.54,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.02, type: 'sfx', data: { name: 'hit_recoil' } },
        { t: 0.58, type: 'step', data: { foot: 'F' } },
        { t: 0.78, type: 'cancelOn', data: {} }
      ]
    },

    /* 11. KNOCKDOWN — melengkung jatuh ke belakang & mendarat datar DI ATAS lantai (y <= 0) */
    {
      id: 'knockdown',
      label: 'Knockdown',
      duration: 0.92,
      loop: false,
      phases: { anticipationEnd: 0.25, activeEnd: 0.68 },
      keys: [
        // Impact launch upward-back
        {
          t: 0.0,
          ease: 'easeOutCubic',
          hip: { x: -0.04, y: 0.04, rot: -0.32 },
          angles: {
            spineLower: -0.18, spineMid: -0.18, spineUpper: -0.10,
            neck: -0.18, head: -0.14,
            shoulderF: -0.65, elbowF: 0.85,
            shoulderB: -0.92, elbowB: 0.65,
            thighF: 1.05, shinF: -0.65,
            thighB: 0.55, shinB: -0.35
          },
          ikF: { w: 0.0, x: 0.16, y: -0.22, roll: 0.0 },
          ikB: { w: 0.0, x: -0.10, y: -0.16, roll: 0.0 },
          hands: { F: 'open', B: 'open' },
          expr: 'hurt'
        },
        // Airborne horizontal arch
        {
          t: 0.34,
          ease: 'easeOutCubic',
          hip: { x: -0.08, y: 0.14, rot: -1.10 },
          angles: {
            spineLower: -0.12, spineMid: -0.08, spineUpper: -0.04,
            neck: 0.10, head: 0.08,
            shoulderF: 0.25, elbowF: 0.65,
            shoulderB: -0.42, elbowB: 0.55,
            thighF: 2.38, shinF: -0.78,
            thighB: 1.92, shinB: -0.38
          },
          ikF: { w: 0.0, x: 0.16, y: -0.24, roll: 0.0 },
          ikB: { w: 0.0, x: 0.20, y: -0.20, roll: 0.0 },
          hands: { F: 'open', B: 'claw' },
          expr: 'hurt'
        },
        // Slam onto floor (pelvisY ≈ -0.072, back & skull strictly >= floor!)
        {
          t: 0.66,
          ease: 'easeOutExpo',
          hip: { x: -0.02, y: 0.435, rot: -1.48 },
          angles: {
            spineLower: 0.02, spineMid: 0.03, spineUpper: 0.04,
            neck: 0.18, head: 0.14,
            shoulderF: 2.75, elbowF: 0.42,
            shoulderB: 2.45, elbowB: 0.56,
            thighF: 3.35, shinF: -0.68, ankleF: -0.22,
            thighB: 3.06, shinB: -0.12, ankleB: -0.18
          },
          ikF: { w: 0.0, x: 0.24, y: -0.04, roll: 0.0 },
          ikB: { w: 0.0, x: 0.30, y: -0.04, roll: 0.0 },
          hands: { F: 'open', B: 'relaxed' },
          expr: 'hurt'
        },
        // Tiny floor bounce settle
        {
          t: 0.80,
          ease: 'easeInOutSine',
          hip: { x: -0.02, y: 0.415, rot: -1.44 },
          angles: {
            spineLower: 0.03, spineMid: 0.04, spineUpper: 0.04,
            neck: 0.16, head: 0.12,
            shoulderF: 2.86, elbowF: 0.34,
            shoulderB: 2.58, elbowB: 0.42,
            thighF: 3.42, shinF: -0.78, ankleF: -0.25,
            thighB: 3.12, shinB: -0.16, ankleB: -0.20
          },
          ikF: { w: 0.0, x: 0.24, y: -0.04, roll: 0.0 },
          ikB: { w: 0.0, x: 0.30, y: -0.04, roll: 0.0 },
          hands: { F: 'open', B: 'relaxed' },
          expr: 'hurt'
        },
        // Final grounded rest (all joints strictly above floorY = 0!)
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: -0.02, y: 0.435, rot: -1.48 },
          angles: {
            spineLower: 0.02, spineMid: 0.03, spineUpper: 0.04,
            neck: 0.18, head: 0.14,
            shoulderF: 2.98, elbowF: 0.18,
            shoulderB: 2.82, elbowB: 0.22,
            thighF: 3.24, shinF: -0.34, ankleF: -0.18,
            thighB: 3.04, shinB: -0.04, ankleB: -0.18
          },
          ikF: { w: 0.0, x: 0.26, y: -0.04, roll: 0.0 },
          ikB: { w: 0.0, x: 0.34, y: -0.04, roll: 0.0 },
          hands: { F: 'relaxed', B: 'relaxed' },
          expr: 'hurt'
        }
      ],
      events: [
        { t: 0.64, type: 'sfx', data: { name: 'body_slam' } },
        { t: 0.66, type: 'step', data: { note: 'floor_impact' } }
      ]
    },

    /* 12. GETUP — menempel sesaat, lalu dorong bangun bertahap ke idle_stance */
    {
      id: 'getup_flip',
      label: 'Getup',
      duration: 0.9,
      loop: false,
      phases: { anticipationEnd: 0.22, activeEnd: 0.64 },
      keys: [
        // Start flat on back (exact match with knockdown end!)
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: -0.02, y: 0.435, rot: -1.48 },
          angles: {
            spineLower: 0.02, spineMid: 0.03, spineUpper: 0.04,
            neck: 0.18, head: 0.14,
            shoulderF: 2.98, elbowF: 0.18,
            shoulderB: 2.82, elbowB: 0.22,
            thighF: 3.24, shinF: -0.34, ankleF: -0.18,
            thighB: 3.04, shinB: -0.04, ankleB: -0.18
          },
          ikF: { w: 0.0, x: 0.26, y: -0.04, roll: 0.0 },
          ikB: { w: 0.0, x: 0.34, y: -0.04, roll: 0.0 },
          hands: { F: 'relaxed', B: 'relaxed' },
          expr: 'focus'
        },
        // Settle: menempel lantai sesaat sebelum mendorong
        {
          t: 0.22,
          ease: 'easeInOutSine',
          hip: { x: -0.02, y: 0.435, rot: -1.48 },
          angles: {
            spineLower: 0.02, spineMid: 0.03, spineUpper: 0.04,
            neck: 0.30, head: 0.22,
            shoulderF: 2.98, elbowF: 0.40,
            shoulderB: 2.82, elbowB: 0.22,
            thighF: 3.24, shinF: -0.34, ankleF: -0.18,
            thighB: 3.04, shinB: -0.04, ankleB: -0.18
          },
          ikF: { w: 0.0, x: 0.26, y: -0.04, roll: 0.0 },
          ikB: { w: 0.0, x: 0.34, y: -0.04, roll: 0.0 },
          hands: { F: 'relaxed', B: 'relaxed' },
          expr: 'focus'
        },
        // Dorong siku: dada terangkat lebih dulu
        {
          t: 0.44,
          ease: 'easeInOutSine',
          hip: { x: -0.04, y: 0.37, rot: -0.72 },
          angles: {
            spineLower: 0.14, spineMid: 0.2, spineUpper: 0.14,
            neck: 0.3, head: 0.2,
            shoulderF: 0.5, elbowF: 0.9,
            shoulderB: -0.55, elbowB: 0.35,
            thighF: 2.85, shinF: -1.95,
            thighB: 2.3, shinB: -1.5
          },
          ikF: { w: 1, x: 0.28, y: 0, roll: 0.0 },
          ikB: { w: 1, x: 0.18, y: 0, roll: 0.0 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        // Bertumpu lutut, pinggul memimpin
        {
          t: 0.64,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.25, rot: 0.34 },
          angles: {
            spineLower: 0.18, spineMid: 0.18, spineUpper: 0.08,
            neck: -0.3, head: -0.24,
            shoulderF: 0.5, elbowF: 0.7,
            shoulderB: 0.1, elbowB: 1.2
          },
          ikF: { w: 1, x: 0.165, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.12, y: 0, roll: 0.75 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        // Bangkit separuh
        {
          t: 0.83,
          ease: 'easeInOutSine',
          hip: { x: 0.012, y: 0.14, rot: 0.24 },
          angles: {
            spineLower: 0.12, spineMid: 0.12, spineUpper: 0.06,
            neck: -0.24, head: -0.18,
            shoulderF: 0.58, elbowF: 1.4,
            shoulderB: 0.2, elbowB: 1.7
          },
          ikF: { w: 1, x: 0.155, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.4 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        // Recover cleanly to idle_stance
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.068, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            clavicleF: 0.14, shoulderF: 0.62, elbowF: 1.54,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.3, type: 'sfx', data: { name: 'kip_up' } },
        { t: 0.66, type: 'step', data: { foot: 'F', heavy: true } },
        { t: 0.86, type: 'cancelOn', data: {} }
      ]
    },

    /* Di-port dari pose studio v9_2 (samplePose) ke sudut SkeletonV2. */
    {
      id: 'float_idle',
      label: 'Float Idle',
      duration: 1.3,
      loop: true,
      phases: { anticipationEnd: 0, activeEnd: 0 },
      keys: [
        {
          t: 0, ease: 'easeInOutSine', hip: { x: -0.013, y: -0.002, rot: 0 },
          angles: {
            spineLower: 0.07, spineMid: 0.035, spineUpper: -0.106, neck: -0.074, head: 0, shoulderF: 0.559,
            elbowF: 1.065, wristF: 1.466, thighF: -0.105, shinF: -0.436, ankleF: 0.881, toeF: 0.254,
            shoulderB: 0.228, elbowB: 0.733, wristB: 0, thighB: 0.96, shinB: -1.117, ankleB: 0.602,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.143, y: -0.067, roll: 0 }, ikB: { w: 0, x: 0.18, y: -0.137, roll: 0 },
          hands: { F: 'grip', B: 'open' }, expr: 'calm'
        },
        {
          t: 0.25, ease: 'easeInOutSine', hip: { x: -0.008, y: -0.005, rot: 0 },
          angles: {
            spineLower: 0.042, spineMid: 0.035, spineUpper: -0.101, neck: -0.068, head: 0, shoulderF: 0.635,
            elbowF: 0.96, wristF: 1.495, thighF: -0.052, shinF: -0.541, ankleF: 0.881, toeF: 0.254,
            shoulderB: 0.304, elbowB: 0.628, wristB: 0, thighB: 1.012, shinB: -1.222, ankleB: 0.602,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.137, y: -0.076, roll: 0 }, ikB: { w: 0, x: 0.18, y: -0.152, roll: 0 },
          hands: { F: 'grip', B: 'open' }, expr: 'calm'
        },
        {
          t: 0.5, ease: 'easeInOutSine', hip: { x: -0.013, y: -0.008, rot: 0 },
          angles: {
            spineLower: 0.07, spineMid: 0.035, spineUpper: -0.106, neck: -0.074, head: 0, shoulderF: 0.559,
            elbowF: 0.96, wristF: 1.571, thighF: -0.105, shinF: -0.541, ankleF: 0.881, toeF: 0.254,
            shoulderB: 0.228, elbowB: 0.628, wristB: 0, thighB: 0.96, shinB: -1.222, ankleB: 0.602,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.163, y: -0.087, roll: 0 }, ikB: { w: 0, x: 0.157, y: -0.149, roll: 0 },
          hands: { F: 'grip', B: 'open' }, expr: 'calm'
        },
        {
          t: 0.75, ease: 'easeInOutSine', hip: { x: -0.017, y: -0.005, rot: 0 },
          angles: {
            spineLower: 0.098, spineMid: 0.035, spineUpper: -0.11, neck: -0.08, head: 0, shoulderF: 0.483,
            elbowF: 1.065, wristF: 1.543, thighF: -0.157, shinF: -0.436, ankleF: 0.881, toeF: 0.254,
            shoulderB: 0.152, elbowB: 0.733, wristB: 0, thighB: 0.908, shinB: -1.117, ankleB: 0.602,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.171, y: -0.078, roll: 0 }, ikB: { w: 0, x: 0.156, y: -0.133, roll: 0 },
          hands: { F: 'grip', B: 'open' }, expr: 'calm'
        },
        {
          t: 1, ease: 'easeInOutSine', hip: { x: -0.013, y: -0.002, rot: 0 },
          angles: {
            spineLower: 0.07, spineMid: 0.035, spineUpper: -0.106, neck: -0.074, head: 0, shoulderF: 0.559,
            elbowF: 1.065, wristF: 1.466, thighF: -0.105, shinF: -0.436, ankleF: 0.881, toeF: 0.254,
            shoulderB: 0.228, elbowB: 0.733, wristB: 0, thighB: 0.96, shinB: -1.117, ankleB: 0.602,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.143, y: -0.067, roll: 0 }, ikB: { w: 0, x: 0.18, y: -0.137, roll: 0 },
          hands: { F: 'grip', B: 'open' }, expr: 'calm'
        }
      ],
      events: []
    },

    {
      id: 'fly_dash',
      label: 'Fly Dash',
      duration: 0.75,
      loop: true,
      phases: { anticipationEnd: 0, activeEnd: 1 },
      keys: [
        {
          t: 0, ease: 'easeInOutSine', hip: { x: -0.082, y: 0.101, rot: 0 },
          angles: {
            spineLower: -0.559, spineMid: 0.035, spineUpper: -0.055, neck: 0.382, head: 0, shoulderF: -0.922,
            elbowF: 0.716, wristF: -1.086, thighF: -1.012, shinF: -0.297, ankleF: 2.085, toeF: 0.254,
            shoulderB: 1.993, elbowB: 0.663, wristB: 0, thighB: -0.541, shinB: -0.681, ankleB: 2.085,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.489, y: -0.187, roll: 0 }, ikB: { w: 0, x: -0.384, y: -0.078, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.25, ease: 'easeInOutSine', hip: { x: -0.028, y: 0.122, rot: 0 },
          angles: {
            spineLower: -0.611, spineMid: 0.035, spineUpper: -0.048, neck: 0.427, head: 0, shoulderF: -0.824,
            elbowF: 0.611, wristF: -1.096, thighF: -0.96, shinF: -0.401, ankleF: 2.085, toeF: 0.254,
            shoulderB: 2.09, elbowB: 0.559, wristB: 0, thighB: -0.489, shinB: -0.785, ankleB: 2.085,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.431, y: -0.169, roll: 0 }, ikB: { w: 0, x: -0.323, y: -0.062, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.5, ease: 'easeInOutSine', hip: { x: 0.025, y: 0.101, rot: 0 },
          angles: {
            spineLower: -0.663, spineMid: 0.035, spineUpper: -0.041, neck: 0.472, head: 0, shoulderF: -0.831,
            elbowF: 0.611, wristF: -0.981, thighF: -1.012, shinF: -0.401, ankleF: 2.085, toeF: 0.254,
            shoulderB: 2.083, elbowB: 0.559, wristB: 0, thighB: -0.541, shinB: -0.785, ankleB: 2.085,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.386, y: -0.212, roll: 0 }, ikB: { w: 0, x: -0.284, y: -0.1, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.75, ease: 'easeInOutSine', hip: { x: -0.028, y: 0.08, rot: 0 },
          angles: {
            spineLower: -0.611, spineMid: 0.035, spineUpper: -0.048, neck: 0.427, head: 0, shoulderF: -0.929,
            elbowF: 0.716, wristF: -0.972, thighF: -1.065, shinF: -0.297, ankleF: 2.085, toeF: 0.254,
            shoulderB: 1.986, elbowB: 0.663, wristB: 0, thighB: -0.593, shinB: -0.681, ankleB: 2.085,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.444, y: -0.23, roll: 0 }, ikB: { w: 0, x: -0.344, y: -0.116, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 1, ease: 'easeInOutSine', hip: { x: -0.082, y: 0.101, rot: 0 },
          angles: {
            spineLower: -0.559, spineMid: 0.035, spineUpper: -0.055, neck: 0.382, head: 0, shoulderF: -0.922,
            elbowF: 0.716, wristF: -1.086, thighF: -1.012, shinF: -0.297, ankleF: 2.085, toeF: 0.254,
            shoulderB: 1.993, elbowB: 0.663, wristB: 0, thighB: -0.541, shinB: -0.681, ankleB: 2.085,
            toeB: 0.254
          },
          ikF: { w: 0, x: -0.489, y: -0.187, roll: 0 }, ikB: { w: 0, x: -0.384, y: -0.078, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        }
      ],
      events: []
    }
  ];

  for (let i = 0; i < CLIPS.length; i++) {
    Anim.registerClip(CLIPS[i]);
  }

  AHO.ClipsCoreV2 = {
    CLIPS,
    CATEGORIES: Object.freeze({
      locomotion: LOCOMOTION_IDS,
      defense: DEFENSE_IDS
    })
  };
})(window);
