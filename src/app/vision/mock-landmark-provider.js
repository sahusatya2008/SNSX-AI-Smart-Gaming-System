import { HAND_LANDMARK_COUNT } from "../../motion/pipeline.js";

function createHand(handedness, anchorX, anchorY, anchorZ, timestamp) {
  const wave = Math.sin(timestamp / 260);
  const points = Array.from({ length: HAND_LANDMARK_COUNT }, (_, index) => ({
    x: anchorX + (index % 4) * 0.01,
    y: anchorY - Math.floor(index / 4) * 0.014 + wave * 0.002,
    z: anchorZ
  }));

  points[4] = { x: anchorX + 0.016, y: anchorY - 0.004, z: anchorZ };
  points[8] = { x: anchorX + 0.018, y: anchorY - 0.005, z: anchorZ };

  return {
    handedness,
    confidence: 0.9,
    landmarks: points
  };
}

export class MockVisionProvider {
  constructor() {
    this.descriptor = {
      mode: "mock",
      compute: "simulated",
      usingLocalModels: false
    };
  }

  async initialize() {
    return this.descriptor;
  }

  getDescriptor() {
    return this.descriptor;
  }

  async estimate(_videoElement, timestamp) {
    const t = timestamp / 1000;
    const forwardLean = Math.sin(t * 1.3) * 0.08;
    const shoulderY = 0.34 + Math.sin(t * 1.2) * 0.012;
    const rightHandY = 0.44 + Math.sin(t * 2.8) * 0.06;
    const rightHandZ = -0.08 - Math.max(0, Math.sin(t * 3.2)) * 0.16;

    return {
      timestamp,
      body: {
        head: { position: { x: 0.5, y: 0.16, z: -0.12 }, confidence: 0.95 },
        neck: { position: { x: 0.5, y: 0.24, z: -0.1 }, confidence: 0.95 },
        chest: { position: { x: 0.5, y: shoulderY, z: -0.14 - forwardLean }, confidence: 0.95 },
        spine: { position: { x: 0.5, y: 0.44, z: -0.1 - forwardLean * 0.55 }, confidence: 0.95 },
        pelvis: { position: { x: 0.5, y: 0.58, z: -0.06 }, confidence: 0.95 },
        leftShoulder: { position: { x: 0.43, y: shoulderY, z: -0.1 }, confidence: 0.95 },
        leftElbow: { position: { x: 0.38, y: 0.42, z: -0.06 }, confidence: 0.95 },
        leftWrist: { position: { x: 0.33, y: 0.48, z: -0.02 }, confidence: 0.95 },
        rightShoulder: { position: { x: 0.57, y: shoulderY, z: -0.1 }, confidence: 0.95 },
        rightElbow: { position: { x: 0.63, y: 0.42, z: -0.06 }, confidence: 0.95 },
        rightWrist: { position: { x: 0.69, y: rightHandY, z: rightHandZ }, confidence: 0.95 },
        leftHip: { position: { x: 0.46, y: 0.58, z: -0.06 }, confidence: 0.95 },
        leftKnee: { position: { x: 0.46, y: 0.74 + Math.sin(t * 1.6) * 0.03, z: -0.01 }, confidence: 0.95 },
        leftAnkle: { position: { x: 0.46, y: 0.92, z: 0.01 }, confidence: 0.95 },
        rightHip: { position: { x: 0.54, y: 0.58, z: -0.06 }, confidence: 0.95 },
        rightKnee: { position: { x: 0.54, y: 0.74 - Math.sin(t * 1.6) * 0.03, z: -0.01 }, confidence: 0.95 },
        rightAnkle: { position: { x: 0.54, y: 0.92, z: 0.01 }, confidence: 0.95 }
      },
      hands: [
        createHand("left", 0.33, 0.48, -0.02, timestamp),
        createHand("right", 0.69, rightHandY, rightHandZ, timestamp)
      ],
      headOrientation: {
        yaw: Math.sin(t * 0.9) * 13,
        pitch: Math.cos(t * 0.75) * 7,
        roll: Math.sin(t * 0.4) * 2.5
      },
      metrics: {
        inferenceMs: 2
      }
    };
  }

  dispose() {
    return undefined;
  }
}
