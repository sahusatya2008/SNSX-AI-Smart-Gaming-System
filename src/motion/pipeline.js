import { midpoint, nowMs, clonePoint, average } from "../shared/math.js";
import { StableJointTracker, ScalarKalmanFilter } from "./filters.js";

export const BODY_JOINTS = [
  "head",
  "neck",
  "chest",
  "spine",
  "pelvis",
  "leftShoulder",
  "leftElbow",
  "leftWrist",
  "rightShoulder",
  "rightElbow",
  "rightWrist",
  "leftHip",
  "leftKnee",
  "leftAnkle",
  "rightHip",
  "rightKnee",
  "rightAnkle"
];

export const HAND_LANDMARK_COUNT = 21;

export const FACE_POINT_KEYS = [
  "noseTip",
  "leftEyeOuter",
  "leftEyeInner",
  "rightEyeInner",
  "rightEyeOuter",
  "leftBrow",
  "rightBrow",
  "mouthLeft",
  "mouthRight",
  "upperLip",
  "lowerLip",
  "chin"
];

function createJointState(position = null, extras = {}) {
  return {
    position: clonePoint(position),
    confidence: extras.confidence ?? 0,
    predicted: extras.predicted ?? false,
    visible: extras.visible ?? false,
    velocity: extras.velocity ?? { x: 0, y: 0, z: 0 }
  };
}

export class MotionTrackingPipeline {
  constructor(config = {}) {
    this.config = config;
    this.trackers = new Map();
    this.orientationFilters = {
      yaw: new ScalarKalmanFilter(),
      pitch: new ScalarKalmanFilter(),
      roll: new ScalarKalmanFilter()
    };
  }

  getTracker(key) {
    if (!this.trackers.has(key)) {
      this.trackers.set(key, new StableJointTracker(this.config));
    }

    return this.trackers.get(key);
  }

  update(sensorFrame = {}) {
    const timestamp = sensorFrame.timestamp ?? nowMs();
    const body = {};

    for (const joint of BODY_JOINTS) {
      const rawJoint = sensorFrame.body?.[joint];
      const state = this.getTracker(`body:${joint}`).update(
        rawJoint?.position ?? rawJoint ?? null,
        rawJoint?.confidence ?? sensorFrame.bodyConfidence ?? 0,
        timestamp
      );
      body[joint] = createJointState(state.position, state);
    }

    const hands = [];
    const handInputs = sensorFrame.hands ?? [];

    for (const handInput of handInputs) {
      const landmarks = [];
      const handedness = handInput.handedness ?? `hand-${hands.length}`;
      for (let index = 0; index < HAND_LANDMARK_COUNT; index += 1) {
        const rawLandmark = handInput.landmarks?.[index] ?? null;
        const state = this.getTracker(`hand:${handedness}:${index}`).update(
          rawLandmark,
          handInput.confidence ?? 0,
          timestamp
        );
        landmarks.push(createJointState(state.position, state));
      }

      hands.push({
        handedness,
        confidence: handInput.confidence ?? 0,
        landmarks
      });
    }

    const headOrientation = {
      yaw: this.orientationFilters.yaw.update(sensorFrame.headOrientation?.yaw ?? 0),
      pitch: this.orientationFilters.pitch.update(sensorFrame.headOrientation?.pitch ?? 0),
      roll: this.orientationFilters.roll.update(sensorFrame.headOrientation?.roll ?? 0)
    };

    const facePoints = {};
    for (const key of FACE_POINT_KEYS) {
      const rawFacePoint = sensorFrame.facePoints?.[key] ?? null;
      const state = this.getTracker(`face:${key}`).update(
        rawFacePoint,
        rawFacePoint ? 0.9 : 0,
        timestamp
      );
      facePoints[key] = createJointState(state.position, state);
    }

    const pelvis = body.pelvis?.position;
    const leftHip = body.leftHip?.position;
    const rightHip = body.rightHip?.position;
    const centerHip = pelvis ?? midpoint(leftHip, rightHip);
    const predictedJointCount = Object.values(body).filter((joint) => joint.predicted).length;
    const trackingHealth = average(
      Object.values(body).map((joint) => (joint.visible ? 1 : 0))
    );

    return {
      timestamp,
      body,
      hands,
      facePoints,
      headOrientation,
      root: centerHip,
      diagnostics: {
        trackingHealth,
        predictedJointCount,
        activeHands: hands.length,
        activeFacePoints: Object.values(facePoints).filter((point) => point.visible).length
      }
    };
  }
}
