/**
 * js/cutout-data-v2.js — Aether Hero: Origin
 * Data statis profil atlas cut-out (cermin 1:1 dari assets/art/cutout_profiles_v1.json).
 * Disematkan sebagai modul JS agar aman di Node VM, file://, dan http:// tanpa CORS fetch.
 *
 * Skema: aho-cutout-v1
 * Global namespace: window.AHO.CutoutDataV2
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const DATA = Object.freeze({
    schema: 'aho-cutout-v1',
    units: 'px / radians-or-degrees (see notes); shared base rig lengths',
    partFields: 'sx sy sw sh pivotAtlasX pivotAtlasY [endAtlasX endAtlasY]',
    lengths: Object.freeze({
      upper: 64,
      lower: 64,
      thigh: 96,
      calf: 87
    }),
    profiles: Object.freeze({
      mannequin_male: Object.freeze({
        kind: 'mannequin',
        image: 'assets/art/mannequin_male.webp',
        atlasSize: Object.freeze([1199, 1312]),
        label: 'Pria · Andre',
        parts: Object.freeze({
          head: Object.freeze([84, 51, 245, 306, 197, 329]),
          torso: Object.freeze([454, 28, 267, 367, 605, 373]),
          pelvis: Object.freeze([854, 149, 279, 243, 995, 331]),
          upper: Object.freeze([120, 448, 137, 342, 186, 512, 193, 753]),
          lower: Object.freeze([525, 461, 117, 329, 581, 510, 585, 757]),
          hand: Object.freeze([898, 509, 168, 220, 967, 554]),
          thigh: Object.freeze([106, 826, 179, 455, 186, 894, 195, 1236]),
          calf: Object.freeze([501, 833, 136, 438, 578, 880, 566, 1239]),
          foot: Object.freeze([818, 990, 327, 267, 897, 1029])
        }),
        scale: Object.freeze({
          head: Object.freeze([0.295, 0.3]),
          torso: Object.freeze([0.3, 0.3393]),
          pelvis: Object.freeze([0.226, 0.1848]),
          upper: 0.295,
          lower: 0.286,
          hand: Object.freeze([0.22, 0.195]),
          thigh: 0.295,
          calf: 0.284,
          foot: Object.freeze([0.209, 0.2146341463414634])
        }),
        offset: Object.freeze({
          neck: Object.freeze([0, 9]),
          torso: Object.freeze([0, 1]),
          pelvis: Object.freeze([0, 11])
        }),
        toeAtlas: Object.freeze([1110, 1223]),
        tone: '#f7d5b0',
        torsoShear: -0.082,
        farBrightness: 0.86,
        drawOrder: Object.freeze(['farLeg', 'farArm', 'pelvis', 'nearLeg', 'head', 'torso', 'nearArm'])
      }),
      mannequin_female: Object.freeze({
        kind: 'mannequin',
        image: 'assets/art/mannequin_female.webp',
        atlasSize: Object.freeze([1199, 1312]),
        label: 'Wanita · Yaya',
        parts: Object.freeze({
          head: Object.freeze([73, 55, 260, 308, 190, 335]),
          torso: Object.freeze([445, 27, 282, 381, 592, 381]),
          pelvis: Object.freeze([847, 143, 294, 264, 991, 341]),
          upper: Object.freeze([120, 447, 143, 348, 186, 512, 189, 753]),
          lower: Object.freeze([523, 461, 111, 330, 579, 508, 583, 758]),
          hand: Object.freeze([897, 507, 170, 224, 962, 551]),
          thigh: Object.freeze([103, 826, 180, 451, 183, 897, 197, 1236]),
          calf: Object.freeze([491, 827, 145, 449, 567, 877, 560, 1238]),
          foot: Object.freeze([816, 989, 330, 271, 884, 1028])
        }),
        scale: Object.freeze({
          head: Object.freeze([0.28, 0.285]),
          torso: Object.freeze([0.264, 0.3344]),
          pelvis: Object.freeze([0.233, 0.1936]),
          upper: 0.246,
          lower: 0.235,
          hand: Object.freeze([0.189, 0.18]),
          thigh: 0.279,
          calf: 0.247,
          foot: Object.freeze([0.191, 0.20657276995305165])
        }),
        offset: Object.freeze({
          neck: Object.freeze([0, 9]),
          torso: Object.freeze([0, 1]),
          pelvis: Object.freeze([0, 11])
        }),
        toeAtlas: Object.freeze([1108, 1229]),
        tone: '#f7d5b0',
        torsoShear: -0.082,
        farBrightness: 0.86,
        recommendedScale: 0.945,
        drawOrder: Object.freeze(['farLeg', 'farArm', 'pelvis', 'nearLeg', 'head', 'torso', 'nearArm'])
      }),
      andre: Object.freeze({
        kind: 'hero',
        image: 'assets/art/andre_atlas.webp',
        atlasSize: Object.freeze([1774, 887]),
        label: 'Andre',
        parts: Object.freeze({
          crown: Object.freeze([155, 5, 135, 95, 222, 86]),
          head: Object.freeze([115, 104, 215, 220, 226, 300]),
          torso: Object.freeze([134, 326, 199, 282, 247, 606]),
          tails: Object.freeze([108, 605, 266, 252, 247, 606]),
          upper: Object.freeze([462, 102, 115, 260, 529, 136, 509, 332]),
          lower: Object.freeze([462, 374, 100, 279, 509, 408, 515, 628]),
          hand: Object.freeze([464, 663, 115, 156, 512, 695]),
          thigh: Object.freeze([746, 84, 136, 279, 817, 115, 813, 332]),
          calf: Object.freeze([747, 365, 117, 317, 812, 396, 797, 659]),
          foot: Object.freeze([738, 690, 205, 153, 795, 712]),
          cape: Object.freeze([989, 110, 445, 738, 1336, 141]),
          staff: Object.freeze([1480, 11, 191, 860, 1579, 420])
        }),
        scale: Object.freeze({
          head: Object.freeze([0.47, 0.47]),
          torso: Object.freeze([0.43, 0.443]),
          tails: Object.freeze([0.43, 0.39]),
          crown: Object.freeze([0.55, 0.55]),
          cape: Object.freeze([0.37, 0.325]),
          staff: Object.freeze([0.43, 0.455]),
          upper: 0.413,
          lower: 0.39,
          hand: Object.freeze([0.34, 0.305]),
          thigh: 0.435,
          calf: 0.425,
          foot: Object.freeze([0.4, 0.385])
        }),
        offset: Object.freeze({
          neck: Object.freeze([0, 0]),
          torso: Object.freeze([0, 0]),
          tails: Object.freeze([0, 0]),
          cape: Object.freeze([-23, -93]),
          crownAboveNeck: Object.freeze([0, -99])
        }),
        caps: Object.freeze({
          shoulder: 12.0,
          elbow: 11.7,
          knee: 10.6,
          color: '#27232f'
        }),
        capeSlicePx: 7,
        capeMaxDrop: 707,
        farBrightness: 0.82,
        shoulderSocket: Object.freeze({
          near: Object.freeze([-29, -82]),
          far: Object.freeze([16, -74])
        })
      }),
      yaya_killer: Object.freeze({
        kind: 'hero',
        image: 'assets/art/yaya_atlas.webp',
        atlasSize: Object.freeze([1774, 887]),
        label: 'Yaya Killer',
        parts: Object.freeze({
          head: Object.freeze([97, 21, 221, 254, 191, 252]),
          ponytail: Object.freeze([972, 21, 299, 422, 1207, 92]),
          torso: Object.freeze([100, 278, 215, 335, 215, 581]),
          skirt: Object.freeze([20, 626, 360, 244, 214, 652]),
          upper: Object.freeze([426, 77, 119, 263, 492, 135, 470, 305]),
          lower: Object.freeze([421, 345, 107, 273, 474, 387, 465, 589]),
          hand: Object.freeze([419, 647, 120, 162, 468, 682]),
          scythe: Object.freeze([1411, 2, 363, 872, 1511, 433]),
          thigh: Object.freeze([668, 52, 150, 292, 743, 113, 735, 313]),
          calf: Object.freeze([654, 345, 128, 346, 731, 390, 702, 656]),
          wing: Object.freeze([823, 445, 588, 383, 1360, 575]),
          foot: Object.freeze([560, 694, 216, 159, 624, 721])
        }),
        scale: Object.freeze({
          head: Object.freeze([0.35, 0.35]),
          torso: Object.freeze([0.365, 0.36]),
          skirt: Object.freeze([0.389, 0.342]),
          ponytail: Object.freeze([0.345, 0.347]),
          wingBack: Object.freeze([0.385, 0.326]),
          wingFront: Object.freeze([0.397, 0.365]),
          scythe: Object.freeze([0.435, 0.44]),
          upper: 0.32,
          lower: 0.246,
          hand: Object.freeze([0.26, 0.253]),
          thigh: 0.355,
          calf: 0.346,
          foot: Object.freeze([0.31, 0.372])
        }),
        offset: Object.freeze({
          neck: Object.freeze([-2, 12]),
          torso: Object.freeze([0, 0]),
          skirt: Object.freeze([0, 3]),
          wing: Object.freeze([-20, -81]),
          wingBack: Object.freeze([14, 3]),
          ponytail: Object.freeze([-13, -51])
        }),
        caps: Object.freeze({
          elbow: 8.45,
          elbowColor: '#f8c5a7',
          knee: 11.8,
          kneeColor: '#f9c8a9'
        }),
        farBrightness: 0.82,
        shoulderSocket: Object.freeze({
          near: Object.freeze([-23, -74.5]),
          far: Object.freeze([6, -71])
        }),
        notes: 'foot shifted x by -82 from original Wing_Skeleton.html (642->560, pivot 706->624); exclude.wing masked out cleanly. No ctx.clip needed.'
      })
    })
  });

  const PROFILE_IDS = Object.freeze(Object.keys(DATA.profiles));

  function hasProfile(id) {
    return Object.prototype.hasOwnProperty.call(DATA.profiles, id);
  }

  function getProfile(id) {
    return hasProfile(id) ? DATA.profiles[id] : null;
  }

  function listProfiles(kind) {
    if (!kind) return PROFILE_IDS;
    const out = [];
    for (let i = 0; i < PROFILE_IDS.length; i++) {
      const id = PROFILE_IDS[i];
      if (DATA.profiles[id].kind === kind) out.push(id);
    }
    return out;
  }

  AHO.CutoutDataV2 = {
    SCHEMA: DATA.schema,
    LENGTHS: DATA.lengths,
    PROFILES: DATA.profiles,
    DATA,
    hasProfile,
    getProfile,
    listProfiles
  };
})(typeof window !== 'undefined' ? window : globalThis);
