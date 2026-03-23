import {
  clamp,
  distance,
  midpoint,
  projectScalar
} from "../shared/math.js";

const FINGER_INDEX = {
  thumb: [1, 2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20]
};

function unwrapPosition(jointLike) {
  return jointLike?.position ?? jointLike ?? null;
}

function getHand(frame, preferred = "right") {
  return frame.hands?.find((hand) => hand.handedness === preferred)
    ?? frame.hands?.find((hand) => hand.handedness !== preferred)
    ?? null;
}

function getFingerTip(hand, name) {
  const index = FINGER_INDEX[name][3];
  return unwrapPosition(hand?.landmarks?.[index]);
}

function getFingerPip(hand, name) {
  const index = FINGER_INDEX[name][1];
  return unwrapPosition(hand?.landmarks?.[index]);
}

function getFingerMcp(hand, name) {
  const index = FINGER_INDEX[name][0];
  return unwrapPosition(hand?.landmarks?.[index]);
}

function getWrist(hand) {
  return unwrapPosition(hand?.landmarks?.[0]);
}

function isFingerExtended(hand, name) {
  const wrist = getWrist(hand);
  const tip = getFingerTip(hand, name);
  const pip = getFingerPip(hand, name);
  const mcp = getFingerMcp(hand, name);

  if (!wrist || !tip || !pip || !mcp) {
    return false;
  }

  const tipDistance = distance(tip, wrist);
  const pipDistance = distance(pip, wrist);
  const mcpDistance = distance(mcp, wrist);
  return tipDistance > pipDistance * 1.08 && tipDistance > mcpDistance * 1.2;
}

function countCurledFingers(hand) {
  return ["index", "middle", "ring", "pinky"].filter((name) => !isFingerExtended(hand, name)).length;
}

function computeKneeBend(body) {
  const left = body.leftHip?.position && body.leftKnee?.position && body.leftAnkle?.position
    ? Math.abs(body.leftHip.position.y - body.leftAnkle.position.y)
    : 0;
  const right = body.rightHip?.position && body.rightKnee?.position && body.rightAnkle?.position
    ? Math.abs(body.rightHip.position.y - body.rightAnkle.position.y)
    : 0;
  const leftThigh = body.leftHip?.position && body.leftKnee?.position
    ? Math.abs(body.leftHip.position.y - body.leftKnee.position.y)
    : 0;
  const rightThigh = body.rightHip?.position && body.rightKnee?.position
    ? Math.abs(body.rightHip.position.y - body.rightKnee.position.y)
    : 0;

  if (!left && !right) {
    return 0;
  }

  return 1 - clamp((leftThigh + rightThigh) / Math.max(left + right, 0.001), 0, 1);
}

function computeTorsoTwist(body) {
  const leftShoulder = body.leftShoulder?.position;
  const rightShoulder = body.rightShoulder?.position;
  const leftHip = body.leftHip?.position;
  const rightHip = body.rightHip?.position;

  if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) {
    return 0;
  }

  const shoulderDepth = (rightShoulder.z ?? 0) - (leftShoulder.z ?? 0);
  const hipDepth = (rightHip.z ?? 0) - (leftHip.z ?? 0);
  return shoulderDepth - hipDepth * 0.65;
}

function computeShoulderDrive(body) {
  const left = Math.abs(body.leftWrist?.velocity?.y ?? 0);
  const right = Math.abs(body.rightWrist?.velocity?.y ?? 0);
  return (left + right) * 0.5;
}

function computeGaitDrive(body) {
  const leftAnkleVelocity = Math.abs(body.leftAnkle?.velocity?.y ?? 0);
  const rightAnkleVelocity = Math.abs(body.rightAnkle?.velocity?.y ?? 0);
  const oppositeLegPhase = (body.leftAnkle?.velocity?.y ?? 0) * (body.rightAnkle?.velocity?.y ?? 0) < 0 ? 1 : 0.55;
  return ((leftAnkleVelocity + rightAnkleVelocity) * 0.5) * oppositeLegPhase;
}

export class GestureEngine {
  constructor(config = {}) {
    this.config = {
      fireTapDistance: 0.04,
      zoomHoldDistance: 0.08,
      neutralForwardLean: 0,
      neutralSideLean: 0,
      forwardLeanWalk: 0.08,
      forwardLeanRun: 0.15,
      armDriveWalk: 0.12,
      armDriveRun: 0.22,
      gaitDriveWalk: 0.14,
      gaitDriveRun: 0.26,
      backwardLeanStop: -0.05,
      sideLeanThreshold: 0.05,
      torsoTwistThreshold: 0.03,
      jumpVelocity: -0.45,
      punchVelocity: 0.55,
      heavySwingVelocity: 0.75,
      crouchThreshold: 0.22,
      grabPinchDistance: 0.028,
      ...config
    };

    this.previousTimestamp = null;
    this.previousHipCenter = null;
    this.previousWrist = new Map();
    this.latches = new Map();
  }

  applyCalibration(profile = {}) {
    Object.assign(this.config, profile);
  }

  edgeTrigger(key, active) {
    const wasActive = this.latches.get(key) ?? false;
    this.latches.set(key, active);
    return active && !wasActive;
  }

  transition(key, active) {
    const wasActive = this.latches.get(key) ?? false;
    this.latches.set(key, active);
    return {
      started: active && !wasActive,
      ended: !active && wasActive
    };
  }

  update(frame) {
    const timestamp = frame.timestamp ?? Date.now();
    const deltaMs = this.previousTimestamp === null ? 16 : Math.max(timestamp - this.previousTimestamp, 1);
    const body = frame.body ?? {};
    const rightHand = getHand(frame, "right");
    const leftHand = getHand(frame, "left");
    const combatHand = rightHand ?? leftHand;
    const events = [];
    const states = {
      zoom: false,
      crouch: false,
      walk: false,
      run: false,
      stop: false,
      strafe: "none",
      hold: false,
      reach: false,
      armsBack: false
    };

    const pelvis = body.pelvis?.position ?? midpoint(body.leftHip?.position, body.rightHip?.position);
    const chest = body.chest?.position ?? midpoint(body.leftShoulder?.position, body.rightShoulder?.position);
    const hipCenter = pelvis;

    const forwardLean = pelvis && chest
      ? pelvis.z - chest.z - this.config.neutralForwardLean
      : 0;
    const sideLean = pelvis && chest
      ? chest.x - pelvis.x - this.config.neutralSideLean
      : 0;
    const hipVelocityY = hipCenter && this.previousHipCenter
      ? ((hipCenter.y - this.previousHipCenter.y) * 1000) / deltaMs
      : 0;
    const leftWristVelocityY = Math.abs(body.leftWrist?.velocity?.y ?? 0);
    const rightWristVelocityY = Math.abs(body.rightWrist?.velocity?.y ?? 0);
    const oppositeArmPhase = (body.leftWrist?.velocity?.y ?? 0) * (body.rightWrist?.velocity?.y ?? 0) < 0 ? 1 : 0.55;
    const armDrive = ((leftWristVelocityY + rightWristVelocityY) * 0.5) * oppositeArmPhase;
    const gaitDrive = computeGaitDrive(body);
    const torsoTwist = computeTorsoTwist(body);
    const shoulderDrive = computeShoulderDrive(body);

    const walkByLean = forwardLean > this.config.forwardLeanWalk;
    const runByLean = forwardLean > this.config.forwardLeanRun;
    const walkByArms = armDrive > this.config.armDriveWalk;
    const runByArms = armDrive > this.config.armDriveRun;
    const walkByGait = gaitDrive > this.config.gaitDriveWalk;
    const runByGait = gaitDrive > this.config.gaitDriveRun;
    const moveIntensity = clamp(
      Math.max(
        projectScalar(forwardLean, this.config.forwardLeanWalk, this.config.forwardLeanRun + 0.08),
        projectScalar(armDrive, this.config.armDriveWalk, this.config.armDriveRun + 0.1),
        projectScalar(gaitDrive, this.config.gaitDriveWalk, this.config.gaitDriveRun + 0.12)
      ),
      0,
      1
    );
    states.walk = walkByLean || walkByArms || walkByGait;
    states.run = (runByLean || runByArms || runByGait) && moveIntensity > 0.42;
    states.stop = forwardLean < this.config.backwardLeanStop && gaitDrive < this.config.gaitDriveWalk * 0.75;

    if (sideLean > this.config.sideLeanThreshold) {
      states.strafe = "right";
    } else if (sideLean < -this.config.sideLeanThreshold) {
      states.strafe = "left";
    } else if (torsoTwist > this.config.torsoTwistThreshold) {
      states.strafe = "right";
    } else if (torsoTwist < -this.config.torsoTwistThreshold) {
      states.strafe = "left";
    }

    const look = {
      yaw: frame.headOrientation?.yaw ?? 0,
      pitch: frame.headOrientation?.pitch ?? 0,
      roll: frame.headOrientation?.roll ?? 0,
      rotateLeft: (frame.headOrientation?.yaw ?? 0) < -6,
      rotateRight: (frame.headOrientation?.yaw ?? 0) > 6
    };

    if (this.edgeTrigger("jump", hipVelocityY < this.config.jumpVelocity)) {
      events.push({ action: "jump", confidence: 0.88 });
    }

    const kneeBend = computeKneeBend(body);
    states.crouch = kneeBend > this.config.crouchThreshold;
    let gripStrength = 0;

    if (combatHand) {
      const handedness = combatHand.handedness ?? "primary";
      const wrist = getWrist(combatHand);
      const previousWrist = this.previousWrist.get(handedness);
      const velocity = wrist && previousWrist
        ? {
            x: ((wrist.x - previousWrist.x) * 1000) / deltaMs,
            y: ((wrist.y - previousWrist.y) * 1000) / deltaMs,
            z: ((previousWrist.z - wrist.z) * 1000) / deltaMs
          }
        : { x: 0, y: 0, z: 0 };

      const indexTip = getFingerTip(combatHand, "index");
      const thumbTip = getFingerTip(combatHand, "thumb");
      const tapDistance = indexTip && thumbTip ? distance(indexTip, thumbTip) : 1;
      const isFireTap = tapDistance < this.config.fireTapDistance;
      if (this.edgeTrigger(`fire:${handedness}`, isFireTap)) {
        events.push({ action: "fire", confidence: 0.95 });
      }

      const curledFingers = countCurledFingers(combatHand);
      const isFist = curledFingers >= 4;
      gripStrength = clamp(curledFingers / 4, 0, 1);
      if (this.edgeTrigger(`reload:${handedness}`, isFist)) {
        events.push({ action: "reload", confidence: 0.92 });
      }

      const twoFingerAim = isFingerExtended(combatHand, "index")
        && isFingerExtended(combatHand, "middle")
        && !isFingerExtended(combatHand, "ring")
        && !isFingerExtended(combatHand, "pinky")
        && tapDistance < this.config.zoomHoldDistance * 2;
      states.zoom = twoFingerAim;

      const shoulder = handedness === "left" ? body.leftShoulder?.position : body.rightShoulder?.position;
      const armExtension = shoulder && wrist ? distance(shoulder, wrist) : 0;
      states.reach = Math.max(states.reach ? 1 : 0, armExtension > 0.18 ? 1 : 0) === 1;
      const isPunch = velocity.z > this.config.punchVelocity && armExtension > 0.18;
      if (this.edgeTrigger(`punch:${handedness}`, isPunch)) {
        events.push({ action: "melee_attack", confidence: 0.86 });
      }

      const swingSpeed = Math.max(Math.abs(velocity.x), Math.abs(velocity.y));
      const isHeavySwing = swingSpeed > this.config.heavySwingVelocity;
      if (this.edgeTrigger(`heavy:${handedness}`, isHeavySwing)) {
        events.push({ action: "heavy_attack", confidence: 0.82 });
      }

      const wristDepth = wrist?.z ?? 0;
      const shoulderDepth = shoulder?.z ?? 0;
      states.armsBack = states.armsBack || wristDepth > shoulderDepth + 0.025;

      const isHolding = isFist || (tapDistance < this.config.grabPinchDistance && !twoFingerAim);
      states.hold = states.hold || isHolding;
      const grabTransition = this.transition(`grab:${handedness}`, isHolding);
      if (grabTransition.started) {
        events.push({ action: "grab_start", confidence: 0.88 });
      }
      if (grabTransition.ended) {
        events.push({ action: "grab_release", confidence: 0.86 });
      }

      this.previousWrist.set(handedness, wrist ? { ...wrist } : null);
    }

    this.previousHipCenter = hipCenter ? { ...hipCenter } : null;
    this.previousTimestamp = timestamp;

    return {
      timestamp,
      look,
      locomotion: {
        moveIntensity,
        forwardLean,
        sideLean,
        armDrive,
        gaitDrive,
        torsoTwist,
        shoulderDrive,
        stop: states.stop,
        walk: states.walk,
        run: states.run,
        strafe: states.strafe,
        crouch: states.crouch
      },
      organs: {
        gaitDrive,
        torsoTwist,
        shoulderDrive,
        gripStrength,
        kneeBend,
        headYaw: look.yaw,
        headPitch: look.pitch,
        headRoll: look.roll
      },
      states,
      events
    };
  }
}
