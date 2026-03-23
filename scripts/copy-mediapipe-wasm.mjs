import { mkdir, cp } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const source = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const target = path.join(root, "public", "vendor", "mediapipe", "wasm");

await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });

console.log(`Copied MediaPipe WASM assets to ${target}`);
