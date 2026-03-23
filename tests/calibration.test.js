import test from "node:test";
import assert from "node:assert/strict";

import { CalibrationManager } from "../src/app/calibration/calibration-manager.js";

function createFrame(timestamp) {
  return {
    timestamp,
    body: {
      chest: { position: { x: 0.5, y: 0.35, z: -0.18 } },
      pelvis: { position: { x: 0.5, y: 0.58, z: -0.06 } },
      leftShoulder: { position: { x: 0.44, y: 0.34, z: -0.1 } },
      rightShoulder: { position: { x: 0.56, y: 0.34, z: -0.1 } }
    }
  };
}

test("CalibrationManager captures a usable calibration profile", () => {
  const calibration = new CalibrationManager({
    durationMs: 100,
    minSamples: 2
  });

  calibration.start(0);
  calibration.ingest(createFrame(0));
  calibration.ingest(createFrame(60));
  const finalState = calibration.ingest(createFrame(120));

  assert.equal(finalState.phase, "ready");
  assert.ok(finalState.profile);
  assert.ok(finalState.profile.gestureConfig.forwardLeanWalk > 0);
  assert.ok(Number.isFinite(finalState.profile.neutralForwardLean));
});
