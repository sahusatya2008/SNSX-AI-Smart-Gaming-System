export const MEDIAPIPE_WASM_ROOT = "/vendor/mediapipe/wasm";

export const LOCAL_MODEL_PATHS = {
  pose: "/models/pose_landmarker_heavy.task",
  hand: "/models/hand_landmarker.task",
  face: "/models/face_landmarker.task"
};

export const REMOTE_MODEL_PATHS = {
  pose: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task",
  hand: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  face: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
};

async function assetExists(assetPath) {
  try {
    const response = await fetch(assetPath, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
}

export async function resolveModelPaths() {
  const checks = await Promise.all(
    Object.values(LOCAL_MODEL_PATHS).map((path) => assetExists(path))
  );

  if (checks.every(Boolean)) {
    return {
      source: "local",
      paths: LOCAL_MODEL_PATHS
    };
  }

  return {
    source: "remote",
    paths: REMOTE_MODEL_PATHS
  };
}
