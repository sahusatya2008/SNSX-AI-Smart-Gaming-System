import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker
} from "@mediapipe/tasks-vision";

import { average, clamp } from "../../shared/math.js";
import { mapMediaPipeLikeFrame } from "../../motion/camera-tracking.js";
import { MEDIAPIPE_WASM_ROOT, resolveModelPaths } from "./model-paths.js";

const DEFAULT_REGION = { x: 0, y: 0, width: 1, height: 1 };

const PROFILE_PRESETS = {
  quality: {
    cadence: { pose: 24, hands: 34, face: 42 },
    surfaces: {
      pose: { width: 832, height: 468 },
      hands: { width: 736, height: 414 },
      face: { width: 512, height: 512 }
    }
  },
  balanced: {
    cadence: { pose: 28, hands: 42, face: 56 },
    surfaces: {
      pose: { width: 704, height: 396 },
      hands: { width: 640, height: 360 },
      face: { width: 448, height: 448 }
    }
  },
  performance: {
    cadence: { pose: 34, hands: 56, face: 76 },
    surfaces: {
      pose: { width: 576, height: 324 },
      hands: { width: 512, height: 288 },
      face: { width: 352, height: 352 }
    }
  }
};

function createCanvasSurface(width, height) {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    return {
      canvas,
      ctx: canvas.getContext("2d", { alpha: false, desynchronized: true }),
      width,
      height
    };
  }

  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return {
      canvas,
      ctx: canvas.getContext("2d", { alpha: false, desynchronized: true }),
      width,
      height
    };
  }

  return {
    canvas: null,
    ctx: null,
    width,
    height
  };
}

function resizeSurface(surface, width, height) {
  if (!surface || (surface.width === width && surface.height === height)) {
    return surface;
  }

  surface.width = width;
  surface.height = height;
  if (surface.canvas) {
    surface.canvas.width = width;
    surface.canvas.height = height;
  }
  return surface;
}

function clamp01(value) {
  return clamp(value, 0, 1);
}

function normalizeRegion(region = DEFAULT_REGION) {
  const width = clamp(region.width ?? 1, 0.02, 1);
  const height = clamp(region.height ?? 1, 0.02, 1);
  return {
    x: clamp(region.x ?? 0, 0, 1 - width),
    y: clamp(region.y ?? 0, 0, 1 - height),
    width,
    height
  };
}

function expandRegion(region = DEFAULT_REGION, padding = 0.18, minSize = 0.1, square = false) {
  const normalized = normalizeRegion(region);
  const centerX = normalized.x + normalized.width * 0.5;
  const centerY = normalized.y + normalized.height * 0.5;
  let width = normalized.width * (1 + padding * 2);
  let height = normalized.height * (1 + padding * 2);

  width = Math.max(width, minSize);
  height = Math.max(height, minSize);

  if (square) {
    const size = Math.max(width, height);
    width = size;
    height = size;
  }

  return normalizeRegion({
    x: centerX - width * 0.5,
    y: centerY - height * 0.5,
    width,
    height
  });
}

function computeRegionFromLandmarks(landmarks = [], {
  padding = 0.18,
  minSize = 0.1,
  square = false
} = {}) {
  const valid = landmarks.filter(
    (landmark) => landmark
      && Number.isFinite(landmark.x)
      && Number.isFinite(landmark.y)
  );

  if (!valid.length) {
    return null;
  }

  const xs = valid.map((landmark) => clamp01(landmark.x));
  const ys = valid.map((landmark) => clamp01(landmark.y));
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return expandRegion({
    x: minX,
    y: minY,
    width: Math.max(maxX - minX, 0.02),
    height: Math.max(maxY - minY, 0.02)
  }, padding, minSize, square);
}

function remapLandmarks(landmarks = [], region = DEFAULT_REGION) {
  const normalized = normalizeRegion(region);
  const depthScale = Math.max(normalized.width, normalized.height);

  return landmarks.map((landmark) => ({
    ...landmark,
    x: normalized.x + (landmark.x ?? 0) * normalized.width,
    y: normalized.y + (landmark.y ?? 0) * normalized.height,
    z: (landmark.z ?? 0) * depthScale
  }));
}

function remapDetectionResult(result, region = DEFAULT_REGION, key) {
  if (!result?.[key]) {
    return result;
  }

  return {
    ...result,
    [key]: result[key].map((landmarks) => remapLandmarks(landmarks, region))
  };
}

function pickHand(result, targetHandedness) {
  const hands = result?.landmarks ?? [];
  const handednesses = result?.handednesses ?? [];

  for (let index = 0; index < hands.length; index += 1) {
    const category = handednesses[index]?.[0]?.categoryName?.toLowerCase()
      ?? handednesses[index]?.[0]?.displayName?.toLowerCase()
      ?? "";

    if (category === targetHandedness) {
      return {
        landmarks: hands[index],
        confidence: handednesses[index]?.[0]?.score ?? 0.85
      };
    }
  }

  return null;
}

function estimatePoseConfidence(poseResult) {
  const landmarks = poseResult?.landmarks?.[0] ?? [];
  if (!landmarks.length) {
    return 0;
  }

  return average(
    landmarks
      .map((landmark) => landmark.visibility)
      .filter((value) => Number.isFinite(value))
  ) || 0.9;
}

function flattenLandmarks(groups = []) {
  return groups.flatMap((group) => group ?? []);
}

function getPoseKeypoints(poseLandmarks = []) {
  return [
    poseLandmarks[0],
    poseLandmarks[11],
    poseLandmarks[12],
    poseLandmarks[13],
    poseLandmarks[14],
    poseLandmarks[15],
    poseLandmarks[16],
    poseLandmarks[23],
    poseLandmarks[24],
    poseLandmarks[25],
    poseLandmarks[26],
    poseLandmarks[27],
    poseLandmarks[28]
  ].filter(Boolean);
}

export class LiveMediaPipeProvider {
  constructor({
    wasmRoot = MEDIAPIPE_WASM_ROOT
  } = {}) {
    this.wasmRoot = wasmRoot;
    this.poseLandmarker = null;
    this.handLandmarker = null;
    this.faceLandmarker = null;
    this.ready = false;
    this.lastPoseResult = null;
    this.lastHandResult = null;
    this.lastFaceResult = null;
    this.lastPoseTimestamp = -Infinity;
    this.lastHandTimestamp = -Infinity;
    this.lastFaceTimestamp = -Infinity;
    this.lastFullPoseTimestamp = -Infinity;
    this.lastPoseConfidence = 0;
    this.cadenceMs = { ...PROFILE_PRESETS.balanced.cadence };
    this.profileKey = "balanced";
    this.surfaces = {
      pose: createCanvasSurface(
        PROFILE_PRESETS.balanced.surfaces.pose.width,
        PROFILE_PRESETS.balanced.surfaces.pose.height
      ),
      hands: createCanvasSurface(
        PROFILE_PRESETS.balanced.surfaces.hands.width,
        PROFILE_PRESETS.balanced.surfaces.hands.height
      ),
      face: createCanvasSurface(
        PROFILE_PRESETS.balanced.surfaces.face.width,
        PROFILE_PRESETS.balanced.surfaces.face.height
      )
    };
    this.regions = {
      body: DEFAULT_REGION,
      hands: DEFAULT_REGION,
      face: DEFAULT_REGION
    };
    this.reacquireIntervalMs = 1000;
    this.descriptor = {
      mode: "live",
      compute: "pending",
      usingLocalModels: false,
      performanceMode: "balanced",
      trackingMode: "roi-hybrid"
    };
  }

  async initialize() {
    if (this.ready) {
      return this.descriptor;
    }

    const modelSource = await resolveModelPaths();
    const vision = await FilesetResolver.forVisionTasks(this.wasmRoot);
    this.descriptor.usingLocalModels = modelSource.source === "local";

    try {
      await this.createTasks(vision, modelSource.paths, "GPU");
      this.descriptor.compute = "gpu";
    } catch {
      await this.createTasks(vision, modelSource.paths, "CPU");
      this.descriptor.compute = "cpu";
    }

    this.ready = true;
    return this.descriptor;
  }

  async createTasks(vision, modelPaths, delegate) {
    this.poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPaths.pose,
        delegate
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.56,
      minPosePresenceConfidence: 0.52,
      minTrackingConfidence: 0.52
    });

    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPaths.hand,
        delegate
      },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.52,
      minHandPresenceConfidence: 0.46,
      minTrackingConfidence: 0.46
    });

    this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPaths.face,
        delegate
      },
      runningMode: "VIDEO",
      numFaces: 1,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false
    });
  }

  applyProfile(profileKey) {
    if (!PROFILE_PRESETS[profileKey] || this.profileKey === profileKey) {
      return;
    }

    this.profileKey = profileKey;
    this.cadenceMs = { ...PROFILE_PRESETS[profileKey].cadence };

    for (const [name, size] of Object.entries(PROFILE_PRESETS[profileKey].surfaces)) {
      resizeSurface(this.surfaces[name], size.width, size.height);
    }

    this.descriptor.performanceMode = profileKey;
  }

  tuneProfile(totalInferenceMs) {
    if (totalInferenceMs > 36) {
      this.applyProfile("performance");
      return;
    }

    if (totalInferenceMs > 24) {
      this.applyProfile("balanced");
      return;
    }

    this.applyProfile("quality");
  }

  getDescriptor() {
    return this.descriptor;
  }

  getBodyRegionFromPose(poseLandmarks = []) {
    return computeRegionFromLandmarks(getPoseKeypoints(poseLandmarks), {
      padding: 0.24,
      minSize: 0.48
    }) ?? this.regions.body ?? DEFAULT_REGION;
  }

  getHandRegion(poseLandmarks = [], handResult = null) {
    const fromHands = computeRegionFromLandmarks(flattenLandmarks(handResult?.landmarks ?? []), {
      padding: 0.28,
      minSize: 0.28
    });

    if (fromHands) {
      return fromHands;
    }

    const candidatePoints = [
      poseLandmarks[11],
      poseLandmarks[12],
      poseLandmarks[13],
      poseLandmarks[14],
      poseLandmarks[15],
      poseLandmarks[16]
    ].filter(Boolean);

    return computeRegionFromLandmarks(candidatePoints, {
      padding: 0.42,
      minSize: 0.36
    }) ?? expandRegion(this.regions.body, 0.08, 0.42, false);
  }

  getFaceRegion(poseLandmarks = [], faceLandmarks = []) {
    const fromFace = computeRegionFromLandmarks(faceLandmarks, {
      padding: 0.3,
      minSize: 0.18,
      square: true
    });

    if (fromFace) {
      return fromFace;
    }

    const nose = poseLandmarks[0];
    const leftShoulder = poseLandmarks[11];
    const rightShoulder = poseLandmarks[12];
    const shoulderSpan = leftShoulder && rightShoulder
      ? Math.abs((rightShoulder.x ?? 0.6) - (leftShoulder.x ?? 0.4))
      : 0.18;

    if (!nose) {
      return this.regions.face ?? DEFAULT_REGION;
    }

    return normalizeRegion({
      x: (nose.x ?? 0.5) - shoulderSpan * 0.8,
      y: (nose.y ?? 0.25) - shoulderSpan * 1.15,
      width: Math.max(shoulderSpan * 1.6, 0.2),
      height: Math.max(shoulderSpan * 1.9, 0.22)
    });
  }

  prepareRegionSource(surfaceName, videoElement, region) {
    const normalized = normalizeRegion(region);
    const surface = this.surfaces[surfaceName];
    const videoWidth = videoElement.videoWidth ?? 0;
    const videoHeight = videoElement.videoHeight ?? 0;

    if (!surface?.canvas || !surface.ctx || !videoWidth || !videoHeight) {
      return videoElement;
    }

    if (normalized.width > 0.96 && normalized.height > 0.96) {
      return videoElement;
    }

    surface.ctx.clearRect(0, 0, surface.width, surface.height);
    surface.ctx.drawImage(
      videoElement,
      normalized.x * videoWidth,
      normalized.y * videoHeight,
      normalized.width * videoWidth,
      normalized.height * videoHeight,
      0,
      0,
      surface.width,
      surface.height
    );

    return surface.canvas;
  }

  async estimate(videoElement, timestamp) {
    if (!this.ready) {
      await this.initialize();
    }

    const t0 = performance.now();
    let poseFresh = false;
    let handFresh = false;
    let faceFresh = false;

    const poseNeedsRefresh = !this.lastPoseResult || timestamp - this.lastPoseTimestamp >= this.cadenceMs.pose;
    if (poseNeedsRefresh) {
      const useFullFrame = !this.lastPoseResult
        || this.lastPoseConfidence < 0.42
        || timestamp - this.lastFullPoseTimestamp >= this.reacquireIntervalMs;
      const poseRegion = useFullFrame
        ? DEFAULT_REGION
        : expandRegion(this.regions.body, 0.12, 0.46, false);
      const poseSource = this.prepareRegionSource("pose", videoElement, poseRegion);

      let poseResult = this.poseLandmarker.detectForVideo(poseSource, timestamp);
      if (!useFullFrame && poseSource !== videoElement) {
        poseResult = remapDetectionResult(poseResult, poseRegion, "landmarks");
      }

      this.lastPoseResult = poseResult;
      this.lastPoseTimestamp = timestamp;
      this.lastPoseConfidence = estimatePoseConfidence(poseResult);
      this.regions.body = this.getBodyRegionFromPose(poseResult?.landmarks?.[0] ?? []);
      if (useFullFrame) {
        this.lastFullPoseTimestamp = timestamp;
      }
      poseFresh = true;
    }

    const poseLandmarks = this.lastPoseResult?.landmarks?.[0] ?? [];

    if (!this.lastHandResult || timestamp - this.lastHandTimestamp >= this.cadenceMs.hands) {
      const handRegion = this.getHandRegion(poseLandmarks, this.lastHandResult);
      const handSource = this.prepareRegionSource("hands", videoElement, handRegion);
      let handResult = this.handLandmarker.detectForVideo(handSource, timestamp);
      if (handSource !== videoElement) {
        handResult = remapDetectionResult(handResult, handRegion, "landmarks");
      }

      this.lastHandResult = handResult;
      this.lastHandTimestamp = timestamp;
      this.regions.hands = this.getHandRegion(poseLandmarks, handResult);
      handFresh = true;
    }

    if (!this.lastFaceResult || timestamp - this.lastFaceTimestamp >= this.cadenceMs.face) {
      const faceRegion = this.getFaceRegion(poseLandmarks, this.lastFaceResult?.faceLandmarks?.[0] ?? []);
      const faceSource = this.prepareRegionSource("face", videoElement, faceRegion);
      let faceResult = this.faceLandmarker.detectForVideo(faceSource, timestamp);
      if (faceSource !== videoElement) {
        faceResult = remapDetectionResult(faceResult, faceRegion, "faceLandmarks");
      }

      this.lastFaceResult = faceResult;
      this.lastFaceTimestamp = timestamp;
      this.regions.face = this.getFaceRegion(poseLandmarks, faceResult?.faceLandmarks?.[0] ?? []);
      faceFresh = true;
    }

    const handResult = this.lastHandResult;
    const faceResult = this.lastFaceResult;
    const leftHand = pickHand(handResult, "left");
    const rightHand = pickHand(handResult, "right");

    const sensorFrame = mapMediaPipeLikeFrame({
      poseLandmarks,
      poseConfidence: this.lastPoseConfidence,
      leftHandLandmarks: leftHand?.landmarks ?? null,
      leftHandConfidence: leftHand?.confidence ?? 0,
      rightHandLandmarks: rightHand?.landmarks ?? null,
      rightHandConfidence: rightHand?.confidence ?? 0,
      faceLandmarks: faceResult?.faceLandmarks?.[0] ?? []
    }, timestamp);

    sensorFrame.metrics = {
      inferenceMs: performance.now() - t0,
      poseFresh,
      handFresh,
      faceFresh,
      regions: {
        body: { ...this.regions.body },
        hands: { ...this.regions.hands },
        face: { ...this.regions.face }
      },
      profile: this.profileKey
    };

    this.tuneProfile(sensorFrame.metrics.inferenceMs);

    return sensorFrame;
  }

  dispose() {
    this.poseLandmarker?.close?.();
    this.handLandmarker?.close?.();
    this.faceLandmarker?.close?.();
    this.poseLandmarker = null;
    this.handLandmarker = null;
    this.faceLandmarker = null;
    this.lastPoseResult = null;
    this.lastHandResult = null;
    this.lastFaceResult = null;
    this.lastPoseConfidence = 0;
    this.ready = false;
  }
}
