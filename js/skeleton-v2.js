/**
 * js/skeleton-v2.js — Aether Hero: Origin
 * Engine Skeleton V2: proporsi ternormalisasi, hirarki sendi multi-ruas,
 * 2-bone analytical IK kaki, foot roll, floor clamp, anchor virtual, dan
 * fisika sekunder (Verlet spring ringan).
 *
 * Tanpa bundler/framework. 0 shadowBlur. Global namespace: window.AHO.
 */
(function (global) {
  'use strict';

  const AHO = (global.AHO = global.AHO || {});

  const BASE_HEIGHT = 124;

  /**
   * Proporsi tubuh ternormalisasi (tinggi total ≈ 1.00)
   * Sumber resmi: docs/SKELETON_V2_BLUEPRINT.md
   */
  const PROPORTIONS = Object.freeze({
    male: Object.freeze({
      id: 'male',
      label: 'Male (1:6.0)',
      defaultScale: 1.04,
      headR: 0.083,
      neck: 0.042,
      spineLower: 0.075,
      spineMid: 0.115,
      spineUpper: 0.085,
      clavicle: 0.025,
      upperArm: 0.155,
      forearm: 0.140,
      hand: 0.060,
      thigh: 0.240,
      shin: 0.225,
      ankleHeight: 0.042,
      footBall: 0.055,
      footToe: 0.025,
      // Subtle 3/4 depth offset in side-view local units
      hipDepth: 0.015,
      shoulderDepth: 0.018,
      bodyRadiusRatio: 0.24,
      // Visual hints for debug studio
      headRatioLabel: '1:6.0',
      hairChainLen: 0.050,
      hairNodes: 3,
      capeChainLen: 0.088,
      capeNodes: 5
    }),
    female: Object.freeze({
      id: 'female',
      label: 'Female (1:5.8)',
      defaultScale: 0.98,
      headR: 0.086,
      neck: 0.044,
      spineLower: 0.072,
      spineMid: 0.110,
      spineUpper: 0.083,
      clavicle: 0.020,
      upperArm: 0.148,
      forearm: 0.134,
      hand: 0.056,
      thigh: 0.242,
      shin: 0.228,
      ankleHeight: 0.040,
      footBall: 0.050,
      footToe: 0.022,
      hipDepth: 0.013,
      shoulderDepth: 0.015,
      bodyRadiusRatio: 0.21,
      headRatioLabel: '1:5.8',
      hairChainLen: 0.068,
      hairNodes: 4,
      capeChainLen: 0.082,
      capeNodes: 5
    })
  });

  const HAND_POSES = Object.freeze(['fist', 'open', 'grip', 'claw', 'relaxed']);

  const DEFAULT_ANGLES = Object.freeze({
    spineLower: 0,
    spineMid: 0,
    spineUpper: 0,
    neck: 0,
    head: 0,
    clavicleF: 0,
    shoulderF: 0.14,
    elbowF: 0.25,
    wristF: 0,
    clavicleB: 0,
    shoulderB: -0.10,
    elbowB: 0.22,
    wristB: 0,
    thighF: 0.06,
    shinF: -0.08,
    ankleF: 0,
    toeF: 0,
    thighB: -0.06,
    shinB: -0.08,
    ankleB: 0,
    toeB: 0
  });

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getProportions(bodyType) {
    return bodyType === 'female' ? PROPORTIONS.female : PROPORTIONS.male;
  }

  /**
   * Neutral pelvis Y in normalized coordinates (floor is y = 0, up is negative).
   */
  function getNeutralHipY(prop) {
    return -(prop.ankleHeight + prop.shin + prop.thigh);
  }

  /**
   * Total neutral height in normalized coordinates (should be ≈ 1.00).
   */
  function getTotalHeightRatio(prop) {
    return (
      prop.ankleHeight +
      prop.shin +
      prop.thigh +
      prop.spineLower +
      prop.spineMid +
      prop.spineUpper +
      prop.neck +
      prop.headR * 2
    );
  }

  /**
   * Creates a mutable pose object for sampling/blending without per-frame GC spikes.
   */
  function createEmptyPose() {
    return {
      hip: { x: 0, y: 0, rot: 0 },
      angles: { ...DEFAULT_ANGLES },
      ikF: { w: 1, x: 0.065, y: 0, roll: 0 },
      ikB: { w: 1, x: -0.075, y: 0, roll: 0 },
      hands: { F: 'fist', B: 'fist' },
      expr: 'calm'
    };
  }

  /**
   * 2-Bone Analytical IK for legs in local facing space (+x forward, +y down).
   * Pole vector strictly bends the knee toward +x (forward facing direction),
   * preventing knee inversion in any grounded or crouched pose.
   */
  function solveLegIK(hipX, hipY, targetX, targetY, L1, L2, out) {
    const dx = targetX - hipX;
    const dy = targetY - hipY;
    const rawDist = Math.hypot(dx, dy);
    const minDist = Math.abs(L1 - L2) + 0.002;
    const maxDist = L1 + L2 - 0.001;
    const d = clamp(rawDist, minDist, maxDist);

    const baseAng = Math.atan2(dx, dy);
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const angA = Math.acos(cosA);

    // Positive angA biases knee toward +x (forward) in (sin, cos) convention.
    const thighWorld = baseAng + angA;
    const kneeX = hipX + Math.sin(thighWorld) * L1;
    const kneeY = hipY + Math.cos(thighWorld) * L1;

    // Aim shin from knee directly to clamped target along the ray
    const dirScale = rawDist > 1e-6 ? d / rawDist : 1;
    const effX = hipX + dx * dirScale;
    const effY = hipY + dy * dirScale;
    const shinWorld = Math.atan2(effX - kneeX, effY - kneeY);

    const ankleX = kneeX + Math.sin(shinWorld) * L2;
    const ankleY = kneeY + Math.cos(shinWorld) * L2;

    out.thighWorld = thighWorld;
    out.shinWorld = shinWorld;
    out.kneeX = kneeX;
    out.kneeY = kneeY;
    out.ankleX = ankleX;
    out.ankleY = ankleY;
    out.reached = rawDist <= maxDist + 0.005;
    out.targetX = targetX;
    out.targetY = targetY;
    return out;
  }

  /**
   * Computes grounded foot ankle target + ball + toe positions from an IK spec.
   * When footRoll > 0, ball stays clamped to the floor while ankle/heel lifts up.
   * When footRoll < 0, heel stays planted while ball/toe lifts up (heel strike).
   */
  function computeFootFromIK(ikSpec, prop, out) {
    const roll = clamp(ikSpec.roll || 0, -0.5, 1.0);
    // Floor clamp: target y <= 0 (0 = on floor, negative = raised in air)
    const floorLift = Math.min(0, ikSpec.y || 0);
    const groundY = floorLift;
    const footBaseX = ikSpec.x || 0;

    if (roll >= 0) {
      // Pivot around ball (toe hinge) — ball stays on groundY
      const rollAng = roll * 1.05; // up to ~60° tiptoe
      const ballX = footBaseX + prop.footBall * 0.55;
      const ballY = groundY;

      const vx = -prop.footBall;
      const vy = -prop.ankleHeight;
      const c = Math.cos(rollAng);
      const s = Math.sin(rollAng);
      const ankleX = ballX + (vx * c - vy * s);
      const ankleY = Math.min(groundY - prop.ankleHeight * 0.35, ballY + (vx * s + vy * c));

      // Toe stays flat on floor forward from ball (tiny flex at extreme roll)
      const toeX = ballX + prop.footToe;
      const toeY = groundY;

      out.ankleX = ankleX;
      out.ankleY = ankleY;
      out.ballX = ballX;
      out.ballY = ballY;
      out.toeX = toeX;
      out.toeY = toeY;
      out.footAngle = rollAng;
    } else {
      // Heel strike: lift ball & toe while heel/ankle stays near floor
      const tiltAng = roll * 0.7; // negative
      const ankleX = footBaseX - prop.footBall * 0.45;
      const ankleY = groundY - prop.ankleHeight;
      const c = Math.cos(tiltAng);
      const s = Math.sin(tiltAng);

      const bvx = prop.footBall;
      const bvy = prop.ankleHeight;
      const ballX = ankleX + (bvx * c - bvy * s);
      const ballY = Math.min(groundY, ankleY + (bvx * s + bvy * c));

      const tvx = prop.footToe;
      const toeX = ballX + tvx * c;
      const toeY = Math.min(groundY, ballY + tvx * s);

      out.ankleX = ankleX;
      out.ankleY = ankleY;
      out.ballX = ballX;
      out.ballY = ballY;
      out.toeX = toeX;
      out.toeY = toeY;
      out.footAngle = tiltAng;
    }
    return out;
  }

  /**
   * Allocates a skeleton joint container to reuse across frames (zero GC churn).
   */
  function createSkeletonState() {
    const pt = () => ({ x: 0, y: 0 });
    return {
      bodyType: 'male',
      scale: 1.04,
      facing: 1,
      worldHeight: BASE_HEIGHT * 1.04,
      root: pt(),
      pelvis: pt(),
      waist: pt(),
      chest: pt(),
      neck: pt(),
      head: pt(),
      headTop: pt(),
      clavicleF: pt(),
      shoulderF: pt(),
      elbowF: pt(),
      wristF: pt(),
      handF: pt(),
      clavicleB: pt(),
      shoulderB: pt(),
      elbowB: pt(),
      wristB: pt(),
      handB: pt(),
      hipF: pt(),
      kneeF: pt(),
      ankleF: pt(),
      ballF: pt(),
      toeF: pt(),
      hipB: pt(),
      kneeB: pt(),
      ankleB: pt(),
      ballB: pt(),
      toeB: pt(),
      // Virtual anchors
      center: pt(),
      eyes: pt(),
      weaponGripF: pt(),
      weaponGripB: pt(),
      weaponTipF: pt(),
      weaponTipB: pt(),
      shieldPos: pt(),
      // Debug metadata (angles & IK targets in world coords)
      headR: 10,
      headAngle: 0,
      pelvisAngle: 0,
      chestAngle: 0,
      handPoseF: 'fist',
      handPoseB: 'fist',
      expr: 'calm',
      weaponAngleF: 0,
      weaponAngleB: 0,
      ikDebug: {
        F: { w: 1, roll: 0, target: pt(), ball: pt(), reached: true },
        B: { w: 1, roll: 0, target: pt(), ball: pt(), reached: true }
      },
      bustSpring: createBustSpring()
    };
  }

  // Reusable scratch objects (single-threaded JS)
  const _ikScratchF = { thighWorld: 0, shinWorld: 0, kneeX: 0, kneeY: 0, ankleX: 0, ankleY: 0, reached: true, targetX: 0, targetY: 0 };
  const _ikScratchB = { thighWorld: 0, shinWorld: 0, kneeX: 0, kneeY: 0, ankleX: 0, ankleY: 0, reached: true, targetX: 0, targetY: 0 };
  const _footScratchF = { ankleX: 0, ankleY: 0, ballX: 0, ballY: 0, toeX: 0, toeY: 0, footAngle: 0 };
  const _footScratchB = { ankleX: 0, ankleY: 0, ballX: 0, ballY: 0, toeX: 0, toeY: 0, footAngle: 0 };

  function setWorld(dst, rootX, rootY, lx, ly, scalePx, facing) {
    dst.x = rootX + lx * scalePx * facing;
    dst.y = rootY + ly * scalePx;
  }

  /**
   * Resolves one leg (FK + optional IK blending + foot roll + floor clamp).
   */
  function resolveLeg(side, hipX, hipY, hipRot, ang, ikSpec, prop, ikScratch, footScratch, outPts) {
    const L1 = prop.thigh;
    const L2 = prop.shin;
    const ikW = clamp(ikSpec && ikSpec.w != null ? ikSpec.w : 0, 0, 1);

    // Pure FK angles (relative to pelvis rotation)
    const fkThigh = hipRot + (ang.thigh || 0);
    const fkShin = fkThigh + (ang.shin || 0);
    const fkFoot = ang.ankle || 0;
    const fkToe = ang.toe || 0;

    let thighW = fkThigh;
    let shinW = fkShin;
    let ballX, ballY, toeX, toeY, ankleX, ankleY;
    let reached = true;
    let targetAnkleX = 0, targetAnkleY = 0;

    if (ikW > 0.001) {
      computeFootFromIK(ikSpec, prop, footScratch);
      targetAnkleX = footScratch.ankleX;
      targetAnkleY = footScratch.ankleY;

      solveLegIK(hipX, hipY, targetAnkleX, targetAnkleY, L1, L2, ikScratch);
      reached = ikScratch.reached;

      // Blend angles smoothly so bone lengths remain 100% rigid
      thighW = lerp(fkThigh, ikScratch.thighWorld, ikW);
      shinW = lerp(fkShin, ikScratch.shinWorld, ikW);
    }

    const kneeX = hipX + Math.sin(thighW) * L1;
    const kneeY = hipY + Math.cos(thighW) * L1;
    ankleX = kneeX + Math.sin(shinW) * L2;
    ankleY = kneeY + Math.cos(shinW) * L2;

    // FK foot points (horizontal forward at fkFoot = 0)
    const fkBallAng = fkFoot;
    const fkBallX = ankleX + Math.cos(fkBallAng) * prop.footBall;
    const fkBallY = ankleY + Math.sin(fkBallAng) * prop.footBall + prop.ankleHeight * Math.cos(fkBallAng);
    const fkToeAng = fkBallAng + fkToe;
    const fkToeX = fkBallX + Math.cos(fkToeAng) * prop.footToe;
    const fkToeY = fkBallY + Math.sin(fkToeAng) * prop.footToe;

    if (ikW > 0.001) {
      // Blend foot placement from FK toward floor-clamped IK foot roll
      const ikBallX = ankleX + (footScratch.ballX - footScratch.ankleX);
      const ikBallY = Math.min(0, ankleY + (footScratch.ballY - footScratch.ankleY));
      const ikToeX = ikBallX + (footScratch.toeX - footScratch.ballX);
      const ikToeY = Math.min(0, ikBallY + (footScratch.toeY - footScratch.ballY));

      ballX = lerp(fkBallX, ikBallX, ikW);
      ballY = lerp(fkBallY, ikBallY, ikW);
      toeX = lerp(fkToeX, ikToeX, ikW);
      toeY = lerp(fkToeY, ikToeY, ikW);
    } else {
      ballX = fkBallX;
      ballY = fkBallY;
      toeX = fkToeX;
      toeY = fkToeY;
    }

    outPts.kneeX = kneeX;
    outPts.kneeY = kneeY;
    outPts.ankleX = ankleX;
    outPts.ankleY = ankleY;
    outPts.ballX = ballX;
    outPts.ballY = ballY;
    outPts.toeX = toeX;
    outPts.toeY = toeY;
    outPts.targetX = targetAnkleX;
    outPts.targetY = targetAnkleY;
    outPts.ikBallX = ikW > 0.001 ? footScratch.ballX : ballX;
    outPts.ikBallY = ikW > 0.001 ? footScratch.ballY : ballY;
    outPts.w = ikW;
    outPts.roll = ikSpec ? (ikSpec.roll || 0) : 0;
    outPts.reached = reached;
  }

  const _legOutF = {};
  const _legOutB = {};

  /**
   * Computes full Skeleton V2 joints and virtual anchors into `outSkel`.
   *
   * @param {object} actor - { x, y, facing, bodyType, scale, weaponLen }
   * @param {object} pose  - OriginPose { hip, angles, ikF, ikB, hands, expr }
   * @param {object} [outSkel] - Optional reusable skeleton object
   */
  function computeSkeletonV2(actor, pose, outSkel) {
    const skel = outSkel || createSkeletonState();
    const bodyType = actor.bodyType === 'female' ? 'female' : 'male';
    const prop = getProportions(bodyType);
    const scale = actor.scale != null ? actor.scale : prop.defaultScale;
    const facing = actor.facing === -1 ? -1 : 1;
    const scalePx = (actor.baseHeight || BASE_HEIGHT) * scale;
    const rootX = actor.x || 0;
    const rootY = actor.y || 0;
    const weaponLen = actor.weaponLen != null ? actor.weaponLen : 0.42;

    const a = (pose && pose.angles) || DEFAULT_ANGLES;
    const hip = (pose && pose.hip) || { x: 0, y: 0, rot: 0 };

    skel.bodyType = bodyType;
    skel.scale = scale;
    skel.facing = facing;
    skel.worldHeight = scalePx;
    skel.headR = prop.headR * scalePx;
    skel.handPoseF = (pose && pose.hands && pose.hands.F) || 'fist';
    skel.handPoseB = (pose && pose.hands && pose.hands.B) || 'fist';
    skel.expr = (pose && pose.expr) || 'calm';

    skel.root.x = rootX;
    skel.root.y = rootY;

    // 1. Pelvis
    const neutralHipY = getNeutralHipY(prop);
    const pelvisX = hip.x || 0;
    const pelvisY = neutralHipY + (hip.y || 0);
    const pelvisRot = hip.rot || 0;

    // 2. Multi-segment Spine (upward convention: dir = (sin(a), -cos(a)))
    const sLowerAng = pelvisRot + (a.spineLower || 0);
    const waistX = pelvisX + Math.sin(sLowerAng) * prop.spineLower;
    const waistY = pelvisY - Math.cos(sLowerAng) * prop.spineLower;

    const sMidAng = sLowerAng + (a.spineMid || 0);
    const chestX = waistX + Math.sin(sMidAng) * prop.spineMid;
    const chestY = waistY - Math.cos(sMidAng) * prop.spineMid;

    const sUpperAng = sMidAng + (a.spineUpper || 0);
    const neckBaseX = chestX + Math.sin(sUpperAng) * prop.spineUpper;
    const neckBaseY = chestY - Math.cos(sUpperAng) * prop.spineUpper;

    // 3. Neck & Head
    const neckAng = sUpperAng + (a.neck || 0) + 0.04; // subtle natural forward tilt
    const headCenterBaseX = neckBaseX + Math.sin(neckAng) * prop.neck;
    const headCenterBaseY = neckBaseY - Math.cos(neckAng) * prop.neck;

    const headAng = neckAng + (a.head || 0);
    const headX = headCenterBaseX + Math.sin(headAng) * prop.headR;
    const headY = headCenterBaseY - Math.cos(headAng) * prop.headR;
    const headTopX = headX + Math.sin(headAng) * prop.headR;
    const headTopY = headY - Math.cos(headAng) * prop.headR;

    // 4. Arms (Front & Back) — clavicles support vertical/forward shrug
    const clavAngleF = a.clavicleF || 0;
    const clavFX = neckBaseX + prop.shoulderDepth * Math.cos(sUpperAng) + Math.sin(clavAngleF) * prop.clavicle * 0.4;
    const clavFY = neckBaseY + prop.shoulderDepth * Math.sin(sUpperAng) * 0.35 + 0.014;
    const shFX = clavFX + prop.clavicle * 0.6;
    const shFY = clavFY - Math.sin(clavAngleF) * prop.clavicle * 0.7;

    const upArmF = sUpperAng + (a.shoulderF != null ? a.shoulderF : DEFAULT_ANGLES.shoulderF);
    const elFX = shFX + Math.sin(upArmF) * prop.upperArm;
    const elFY = shFY + Math.cos(upArmF) * prop.upperArm;

    const loArmF = upArmF + (a.elbowF != null ? a.elbowF : DEFAULT_ANGLES.elbowF);
    const wrFX = elFX + Math.sin(loArmF) * prop.forearm;
    const wrFY = elFY + Math.cos(loArmF) * prop.forearm;

    const hdAngF = loArmF + (a.wristF || 0);
    const hdFX = wrFX + Math.sin(hdAngF) * prop.hand;
    const hdFY = wrFY + Math.cos(hdAngF) * prop.hand;

    const clavAngleB = a.clavicleB || 0;
    const clavBX = neckBaseX - prop.shoulderDepth * Math.cos(sUpperAng) - Math.sin(clavAngleB) * prop.clavicle * 0.4;
    const clavBY = neckBaseY - prop.shoulderDepth * Math.sin(sUpperAng) * 0.35 + 0.014;
    const shBX = clavBX - prop.clavicle * 0.6;
    const shBY = clavBY - Math.sin(clavAngleB) * prop.clavicle * 0.7;

    const upArmB = sUpperAng + (a.shoulderB != null ? a.shoulderB : DEFAULT_ANGLES.shoulderB);
    const elBX = shBX + Math.sin(upArmB) * prop.upperArm;
    const elBY = shBY + Math.cos(upArmB) * prop.upperArm;

    const loArmB = upArmB + (a.elbowB != null ? a.elbowB : DEFAULT_ANGLES.elbowB);
    const wrBX = elBX + Math.sin(loArmB) * prop.forearm;
    const wrBY = elBY + Math.cos(loArmB) * prop.forearm;

    const hdAngB = loArmB + (a.wristB || 0);
    const hdBX = wrBX + Math.sin(hdAngB) * prop.hand;
    const hdBY = wrBY + Math.cos(hdAngB) * prop.hand;

    // 5. Legs (Front & Back) — 2-Bone IK with floor clamp & foot roll
    const hipFX = pelvisX + prop.hipDepth * Math.cos(pelvisRot);
    const hipFY = pelvisY + prop.hipDepth * Math.sin(pelvisRot) * 0.4;
    resolveLeg(
      'F',
      hipFX,
      hipFY,
      pelvisRot,
      { thigh: a.thighF, shin: a.shinF, ankle: a.ankleF, toe: a.toeF },
      pose && pose.ikF,
      prop,
      _ikScratchF,
      _footScratchF,
      _legOutF
    );

    const hipBX = pelvisX - prop.hipDepth * Math.cos(pelvisRot);
    const hipBY = pelvisY - prop.hipDepth * Math.sin(pelvisRot) * 0.4;
    resolveLeg(
      'B',
      hipBX,
      hipBY,
      pelvisRot,
      { thigh: a.thighB, shin: a.shinB, ankle: a.ankleB, toe: a.toeB },
      pose && pose.ikB,
      prop,
      _ikScratchB,
      _footScratchB,
      _legOutB
    );

    // 6. Write world coordinates
    setWorld(skel.pelvis, rootX, rootY, pelvisX, pelvisY, scalePx, facing);
    setWorld(skel.waist, rootX, rootY, waistX, waistY, scalePx, facing);
    setWorld(skel.chest, rootX, rootY, chestX, chestY, scalePx, facing);
    setWorld(skel.neck, rootX, rootY, neckBaseX, neckBaseY, scalePx, facing);
    setWorld(skel.head, rootX, rootY, headX, headY, scalePx, facing);
    setWorld(skel.headTop, rootX, rootY, headTopX, headTopY, scalePx, facing);

    setWorld(skel.clavicleF, rootX, rootY, clavFX, clavFY, scalePx, facing);
    setWorld(skel.shoulderF, rootX, rootY, shFX, shFY, scalePx, facing);
    setWorld(skel.elbowF, rootX, rootY, elFX, elFY, scalePx, facing);
    setWorld(skel.wristF, rootX, rootY, wrFX, wrFY, scalePx, facing);
    setWorld(skel.handF, rootX, rootY, hdFX, hdFY, scalePx, facing);

    setWorld(skel.clavicleB, rootX, rootY, clavBX, clavBY, scalePx, facing);
    setWorld(skel.shoulderB, rootX, rootY, shBX, shBY, scalePx, facing);
    setWorld(skel.elbowB, rootX, rootY, elBX, elBY, scalePx, facing);
    setWorld(skel.wristB, rootX, rootY, wrBX, wrBY, scalePx, facing);
    setWorld(skel.handB, rootX, rootY, hdBX, hdBY, scalePx, facing);

    setWorld(skel.hipF, rootX, rootY, hipFX, hipFY, scalePx, facing);
    setWorld(skel.kneeF, rootX, rootY, _legOutF.kneeX, _legOutF.kneeY, scalePx, facing);
    setWorld(skel.ankleF, rootX, rootY, _legOutF.ankleX, _legOutF.ankleY, scalePx, facing);
    setWorld(skel.ballF, rootX, rootY, _legOutF.ballX, _legOutF.ballY, scalePx, facing);
    setWorld(skel.toeF, rootX, rootY, _legOutF.toeX, _legOutF.toeY, scalePx, facing);

    setWorld(skel.hipB, rootX, rootY, hipBX, hipBY, scalePx, facing);
    setWorld(skel.kneeB, rootX, rootY, _legOutB.kneeX, _legOutB.kneeY, scalePx, facing);
    setWorld(skel.ankleB, rootX, rootY, _legOutB.ankleX, _legOutB.ankleY, scalePx, facing);
    setWorld(skel.ballB, rootX, rootY, _legOutB.ballX, _legOutB.ballY, scalePx, facing);
    setWorld(skel.toeB, rootX, rootY, _legOutB.toeX, _legOutB.toeY, scalePx, facing);

    // 7. Virtual Anchors
    skel.center.x = (skel.pelvis.x + skel.chest.x) * 0.5;
    skel.center.y = (skel.pelvis.y + skel.chest.y) * 0.5;

    const eyeAng = headAng + 1.42;
    const eyeLX = headX + Math.sin(eyeAng) * prop.headR * 0.62;
    const eyeLY = headY - Math.cos(eyeAng) * prop.headR * 0.62;
    setWorld(skel.eyes, rootX, rootY, eyeLX, eyeLY, scalePx, facing);

    const gripFX = wrFX + Math.sin(hdAngF) * (prop.hand * 0.55);
    const gripFY = wrFY + Math.cos(hdAngF) * (prop.hand * 0.55);
    const gripBX = wrBX + Math.sin(hdAngB) * (prop.hand * 0.55);
    const gripBY = wrBY + Math.cos(hdAngB) * (prop.hand * 0.55);

    const tipFX = gripFX + Math.sin(hdAngF) * weaponLen;
    const tipFY = gripFY + Math.cos(hdAngF) * weaponLen;
    const tipBX = gripBX + Math.sin(hdAngB) * weaponLen;
    const tipBY = gripBY + Math.cos(hdAngB) * weaponLen;

    setWorld(skel.weaponGripF, rootX, rootY, gripFX, gripFY, scalePx, facing);
    setWorld(skel.weaponGripB, rootX, rootY, gripBX, gripBY, scalePx, facing);
    setWorld(skel.weaponTipF, rootX, rootY, tipFX, tipFY, scalePx, facing);
    setWorld(skel.weaponTipB, rootX, rootY, tipBX, tipBY, scalePx, facing);

    const shdX = (elFX + wrFX) * 0.5 + 0.055;
    const shdY = (elFY + wrFY) * 0.5;
    setWorld(skel.shieldPos, rootX, rootY, shdX, shdY, scalePx, facing);

    // 8. Debug / metadata angles in world orientation
    skel.pelvisAngle = pelvisRot * facing;
    skel.chestAngle = sMidAng * facing;
    skel.headAngle = headAng * facing;
    skel.weaponAngleF = Math.atan2(skel.weaponTipF.y - skel.weaponGripF.y, skel.weaponTipF.x - skel.weaponGripF.x);
    skel.weaponAngleB = Math.atan2(skel.weaponTipB.y - skel.weaponGripB.y, skel.weaponTipB.x - skel.weaponGripB.x);

    skel.ikDebug.F.w = _legOutF.w;
    skel.ikDebug.F.roll = _legOutF.roll;
    skel.ikDebug.F.reached = _legOutF.reached;
    setWorld(skel.ikDebug.F.target, rootX, rootY, _legOutF.targetX, _legOutF.targetY, scalePx, facing);
    setWorld(skel.ikDebug.F.ball, rootX, rootY, _legOutF.ikBallX, _legOutF.ikBallY, scalePx, facing);

    skel.ikDebug.B.w = _legOutB.w;
    skel.ikDebug.B.roll = _legOutB.roll;
    skel.ikDebug.B.reached = _legOutB.reached;
    setWorld(skel.ikDebug.B.target, rootX, rootY, _legOutB.targetX, _legOutB.targetY, scalePx, facing);
    setWorld(skel.ikDebug.B.ball, rootX, rootY, _legOutB.ikBallX, _legOutB.ikBallY, scalePx, facing);

    return skel;
  }

  /**
   * Lightweight Verlet / Spring Secondary Physics (3–5 nodes max per strand).
   * Separated from the main skeleton hierarchy so hair/cape never fight IK.
   */
  function createSpringChain(count, segLen, opts) {
    const n = clamp(Math.round(count || 4), 2, 5);
    const nodes = [];
    for (let i = 0; i < n; i++) {
      nodes.push({ x: 0, y: 0, px: 0, py: 0 });
    }
    return {
      nodes,
      segLen: segLen || 16,
      damping: (opts && opts.damping) != null ? opts.damping : 0.90,
      gravity: (opts && opts.gravity) != null ? opts.gravity : 780,
      windX: (opts && opts.windX) != null ? opts.windX : -140,
      iterations: (opts && opts.iterations) || 3,
      initialized: false
    };
  }

  function resetSpringChain(chain, anchorX, anchorY, dirX, dirY) {
    const dx = dirX != null ? dirX : -1;
    const dy = dirY != null ? dirY : 0.6;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    let cx = anchorX;
    let cy = anchorY;
    for (let i = 0; i < chain.nodes.length; i++) {
      if (i > 0) {
        const bend = i * 0.24;
        const stepX = nx * Math.cos(bend * (nx < 0 ? -1 : 1));
        const stepY = ny + bend * 0.85;
        const sl = Math.hypot(stepX, stepY) || 1;
        cx += (stepX / sl) * chain.segLen;
        cy += (stepY / sl) * chain.segLen;
      }
      chain.nodes[i].x = cx;
      chain.nodes[i].y = cy;
      chain.nodes[i].px = cx;
      chain.nodes[i].py = cy;
    }
    chain.initialized = true;
  }

  function stepSpringChain(chain, anchorX, anchorY, dt, opts) {
    const nodes = chain.nodes;
    const n = nodes.length;
    if (!chain.initialized) {
      const facing = (opts && opts.facing) || 1;
      resetSpringChain(chain, anchorX, anchorY, -facing * 0.8, 0.7);
      return chain;
    }
    const stepDt = clamp(dt || 0, 0, 0.05);
    if (stepDt <= 0.00001) {
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;
      return chain;
    }

    const damping = chain.damping;
    const windX = (opts && opts.windX != null) ? opts.windX : chain.windX;
    const gravity = (opts && opts.gravity != null) ? opts.gravity : chain.gravity;
    const floorY = (opts && opts.floorY != null) ? opts.floorY : Infinity;
    const dt2 = stepDt * stepDt;

    nodes[0].x = anchorX;
    nodes[0].y = anchorY;
    nodes[0].px = anchorX;
    nodes[0].py = anchorY;

    for (let i = 1; i < n; i++) {
      const p = nodes[i];
      const vx = (p.x - p.px) * damping;
      const vy = (p.y - p.py) * damping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + windX * dt2;
      p.y += vy + gravity * dt2;
      if (p.y > floorY) p.y = floorY;
    }

    // Distance constraints
    const segLen = chain.segLen;
    for (let iter = 0; iter < chain.iterations; iter++) {
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;
      for (let i = 0; i < n - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - segLen) / dist;
        if (i === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.35;
          a.y += dy * diff * 0.35;
          b.x -= dx * diff * 0.65;
          b.y -= dy * diff * 0.65;
        }
        if (b.y > floorY) b.y = floorY;
      }
    }

    return chain;
  }

  /**
   * Computes a flat compact snapshot of key joint positions for afterimage/vanish VFX.
   */
  function snapshotSkeleton(skel) {
    const cp = (p) => ({ x: p.x, y: p.y });
    return {
      facing: skel.facing,
      headR: skel.headR,
      pelvis: cp(skel.pelvis),
      waist: cp(skel.waist),
      chest: cp(skel.chest),
      neck: cp(skel.neck),
      head: cp(skel.head),
      shoulderF: cp(skel.shoulderF),
      elbowF: cp(skel.elbowF),
      handF: cp(skel.handF),
      shoulderB: cp(skel.shoulderB),
      elbowB: cp(skel.elbowB),
      handB: cp(skel.handB),
      hipF: cp(skel.hipF),
      kneeF: cp(skel.kneeF),
      ankleF: cp(skel.ankleF),
      ballF: cp(skel.ballF),
      toeF: cp(skel.toeF),
      hipB: cp(skel.hipB),
      kneeB: cp(skel.kneeB),
      ankleB: cp(skel.ankleB),
      ballB: cp(skel.ballB),
      toeB: cp(skel.toeB)
    };
  }

  /**
   * Lightweight visual-only 2D damped harmonic spring for female bust secondary motion.
   * Never modifies bone lengths, joint positions, or RigAdapter bounds.
   */
  function createBustSpring() {
    return {
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
      prevChestX: 0,
      prevChestY: 0,
      prevVx: 0,
      prevVy: 0,
      prevFacing: 1,
      initialized: false
    };
  }

  function resetBustSpring(spring, skel) {
    if (!spring) return spring;
    const isFemale = skel && skel.bodyType === 'female';
    const h = (skel && skel.worldHeight) || BASE_HEIGHT;
    const restDy = isFemale ? h * 0.0028 : 0;
    spring.dx = 0;
    spring.dy = restDy;
    spring.vx = 0;
    spring.vy = 0;
    if (skel && skel.chest) {
      spring.prevChestX = skel.chest.x;
      spring.prevChestY = skel.chest.y;
    }
    spring.prevVx = 0;
    spring.prevVy = 0;
    spring.prevFacing = skel && skel.facing === -1 ? -1 : 1;
    spring.initialized = Boolean(skel && skel.chest);
    return spring;
  }

  function stepBustSpring(skel, dt, enabled) {
    if (!skel) return null;
    if (!skel.bustSpring) skel.bustSpring = createBustSpring();
    const s = skel.bustSpring;
    const isFemale = skel.bodyType === 'female';

    if (!isFemale || enabled === false) {
      s.dx = 0;
      s.dy = 0;
      s.vx = 0;
      s.vy = 0;
      s.prevChestX = skel.chest.x;
      s.prevChestY = skel.chest.y;
      s.prevVx = 0;
      s.prevVy = 0;
      s.prevFacing = skel.facing === -1 ? -1 : 1;
      s.initialized = true;
      return s;
    }

    const h = Math.max(10, skel.worldHeight || BASE_HEIGHT);
    const facing = skel.facing === -1 ? -1 : 1;
    const restDx = 0;
    const restDy = h * 0.0028; // subtle static gravity sag
    const maxOffset = h * 0.012; // strictly bounded inside 0.008–0.014 H
    const chestX = skel.chest.x;
    const chestY = skel.chest.y;

    // Initialize or handle facing flip cleanly without violent snap
    if (!s.initialized || s.prevFacing !== facing) {
      s.dx = Number.isFinite(s.dx) ? clamp(s.dx, -maxOffset, maxOffset) : restDx;
      s.dy = Number.isFinite(s.dy) ? clamp(s.dy, -maxOffset, maxOffset) : restDy;
      s.vx = 0;
      s.vy = 0;
      s.prevChestX = chestX;
      s.prevChestY = chestY;
      s.prevVx = 0;
      s.prevVy = 0;
      s.prevFacing = facing;
      s.initialized = true;
      return s;
    }

    // Pause / scrub / dt <= 0: keep stable, zero jitter, zero NaN
    const stepDt = Number.isFinite(dt) ? clamp(dt, 0, 0.05) : 0;
    if (stepDt <= 0.00001) {
      s.prevChestX = chestX;
      s.prevChestY = chestY;
      s.prevVx = 0;
      s.prevVy = 0;
      if (!Number.isFinite(s.dx) || !Number.isFinite(s.dy)) {
        s.dx = restDx;
        s.dy = restDy;
      }
      return s;
    }

    // Compute chest velocity in local facing space (+x forward, +y down)
    const rawVx = ((chestX - s.prevChestX) / stepDt) * facing;
    const rawVy = (chestY - s.prevChestY) / stepDt;
    const cVx = clamp(rawVx, -900, 900);
    const cVy = clamp(rawVy, -900, 900);

    // Protect against clip-switch teleports
    const jumpDist = Math.hypot(chestX - s.prevChestX, chestY - s.prevChestY);
    let cAx = 0;
    let cAy = 0;
    if (jumpDist < h * 0.22) {
      cAx = clamp((cVx - s.prevVx) / stepDt, -3600, 3600);
      cAy = clamp((cVy - s.prevVy) / stepDt, -3600, 3600);
    }

    s.prevChestX = chestX;
    s.prevChestY = chestY;
    s.prevVx = cVx;
    s.prevVy = cVy;

    // Critically-high damped harmonic spring (settles cleanly in ~1-2 oscillations)
    const stiffness = 185;
    const damping = 19;
    const inertiaX = 0.0085 * (h / BASE_HEIGHT);
    const inertiaY = 0.0105 * (h / BASE_HEIGHT);
    const dragY = 0.0095;

    const subSteps = stepDt > 0.018 ? 2 : 1;
    const subDt = stepDt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      const fx = -stiffness * (s.dx - restDx) - damping * s.vx - cAx * inertiaX;
      const fy = -stiffness * (s.dy - restDy) - damping * s.vy - cAy * inertiaY - cVy * dragY;
      s.vx += fx * subDt;
      s.vy += fy * subDt;
      s.dx += s.vx * subDt;
      s.dy += s.vy * subDt;
    }

    if (!Number.isFinite(s.dx) || !Number.isFinite(s.dy) || !Number.isFinite(s.vx) || !Number.isFinite(s.vy)) {
      s.dx = restDx;
      s.dy = restDy;
      s.vx = 0;
      s.vy = 0;
    }

    const mag = Math.hypot(s.dx, s.dy);
    if (mag > maxOffset) {
      const k = maxOffset / mag;
      s.dx *= k;
      s.dy *= k;
      s.vx *= 0.5;
      s.vy *= 0.5;
    }

    return s;
  }

  AHO.SkeletonV2 = {
    BASE_HEIGHT,
    PROPORTIONS,
    HAND_POSES,
    DEFAULT_ANGLES,
    getProportions,
    getNeutralHipY,
    getTotalHeightRatio,
    createEmptyPose,
    createSkeletonState,
    solveLegIK,
    computeFootFromIK,
    computeSkeletonV2,
    createSpringChain,
    resetSpringChain,
    stepSpringChain,
    createBustSpring,
    resetBustSpring,
    stepBustSpring,
    snapshotSkeleton
  };
})(window);
