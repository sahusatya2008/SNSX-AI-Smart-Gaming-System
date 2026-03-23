import { midpoint } from "../shared/math.js";

export const DEFAULT_CAMERA_CONSTRAINTS = {
  audio: false,
  video: {
    facingMode: "user",
    width: { ideal: 960, min: 640, max: 1280 },
    height: { ideal: 540, min: 360, max: 720 },
    frameRate: { ideal: 30, min: 24, max: 30 }
  }
};

export const FACE_POINT_INDICES = {
  noseTip: 1,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  rightEyeInner: 362,
  rightEyeOuter: 263,
  leftBrow: 70,
  rightBrow: 300,
  mouthLeft: 61,
  mouthRight: 291,
  upperLip: 13,
  lowerLip: 14,
  chin: 152
};

function mapPoint(landmark) {
  if (!landmark) {
    return null;
  }

  return {
    x: landmark.x ?? 0,
    y: landmark.y ?? 0,
    z: landmark.z ?? 0
  };
}

function estimateHeadOrientation(faceLandmarks = []) {
  const nose = faceLandmarks[1] ?? faceLandmarks[4] ?? null;
  const leftEye = faceLandmarks[33] ?? null;
  const rightEye = faceLandmarks[263] ?? null;

  if (!nose || !leftEye || !rightEye) {
    return { yaw: 0, pitch: 0, roll: 0 };
  }

  const eyeMid = midpoint(mapPoint(leftEye), mapPoint(rightEye));
  const yaw = (nose.x - eyeMid.x) * 180;
  const pitch = (eyeMid.y - nose.y) * 180;
  const roll = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * (180 / Math.PI);

  return { yaw, pitch, roll };
}

function mapFacePoints(faceLandmarks = []) {
  return Object.fromEntries(
    Object.entries(FACE_POINT_INDICES).map(([key, index]) => [key, mapPoint(faceLandmarks[index])])
  );
}

export function mapMediaPipeLikeFrame(results, timestamp = performance.now()) {
  const pose = results.poseLandmarks ?? [];
  const body = {
    head: { position: mapPoint(pose[0]), confidence: results.poseConfidence ?? 0.9 },
    leftShoulder: { position: mapPoint(pose[11]), confidence: results.poseConfidence ?? 0.9 },
    rightShoulder: { position: mapPoint(pose[12]), confidence: results.poseConfidence ?? 0.9 },
    leftElbow: { position: mapPoint(pose[13]), confidence: results.poseConfidence ?? 0.9 },
    rightElbow: { position: mapPoint(pose[14]), confidence: results.poseConfidence ?? 0.9 },
    leftWrist: { position: mapPoint(pose[15]), confidence: results.poseConfidence ?? 0.9 },
    rightWrist: { position: mapPoint(pose[16]), confidence: results.poseConfidence ?? 0.9 },
    leftHip: { position: mapPoint(pose[23]), confidence: results.poseConfidence ?? 0.9 },
    rightHip: { position: mapPoint(pose[24]), confidence: results.poseConfidence ?? 0.9 },
    leftKnee: { position: mapPoint(pose[25]), confidence: results.poseConfidence ?? 0.9 },
    rightKnee: { position: mapPoint(pose[26]), confidence: results.poseConfidence ?? 0.9 },
    leftAnkle: { position: mapPoint(pose[27]), confidence: results.poseConfidence ?? 0.9 },
    rightAnkle: { position: mapPoint(pose[28]), confidence: results.poseConfidence ?? 0.9 }
  };

  const shoulderCenter = midpoint(body.leftShoulder.position, body.rightShoulder.position);
  const hipCenter = midpoint(body.leftHip.position, body.rightHip.position);
  body.neck = { position: shoulderCenter, confidence: results.poseConfidence ?? 0.9 };
  body.chest = { position: shoulderCenter, confidence: results.poseConfidence ?? 0.9 };
  body.spine = { position: midpoint(shoulderCenter, hipCenter), confidence: results.poseConfidence ?? 0.9 };
  body.pelvis = { position: hipCenter, confidence: results.poseConfidence ?? 0.9 };

  return {
    timestamp,
    body,
    hands: [
      results.leftHandLandmarks
        ? {
            handedness: "left",
            confidence: results.leftHandConfidence ?? 0.85,
            landmarks: results.leftHandLandmarks.map(mapPoint)
          }
        : null,
      results.rightHandLandmarks
        ? {
            handedness: "right",
            confidence: results.rightHandConfidence ?? 0.85,
            landmarks: results.rightHandLandmarks.map(mapPoint)
          }
        : null
    ].filter(Boolean),
    headOrientation: estimateHeadOrientation(results.faceLandmarks ?? []),
    facePoints: mapFacePoints(results.faceLandmarks ?? [])
  };
}

export function detectBrowserCapabilities() {
  return {
    webgpu: typeof navigator !== "undefined" && "gpu" in navigator,
    webgl2: typeof document !== "undefined"
      && Boolean(document.createElement("canvas").getContext("webgl2")),
    hardwareConcurrency: typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 4 : 4,
    deviceMemory: typeof navigator !== "undefined" ? navigator.deviceMemory ?? 4 : 4,
    pixelRatio: typeof window !== "undefined" ? window.devicePixelRatio ?? 1 : 1
  };
}

export class BrowserCameraTrackingSession {
  constructor({
    videoElement,
    visionProvider,
    onFrame,
    onStatus,
    constraints = DEFAULT_CAMERA_CONSTRAINTS,
    capabilityResolver = detectBrowserCapabilities,
    targetFps = 45
  }) {
    this.videoElement = videoElement;
    this.visionProvider = visionProvider;
    this.onFrame = onFrame;
    this.onStatus = onStatus ?? (() => {});
    this.constraints = constraints;
    this.capabilityResolver = capabilityResolver;
    this.targetFps = targetFps;
    this.stream = null;
    this.running = false;
    this.inferenceInFlight = false;
    this.rafId = null;
    this.lastInferenceTimestamp = 0;
    this.minFrameIntervalMs = 1000 / targetFps;
    this.capabilities = null;
    this.loop = this.loop.bind(this);
    this.handleVideoFrame = this.handleVideoFrame.bind(this);
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera APIs are not available in this browser.");
    }

    this.stream = await navigator.mediaDevices.getUserMedia(this.constraints);
    this.videoElement.srcObject = this.stream;
    this.videoElement.playsInline = true;
    this.videoElement.muted = true;
    await this.videoElement.play();
    if (typeof this.visionProvider?.initialize === "function") {
      await this.visionProvider.initialize();
    }
    this.capabilities = this.capabilityResolver();
    const adaptiveTargetFps = this.capabilities.hardwareConcurrency >= 8 ? 60 : this.capabilities.hardwareConcurrency >= 4 ? 50 : 42;
    this.minFrameIntervalMs = 1000 / adaptiveTargetFps;
    this.running = true;
    this.onStatus("Camera active. Tracking loop started.");
    this.scheduleNextFrame();
  }

  stop() {
    this.running = false;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }

    if (typeof this.visionProvider?.dispose === "function") {
      this.visionProvider.dispose();
    }

    this.capabilities = null;
    this.onStatus("Tracking stopped.");
  }

  scheduleNextFrame() {
    if (!this.running) {
      return;
    }

    if (typeof this.videoElement.requestVideoFrameCallback === "function") {
      this.videoElement.requestVideoFrameCallback(this.handleVideoFrame);
      return;
    }

    this.rafId = requestAnimationFrame(this.loop);
  }

  handleVideoFrame(_now, metadata) {
    this.loop(metadata.expectedDisplayTime ?? performance.now());
  }

  async loop(timestamp) {
    if (!this.running) {
      return;
    }

    if (timestamp - this.lastInferenceTimestamp < this.minFrameIntervalMs) {
      this.scheduleNextFrame();
      return;
    }

    if (!this.inferenceInFlight) {
      this.inferenceInFlight = true;
      this.lastInferenceTimestamp = timestamp;

      try {
        const sensorFrame = await this.visionProvider.estimate(this.videoElement, timestamp);

        if (sensorFrame) {
          const inferenceMs = sensorFrame.metrics?.inferenceMs ?? 0;
          if (inferenceMs > 34) {
            this.minFrameIntervalMs = Math.max(this.minFrameIntervalMs, 1000 / 40);
          } else if (inferenceMs < 20) {
            this.minFrameIntervalMs = Math.min(this.minFrameIntervalMs, 1000 / 60);
          }
          await this.onFrame(sensorFrame, { capabilities: this.capabilities ?? this.capabilityResolver() });
        }
      } catch (error) {
        this.onStatus(`Tracking provider error: ${error.message}`);
      } finally {
        this.inferenceInFlight = false;
      }
    }

    this.scheduleNextFrame();
  }
}
