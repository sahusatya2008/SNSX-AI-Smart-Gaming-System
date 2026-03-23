import { createDefaultEngine } from "../src/runtime/snsx-engine.js";
import {
  BODY_JOINTS,
  HAND_LANDMARK_COUNT
} from "../src/motion/pipeline.js";
import {
  BrowserCameraTrackingSession,
  detectBrowserCapabilities
} from "../src/motion/camera-tracking.js";

const videoElement = document.querySelector("#camera");
const overlayCanvas = document.querySelector("#overlay");
const overlayContext = overlayCanvas.getContext("2d");
const statusLine = document.querySelector("#status-line");
const actionsOutput = document.querySelector("#actions-output");
const renderOutput = document.querySelector("#render-output");
const aiOutput = document.querySelector("#ai-output");
const diagnosticsOutput = document.querySelector("#diagnostics-output");
const startButton = document.querySelector("#start-button");
const stopButton = document.querySelector("#stop-button");

const engine = createDefaultEngine({ target: "web" });

const BODY_CONNECTIONS = [
  ["head", "neck"],
  ["neck", "chest"],
  ["chest", "pelvis"],
  ["leftShoulder", "leftElbow"],
  ["leftElbow", "leftWrist"],
  ["rightShoulder", "rightElbow"],
  ["rightElbow", "rightWrist"],
  ["leftHip", "leftKnee"],
  ["leftKnee", "leftAnkle"],
  ["rightHip", "rightKnee"],
  ["rightKnee", "rightAnkle"],
  ["leftShoulder", "rightShoulder"],
  ["leftHip", "rightHip"]
];

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20]
];

class MockVisionProvider {
  async estimate(_videoElement, timestamp) {
    const t = timestamp / 1000;
    const shoulderY = 0.34 + Math.sin(t * 0.9) * 0.008;
    const hipY = 0.56;
    const forwardLean = Math.sin(t * 1.4) * 0.06;
    const rightHandZ = -0.12 - Math.max(0, Math.sin(t * 2.8)) * 0.08;
    const leftHandZ = -0.08;

    const body = {
      head: { position: { x: 0.5, y: 0.16, z: -0.1 }, confidence: 0.99 },
      neck: { position: { x: 0.5, y: 0.24, z: -0.09 }, confidence: 0.99 },
      chest: { position: { x: 0.5, y: shoulderY, z: -0.12 - forwardLean }, confidence: 0.99 },
      spine: { position: { x: 0.5, y: 0.44, z: -0.11 - forwardLean * 0.6 }, confidence: 0.99 },
      pelvis: { position: { x: 0.5, y: hipY, z: -0.08 }, confidence: 0.99 },
      leftShoulder: { position: { x: 0.43, y: shoulderY, z: -0.09 }, confidence: 0.98 },
      leftElbow: { position: { x: 0.37, y: 0.42, z: -0.07 }, confidence: 0.98 },
      leftWrist: { position: { x: 0.33, y: 0.48, z: leftHandZ }, confidence: 0.98 },
      rightShoulder: { position: { x: 0.57, y: shoulderY, z: -0.09 }, confidence: 0.98 },
      rightElbow: { position: { x: 0.63, y: 0.42, z: -0.07 }, confidence: 0.98 },
      rightWrist: { position: { x: 0.69, y: 0.42 + Math.sin(t * 2.4) * 0.04, z: rightHandZ }, confidence: 0.98 },
      leftHip: { position: { x: 0.46, y: hipY, z: -0.08 }, confidence: 0.98 },
      leftKnee: { position: { x: 0.46, y: 0.72 + Math.sin(t * 1.6) * 0.02, z: -0.02 }, confidence: 0.98 },
      leftAnkle: { position: { x: 0.46, y: 0.9, z: 0 }, confidence: 0.98 },
      rightHip: { position: { x: 0.54, y: hipY, z: -0.08 }, confidence: 0.98 },
      rightKnee: { position: { x: 0.54, y: 0.72 - Math.sin(t * 1.6) * 0.02, z: -0.02 }, confidence: 0.98 },
      rightAnkle: { position: { x: 0.54, y: 0.9, z: 0 }, confidence: 0.98 }
    };

    const createHand = (handedness, anchorX, anchorY, anchorZ) => {
      const points = Array.from({ length: HAND_LANDMARK_COUNT }, (_, index) => ({
        x: anchorX + (index % 4) * 0.008,
        y: anchorY - Math.floor(index / 4) * 0.012,
        z: anchorZ
      }));

      if (handedness === "right" && Math.sin(t * 5) > 0.65) {
        points[4] = { x: anchorX + 0.01, y: anchorY - 0.01, z: anchorZ };
        points[8] = { x: anchorX + 0.015, y: anchorY - 0.012, z: anchorZ };
      }

      return { handedness, confidence: 0.94, landmarks: points };
    };

    return {
      timestamp,
      body,
      hands: [
        createHand("left", 0.33, 0.48, leftHandZ),
        createHand("right", 0.69, 0.42 + Math.sin(t * 2.4) * 0.04, rightHandZ)
      ],
      headOrientation: {
        yaw: Math.sin(t * 0.7) * 12,
        pitch: Math.cos(t * 0.9) * 7,
        roll: Math.sin(t * 0.5) * 3
      }
    };
  }
}

function resizeCanvas() {
  overlayCanvas.width = videoElement.clientWidth * window.devicePixelRatio;
  overlayCanvas.height = videoElement.clientHeight * window.devicePixelRatio;
}

function project(point) {
  if (!point) {
    return null;
  }

  return {
    x: (1 - point.x) * overlayCanvas.width,
    y: point.y * overlayCanvas.height
  };
}

function drawPoint(point, color = "#7cf7de", radius = 4) {
  const p = project(point);
  if (!p) {
    return;
  }

  overlayContext.beginPath();
  overlayContext.fillStyle = color;
  overlayContext.arc(p.x, p.y, radius * window.devicePixelRatio, 0, Math.PI * 2);
  overlayContext.fill();
}

function drawLine(a, b, color = "rgba(124, 247, 222, 0.65)", width = 2) {
  const p1 = project(a);
  const p2 = project(b);

  if (!p1 || !p2) {
    return;
  }

  overlayContext.beginPath();
  overlayContext.strokeStyle = color;
  overlayContext.lineWidth = width * window.devicePixelRatio;
  overlayContext.moveTo(p1.x, p1.y);
  overlayContext.lineTo(p2.x, p2.y);
  overlayContext.stroke();
}

function drawOverlay(frame) {
  overlayContext.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

  for (const [from, to] of BODY_CONNECTIONS) {
    drawLine(frame.body[from]?.position, frame.body[to]?.position, "rgba(125, 180, 255, 0.64)");
  }

  for (const joint of BODY_JOINTS) {
    const state = frame.body[joint];
    const color = state?.predicted ? "#f6c65b" : "#7cf7de";
    drawPoint(state?.position, color, joint === "head" ? 5 : 3.5);
  }

  for (const hand of frame.hands ?? []) {
    for (const [from, to] of HAND_CONNECTIONS) {
      drawLine(
        hand.landmarks[from]?.position,
        hand.landmarks[to]?.position,
        "rgba(246, 198, 91, 0.52)",
        1.4
      );
    }

    for (const landmark of hand.landmarks) {
      drawPoint(landmark.position, "#f6c65b", 2.2);
    }
  }
}

function createMockWorldState(tickCount = 0) {
  return {
    player: {
      id: "player",
      position: { x: 0, y: 0, z: 0 },
      lastKnownPosition: { x: 0, y: 0, z: 0 }
    },
    npcs: [
      {
        id: "enemy-alpha",
        type: "enemy",
        position: { x: 2.5, y: 0, z: -1 },
        health: 0.8,
        ammo: 0.6,
        hasLineOfSight: true
      },
      {
        id: "enemy-bravo",
        type: "enemy",
        position: { x: -1.4, y: 0, z: 2.8 },
        health: 0.5,
        ammo: 0.9,
        hasLineOfSight: tickCount % 2 === 0
      },
      {
        id: "civilian-01",
        type: "civilian",
        position: { x: 3.2, y: 0, z: 3.4 },
        health: 1,
        ammo: 0,
        hasLineOfSight: false
      }
    ],
    coverPoints: [
      { id: "cover-a", position: { x: 1.2, y: 0, z: -0.3 }, protection: 0.9, occupied: false },
      { id: "cover-b", position: { x: -0.8, y: 0, z: 1.8 }, protection: 0.7, occupied: false }
    ],
    flankRoutes: [
      { id: "flank-left", targetPosition: { x: -2.3, y: 0, z: 1.5 }, laneScore: 0.86 },
      { id: "flank-right", targetPosition: { x: 2.4, y: 0, z: -1.6 }, laneScore: 0.72 }
    ],
    telemetry: {
      damagePerMinute: 0.52,
      accuracy: 0.61,
      survivalTimeMinutes: 7
    },
    safeZone: { x: -4, y: 0, z: 6 }
  };
}

let tickCount = 0;
const session = new BrowserCameraTrackingSession({
  videoElement,
  visionProvider: new MockVisionProvider(),
  onStatus(message) {
    statusLine.textContent = message;
  },
  async onFrame(sensorFrame, { capabilities }) {
    resizeCanvas();
    const result = engine.tick(sensorFrame, createMockWorldState(tickCount), capabilities, sensorFrame.timestamp);
    tickCount += 1;
    drawOverlay(result.stableFrame);

    actionsOutput.textContent = JSON.stringify(result.playerState.input, null, 2);
    renderOutput.textContent = JSON.stringify(result.rendering, null, 2);
    aiOutput.textContent = JSON.stringify(result.npcState, null, 2);
    diagnosticsOutput.textContent = JSON.stringify({
      capabilities: detectBrowserCapabilities(),
      diagnostics: result.diagnostics
    }, null, 2);
  }
});

startButton.addEventListener("click", async () => {
  try {
    await session.start();
  } catch (error) {
    statusLine.textContent = error.message;
  }
});

stopButton.addEventListener("click", () => {
  session.stop();
});

window.addEventListener("resize", resizeCanvas);
