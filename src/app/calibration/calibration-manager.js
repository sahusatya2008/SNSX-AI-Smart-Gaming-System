import { average, distance } from "../../shared/math.js";

function buildGestureConfig(profile) {
  const torsoLength = Math.max(profile.torsoLength, 0.18);
  return {
    neutralForwardLean: profile.neutralForwardLean,
    neutralSideLean: profile.neutralSideLean,
    forwardLeanWalk: torsoLength * 0.18,
    forwardLeanRun: torsoLength * 0.3,
    backwardLeanStop: -torsoLength * 0.12,
    sideLeanThreshold: Math.max(profile.shoulderWidth * 0.35, 0.035),
    crouchThreshold: 0.22
  };
}

export class CalibrationManager {
  constructor({
    durationMs = 3000,
    minSamples = 45
  } = {}) {
    this.durationMs = durationMs;
    this.minSamples = minSamples;
    this.reset();
  }

  reset() {
    this.phase = "idle";
    this.startedAt = 0;
    this.progress = 0;
    this.samples = [];
    this.profile = null;
  }

  start(timestamp = performance.now()) {
    this.phase = "collecting";
    this.startedAt = timestamp;
    this.progress = 0;
    this.samples = [];
    this.profile = null;
    return this.getState(timestamp);
  }

  ingest(frame) {
    if (this.phase !== "collecting") {
      return this.getState(frame?.timestamp ?? performance.now());
    }

    const chest = frame.body?.chest?.position;
    const pelvis = frame.body?.pelvis?.position;
    const leftShoulder = frame.body?.leftShoulder?.position;
    const rightShoulder = frame.body?.rightShoulder?.position;

    if (chest && pelvis && leftShoulder && rightShoulder) {
      this.samples.push({
        neutralForwardLean: pelvis.z - chest.z,
        neutralSideLean: chest.x - pelvis.x,
        torsoLength: distance(chest, pelvis),
        shoulderWidth: distance(leftShoulder, rightShoulder)
      });
    }

    const elapsed = Math.max((frame.timestamp ?? performance.now()) - this.startedAt, 0);
    this.progress = Math.min(elapsed / this.durationMs, 1);

    if (elapsed >= this.durationMs && this.samples.length >= this.minSamples) {
      this.phase = "ready";
      this.profile = this.buildProfile();
    }

    return this.getState(frame.timestamp);
  }

  buildProfile() {
    const profile = {
      neutralForwardLean: average(this.samples.map((sample) => sample.neutralForwardLean)),
      neutralSideLean: average(this.samples.map((sample) => sample.neutralSideLean)),
      torsoLength: average(this.samples.map((sample) => sample.torsoLength)),
      shoulderWidth: average(this.samples.map((sample) => sample.shoulderWidth))
    };

    return {
      ...profile,
      gestureConfig: buildGestureConfig(profile)
    };
  }

  getState(timestamp = performance.now()) {
    const progress = this.phase === "collecting"
      ? Math.min(Math.max(timestamp - this.startedAt, 0) / this.durationMs, 1)
      : this.progress;

    return {
      phase: this.phase,
      progress,
      sampleCount: this.samples.length,
      profile: this.profile
    };
  }
}
