/**
 * js/clips-combat-v2.js — Aether Hero: Origin (Tahap 3B)
 * 11 klip tempur bela diri V2:
 *   - Tangan Kosong (3): unarmed_1, unarmed_2, unarmed_3
 *   - star_staff Andre (4): staff_idle, staff_1, staff_2, staff_3
 *   - scythe Yaya Killer (4): scythe_idle, scythe_1, scythe_2, scythe_3
 *
 * Prinsip: anticipation (easeInBack) -> snap (easeOutExpo) -> recovery (easeOutCubic),
 * leading with the pelvis, 3-segment spine twist, ikWeight + footRoll,
 * dan event wajib (hitOn, hitOff, cancelOn, sfx, smearOn, smearOff) pada 9 serangan.
 * Global namespace: window.AHO.ClipsCombatV2.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const Anim = AHO.AnimV2;

  const UNARMED_IDS = Object.freeze(['unarmed_1', 'unarmed_2', 'unarmed_3']);
  const STAFF_IDS = Object.freeze(['staff_idle', 'staff_1', 'staff_2', 'staff_3']);
  const SCYTHE_IDS = Object.freeze(['scythe_idle', 'scythe_1', 'scythe_2', 'scythe_3']);

  const CLIPS = [
    /* ===================== TANGAN KOSONG (3-HIT COMBO) ===================== */

    /* 1. UNARMED 1 — Jab cepat tangan depan */
    {
      id: 'unarmed_1',
      label: 'Jab (U1)',
      duration: 0.42,
      loop: false,
      phases: { anticipationEnd: 0.22, activeEnd: 0.44 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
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
        },
        {
          t: 0.20,
          ease: 'easeInBack',
          hip: { x: -0.025, y: 0.078, rot: 0.04 },
          angles: {
            spineLower: 0.04, spineMid: 0.02, spineUpper: 0.0,
            neck: -0.06, head: -0.04,
            clavicleF: -0.06, shoulderF: 0.22, elbowF: 1.72,
            clavicleB: 0.16, shoulderB: 0.36, elbowB: 1.92
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.06 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.32 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.34,
          ease: 'easeOutExpo',
          hip: { x: 0.056, y: 0.064, rot: 0.20 },
          angles: {
            spineLower: 0.08, spineMid: 0.10, spineUpper: 0.06,
            neck: -0.20, head: -0.16,
            clavicleF: 0.28, shoulderF: 1.32, elbowF: 0.06, wristF: 0.04,
            clavicleB: -0.04, shoulderB: -0.22, elbowB: 1.95
          },
          ikF: { w: 1, x: 0.178, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.58 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
        },
        {
          t: 0.46,
          ease: 'easeInOutSine',
          hip: { x: 0.048, y: 0.066, rot: 0.18 },
          angles: {
            spineLower: 0.08, spineMid: 0.09, spineUpper: 0.05,
            neck: -0.18, head: -0.14,
            clavicleF: 0.24, shoulderF: 1.24, elbowF: 0.18,
            clavicleB: 0.0, shoulderB: -0.14, elbowB: 1.92
          },
          ikF: { w: 1, x: 0.175, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.52 },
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
        { t: 0.18, type: 'sfx', data: { name: 'whoosh_jab' } },
        { t: 0.22, type: 'smearOn', data: { limb: 'handF', style: 'unarmed' } },
        { t: 0.26, type: 'hitOn', data: { power: 'light' } },
        { t: 0.42, type: 'hitOff', data: {} },
        { t: 0.44, type: 'smearOff', data: {} },
        { t: 0.58, type: 'cancelOn', data: {} }
      ]
    },

    /* 2. UNARMED 2 — Cross / Hook bertenaga dengan putaran pinggul & dada */
    {
      id: 'unarmed_2',
      label: 'Hook (U2)',
      duration: 0.50,
      loop: false,
      phases: { anticipationEnd: 0.26, activeEnd: 0.48 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.072, rot: 0.14 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.11,
            shoulderF: 0.68, elbowF: 1.48,
            shoulderB: 0.22, elbowB: 1.84
          },
          ikF: { w: 1, x: 0.148, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.28 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.24,
          ease: 'easeInBack',
          hip: { x: -0.042, y: 0.095, rot: -0.10 },
          angles: {
            spineLower: -0.02, spineMid: -0.04, spineUpper: -0.02,
            neck: 0.06, head: 0.04,
            clavicleF: -0.10, shoulderF: -0.58, elbowF: 1.38,
            clavicleB: 0.20, shoulderB: 0.54, elbowB: 1.72
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.10 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.42 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.38,
          ease: 'easeOutExpo',
          hip: { x: 0.068, y: 0.072, rot: 0.26 },
          angles: {
            spineLower: 0.12, spineMid: 0.16, spineUpper: 0.10,
            neck: -0.28, head: -0.22,
            clavicleF: 0.32, shoulderF: 1.16, elbowF: 0.46, wristF: 0.16,
            clavicleB: -0.08, shoulderB: -0.42, elbowB: 1.78
          },
          ikF: { w: 1, x: 0.186, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.72 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
        },
        {
          t: 0.54,
          ease: 'easeInOutSine',
          hip: { x: 0.058, y: 0.078, rot: 0.24 },
          angles: {
            spineLower: 0.11, spineMid: 0.14, spineUpper: 0.08,
            neck: -0.24, head: -0.19,
            clavicleF: 0.26, shoulderF: 1.38, elbowF: 0.62,
            clavicleB: -0.04, shoulderB: -0.28, elbowB: 1.78
          },
          ikF: { w: 1, x: 0.182, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.145, y: 0, roll: 0.62 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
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
        { t: 0.20, type: 'sfx', data: { name: 'whoosh_hook' } },
        { t: 0.26, type: 'smearOn', data: { limb: 'handF', style: 'unarmed' } },
        { t: 0.30, type: 'hitOn', data: { power: 'medium' } },
        { t: 0.46, type: 'hitOff', data: {} },
        { t: 0.48, type: 'smearOff', data: {} },
        { t: 0.62, type: 'cancelOn', data: {} }
      ]
    },

    /* 3. UNARMED 3 — Finisher berat: Rising Uppercut melesat */
    {
      id: 'unarmed_3',
      label: 'Upper (U3)',
      duration: 0.68,
      loop: false,
      phases: { anticipationEnd: 0.30, activeEnd: 0.56 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.072, rot: 0.14 },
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
        },
        // Deep coil crouch wind-up
        {
          t: 0.28,
          ease: 'easeInBack',
          hip: { x: 0.015, y: 0.185, rot: 0.32 },
          angles: {
            spineLower: 0.18, spineMid: 0.16, spineUpper: 0.08,
            neck: -0.38, head: -0.32,
            clavicleF: -0.06, shoulderF: -0.24, elbowF: 1.52,
            clavicleB: 0.18, shoulderB: 0.22, elbowB: 1.78
          },
          ikF: { w: 1, x: 0.165, y: 0, roll: 0.06 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.56 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        // EXPLOSIVE rising uppercut!
        {
          t: 0.44,
          ease: 'easeOutExpo',
          hip: { x: 0.055, y: -0.042, rot: -0.12 },
          angles: {
            spineLower: -0.08, spineMid: -0.08, spineUpper: -0.04,
            neck: 0.14, head: 0.10,
            clavicleF: 0.48, shoulderF: 2.38, elbowF: 0.52, wristF: -0.18,
            clavicleB: -0.06, shoulderB: -0.58, elbowB: 1.52,
            thighF: 0.92, shinF: -1.18,
            thighB: -0.22, shinB: -0.32, ankleB: 0.42
          },
          ikF: { w: 0.0, x: 0.16, y: -0.16, roll: 0.0 },
          ikB: { w: 0.25, x: -0.11, y: -0.06, roll: 0.88 },
          hands: { F: 'fist', B: 'claw' },
          expr: 'shout'
        },
        {
          t: 0.56,
          ease: 'easeInOutSine',
          hip: { x: 0.048, y: -0.010, rot: -0.06 },
          angles: {
            spineLower: -0.04, spineMid: -0.04, spineUpper: -0.02,
            neck: 0.08, head: 0.05,
            clavicleF: 0.40, shoulderF: 2.48, elbowF: 0.44,
            clavicleB: -0.02, shoulderB: -0.44, elbowB: 1.56,
            thighF: 0.72, shinF: -0.95
          },
          ikF: { w: 0.35, x: 0.155, y: -0.08, roll: 0.0 },
          ikB: { w: 1.0, x: -0.130, y: 0, roll: 0.48 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'shout'
        },
        {
          t: 0.78,
          ease: 'easeOutCubic',
          hip: { x: 0.012, y: 0.112, rot: 0.18 },
          angles: {
            spineLower: 0.10, spineMid: 0.10, spineUpper: 0.05,
            neck: -0.22, head: -0.16,
            clavicleF: 0.18, shoulderF: 0.78, elbowF: 1.48,
            clavicleB: 0.12, shoulderB: 0.24, elbowB: 1.82
          },
          ikF: { w: 1, x: 0.155, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.28 },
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
        { t: 0.26, type: 'sfx', data: { name: 'whoosh_heavy' } },
        { t: 0.30, type: 'smearOn', data: { limb: 'handF', style: 'unarmed' } },
        { t: 0.34, type: 'hitOn', data: { power: 'heavy' } },
        { t: 0.54, type: 'hitOff', data: {} },
        { t: 0.56, type: 'smearOff', data: {} },
        { t: 0.74, type: 'step', data: { foot: 'F' } },
        { t: 0.78, type: 'cancelOn', data: {} }
      ]
    },

    /* ===================== STAR_STAFF — ANDRE (4 KLIP) ===================== */

    /* 4. STAFF IDLE — kuda-kuda tenang & berwibawa memegang star_staff */
    {
      id: 'staff_idle',
      label: 'Staff Idle',
      duration: 1.8,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 0.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.042, rot: 0.04 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.06, head: -0.04,
            clavicleF: 0.08, shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            clavicleB: 0.04, shoulderB: -0.14, elbowB: 0.42, wristB: 0.0
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.14 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'calm'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.006, y: 0.052, rot: 0.05 },
          angles: {
            spineLower: 0.04, spineMid: 0.05, spineUpper: 0.03,
            neck: -0.08, head: -0.05,
            clavicleF: 0.14, shoulderF: 0.62, elbowF: 0.94, wristF: 1.20,
            clavicleB: 0.08, shoulderB: -0.10, elbowB: 0.48, wristB: 0.0
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.18 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'calm'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.042, rot: 0.04 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.06, head: -0.04,
            clavicleF: 0.08, shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            clavicleB: 0.04, shoulderB: -0.14, elbowB: 0.42, wristB: 0.0
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.14 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'calm'
        }
      ],
      events: []
    },

    /* 5. STAFF 1 — Tusukan horizontal cepat ke depan */
    {
      id: 'staff_1',
      label: 'Staff 1',
      duration: 0.54,
      loop: false,
      phases: { anticipationEnd: 0.26, activeEnd: 0.48 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.048, rot: 0.06 },
          angles: {
            spineLower: 0.04, spineMid: 0.04, spineUpper: 0.02,
            neck: -0.08, head: -0.06,
            shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            shoulderB: -0.14, elbowB: 0.42
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.16 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'focus'
        },
        // Draw back low along hip
        {
          t: 0.24,
          ease: 'easeInBack',
          hip: { x: -0.046, y: 0.072, rot: -0.02 },
          angles: {
            spineLower: 0.04, spineMid: 0.02, spineUpper: 0.0,
            neck: -0.02, head: -0.02,
            clavicleF: -0.08, shoulderF: 0.08, elbowF: 1.48, wristF: -0.06,
            shoulderB: -0.32, elbowB: 1.25
          },
          ikF: { w: 1, x: 0.135, y: 0, roll: 0.08 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.34 },
          hands: { F: 'grip', B: 'open' },
          expr: 'focus'
        },
        // Explosive forward staff thrust!
        {
          t: 0.38,
          ease: 'easeOutExpo',
          hip: { x: 0.078, y: 0.082, rot: 0.22 },
          angles: {
            spineLower: 0.10, spineMid: 0.12, spineUpper: 0.06,
            neck: -0.24, head: -0.20,
            clavicleF: 0.30, shoulderF: 1.12, elbowF: 0.10, wristF: 0.46,
            shoulderB: -0.52, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.195, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.155, y: 0, roll: 0.68 },
          hands: { F: 'grip', B: 'open' },
          expr: 'shout'
        },
        {
          t: 0.56,
          ease: 'easeInOutSine',
          hip: { x: 0.062, y: 0.072, rot: 0.18 },
          angles: {
            spineLower: 0.08, spineMid: 0.10, spineUpper: 0.05,
            neck: -0.18, head: -0.15,
            shoulderF: 0.96, elbowF: 0.28, wristF: 0.28,
            shoulderB: -0.38, elbowB: 0.92
          },
          ikF: { w: 1, x: 0.182, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.52 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.042, rot: 0.04 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.06, head: -0.04,
            clavicleF: 0.08, shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            clavicleB: 0.04, shoulderB: -0.14, elbowB: 0.42
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.14 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'calm'
        }
      ],
      events: [
        { t: 0.22, type: 'sfx', data: { name: 'staff_thrust' } },
        { t: 0.26, type: 'smearOn', data: { limb: 'weapon', style: 'star_staff' } },
        { t: 0.30, type: 'hitOn', data: { power: 'medium' } },
        { t: 0.46, type: 'hitOff', data: {} },
        { t: 0.48, type: 'smearOff', data: {} },
        { t: 0.62, type: 'cancelOn', data: {} }
      ]
    },

    /* 6. STAFF 2 — Ayunan balik menyilang dengan putaran pinggul */
    {
      id: 'staff_2',
      label: 'Staff 2',
      duration: 0.62,
      loop: false,
      phases: { anticipationEnd: 0.28, activeEnd: 0.52 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.052, rot: 0.08 },
          angles: {
            spineLower: 0.04, spineMid: 0.05, spineUpper: 0.02,
            neck: -0.08, head: -0.06,
            shoulderF: 0.62, elbowF: 0.88, wristF: 1.15,
            shoulderB: -0.18, elbowB: 0.62
          },
          ikF: { w: 1, x: 0.132, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.132, y: 0, roll: 0.18 },
          hands: { F: 'grip', B: 'open' },
          expr: 'focus'
        },
        // Wind high back across shoulders
        {
          t: 0.26,
          ease: 'easeInBack',
          hip: { x: -0.048, y: 0.082, rot: -0.14 },
          angles: {
            spineLower: -0.04, spineMid: -0.06, spineUpper: -0.04,
            neck: 0.12, head: 0.10,
            clavicleF: 0.24, shoulderF: 2.38, elbowF: 0.65, wristF: 0.42,
            shoulderB: -0.35, elbowB: 1.38
          },
          ikF: { w: 1, x: 0.135, y: 0, roll: 0.12 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.44 },
          hands: { F: 'grip', B: 'open' },
          expr: 'focus'
        },
        // Wide cross sweep forward!
        {
          t: 0.42,
          ease: 'easeOutExpo',
          hip: { x: 0.072, y: 0.076, rot: 0.26 },
          angles: {
            spineLower: 0.12, spineMid: 0.14, spineUpper: 0.08,
            neck: -0.26, head: -0.22,
            clavicleF: 0.26, shoulderF: 1.24, elbowF: 0.16, wristF: 0.68,
            shoulderB: -0.68, elbowB: 0.88
          },
          ikF: { w: 1, x: 0.188, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.72 },
          hands: { F: 'grip', B: 'open' },
          expr: 'shout'
        },
        {
          t: 0.60,
          ease: 'easeInOutSine',
          hip: { x: 0.056, y: 0.068, rot: 0.20 },
          angles: {
            spineLower: 0.09, spineMid: 0.10, spineUpper: 0.06,
            neck: -0.20, head: -0.16,
            shoulderF: 0.88, elbowF: 0.44, wristF: 0.56,
            shoulderB: -0.45, elbowB: 0.78
          },
          ikF: { w: 1, x: 0.175, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.145, y: 0, roll: 0.48 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.042, rot: 0.04 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.06, head: -0.04,
            clavicleF: 0.08, shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            clavicleB: 0.04, shoulderB: -0.14, elbowB: 0.42
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.14 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'calm'
        }
      ],
      events: [
        { t: 0.24, type: 'sfx', data: { name: 'staff_sweep' } },
        { t: 0.28, type: 'smearOn', data: { limb: 'weapon', style: 'star_staff' } },
        { t: 0.32, type: 'hitOn', data: { power: 'medium' } },
        { t: 0.50, type: 'hitOff', data: {} },
        { t: 0.52, type: 'smearOff', data: {} },
        { t: 0.66, type: 'cancelOn', data: {} }
      ]
    },

    /* 7. STAFF 3 — Hantaman overhead berat dari atas ke bawah */
    {
      id: 'staff_3',
      label: 'Staff 3',
      duration: 0.78,
      loop: false,
      phases: { anticipationEnd: 0.34, activeEnd: 0.58 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.046, rot: 0.04 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.06, head: -0.04,
            shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            shoulderB: -0.14, elbowB: 0.42
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.14 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'focus'
        },
        // Dramatic high overhead wind-up!
        {
          t: 0.32,
          ease: 'easeInBack',
          hip: { x: -0.042, y: 0.015, rot: -0.14 },
          angles: {
            spineLower: -0.06, spineMid: -0.08, spineUpper: -0.06,
            neck: 0.14, head: 0.12,
            clavicleF: 0.42, shoulderF: 2.86, elbowF: 0.38, wristF: 0.52,
            clavicleB: 0.28, shoulderB: 2.52, elbowB: 0.62
          },
          ikF: { w: 1, x: 0.132, y: 0, roll: 0.34 },
          ikB: { w: 1, x: -0.138, y: 0, roll: 0.54 },
          hands: { F: 'grip', B: 'open' },
          expr: 'focus'
        },
        // MASSIVE overhead slam downward!
        {
          t: 0.48,
          ease: 'easeOutExpo',
          hip: { x: 0.072, y: 0.132, rot: 0.34 },
          angles: {
            spineLower: 0.16, spineMid: 0.18, spineUpper: 0.10,
            neck: -0.36, head: -0.30,
            clavicleF: 0.22, shoulderF: 0.88, elbowF: 0.12, wristF: -0.86,
            clavicleB: -0.08, shoulderB: -0.62, elbowB: 0.88
          },
          ikF: { w: 1, x: 0.192, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.162, y: 0, roll: 0.72 },
          hands: { F: 'grip', B: 'open' },
          expr: 'shout'
        },
        {
          t: 0.62,
          ease: 'easeInOutSine',
          hip: { x: 0.065, y: 0.142, rot: 0.32 },
          angles: {
            spineLower: 0.16, spineMid: 0.16, spineUpper: 0.08,
            neck: -0.34, head: -0.28,
            shoulderF: 0.82, elbowF: 0.18, wristF: -0.74,
            shoulderB: -0.52, elbowB: 0.86
          },
          ikF: { w: 1, x: 0.192, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.160, y: 0, roll: 0.68 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'shout'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.042, rot: 0.04 },
          angles: {
            spineLower: 0.03, spineMid: 0.03, spineUpper: 0.02,
            neck: -0.06, head: -0.04,
            clavicleF: 0.08, shoulderF: 0.58, elbowF: 0.96, wristF: 1.24,
            clavicleB: 0.04, shoulderB: -0.14, elbowB: 0.42
          },
          ikF: { w: 1, x: 0.125, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.14 },
          hands: { F: 'grip', B: 'relaxed' },
          expr: 'calm'
        }
      ],
      events: [
        { t: 0.30, type: 'sfx', data: { name: 'staff_slam' } },
        { t: 0.34, type: 'smearOn', data: { limb: 'weapon', style: 'star_staff' } },
        { t: 0.38, type: 'hitOn', data: { power: 'heavy' } },
        { t: 0.56, type: 'hitOff', data: {} },
        { t: 0.58, type: 'smearOff', data: {} },
        { t: 0.72, type: 'cancelOn', data: {} }
      ]
    },

    /* ===================== SCYTHE — YAYA KILLER (4 KLIP) ===================== */

    /* 8. SCYTHE IDLE — kuda-kuda lincah & agresif memegang scythe */
    {
      id: 'scythe_idle',
      label: 'Scythe Idle',
      duration: 1.7,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 0.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.12, shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            clavicleB: 0.08, shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.018, y: 0.086, rot: 0.14 },
          angles: {
            spineLower: 0.08, spineMid: 0.08, spineUpper: 0.05,
            neck: -0.16, head: -0.12,
            clavicleF: 0.18, shoulderF: 0.58, elbowF: 0.88, wristF: 1.20,
            clavicleB: 0.12, shoulderB: -0.18, elbowB: 1.12
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.30 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.12, shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            clavicleB: 0.08, shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: []
    },

    /* 9. SCYTHE 1 — Tebasan diagonal cepat dari atas-depan ke bawah */
    {
      id: 'scythe_1',
      label: 'Scythe 1',
      duration: 0.54,
      loop: false,
      phases: { anticipationEnd: 0.26, activeEnd: 0.48 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        // High coil anticipation
        {
          t: 0.24,
          ease: 'easeInBack',
          hip: { x: -0.042, y: 0.068, rot: -0.08 },
          angles: {
            spineLower: -0.02, spineMid: -0.04, spineUpper: -0.02,
            neck: 0.08, head: 0.06,
            clavicleF: 0.34, shoulderF: 2.46, elbowF: 0.58, wristF: 0.42,
            shoulderB: -0.42, elbowB: 1.38
          },
          ikF: { w: 1, x: 0.148, y: 0, roll: 0.12 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.44 },
          hands: { F: 'grip', B: 'claw' },
          expr: 'focus'
        },
        // Fast diagonal reap down-forward!
        {
          t: 0.38,
          ease: 'easeOutExpo',
          hip: { x: 0.072, y: 0.108, rot: 0.28 },
          angles: {
            spineLower: 0.14, spineMid: 0.15, spineUpper: 0.08,
            neck: -0.32, head: -0.26,
            clavicleF: 0.22, shoulderF: 0.94, elbowF: 0.16, wristF: -0.84,
            shoulderB: -0.68, elbowB: 0.92
          },
          ikF: { w: 1, x: 0.188, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.156, y: 0, roll: 0.72 },
          hands: { F: 'grip', B: 'claw' },
          expr: 'shout'
        },
        {
          t: 0.56,
          ease: 'easeInOutSine',
          hip: { x: 0.056, y: 0.102, rot: 0.22 },
          angles: {
            spineLower: 0.11, spineMid: 0.12, spineUpper: 0.06,
            neck: -0.24, head: -0.20,
            shoulderF: 0.78, elbowF: 0.38, wristF: 0.12,
            shoulderB: -0.48, elbowB: 0.96
          },
          ikF: { w: 1, x: 0.175, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.48 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.12, shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            clavicleB: 0.08, shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.22, type: 'sfx', data: { name: 'scythe_slash' } },
        { t: 0.26, type: 'smearOn', data: { limb: 'weapon', style: 'scythe' } },
        { t: 0.30, type: 'hitOn', data: { power: 'medium' } },
        { t: 0.46, type: 'hitOff', data: {} },
        { t: 0.48, type: 'smearOff', data: {} },
        { t: 0.62, type: 'cancelOn', data: {} }
      ]
    },

    /* 10. SCYTHE 2 — Ayunan kait mendatar lebar berjangkauan panjang */
    {
      id: 'scythe_2',
      label: 'Scythe 2',
      duration: 0.62,
      loop: false,
      phases: { anticipationEnd: 0.28, activeEnd: 0.52 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.076, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        // Draw scythe far back-low
        {
          t: 0.26,
          ease: 'easeInBack',
          hip: { x: -0.056, y: 0.108, rot: -0.08 },
          angles: {
            spineLower: 0.02, spineMid: -0.02, spineUpper: -0.02,
            neck: 0.08, head: 0.06,
            clavicleF: -0.08, shoulderF: -0.58, elbowF: 0.96, wristF: -0.12,
            shoulderB: 0.42, elbowB: 1.52
          },
          ikF: { w: 1, x: 0.148, y: 0, roll: 0.14 },
          ikB: { w: 1, x: -0.156, y: 0, roll: 0.48 },
          hands: { F: 'grip', B: 'open' },
          expr: 'focus'
        },
        // Long-reach horizontal hook reap!
        {
          t: 0.42,
          ease: 'easeOutExpo',
          hip: { x: 0.084, y: 0.092, rot: 0.26 },
          angles: {
            spineLower: 0.12, spineMid: 0.14, spineUpper: 0.08,
            neck: -0.28, head: -0.22,
            clavicleF: 0.34, shoulderF: 1.24, elbowF: 0.08, wristF: 0.76,
            shoulderB: -0.78, elbowB: 0.82
          },
          ikF: { w: 1, x: 0.198, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.160, y: 0, roll: 0.78 },
          hands: { F: 'grip', B: 'claw' },
          expr: 'shout'
        },
        {
          t: 0.60,
          ease: 'easeInOutSine',
          hip: { x: 0.068, y: 0.086, rot: 0.20 },
          angles: {
            spineLower: 0.09, spineMid: 0.10, spineUpper: 0.05,
            neck: -0.20, head: -0.16,
            shoulderF: 1.06, elbowF: 0.28, wristF: 0.35,
            shoulderB: -0.52, elbowB: 0.88
          },
          ikF: { w: 1, x: 0.182, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.52 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.12, shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            clavicleB: 0.08, shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.24, type: 'sfx', data: { name: 'scythe_sweep' } },
        { t: 0.28, type: 'smearOn', data: { limb: 'weapon', style: 'scythe' } },
        { t: 0.32, type: 'hitOn', data: { power: 'medium' } },
        { t: 0.50, type: 'hitOff', data: {} },
        { t: 0.52, type: 'smearOff', data: {} },
        { t: 0.68, type: 'cancelOn', data: {} }
      ]
    },

    /* 11. SCYTHE 3 — Finisher melompat berputar / tebasan sabit dramatis */
    {
      id: 'scythe_3',
      label: 'Scythe 3',
      duration: 0.84,
      loop: false,
      phases: { anticipationEnd: 0.26, activeEnd: 0.60 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        // Deep crouch spring coil
        {
          t: 0.22,
          ease: 'easeInBack',
          hip: { x: -0.028, y: 0.188, rot: 0.26 },
          angles: {
            spineLower: 0.16, spineMid: 0.14, spineUpper: 0.08,
            neck: -0.32, head: -0.26,
            clavicleF: 0.28, shoulderF: 2.38, elbowF: 0.72, wristF: 0.62,
            shoulderB: -0.24, elbowB: 1.48
          },
          ikF: { w: 1, x: 0.155, y: 0, roll: 0.08 },
          ikB: { w: 1, x: -0.145, y: 0, roll: 0.58 },
          hands: { F: 'grip', B: 'open' },
          expr: 'focus'
        },
        // Mid-air leaping crescent cleave!
        {
          t: 0.44,
          ease: 'easeOutExpo',
          hip: { x: 0.032, y: -0.155, rot: 0.18 },
          angles: {
            spineLower: 0.10, spineMid: 0.14, spineUpper: 0.10,
            neck: -0.24, head: -0.18,
            clavicleF: 0.36, shoulderF: 1.46, elbowF: 0.14, wristF: -0.94,
            clavicleB: -0.08, shoulderB: -0.84, elbowB: 0.68,
            thighF: 1.38, shinF: -1.68, ankleF: 0.28,
            thighB: -0.32, shinB: -0.88, ankleB: 0.34
          },
          ikF: { w: 0.0, x: 0.12, y: -0.28, roll: 0.0 },
          ikB: { w: 0.0, x: -0.12, y: -0.22, roll: 0.0 },
          hands: { F: 'grip', B: 'claw' },
          expr: 'shout'
        },
        {
          t: 0.58,
          ease: 'easeInOutSine',
          hip: { x: 0.055, y: -0.045, rot: 0.26 },
          angles: {
            spineLower: 0.14, spineMid: 0.15, spineUpper: 0.08,
            neck: -0.30, head: -0.22,
            shoulderF: 0.92, elbowF: 0.24, wristF: -0.78,
            shoulderB: -0.72, elbowB: 0.78,
            thighF: 0.88, shinF: -1.12,
            thighB: -0.18, shinB: -0.52
          },
          ikF: { w: 0.0, x: 0.16, y: -0.12, roll: 0.0 },
          ikB: { w: 0.15, x: -0.14, y: -0.08, roll: 0.0 },
          hands: { F: 'grip', B: 'claw' },
          expr: 'shout'
        },
        // Cushioned assassin landing
        {
          t: 0.78,
          ease: 'easeOutCubic',
          hip: { x: 0.032, y: 0.142, rot: 0.24 },
          angles: {
            spineLower: 0.14, spineMid: 0.12, spineUpper: 0.06,
            neck: -0.28, head: -0.22,
            shoulderF: 0.62, elbowF: 0.72, wristF: 0.65,
            shoulderB: -0.32, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.168, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.42 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.01, y: 0.072, rot: 0.12 },
          angles: {
            spineLower: 0.06, spineMid: 0.07, spineUpper: 0.04,
            neck: -0.14, head: -0.10,
            clavicleF: 0.12, shoulderF: 0.54, elbowF: 0.92, wristF: 1.24,
            clavicleB: 0.08, shoulderB: -0.22, elbowB: 1.05
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.148, y: 0, roll: 0.24 },
          hands: { F: 'grip', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.22, type: 'sfx', data: { name: 'scythe_leap' } },
        { t: 0.26, type: 'smearOn', data: { limb: 'weapon', style: 'scythe' } },
        { t: 0.30, type: 'hitOn', data: { power: 'heavy' } },
        { t: 0.56, type: 'hitOff', data: {} },
        { t: 0.60, type: 'smearOff', data: {} },
        { t: 0.76, type: 'step', data: { foot: 'F', heavy: true } },
        { t: 0.78, type: 'cancelOn', data: {} }
      ]
    },

    /* Di-port dari pose studio v9_2 (samplePose) ke sudut SkeletonV2. */
    {
      id: 'spin_slash',
      label: 'Spin Slash',
      duration: 0.8,
      loop: false,
      phases: { anticipationEnd: 0.38, activeEnd: 0.66 },
      keys: [
        {
          t: 0, ease: 'easeInOutSine', hip: { x: -0.006, y: 0.109, rot: 0 },
          angles: {
            spineLower: 0.122, spineMid: 0.017, spineUpper: 0.113, neck: -0.223, head: 0, shoulderF: -0.13,
            elbowF: 1.78, wristF: 0.409, thighF: 0.981, shinF: -1.112, ankleF: -0.254, toeF: 0.254,
            shoulderB: 0.55, elbowB: 1.571, wristB: 0, thighB: 0.036, shinB: -1.018, ankleB: -0.254,
            toeB: 0.254
          },
          ikF: { w: 1, x: 0.196, y: 0, roll: 0 }, ikB: { w: 1, x: -0.177, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.12, ease: 'easeInOutSine', hip: { x: -0.025, y: 0.14, rot: 0 },
          angles: {
            spineLower: -0.018, spineMid: -0.043, spineUpper: 0.143, neck: -0.113, head: 0, shoulderF: -0.583,
            elbowF: 2.021, wristF: 0.941, thighF: 1.16, shinF: -1.279, ankleF: -0.133, toeF: 0.133,
            shoulderB: 0.901, elbowB: 1.511, wristB: 0, thighB: 0.189, shinB: -1.314, ankleB: -0.254,
            toeB: 0.254
          },
          ikF: { w: 1, x: 0.199, y: 0, roll: 0 }, ikB: { w: 1, x: -0.177, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.22, ease: 'easeInOutSine', hip: { x: -0.039, y: 0.163, rot: 0 },
          angles: {
            spineLower: -0.122, spineMid: -0.087, spineUpper: 0.166, neck: -0.031, head: 0, shoulderF: -0.916,
            elbowF: 2.199, wristF: 1.352, thighF: 1.283, shinF: -1.37, ankleF: -0.044, toeF: 0.044,
            shoulderB: 1.16, elbowB: 1.466, wristB: 0, thighB: 0.286, shinB: -1.499, ankleB: -0.254,
            toeB: 0.254
          },
          ikF: { w: 1, x: 0.202, y: 0, roll: 0 }, ikB: { w: 1, x: -0.177, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.34, ease: 'easeInOutSine', hip: { x: -0.018, y: 0.13, rot: 0 },
          angles: {
            spineLower: 0.06, spineMid: 0.007, spineUpper: 0.054, neck: -0.138, head: 0, shoulderF: -0.086,
            elbowF: 1.464, wristF: 0.637, thighF: 1.108, shinF: -1.243, ankleF: -0.161, toeF: 0.161,
            shoulderB: 0.744, elbowB: 1.499, wristB: 0, thighB: 0.168, shinB: -1.283, ankleB: -0.119,
            toeB: 0.119
          },
          ikF: { w: 1, x: 0.198, y: 0, roll: 0 }, ikB: { w: 1, x: -0.173, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'shout'
        },
        {
          t: 0.46, ease: 'easeInOutSine', hip: { x: 0.02, y: 0.101, rot: 0 },
          angles: {
            spineLower: 0.255, spineMid: 0.121, spineUpper: -0.124, neck: -0.223, head: 0, shoulderF: 0.995,
            elbowF: 0.344, wristF: -0.215, thighF: 0.931, shinF: -1.145, ankleF: -0.254, toeF: 0.254,
            shoulderB: -0.04, elbowB: 1.378, wristB: 0, thighB: 0.012, shinB: -1.051, ankleB: 0.131,
            toeB: -0.131
          },
          ikF: { w: 1, x: 0.196, y: 0, roll: 0 }, ikB: { w: 1, x: -0.163, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'shout'
        },
        {
          t: 0.55, ease: 'easeInOutSine', hip: { x: 0.031, y: 0.118, rot: 0 },
          angles: {
            spineLower: 0.279, spineMid: 0.14, spineUpper: -0.055, neck: -0.285, head: 0, shoulderF: 1.085,
            elbowF: -0.074, wristF: -0.224, thighF: 0.992, shinF: -1.295, ankleF: -0.254, toeF: 0.254,
            shoulderB: -0.412, elbowB: 1.293, wristB: 0, thighB: 0.02, shinB: -1.155, ankleB: 0.2,
            toeB: -0.2
          },
          ikF: { w: 1, x: 0.196, y: 0, roll: 0 }, ikB: { w: 1, x: -0.16, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'shout'
        },
        {
          t: 0.68, ease: 'easeInOutSine', hip: { x: 0.032, y: 0.139, rot: 0 },
          angles: {
            spineLower: 0.267, spineMid: 0.13, spineUpper: 0.091, neck: -0.356, head: 0, shoulderF: 0.859,
            elbowF: -0.124, wristF: 0.006, thighF: 1.079, shinF: -1.43, ankleF: -0.254, toeF: 0.254,
            shoulderB: -0.54, elbowB: 1.292, wristB: 0, thighB: 0.047, shinB: -1.273, ankleB: 0.165,
            toeB: -0.165
          },
          ikF: { w: 1, x: 0.196, y: 0, roll: 0 }, ikB: { w: 1, x: -0.162, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'shout'
        },
        {
          t: 0.84, ease: 'easeInOutSine', hip: { x: 0.013, y: 0.121, rot: 0 },
          angles: {
            spineLower: 0.179, spineMid: 0.061, spineUpper: 0.109, neck: -0.277, head: 0, shoulderF: 0.251,
            elbowF: 1.03, wristF: 0.237, thighF: 1.025, shinF: -1.262, ankleF: -0.254, toeF: 0.254,
            shoulderB: 0.026, elbowB: 1.431, wristB: 0, thighB: 0.029, shinB: -1.118, ankleB: -0.09,
            toeB: 0.09
          },
          ikF: { w: 1, x: 0.196, y: 0, roll: 0 }, ikB: { w: 1, x: -0.172, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 1, ease: 'easeInOutSine', hip: { x: -0.006, y: 0.109, rot: 0 },
          angles: {
            spineLower: 0.122, spineMid: 0.017, spineUpper: 0.113, neck: -0.223, head: 0, shoulderF: -0.13,
            elbowF: 1.78, wristF: 0.409, thighF: 0.981, shinF: -1.112, ankleF: -0.254, toeF: 0.254,
            shoulderB: 0.55, elbowB: 1.571, wristB: 0, thighB: 0.036, shinB: -1.018, ankleB: -0.254,
            toeB: 0.254
          },
          ikF: { w: 1, x: 0.196, y: 0, roll: 0 }, ikB: { w: 1, x: -0.177, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        }
      ],
      events: [
        { t: 0.3, type: 'sfx', data: { name: 'whoosh_heavy' } },
        { t: 0.36, type: 'smearOn', data: { limb: 'handF' } },
        { t: 0.4, type: 'hitOn', data: { power: 'heavy' } },
        { t: 0.66, type: 'hitOff', data: {} },
        { t: 0.68, type: 'smearOff', data: {} },
        { t: 0.86, type: 'cancelOn', data: {} }
      ]
    },

    {
      id: 'salto_flip',
      label: 'Salto',
      duration: 0.75,
      loop: false,
      roll: [0.2, 0.84],
      phases: { anticipationEnd: 0.2, activeEnd: 0.84 },
      keys: [
        {
          t: 0, ease: 'easeInOutSine', hip: { x: 0, y: 0.122, rot: 0 },
          angles: {
            spineLower: 0.209, spineMid: -0.07, spineUpper: 0.133, neck: -0.208, head: 0, shoulderF: -0.098,
            elbowF: 1.798, wristF: 0.209, thighF: 1, shinF: -1.324, ankleF: -0.254, toeF: 0.254,
            shoulderB: 0.355, elbowB: 1.553, wristB: 0, thighB: 0.21, shinB: -1.226, ankleB: -0.254,
            toeB: 0.254
          },
          ikF: { w: 1, x: 0.161, y: 0, roll: 0 }, ikB: { w: 1, x: -0.135, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.11, ease: 'easeInOutSine', hip: { x: 0, y: 0.246, rot: 0 },
          angles: {
            spineLower: 0.349, spineMid: 0.314, spineUpper: 0.076, neck: -0.604, head: 0, shoulderF: -1.244,
            elbowF: 1.536, wristF: 1.151, thighF: 1.564, shinF: -2.031, ankleF: -0.062, toeF: 0.062,
            shoulderB: -0.529, elbowB: 1.484, wristB: 0, thighB: 0.419, shinB: -2.013, ankleB: 0.095,
            toeB: -0.095
          },
          ikF: { w: 1, x: 0.167, y: 0, roll: 0 }, ikB: { w: 1, x: -0.122, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.2, ease: 'easeInOutSine', hip: { x: 0, y: 0.03, rot: 0 },
          angles: {
            spineLower: 0.209, spineMid: -0.07, spineUpper: 0.133, neck: -0.208, head: 0, shoulderF: 0.565,
            elbowF: 1.361, wristF: -0.018, thighF: 0.61, shinF: -0.773, ankleF: 0.061, toeF: -0.061,
            shoulderB: 0.774, elbowB: 1.344, wristB: 0, thighB: 0.259, shinB: -0.794, ankleB: 0.061,
            toeB: -0.061
          },
          ikF: { w: 0, x: 0.134, y: -0.013, roll: 0 }, ikB: { w: 0, x: -0.045, y: -0.013, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.3, ease: 'easeInOutSine', hip: { x: 0, y: -0.191, rot: 0 },
          angles: {
            spineLower: 0.286, spineMid: 0.083, spineUpper: 0.177, neck: -0.262, head: 0, shoulderF: 0.081,
            elbowF: 0.845, wristF: 1.017, thighF: 1.445, shinF: -1.721, ankleF: 0.29, toeF: 0.159,
            shoulderB: 0.329, elbowB: 0.799, wristB: 0, thighB: 1.09, shinB: -1.645, ankleB: 0.29,
            toeB: 0.159
          },
          ikF: { w: 0, x: 0.206, y: -0.401, roll: 0 }, ikB: { w: 0, x: 0.099, y: -0.355, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.45, ease: 'easeInOutSine', hip: { x: 0, y: -0.368, rot: 0 },
          angles: {
            spineLower: 0.349, spineMid: 0.209, spineUpper: 0.213, neck: -0.306, head: 0, shoulderF: -0.318,
            elbowF: 0.419, wristF: 1.879, thighF: 2.129, shinF: -2.496, ankleF: 0.479, toeF: 0.341,
            shoulderB: -0.039, elbowB: 0.349, wristB: 0, thighB: 1.78, shinB: -2.356, ankleB: 0.479,
            toeB: 0.341
          },
          ikF: { w: 0, x: 0.152, y: -0.738, roll: 0 }, ikB: { w: 0, x: 0.116, y: -0.693, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.6, ease: 'easeInOutSine', hip: { x: 0, y: -0.362, rot: 0 },
          angles: {
            spineLower: 0.349, spineMid: 0.209, spineUpper: 0.213, neck: -0.306, head: 0, shoulderF: -0.318,
            elbowF: 0.419, wristF: 1.879, thighF: 2.129, shinF: -2.496, ankleF: 0.479, toeF: 0.341,
            shoulderB: -0.039, elbowB: 0.349, wristB: 0, thighB: 1.78, shinB: -2.356, ankleB: 0.479,
            toeB: 0.341
          },
          ikF: { w: 0, x: 0.152, y: -0.732, roll: 0 }, ikB: { w: 0, x: 0.116, y: -0.687, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.72, ease: 'easeInOutSine', hip: { x: 0, y: -0.224, rot: 0 },
          angles: {
            spineLower: 0.311, spineMid: 0.133, spineUpper: 0.192, neck: -0.279, head: 0, shoulderF: -0.076,
            elbowF: 0.677, wristF: 1.368, thighF: 1.715, shinF: -2.027, ankleF: 0.365, toeF: 0.231,
            shoulderB: 0.184, elbowB: 0.622, wristB: 0, thighB: 1.362, shinB: -1.924, ankleB: 0.365,
            toeB: 0.231
          },
          ikF: { w: 0, x: 0.198, y: -0.5, roll: 0 }, ikB: { w: 0, x: 0.119, y: -0.45, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.84, ease: 'easeInOutSine', hip: { x: 0, y: 0.03, rot: 0 },
          angles: {
            spineLower: 0.209, spineMid: -0.07, spineUpper: 0.133, neck: -0.208, head: 0, shoulderF: 0.565,
            elbowF: 1.361, wristF: -0.018, thighF: 0.61, shinF: -0.773, ankleF: 0.061, toeF: -0.061,
            shoulderB: 0.774, elbowB: 1.344, wristB: 0, thighB: 0.259, shinB: -0.794, ankleB: 0.061,
            toeB: -0.061
          },
          ikF: { w: 0, x: 0.134, y: -0.013, roll: 0 }, ikB: { w: 0, x: -0.045, y: -0.013, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 0.92, ease: 'easeInOutSine', hip: { x: 0, y: 0.242, rot: 0 },
          angles: {
            spineLower: 0.346, spineMid: 0.307, spineUpper: 0.077, neck: -0.597, head: 0, shoulderF: -1.212,
            elbowF: 1.533, wristF: 1.13, thighF: 1.546, shinF: -2.016, ankleF: -0.059, toeF: 0.059,
            shoulderB: -0.506, elbowB: 1.481, wristB: 0, thighB: 0.426, shinB: -2.001, ankleB: 0.095,
            toeB: -0.095
          },
          ikF: { w: 1, x: 0.166, y: 0, roll: 0 }, ikB: { w: 1, x: -0.121, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        },
        {
          t: 1, ease: 'easeInOutSine', hip: { x: 0, y: 0.122, rot: 0 },
          angles: {
            spineLower: 0.209, spineMid: -0.07, spineUpper: 0.133, neck: -0.208, head: 0, shoulderF: -0.098,
            elbowF: 1.798, wristF: 0.209, thighF: 1, shinF: -1.324, ankleF: -0.254, toeF: 0.254,
            shoulderB: 0.355, elbowB: 1.553, wristB: 0, thighB: 0.21, shinB: -1.226, ankleB: -0.254,
            toeB: 0.254
          },
          ikF: { w: 1, x: 0.161, y: 0, roll: 0 }, ikB: { w: 1, x: -0.135, y: 0, roll: 0 },
          hands: { F: 'grip', B: 'fist' }, expr: 'focus'
        }
      ],
      events: [
        { t: 0.16, type: 'sfx', data: { name: 'kip_up' } },
        { t: 0.86, type: 'step', data: { foot: 'F', heavy: true } }
      ]
    },

    /* Tendangan tempur: pose kick_snap, tidak loop, dengan jendela serang. */
    {
      id: 'kick_front',
      label: 'Kick',
      duration: 0.62,
      loop: false,
      phases: { anticipationEnd: 0.28, activeEnd: 0.56 },
      keys: [
        // Guard start
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.048, rot: 0.08 },
          angles: {
            spineLower: 0.05,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.10,
            head: -0.07,
            shoulderF: 0.56,
            elbowF: 1.56,
            shoulderB: 0.16,
            elbowB: 1.84,
            thighF: 0.25,
            shinF: -0.35
          },
          ikF: { w: 1, x: 0.118, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.118, y: 0, roll: 0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        // Anticipation: weight back, chamber knee high (FK transitions in)
        {
          t: 0.24,
          ease: 'easeInBack',
          hip: { x: -0.055, y: 0.062, rot: -0.12 },
          angles: {
            spineLower: 0.04,
            spineMid: 0.08,
            spineUpper: 0.08,
            neck: -0.04,
            head: -0.02,
            shoulderF: 0.85,
            elbowF: 1.25,
            shoulderB: -0.15,
            elbowB: 1.72,
            thighF: 1.62,
            shinF: -1.85,
            ankleF: 0.28
          },
          ikF: { w: 0.0, x: 0.11, y: -0.22, roll: 0.0 },
          ikB: { w: 1.0, x: -0.105, y: 0, roll: 0.42 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        // SNAP PEAK: high whip kick, torso leans back, pivot ball foot roll
        {
          t: 0.37,
          ease: 'easeOutExpo',
          hip: { x: -0.035, y: 0.015, rot: -0.44 },
          angles: {
            spineLower: -0.16,
            spineMid: -0.14,
            spineUpper: -0.08,
            neck: 0.34,
            head: 0.30,
            clavicleF: 0.15,
            shoulderF: 0.12,
            elbowF: 1.45,
            clavicleB: -0.08,
            shoulderB: -0.82,
            elbowB: 0.55,
            thighF: 2.38,
            shinF: -0.04,
            ankleF: -0.25,
            toeF: -0.10
          },
          ikF: { w: 0.0, x: 0.42, y: -0.52, roll: 0.0 },
          ikB: { w: 1.0, x: -0.098, y: 0, roll: 0.78 },
          hands: { F: 'fist', B: 'claw' },
          expr: 'shout'
        },
        // Slight active hang / overshoot
        {
          t: 0.47,
          ease: 'easeInOutSine',
          hip: { x: -0.040, y: 0.022, rot: -0.41 },
          angles: {
            spineLower: -0.14,
            spineMid: -0.11,
            spineUpper: -0.06,
            neck: 0.30,
            head: 0.27,
            shoulderF: 0.18,
            elbowF: 1.42,
            shoulderB: -0.74,
            elbowB: 0.65,
            thighF: 2.30,
            shinF: -0.14,
            ankleF: -0.18
          },
          ikF: { w: 0.0, x: 0.40, y: -0.48, roll: 0.0 },
          ikB: { w: 1.0, x: -0.098, y: 0, roll: 0.72 },
          hands: { F: 'fist', B: 'claw' },
          expr: 'shout'
        },
        // Re-chamber
        {
          t: 0.66,
          ease: 'easeOutCubic',
          hip: { x: -0.025, y: 0.056, rot: -0.08 },
          angles: {
            spineLower: 0.04,
            spineMid: 0.07,
            spineUpper: 0.05,
            neck: -0.06,
            head: -0.04,
            shoulderF: 0.64,
            elbowF: 1.50,
            shoulderB: -0.05,
            elbowB: 1.65,
            thighF: 1.38,
            shinF: -1.52,
            ankleF: 0.18
          },
          ikF: { w: 0.15, x: 0.14, y: -0.16, roll: 0.10 },
          ikB: { w: 1.0, x: -0.110, y: 0, roll: 0.32 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        // Plant & settle back into guard
        {
          t: 0.86,
          ease: 'easeOutCubic',
          hip: { x: 0.006, y: 0.054, rot: 0.10 },
          angles: {
            spineLower: 0.06,
            spineMid: 0.07,
            spineUpper: 0.05,
            neck: -0.11,
            head: -0.08,
            shoulderF: 0.58,
            elbowF: 1.58,
            shoulderB: 0.18,
            elbowB: 1.86
          },
          ikF: { w: 1.0, x: 0.122, y: 0, roll: 0.0 },
          ikB: { w: 1.0, x: -0.118, y: 0, roll: 0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.048, rot: 0.08 },
          angles: {
            spineLower: 0.05,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.10,
            head: -0.07,
            shoulderF: 0.56,
            elbowF: 1.56,
            shoulderB: 0.16,
            elbowB: 1.84
          },
          ikF: { w: 1.0, x: 0.118, y: 0, roll: 0.0 },
          ikB: { w: 1.0, x: -0.118, y: 0, roll: 0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.2, type: 'sfx', data: { name: 'whoosh' } },
        { t: 0.28, type: 'smearOn', data: { limb: 'legF' } },
        { t: 0.34, type: 'hitOn', data: { power: 'medium' } },
        { t: 0.56, type: 'hitOff', data: {} },
        { t: 0.58, type: 'smearOff', data: { limb: 'legF' } },
        { t: 0.82, type: 'cancelOn', data: {} },
        { t: 0.85, type: 'step', data: { foot: 'F' } }
      ]
    },

    /* 12. CAST SIG — dorong tangan depan untuk merapal Signature */
    {
      id: 'cast_sig',
      label: 'Cast Sig',
      duration: 0.42,
      loop: false,
      phases: { anticipationEnd: 0.3, activeEnd: 0.62 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.068, rot: 0.10 },
          angles: {
            spineLower: 0.05, spineMid: 0.06, spineUpper: 0.03,
            neck: -0.12, head: -0.09,
            clavicleF: 0.12, shoulderF: 0.60, elbowF: 1.52,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.26,
          ease: 'easeInBack',
          hip: { x: -0.030, y: 0.076, rot: 0.02 },
          angles: {
            spineLower: 0.04, spineMid: 0.02, spineUpper: 0.0,
            neck: -0.06, head: -0.04,
            clavicleF: -0.06, shoulderF: 0.30, elbowF: 1.78, wristF: 0.22,
            clavicleB: 0.16, shoulderB: 0.36, elbowB: 1.92
          },
          ikF: { w: 1, x: 0.142, y: 0, roll: 0.08 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.32 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.38,
          ease: 'easeOutExpo',
          hip: { x: 0.050, y: 0.064, rot: 0.18 },
          angles: {
            spineLower: 0.08, spineMid: 0.10, spineUpper: 0.06,
            neck: -0.20, head: -0.16,
            clavicleF: 0.28, shoulderF: 1.30, elbowF: 0.08, wristF: 0.04,
            clavicleB: -0.04, shoulderB: -0.20, elbowB: 1.95
          },
          ikF: { w: 1, x: 0.176, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.56 },
          hands: { F: 'open', B: 'open' },
          expr: 'shout'
        },
        {
          t: 0.62,
          ease: 'easeInOutSine',
          hip: { x: 0.044, y: 0.066, rot: 0.16 },
          angles: {
            spineLower: 0.08, spineMid: 0.09, spineUpper: 0.05,
            neck: -0.18, head: -0.14,
            clavicleF: 0.24, shoulderF: 1.22, elbowF: 0.18, wristF: 0.06,
            clavicleB: 0.0, shoulderB: -0.14, elbowB: 1.92
          },
          ikF: { w: 1, x: 0.172, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.142, y: 0, roll: 0.50 },
          hands: { F: 'open', B: 'open' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.068, rot: 0.10 },
          angles: {
            spineLower: 0.05, spineMid: 0.06, spineUpper: 0.03,
            neck: -0.12, head: -0.09,
            clavicleF: 0.12, shoulderF: 0.60, elbowF: 1.52,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'open', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.24, type: 'sfx', data: { name: 'cast' } },
        { t: 0.28, type: 'smearOn', data: { limb: 'handF' } },
        { t: 0.34, type: 'vfx', data: { kind: 'cast_ring', hand: 'F' } },
        { t: 0.48, type: 'smearOff', data: {} }
      ]
    },

    /* 13. CAST ULT — tarik energi singkat lalu dorong kuat untuk Ultimate Beam */
    {
      id: 'cast_ult',
      label: 'Cast Ult',
      duration: 0.65,
      loop: false,
      phases: { anticipationEnd: 0.36, activeEnd: 0.74 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.068, rot: 0.10 },
          angles: {
            spineLower: 0.05, spineMid: 0.06, spineUpper: 0.03,
            neck: -0.12, head: -0.09,
            clavicleF: 0.12, shoulderF: 0.60, elbowF: 1.52,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.22,
          ease: 'easeInOutSine',
          hip: { x: -0.050, y: 0.086, rot: -0.08 },
          angles: {
            spineLower: 0.06, spineMid: 0.0, spineUpper: -0.02,
            neck: 0.02, head: 0.02,
            clavicleF: -0.10, shoulderF: 0.32, elbowF: 1.82, wristF: 0.35,
            clavicleB: 0.14, shoulderB: 0.34, elbowB: 1.94
          },
          ikF: { w: 1, x: 0.150, y: 0, roll: 0.10 },
          ikB: { w: 1, x: -0.150, y: 0, roll: 0.36 },
          hands: { F: 'open', B: 'open' },
          expr: 'focus'
        },
        {
          t: 0.34,
          ease: 'easeInOutSine',
          hip: { x: -0.020, y: 0.092, rot: -0.04 },
          angles: {
            spineLower: 0.08, spineMid: 0.02, spineUpper: 0.0,
            neck: -0.02, head: 0.0,
            clavicleF: -0.14, shoulderF: 0.18, elbowF: 1.90, wristF: 0.40,
            clavicleB: 0.16, shoulderB: 0.30, elbowB: 1.92
          },
          ikF: { w: 1, x: 0.152, y: 0, roll: 0.14 },
          ikB: { w: 1, x: -0.152, y: 0, roll: 0.42 },
          hands: { F: 'open', B: 'open' },
          expr: 'focus'
        },
        {
          t: 0.48,
          ease: 'easeOutExpo',
          hip: { x: 0.075, y: 0.060, rot: 0.22 },
          angles: {
            spineLower: 0.10, spineMid: 0.12, spineUpper: 0.07,
            neck: -0.22, head: -0.18,
            clavicleF: 0.32, shoulderF: 1.42, elbowF: 0.04, wristF: 0.02,
            clavicleB: -0.06, shoulderB: -0.24, elbowB: 1.96
          },
          ikF: { w: 1, x: 0.186, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.146, y: 0, roll: 0.62 },
          hands: { F: 'open', B: 'open' },
          expr: 'shout'
        },
        {
          t: 0.72,
          ease: 'easeInOutSine',
          hip: { x: 0.066, y: 0.062, rot: 0.20 },
          angles: {
            spineLower: 0.10, spineMid: 0.11, spineUpper: 0.06,
            neck: -0.20, head: -0.16,
            clavicleF: 0.28, shoulderF: 1.34, elbowF: 0.12, wristF: 0.04,
            clavicleB: 0.0, shoulderB: -0.16, elbowB: 1.93
          },
          ikF: { w: 1, x: 0.181, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.145, y: 0, roll: 0.56 },
          hands: { F: 'open', B: 'open' },
          expr: 'shout'
        },
        {
          t: 1.0,
          ease: 'easeOutCubic',
          hip: { x: 0.0, y: 0.068, rot: 0.10 },
          angles: {
            spineLower: 0.05, spineMid: 0.06, spineUpper: 0.03,
            neck: -0.12, head: -0.09,
            clavicleF: 0.12, shoulderF: 0.60, elbowF: 1.52,
            clavicleB: 0.10, shoulderB: 0.22, elbowB: 1.88
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.140, y: 0, roll: 0.22 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.22, type: 'sfx', data: { name: 'cast' } },
        { t: 0.30, type: 'smearOn', data: { limb: 'handF' } },
        { t: 0.34, type: 'vfx', data: { kind: 'charge', hand: 'F' } },
        { t: 0.44, type: 'sfx', data: { name: 'beam' } },
        { t: 0.58, type: 'smearOff', data: {} }
      ]
    }
  ];

  /* Weight shift: antisipasi menarik pinggul ke belakang-bawah, snap memimpin dengan
     pinggul maju-turun dan bahu memutar. Diterapkan sekali saat klip didaftarkan. */
  const WINDUP = { hip: { x: -0.014, y: 0.014, rot: -0.02 }, angles: { spineMid: -0.05, clavicleF: -0.06, clavicleB: 0.08 } };
  const SNAP = { hip: { x: 0.02, y: 0.012, rot: 0.03 }, angles: { spineMid: 0.05, clavicleF: 0.12, clavicleB: -0.1 } };

  function shiftWeight(clip) {
    if (!/^(unarmed|staff|scythe)_\d$/.test(clip.id)) return;
    for (const key of clip.keys) {
      let d = null;
      if (key.t > 0 && key.t <= clip.phases.anticipationEnd + 0.02) d = WINDUP;
      else if (key.t > clip.phases.anticipationEnd && key.t <= clip.phases.activeEnd + 0.12) d = SNAP;
      if (!d) continue;
      for (const n in d.hip) key.hip[n] = (key.hip[n] || 0) + d.hip[n];
      for (const n in d.angles) {
        const base = key.angles[n] != null ? key.angles[n] : (AHO.SkeletonV2.DEFAULT_ANGLES[n] || 0);
        key.angles[n] = base + d.angles[n];
      }
    }
  }

  for (let i = 0; i < CLIPS.length; i++) {
    shiftWeight(CLIPS[i]);
    Anim.registerClip(CLIPS[i]);
  }

  AHO.ClipsCombatV2 = {
    CLIPS,
    GROUPS: Object.freeze({
      unarmed: UNARMED_IDS,
      star_staff: STAFF_IDS,
      scythe: SCYTHE_IDS
    })
  };
})(window);
