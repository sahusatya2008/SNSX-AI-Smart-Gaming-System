import test from "node:test";
import assert from "node:assert/strict";

import { StableJointTracker } from "../src/motion/filters.js";
import { GestureEngine } from "../src/motion/gesture-engine.js";
import { SkeletalRetargeter } from "../src/avatar/retargeter.js";
import { NPCDirector } from "../src/ai/npc-director.js";
import { createDefaultEngine } from "../src/runtime/snsx-engine.js";

test("StableJointTracker predicts short tracking loss without dropping the joint", () => {
  const tracker = new StableJointTracker();
  tracker.update({ x: 0, y: 0, z: 0 }, 0.9, 0);
  const second = tracker.update({ x: 1, y: 0, z: 0 }, 0.9, 16);
  const predicted = tracker.update(null, 0, 32);

  assert.equal(second.visible, true);
  assert.equal(predicted.visible, true);
  assert.equal(predicted.predicted, true);
  assert.ok(predicted.position.x > 0);
});

test("GestureEngine detects fire tap and locomotion state", () => {
  const engine = new GestureEngine();
  const frame = {
    timestamp: 100,
    body: {
      chest: { position: { x: 0.5, y: 0.35, z: -0.3 } },
      pelvis: { position: { x: 0.5, y: 0.58, z: -0.05 } },
      leftHip: { position: { x: 0.46, y: 0.58, z: -0.05 } },
      rightHip: { position: { x: 0.54, y: 0.58, z: -0.05 } },
      leftKnee: { position: { x: 0.46, y: 0.74, z: 0 } },
      rightKnee: { position: { x: 0.54, y: 0.74, z: 0 } },
      leftAnkle: { position: { x: 0.46, y: 0.9, z: 0 } },
      rightAnkle: { position: { x: 0.54, y: 0.9, z: 0 } },
      rightShoulder: { position: { x: 0.56, y: 0.34, z: -0.1 } }
    },
    hands: [
      {
        handedness: "right",
        landmarks: Array.from({ length: 21 }, () => ({ position: { x: 0.65, y: 0.42, z: -0.12 } }))
      }
    ],
    headOrientation: { yaw: 8, pitch: 2, roll: 0 }
  };

  frame.hands[0].landmarks[0] = { position: { x: 0.65, y: 0.42, z: -0.12 } };
  frame.hands[0].landmarks[4] = { position: { x: 0.68, y: 0.41, z: -0.12 } };
  frame.hands[0].landmarks[8] = { position: { x: 0.681, y: 0.411, z: -0.12 } };
  frame.hands[0].landmarks[6] = { position: { x: 0.68, y: 0.4, z: -0.12 } };
  frame.hands[0].landmarks[5] = { position: { x: 0.67, y: 0.41, z: -0.12 } };
  frame.hands[0].landmarks[9] = { position: { x: 0.66, y: 0.41, z: -0.12 } };
  frame.hands[0].landmarks[12] = { position: { x: 0.665, y: 0.39, z: -0.12 } };
  frame.hands[0].landmarks[10] = { position: { x: 0.662, y: 0.4, z: -0.12 } };
  frame.hands[0].landmarks[13] = { position: { x: 0.655, y: 0.42, z: -0.12 } };
  frame.hands[0].landmarks[16] = { position: { x: 0.651, y: 0.425, z: -0.12 } };
  frame.hands[0].landmarks[17] = { position: { x: 0.652, y: 0.425, z: -0.12 } };
  frame.hands[0].landmarks[20] = { position: { x: 0.648, y: 0.43, z: -0.12 } };

  const result = engine.update(frame);
  assert.equal(result.locomotion.run, true);
  assert.equal(result.look.rotateRight, true);
  assert.ok(result.events.some((event) => event.action === "fire"));
});

test("SkeletalRetargeter emits bone and IK targets", () => {
  const retargeter = new SkeletalRetargeter();
  const pose = retargeter.retarget({
    timestamp: 1,
    body: {
      pelvis: { position: { x: 0.5, y: 0.6, z: 0 } },
      spine: { position: { x: 0.5, y: 0.48, z: -0.05 } },
      chest: { position: { x: 0.5, y: 0.35, z: -0.08 } },
      neck: { position: { x: 0.5, y: 0.25, z: -0.08 } },
      head: { position: { x: 0.5, y: 0.16, z: -0.1 } },
      leftShoulder: { position: { x: 0.44, y: 0.34, z: -0.08 } },
      leftElbow: { position: { x: 0.39, y: 0.42, z: -0.05 } },
      leftWrist: { position: { x: 0.34, y: 0.48, z: -0.02 } },
      rightShoulder: { position: { x: 0.56, y: 0.34, z: -0.08 } },
      rightElbow: { position: { x: 0.61, y: 0.42, z: -0.05 } },
      rightWrist: { position: { x: 0.66, y: 0.48, z: -0.02 } },
      leftHip: { position: { x: 0.46, y: 0.6, z: 0 } },
      leftKnee: { position: { x: 0.46, y: 0.78, z: 0.01 } },
      leftAnkle: { position: { x: 0.46, y: 0.94, z: 0.02 } },
      rightHip: { position: { x: 0.54, y: 0.6, z: 0 } },
      rightKnee: { position: { x: 0.54, y: 0.78, z: 0.01 } },
      rightAnkle: { position: { x: 0.54, y: 0.94, z: 0.02 } }
    },
    headOrientation: { yaw: 0, pitch: 0, roll: 0 }
  });

  assert.ok(pose.bones.spine);
  assert.ok(pose.ikTargets.leftHand);
  assert.ok(pose.ikSolutions.rightLeg);
});

test("NPCDirector assigns flank and civilian flee behaviors", () => {
  const director = new NPCDirector();
  const result = director.update({
    player: {
      id: "player",
      position: { x: 0, y: 0, z: 0 },
      lastKnownPosition: { x: 0, y: 0, z: 0 }
    },
    npcs: [
      { id: "enemy-a", type: "enemy", position: { x: 2, y: 0, z: 0 }, health: 0.8, ammo: 0.8, hasLineOfSight: true },
      { id: "enemy-b", type: "enemy", position: { x: -2, y: 0, z: 1 }, health: 0.55, ammo: 0.9, hasLineOfSight: false },
      { id: "civilian-a", type: "civilian", position: { x: 3, y: 0, z: 2 }, health: 1, ammo: 0, hasLineOfSight: false }
    ],
    coverPoints: [
      { id: "cover-a", position: { x: 1, y: 0, z: 0 }, protection: 0.8, occupied: false }
    ],
    flankRoutes: [
      { id: "route-a", targetPosition: { x: -3, y: 0, z: 0 }, laneScore: 0.9 }
    ],
    telemetry: {
      damagePerMinute: 0.8,
      accuracy: 0.7,
      survivalTimeMinutes: 10
    },
    safeZone: { x: -4, y: 0, z: 5 }
  });

  assert.ok(result.commands.some((entry) => entry.command.type === "flank"));
  assert.ok(result.commands.some((entry) => entry.command.type === "flee"));
});

test("SNSX engine composes motion, gameplay, AI, and rendering state", () => {
  const engine = createDefaultEngine({ target: "web" });
  const result = engine.tick(
    {
      timestamp: 16,
      body: {
        head: { position: { x: 0.5, y: 0.16, z: -0.1 }, confidence: 0.9 },
        neck: { position: { x: 0.5, y: 0.24, z: -0.08 }, confidence: 0.9 },
        chest: { position: { x: 0.5, y: 0.35, z: -0.2 }, confidence: 0.9 },
        spine: { position: { x: 0.5, y: 0.48, z: -0.13 }, confidence: 0.9 },
        pelvis: { position: { x: 0.5, y: 0.58, z: -0.04 }, confidence: 0.9 },
        leftShoulder: { position: { x: 0.44, y: 0.34, z: -0.08 }, confidence: 0.9 },
        leftElbow: { position: { x: 0.4, y: 0.42, z: -0.06 }, confidence: 0.9 },
        leftWrist: { position: { x: 0.35, y: 0.48, z: -0.04 }, confidence: 0.9 },
        rightShoulder: { position: { x: 0.56, y: 0.34, z: -0.08 }, confidence: 0.9 },
        rightElbow: { position: { x: 0.6, y: 0.42, z: -0.06 }, confidence: 0.9 },
        rightWrist: { position: { x: 0.65, y: 0.48, z: -0.04 }, confidence: 0.9 },
        leftHip: { position: { x: 0.46, y: 0.58, z: -0.04 }, confidence: 0.9 },
        leftKnee: { position: { x: 0.46, y: 0.74, z: 0 }, confidence: 0.9 },
        leftAnkle: { position: { x: 0.46, y: 0.92, z: 0.02 }, confidence: 0.9 },
        rightHip: { position: { x: 0.54, y: 0.58, z: -0.04 }, confidence: 0.9 },
        rightKnee: { position: { x: 0.54, y: 0.74, z: 0 }, confidence: 0.9 },
        rightAnkle: { position: { x: 0.54, y: 0.92, z: 0.02 }, confidence: 0.9 }
      },
      hands: [],
      headOrientation: { yaw: 0, pitch: 0, roll: 0 }
    },
    {
      player: {
        id: "player",
        position: { x: 0, y: 0, z: 0 },
        lastKnownPosition: { x: 0, y: 0, z: 0 }
      },
      npcs: [],
      coverPoints: [],
      flankRoutes: [],
      telemetry: {}
    },
    { webgpu: true, hardwareConcurrency: 8, deviceMemory: 8 },
    16
  );

  assert.equal(result.rendering.backend, "webgpu");
  assert.ok(result.playerState.avatarPose.root);
  assert.equal(typeof result.diagnostics.trackingHealth, "number");
});
