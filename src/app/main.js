import "./styles.css";

import { SNSXSessionController } from "./session/snsx-session-controller.js";

const elements = {
  sessionPhase: document.querySelector("#session-phase"),
  providerMode: document.querySelector("#provider-mode"),
  privacyMode: document.querySelector("#privacy-mode"),
  calibrationPhase: document.querySelector("#calibration-phase"),
  cameraStatusText: document.querySelector("#camera-status-text"),
  playerOutput: document.querySelector("#player-output"),
  npcOutput: document.querySelector("#npc-output"),
  diagnosticsOutput: document.querySelector("#diagnostics-output"),
  calibrationOutput: document.querySelector("#calibration-output"),
  videoElement: document.querySelector("#camera-feed"),
  overlayCanvas: document.querySelector("#overlay-layer"),
  worldCanvas: document.querySelector("#world-canvas")
};

const controller = new SNSXSessionController(elements);
window.snsxController = controller;

document.querySelector("#start-button").addEventListener("click", async () => {
  try {
    await controller.start();
  } catch (error) {
    console.error(error);
  }
});

document.querySelector("#stop-button").addEventListener("click", () => {
  controller.stop();
});

document.querySelector("#calibrate-button").addEventListener("click", () => {
  controller.startCalibration();
});

await controller.initialize();
