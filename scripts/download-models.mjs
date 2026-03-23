import { createWriteStream } from "node:fs";
import { mkdir, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import https from "node:https";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const targetDir = path.join(root, "public", "models");

const downloads = [
  {
    file: "pose_landmarker_heavy.task",
    url: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task"
  },
  {
    file: "hand_landmarker.task",
    url: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
  },
  {
    file: "face_landmarker.task",
    url: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
  }
];

await mkdir(targetDir, { recursive: true });

function exists(filePath) {
  return access(filePath).then(() => true).catch(() => false);
}

function download(url, filePath) {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      if (response.statusCode && response.statusCode >= 400) {
        reject(new Error(`Download failed with status ${response.statusCode} for ${url}`));
        return;
      }

      const stream = createWriteStream(filePath);
      response.pipe(stream);
      stream.on("finish", () => {
        stream.close();
        resolve();
      });
      stream.on("error", reject);
    }).on("error", reject);
  });
}

for (const item of downloads) {
  const filePath = path.join(targetDir, item.file);
  if (await exists(filePath)) {
    console.log(`Skipping existing ${item.file}`);
    continue;
  }

  console.log(`Downloading ${item.file}`);
  await download(item.url, filePath);
}

console.log("MediaPipe model download complete.");
