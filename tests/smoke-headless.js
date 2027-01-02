#!/usr/bin/env node
/**
 * tests/smoke-headless.js — Aether Hero: Origin (Zero-Dependency Headless Smoke Test)
 * Jalankan: node tests/smoke-headless.js
 *
 * Cakupan uji:
 *   1. 20 duel AI penuh (0 NaN / Infinity)
 *   2. salto_flip terangkat dari lantai (lift vertikal + fase udara)
 *   3. inReach tidak memukul ke atas (senjata menghadap lurus ke langit)
 *   4. beamStruggle menolak dua beam searah (tetap aktif untuk beam berlawanan)
 *   5. klip EngineV2 (termasuk kick_front) terdaftar di pose-studio-v2.html
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO_ROOT = path.resolve(__dirname, '..');
const HEADLESS_MODULES = [
  'js/skeleton-v2.js',
  'js/anim-v2.js',
  'js/clips-core-v2.js',
  'js/clips-combat-v2.js',
  'js/clips-ah1-v2.js',
  'js/roster-v2.js',
  'js/traits-v2.js',
  'js/sorcery-v2.js',
  'js/weapons-v2.js',
  'js/ai-v2.js',
  'js/engine-v2.js'
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadHeadlessAHO() {
  const sandbox = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Float32Array,
    Error,
    performance: { now: () => Date.now() }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  for (const rel of HEADLESS_MODULES) {
    const full = path.join(REPO_ROOT, rel);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }

  const AHO = sandbox.AHO;
  if (!AHO || !AHO.EngineV2 || !AHO.SorceryV2 || !AHO.RigAdapter) {
    throw new Error('Modul headless gagal dimuat (EngineV2 / SorceryV2 / RigAdapter tidak lengkap).');
  }
  return AHO;
}

function checkFinite(label, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return `${label}=${value}`;
  }
  return null;
}

function findNonFiniteInDuel(duel, duelIdx, frame) {
  const issues = [];
  for (const side of ['p1', 'p2']) {
    const f = duel[side];
    for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'en', 'facing']) {
      const bad = checkFinite(`d#${duelIdx} f${frame} ${side}.${k}`, f[k]);
      if (bad) issues.push(bad);
    }
    const sk = f.skel;
    if (!sk) {
      issues.push(`d#${duelIdx} f${frame} ${side}.skel=null`);
    } else {
      for (const j of ['pelvis', 'center', 'head', 'handF', 'ankleF', 'toeF', 'weaponGripF', 'weaponTipF']) {
        if (!sk[j]) {
          issues.push(`d#${duelIdx} f${frame} ${side}.skel.${j}=missing`);
        } else {
          const bx = checkFinite(`d#${duelIdx} f${frame} ${side}.skel.${j}.x`, sk[j].x);
          const by = checkFinite(`d#${duelIdx} f${frame} ${side}.skel.${j}.y`, sk[j].y);
          if (bx) issues.push(bx);
          if (by) issues.push(by);
        }
      }
    }
  }

  const ss = duel.sorceryState;
  if (ss) {
    for (let i = 0; i < ss.projectiles.length; i++) {
      const pr = ss.projectiles[i];
      for (const k of ['x', 'y', 'vx', 'vy', 'life']) {
        const bad = checkFinite(`d#${duelIdx} f${frame} proj[${i}].${k}`, pr[k]);
        if (bad) issues.push(bad);
      }
    }
    for (let i = 0; i < ss.beams.length; i++) {
      const b = ss.beams[i];
      for (const k of ['x', 'y', 'angle', 'length', 'life']) {
        const bad = checkFinite(`d#${duelIdx} f${frame} beam[${i}].${k}`, b[k]);
        if (bad) issues.push(bad);
      }
    }
    if (ss.beamStruggle) {
      for (const k of ['cx', 'cy', 'ratio']) {
        const bad = checkFinite(`d#${duelIdx} f${frame} beamStruggle.${k}`, ss.beamStruggle[k]);
        if (bad) issues.push(bad);
      }
    }
  }
  return issues;
}

function test20AiDuels(AHO) {
  const DUEL_COUNT = 20;
  const dt = 1 / 60;
  const maxFrames = Math.ceil((AHO.EngineV2.DUEL_TIMEOUT * 3 + 10) / dt);
  let finishedCount = 0;
  const nonFinite = [];

  for (let i = 0; i < DUEL_COUNT; i++) {
    const duel = AHO.EngineV2.createDuel({
      p1Control: 'ai',
      p2Control: 'ai',
      headless: true,
      roundsToWin: 2,
      rng: mulberry32(1001 + i * 97)
    });

    for (let frame = 0; frame < maxFrames && !duel.finished; frame++) {
      duel.step(dt);
      if (nonFinite.length < 5) {
        const found = findNonFiniteInDuel(duel, i + 1, frame);
        if (found.length) nonFinite.push(...found);
      }
    }

    if (duel.finished && (duel.winner === 'p1' || duel.winner === 'p2' || duel.winner === 'draw')) {
      finishedCount += 1;
    }
  }

  if (nonFinite.length > 0) {
    return { ok: false, detail: `${nonFinite.length}+ nilai non-finite ditemukan (${nonFinite[0]})` };
  }
  if (finishedCount !== DUEL_COUNT) {
    return { ok: false, detail: `hanya ${finishedCount}/${DUEL_COUNT} duel selesai valid` };
  }
  return { ok: true, detail: `${finishedCount}/${DUEL_COUNT} duel selesai, 0 NaN/Infinity` };
}

function testSaltoFlipLift(AHO) {
  const E = AHO.EngineV2;
  const duel = E.createDuel({
    p1Control: 'human',
    p2Control: 'human',
    rng: mulberry32(2027)
  });
  duel.p1.x = E.WALL_PAD + 50;
  duel.p2.x = 170;
  duel.p1.facing = 1;
  duel.p2.facing = -1;

  const started = duel.triggerMove('p1', 'salto_flip');
  if (!started) {
    return { ok: false, detail: 'triggerMove("salto_flip") mengembalikan false' };
  }

  let minY = duel.p1.y;
  let airFrames = 0;
  for (let i = 0; i < 60; i++) {
    duel.step(1 / 60);
    if (duel.p1.y < minY) minY = duel.p1.y;
    if (!duel.p1.grounded) airFrames += 1;
  }

  const liftPx = E.FLOOR_Y - minY;
  const ok = liftPx > 20 && airFrames > 0;
  return {
    ok,
    detail: ok
      ? `lift=${liftPx.toFixed(1)}px, airFrames=${airFrames}`
      : `salto tidak terangkat (lift=${liftPx.toFixed(1)}px, airFrames=${airFrames})`
  };
}

function testInReachNoUpwardHit(AHO) {
  const duel = AHO.EngineV2.createDuel({
    p1Control: 'human',
    p2Control: 'human',
    rng: mulberry32(3037)
  });

  duel.p1.x = 500;
  duel.p1.y = AHO.EngineV2.FLOOR_Y;
  duel.p1.facing = 1;
  duel.p2.x = 600;
  duel.p2.y = AHO.EngineV2.FLOOR_Y;
  duel.p2.facing = -1;
  duel.p1.state = 'attack';
  duel.p1.attack = {
    clipId: duel.p1.clipId,
    step: 0,
    elapsed: 0.2,
    duration: 0.6,
    hitOn: 0.1,
    hitOff: 0.4,
    cancelOn: 0.5,
    hasHit: false,
    bufferedAttack: false,
    isHeavy: false
  };

  let weaponGrip = { x: 500, y: 820 };
  let weaponTip = { x: 500, y: 720 }; // Mengarah lurus ke atas (+100px ke langit)
  const origRig = duel.Rig;
  duel.Rig = Object.assign({}, origRig, {
    getAnchor(f, name) {
      if (f === duel.p1) {
        if (name === 'weaponGripF') return weaponGrip;
        if (name === 'weaponTip' || name === 'weaponTipF') return weaponTip;
        if (name === 'center') return { x: 500, y: 825 };
      }
      if (f === duel.p2 && name === 'center') return { x: 600, y: 825 };
      return origRig.getAnchor(f, name);
    },
    getBounds(f) {
      if (f === duel.p1) return { radius: 34, height: 160, meleeReach: 180 };
      if (f === duel.p2) return { radius: 34, height: 160, meleeReach: 160 };
      return origRig.getBounds(f);
    }
  });

  const hpBefore = duel.p2.hp;
  duel._checkMeleeContacts();
  const upwardHit = duel.p1.attack.hasHit || duel.p2.hp < hpBefore;

  // Kontrol positif: senjata diarahkan lurus ke lawan harus tetap mengenai target.
  duel.p1.attack.hasHit = false;
  weaponTip = { x: 640, y: 825 };
  duel._checkMeleeContacts();
  const forwardHit = duel.p1.attack.hasHit && duel.p2.hp < hpBefore;

  if (upwardHit) {
    return { ok: false, detail: `senjata ke atas tetap mengenai lawan (dmg=${hpBefore - duel.p2.hp})` };
  }
  if (!forwardHit) {
    return { ok: false, detail: 'kontrol positif gagal (serangan ke arah lawan tidak mengenai target)' };
  }
  return { ok: true, detail: 'senjata ke atas tidak mengenai lawan; kontrol serangan depan tetap hit' };
}

function makeBeam(owner, x, y, facing, angle) {
  return {
    id: `test_${owner}_${x}`,
    owner,
    elem: 'cosmic',
    pal: { core: '#fff', mid: '#38bdf8', outer: '#f5c442' },
    x,
    y,
    angle,
    facing,
    length: 120,
    maxLength: 1050,
    width: 30,
    life: 0.9,
    maxLife: 0.9,
    hitDone: false,
    dmg: 1000,
    inStruggle: false
  };
}

function testBeamStruggleRejectsSameDirection(AHO) {
  const duel = AHO.EngineV2.createDuel({
    p1Control: 'human',
    p2Control: 'human',
    rng: mulberry32(4049)
  });
  duel.p1.x = 600;
  duel.p1.facing = 1;
  duel.p2.x = 900;
  duel.p2.facing = 1;
  duel.sorceryState.beams.length = 0;
  duel.sorceryState.beamStruggle = null;

  // Dua beam sama-sama menembak ke kanan (searah) dalam jarak dekat.
  duel.sorceryState.beams.push(
    makeBeam('p1', 600, 780, 1, 0),
    makeBeam('p2', 900, 780, 1, 0)
  );
  duel.Sorcery.step(duel.sorceryState, 1 / 60, duel.p1, duel.p2, duel);
  const sameDirTriggered = Boolean(duel.sorceryState.beamStruggle);

  // Kontrol positif: dua beam saling berhadapan harus memicu beamStruggle.
  duel.sorceryState.beams.length = 0;
  duel.sorceryState.beamStruggle = null;
  duel.p2.x = 1200;
  duel.p2.facing = -1;
  duel.sorceryState.beams.push(
    makeBeam('p1', 600, 780, 1, 0),
    makeBeam('p2', 1200, 780, -1, Math.PI)
  );
  duel.Sorcery.step(duel.sorceryState, 1 / 60, duel.p1, duel.p2, duel);
  const opposingTriggered = Boolean(duel.sorceryState.beamStruggle);

  if (sameDirTriggered) {
    return { ok: false, detail: 'beamStruggle tetap terpicu untuk dua beam searah' };
  }
  if (!opposingTriggered) {
    return { ok: false, detail: 'kontrol positif gagal (beam berlawanan tidak memicu beamStruggle)' };
  }
  return { ok: true, detail: 'beam searah ditolak; beam berlawanan tetap memicu beamStruggle' };
}

function testEngineClipsInPoseStudio(AHO) {
  const engineSrc = fs.readFileSync(path.join(REPO_ROOT, 'js/engine-v2.js'), 'utf8');
  const studioSrc = fs.readFileSync(path.join(REPO_ROOT, 'pose-studio-v2.html'), 'utf8');
  const known = new Set(AHO.AnimV2.listClips().map((c) => c.id));
  const used = new Set(['kick_front']);
  const literal = /'([a-z][a-z0-9_]+)'/g;
  let m;
  while ((m = literal.exec(engineSrc))) {
    if (known.has(m[1])) used.add(m[1]);
  }

  const start = studioSrc.indexOf('const CLIP_CATEGORIES = {');
  const end = start === -1 ? -1 : studioSrc.indexOf('};', start);
  const listed = new Set();
  if (start !== -1 && end !== -1) {
    const catSrc = studioSrc.slice(start, end);
    const idRe = /\{\s*id:\s*'([a-z0-9_]+)'/g;
    while ((m = idRe.exec(catSrc))) listed.add(m[1]);
  }
  if (listed.size === 0) {
    return { ok: false, detail: 'CLIP_CATEGORIES tidak ditemukan di pose-studio-v2.html' };
  }
  const missing = [];
  used.forEach((id) => { if (!listed.has(id)) missing.push(id); });
  if (missing.length > 0) {
    return { ok: false, detail: `klip EngineV2 belum ada di Pose Studio: ${missing.join(', ')}` };
  }
  return { ok: true, detail: `${used.size} klip EngineV2 terdaftar di Pose Studio (termasuk kick_front)` };
}

function testFlightCeiling(AHO) {
  const E = AHO.EngineV2;
  const duel = E.createDuel({
    p1: 'andre',
    p2: 'emperor',
    p1Control: 'human',
    p2Control: 'human',
    headless: true,
    rng: mulberry32(5051)
  });
  duel.p1.en = 100;
  duel.p2.en = 100;
  duel.setInput('p1', { wantFly: true, moveY: -1 });
  duel.setInput('p2', { wantFly: true, moveY: -1 });
  let maxAlt1 = 0;
  let maxAlt2 = 0;
  for (let i = 0; i < 120; i++) {
    duel.step(1 / 60);
    duel.setInput('p1', { moveY: -1 });
    duel.setInput('p2', { moveY: -1 });
    maxAlt1 = Math.max(maxAlt1, E.FLOOR_Y - duel.p1.y);
    maxAlt2 = Math.max(maxAlt2, E.FLOOR_Y - duel.p2.y);
  }
  const cap1 = duel._maxFlightAlt(duel.p1);
  const cap2 = duel._maxFlightAlt(duel.p2);
  const ok = maxAlt1 <= cap1 + 1.5 && maxAlt2 <= cap2 + 1.5 && maxAlt1 > 50;
  return {
    ok,
    detail: `p1=${maxAlt1.toFixed(1)}/${cap1.toFixed(1)}px, p2=${maxAlt2.toFixed(1)}/${cap2.toFixed(1)}px`
  };
}

function main() {
  const AHO = loadHeadlessAHO();
  const tests = [
    ['20 duel AI BO3 (0 NaN)', () => test20AiDuels(AHO)],
    ['batas terbang <= loncatan maks', () => testFlightCeiling(AHO)],
    ['salto_flip terangkat', () => testSaltoFlipLift(AHO)],
    ['inReach tak memukul ke atas', () => testInReachNoUpwardHit(AHO)],
    ['beamStruggle tolak beam searah', () => testBeamStruggleRejectsSameDirection(AHO)],
    ['klip EngineV2 ada di Pose Studio', () => testEngineClipsInPoseStudio(AHO)]
  ];

  let failed = 0;
  for (const [name, fn] of tests) {
    let res;
    try {
      res = fn();
    } catch (err) {
      res = { ok: false, detail: `exception: ${err && err.message ? err.message : String(err)}` };
    }
    const tag = res.ok ? 'PASS' : 'FAIL';
    if (!res.ok) failed += 1;
    console.log(`[${tag}] ${name} — ${res.detail}`);
  }

  console.log(`Ringkasan: ${tests.length - failed}/${tests.length} PASS`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
