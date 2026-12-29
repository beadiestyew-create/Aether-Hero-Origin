/**
 * js/sample-clips-v2.js — Aether Hero: Origin
 * 4 klip uji bela diri format OriginClip (Tahap 1 Pose Studio V2):
 *   1. idle_breath  (loop)
 *   2. walk_loop    (loop)
 *   3. crouch_test  (loop)
 *   4. kick_snap    (non-loop, anticipation -> snap -> recovery)
 *
 * Konvensi sudut lokal (+x depan, +y bawah):
 *   - Spine/neck/head: 0 = tegak atas, (+) = condong depan, (-) = mendongak/tarik belakang
 *   - Arm/thigh: 0 = turun lurus, (+) = ayun ke depan, (-) = ayun ke belakang
 *   - Shin (relatif thigh): (-) = lutut menekuk normal ke belakang
 *   - Elbow (relatif upperArm): (+) = siku menekuk normal ke depan/atas
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});
  const Anim = AHO.AnimV2;

  const SAMPLE_CLIPS = [
    /* 1. IDLE BREATH — kuda-kuda bela diri luwes dengan napas 3 ruas spine */
    {
      id: 'idle_breath',
      label: 'Idle Breath',
      duration: 2.2,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 0.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.046, rot: 0.08 },
          angles: {
            spineLower: 0.05,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.10,
            head: -0.07,
            clavicleF: 0.06,
            shoulderF: 0.56,
            elbowF: 1.56,
            wristF: 0.10,
            clavicleB: 0.04,
            shoulderB: 0.16,
            elbowB: 1.84,
            wristB: 0.12
          },
          ikF: { w: 1, x: 0.118, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.118, y: 0, roll: 0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.48,
          ease: 'easeInOutSine',
          hip: { x: 0.008, y: 0.032, rot: 0.05 },
          angles: {
            spineLower: 0.02,
            spineMid: 0.01,
            spineUpper: -0.01,
            neck: -0.06,
            head: -0.02,
            clavicleF: 0.22,
            shoulderF: 0.64,
            elbowF: 1.48,
            wristF: 0.14,
            clavicleB: 0.18,
            shoulderB: 0.24,
            elbowB: 1.76,
            wristB: 0.16
          },
          ikF: { w: 1, x: 0.118, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.118, y: 0, roll: 0.24 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.78,
          ease: 'easeInOutSine',
          hip: { x: -0.004, y: 0.050, rot: 0.09 },
          angles: {
            spineLower: 0.06,
            spineMid: 0.08,
            spineUpper: 0.05,
            neck: -0.12,
            head: -0.08,
            clavicleF: 0.02,
            shoulderF: 0.52,
            elbowF: 1.60,
            wristF: 0.08,
            clavicleB: 0.0,
            shoulderB: 0.14,
            elbowB: 1.88,
            wristB: 0.10
          },
          ikF: { w: 1, x: 0.118, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.118, y: 0, roll: 0.16 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'calm'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.046, rot: 0.08 },
          angles: {
            spineLower: 0.05,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.10,
            head: -0.07,
            clavicleF: 0.06,
            shoulderF: 0.56,
            elbowF: 1.56,
            wristF: 0.10,
            clavicleB: 0.04,
            shoulderB: 0.16,
            elbowB: 1.84,
            wristB: 0.12
          },
          ikF: { w: 1, x: 0.118, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.118, y: 0, roll: 0.18 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: []
    },

    /* 2. WALK LOOP — langkah bela diri dengan transisi IK & foot roll tumit */
    {
      id: 'walk_loop',
      label: 'Walk Loop',
      duration: 0.96,
      loop: true,
      phases: { anticipationEnd: 0.0, activeEnd: 1.0 },
      keys: [
        {
          t: 0.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.056, rot: 0.10 },
          angles: {
            spineLower: 0.06,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.12,
            head: -0.08,
            shoulderF: 0.25,
            elbowF: 1.38,
            shoulderB: 0.62,
            elbowB: 1.50
          },
          ikF: { w: 1, x: 0.138, y: 0, roll: -0.14 },
          ikB: { w: 1, x: -0.132, y: 0, roll: 0.62 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.25,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.032, rot: 0.08 },
          angles: {
            spineLower: 0.04,
            spineMid: 0.04,
            spineUpper: 0.03,
            neck: -0.09,
            head: -0.06,
            shoulderF: 0.44,
            elbowF: 1.48,
            shoulderB: 0.42,
            elbowB: 1.42
          },
          ikF: { w: 1, x: 0.020, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.045, y: -0.055, roll: 0.35 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.056, rot: 0.10 },
          angles: {
            spineLower: 0.06,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.12,
            head: -0.08,
            shoulderF: 0.62,
            elbowF: 1.50,
            shoulderB: 0.25,
            elbowB: 1.38
          },
          ikF: { w: 1, x: -0.132, y: 0, roll: 0.62 },
          ikB: { w: 1, x: 0.138, y: 0, roll: -0.14 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 0.75,
          ease: 'easeInOutSine',
          hip: { x: 0.01, y: 0.032, rot: 0.08 },
          angles: {
            spineLower: 0.04,
            spineMid: 0.04,
            spineUpper: 0.03,
            neck: -0.09,
            head: -0.06,
            shoulderF: 0.42,
            elbowF: 1.42,
            shoulderB: 0.44,
            elbowB: 1.48
          },
          ikF: { w: 1, x: -0.045, y: -0.055, roll: 0.35 },
          ikB: { w: 1, x: 0.020, y: 0, roll: 0.0 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: 0.0, y: 0.056, rot: 0.10 },
          angles: {
            spineLower: 0.06,
            spineMid: 0.06,
            spineUpper: 0.04,
            neck: -0.12,
            head: -0.08,
            shoulderF: 0.25,
            elbowF: 1.38,
            shoulderB: 0.62,
            elbowB: 1.50
          },
          ikF: { w: 1, x: 0.138, y: 0, roll: -0.14 },
          ikB: { w: 1, x: -0.132, y: 0, roll: 0.62 },
          hands: { F: 'fist', B: 'fist' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.08, type: 'step', data: { foot: 'F' } },
        { t: 0.58, type: 'step', data: { foot: 'B' } }
      ]
    },

    /* 3. CROUCH TEST — jongkok rendah, punggung melengkung halus, kaki terkunci IK */
    {
      id: 'crouch_test',
      label: 'Crouch Test',
      duration: 1.8,
      loop: true,
      phases: { anticipationEnd: 0.22, activeEnd: 0.78 },
      keys: [
        {
          t: 0.0,
          ease: 'easeOutCubic',
          hip: { x: -0.015, y: 0.165, rot: 0.26 },
          angles: {
            spineLower: 0.18,
            spineMid: 0.15,
            spineUpper: 0.08,
            neck: -0.34,
            head: -0.28,
            clavicleF: 0.22,
            shoulderF: 0.34,
            elbowF: 1.50,
            clavicleB: 0.18,
            shoulderB: 0.02,
            elbowB: 1.70
          },
          ikF: { w: 1, x: 0.135, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.44 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 0.5,
          ease: 'easeInOutSine',
          hip: { x: -0.005, y: 0.192, rot: 0.30 },
          angles: {
            spineLower: 0.22,
            spineMid: 0.18,
            spineUpper: 0.10,
            neck: -0.38,
            head: -0.34,
            clavicleF: 0.26,
            shoulderF: 0.38,
            elbowF: 1.44,
            clavicleB: 0.22,
            shoulderB: 0.06,
            elbowB: 1.66
          },
          ikF: { w: 1, x: 0.145, y: 0, roll: 0.04 },
          ikB: { w: 1, x: -0.130, y: 0, roll: 0.56 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        },
        {
          t: 1.0,
          ease: 'easeInOutSine',
          hip: { x: -0.015, y: 0.165, rot: 0.26 },
          angles: {
            spineLower: 0.18,
            spineMid: 0.15,
            spineUpper: 0.08,
            neck: -0.34,
            head: -0.28,
            clavicleF: 0.22,
            shoulderF: 0.34,
            elbowF: 1.50,
            clavicleB: 0.18,
            shoulderB: 0.02,
            elbowB: 1.70
          },
          ikF: { w: 1, x: 0.135, y: 0, roll: 0.0 },
          ikB: { w: 1, x: -0.125, y: 0, roll: 0.44 },
          hands: { F: 'fist', B: 'open' },
          expr: 'focus'
        }
      ],
      events: [
        { t: 0.2, type: 'step', data: { foot: 'B', note: 'brace' } }
      ]
    },

    /* 4. KICK SNAP — anticipation -> snap (easeOutExpo) -> recovery */
    {
      id: 'kick_snap',
      label: 'Kick Snap',
      duration: 0.92,
      loop: true,
      phases: { anticipationEnd: 0.28, activeEnd: 0.48 },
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
        { t: 0.24, type: 'sfx', data: { name: 'whoosh_kick' } },
        { t: 0.28, type: 'smearOn', data: { limb: 'legF' } },
        { t: 0.33, type: 'hitOn', data: { power: 'heavy' } },
        { t: 0.45, type: 'hitOff', data: {} },
        { t: 0.48, type: 'smearOff', data: { limb: 'legF' } },
        { t: 0.68, type: 'cancelOn', data: {} },
        { t: 0.85, type: 'step', data: { foot: 'F' } }
      ]
    }
  ];

  for (let i = 0; i < SAMPLE_CLIPS.length; i++) {
    Anim.registerClip(SAMPLE_CLIPS[i]);
  }

  AHO.SampleClipsV2 = SAMPLE_CLIPS;
})(window);
