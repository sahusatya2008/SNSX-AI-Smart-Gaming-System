import {
  clonePoint,
  distance,
  midpoint,
  normalize,
  subtract,
  lerp
} from "../shared/math.js";

const DEFAULT_BONE_MAP = {
  root: ["pelvis"],
  spine: ["pelvis", "spine"],
  chest: ["spine", "chest"],
  neck: ["chest", "neck"],
  head: ["neck", "head"],
  leftUpperArm: ["leftShoulder", "leftElbow"],
  leftLowerArm: ["leftElbow", "leftWrist"],
  rightUpperArm: ["rightShoulder", "rightElbow"],
  rightLowerArm: ["rightElbow", "rightWrist"],
  leftUpperLeg: ["leftHip", "leftKnee"],
  leftLowerLeg: ["leftKnee", "leftAnkle"],
  rightUpperLeg: ["rightHip", "rightKnee"],
  rightLowerLeg: ["rightKnee", "rightAnkle"]
};

function getPosition(frame, joint) {
  return frame.body?.[joint]?.position ?? null;
}

function createBoneTarget(name, start, end, smoothing = 0, previous = null) {
  if (!start || !end) {
    return null;
  }

  const direction = normalize(subtract(end, start));
  const previousDirection = previous?.direction ?? direction;
  const smoothedDirection = {
    x: lerp(previousDirection.x, direction.x, 1 - smoothing),
    y: lerp(previousDirection.y, direction.y, 1 - smoothing),
    z: lerp(previousDirection.z, direction.z, 1 - smoothing)
  };

  return {
    name,
    start: clonePoint(start),
    end: clonePoint(end),
    length: distance(start, end),
    direction: normalize(smoothedDirection)
  };
}

export function solveTwoBoneIK(root, joint, end, target) {
  if (!root || !joint || !end || !target) {
    return null;
  }

  const upperLength = distance(root, joint);
  const lowerLength = distance(joint, end);
  const reach = Math.min(distance(root, target), upperLength + lowerLength);
  const ratio = reach / Math.max(upperLength + lowerLength, 0.001);

  return {
    root: clonePoint(root),
    joint: clonePoint(joint),
    end: clonePoint(end),
    target: clonePoint(target),
    extension: ratio
  };
}

export class SkeletalRetargeter {
  constructor({
    boneMap = DEFAULT_BONE_MAP,
    avatarScale = 1,
    smoothing = 0.1
  } = {}) {
    this.boneMap = boneMap;
    this.avatarScale = avatarScale;
    this.smoothing = smoothing;
    this.previousBones = new Map();
  }

  retarget(frame) {
    const bones = {};

    for (const [boneName, joints] of Object.entries(this.boneMap)) {
      const start = getPosition(frame, joints[0]);
      const end = joints[1] ? getPosition(frame, joints[1]) : start;
      const previous = this.previousBones.get(boneName) ?? null;
      const target = createBoneTarget(boneName, start, end, this.smoothing, previous);

      if (target) {
        bones[boneName] = {
          ...target,
          length: target.length * this.avatarScale
        };
        this.previousBones.set(boneName, target);
      }
    }

    const pelvis = getPosition(frame, "pelvis");
    const leftHand = getPosition(frame, "leftWrist");
    const rightHand = getPosition(frame, "rightWrist");
    const leftFoot = getPosition(frame, "leftAnkle");
    const rightFoot = getPosition(frame, "rightAnkle");
    const head = getPosition(frame, "head");

    return {
      timestamp: frame.timestamp,
      root: pelvis ? clonePoint(pelvis) : null,
      gaze: {
        head: clonePoint(head),
        yaw: frame.headOrientation?.yaw ?? 0,
        pitch: frame.headOrientation?.pitch ?? 0,
        roll: frame.headOrientation?.roll ?? 0
      },
      bones,
      ikTargets: {
        leftHand: clonePoint(leftHand),
        rightHand: clonePoint(rightHand),
        leftFoot: clonePoint(leftFoot),
        rightFoot: clonePoint(rightFoot)
      },
      rigHints: {
        shoulderCenter: midpoint(getPosition(frame, "leftShoulder"), getPosition(frame, "rightShoulder")),
        hipCenter: midpoint(getPosition(frame, "leftHip"), getPosition(frame, "rightHip"))
      },
      ikSolutions: {
        leftArm: solveTwoBoneIK(
          getPosition(frame, "leftShoulder"),
          getPosition(frame, "leftElbow"),
          getPosition(frame, "leftWrist"),
          leftHand
        ),
        rightArm: solveTwoBoneIK(
          getPosition(frame, "rightShoulder"),
          getPosition(frame, "rightElbow"),
          getPosition(frame, "rightWrist"),
          rightHand
        ),
        leftLeg: solveTwoBoneIK(
          getPosition(frame, "leftHip"),
          getPosition(frame, "leftKnee"),
          getPosition(frame, "leftAnkle"),
          leftFoot
        ),
        rightLeg: solveTwoBoneIK(
          getPosition(frame, "rightHip"),
          getPosition(frame, "rightKnee"),
          getPosition(frame, "rightAnkle"),
          rightFoot
        )
      }
    };
  }
}
