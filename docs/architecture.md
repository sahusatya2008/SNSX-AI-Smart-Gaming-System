# SNSX-IMMERSIVE-X Architecture

## 1. System Vision

SNSX-IMMERSIVE-X is designed as a hybrid runtime:

- desktop tier for hyper-realistic rendering and large AI budgets
- web tier for accessible, controller-free experiences using the same motion and gameplay contracts
- local-first computer vision so camera data stays on device
- adaptive AI world simulation tuned for a single human player against fully synthetic actors

This repository is a production-minded reference implementation. The code in `src/` validates the core interaction and AI loops, while the production deployment path uses a native engine integration for the final desktop experience.

## 2. Recommended Production Stack

### Desktop

- Engine: Unreal Engine 5 with C++ gameplay modules and animation blueprints
- CV runtime: MediaPipe Tasks, ONNX Runtime, or TensorRT depending on GPU tier
- AI runtime: behavior trees for reliable combat decisions, with reinforcement-learned policy scores feeding blackboard inputs
- Rendering: DirectX 12 on Windows, Vulkan or Metal-backed abstraction on macOS

### Web

- Runtime: WebAssembly plus JavaScript shell
- Rendering: WebGPU first, WebGL2 fallback
- Scene framework: Babylon.js or Three.js
- CV runtime: MediaPipe Web, ONNX Runtime Web, or WebNN when available

## 3. Layered Architecture

1. Input Layer
   Camera capture, calibration, pose/hand/face inference, confidence management.
2. Motion Intelligence Layer
   Kalman smoothing, temporal blending, predictive fill, gesture extraction, latency budgeting.
3. Gameplay Translation Layer
   Mapping stabilized body signals into locomotion, camera, gunplay, melee, and avatar pose.
4. AI World Layer
   Tactical decision systems, adaptive difficulty, civilian response, environmental direction.
5. Rendering Layer
   Skeletal animation, IK retargeting, lighting, shadows, VFX, post-processing, LOD management.
6. Sync Layer
   Optional cloud AI and telemetry exchange without streaming raw camera frames.

## 4. Motion Tracking Pipeline

### Capture

- Acquire 720p or 1080p video at 60 FPS where possible.
- Lock exposure and white balance after calibration to reduce detector instability.
- Maintain a mirrored preview for player intuition, but keep raw coordinates in canonical space.

### Inference

- Full-body pose model for torso, head, arms, hips, knees, and ankles.
- Hand model for 21 landmarks per hand.
- Face landmarks for head yaw, pitch, and roll estimation.

### Stabilization

Implemented in [`src/motion/filters.js`](/Users/drhacker/Documents/AI GAME/src/motion/filters.js) and [`src/motion/pipeline.js`](/Users/drhacker/Documents/AI GAME/src/motion/pipeline.js):

- scalar and vector Kalman filters suppress frame-to-frame detector noise
- temporal smoothing dampens jitter while weighting low-confidence samples more heavily
- motion prediction fills short tracking gaps up to `180ms`
- per-joint trackers keep markers stable rather than dropping out immediately

### Latency budget

- camera read: 6 to 10 ms
- model inference: 8 to 14 ms on desktop, 10 to 18 ms on web
- smoothing and gesture pass: 1 to 3 ms
- gameplay and AI tick: 2 to 4 ms
- render submit: 4 to 8 ms

This keeps end-to-end response inside the `< 30ms` target when hardware and model sizes are chosen correctly.

## 5. Gesture Recognition Algorithms

Implemented in [`src/motion/gesture-engine.js`](/Users/drhacker/Documents/AI GAME/src/motion/gesture-engine.js).

### Head movement

- yaw less than `-6` degrees: rotate camera left
- yaw greater than `6` degrees: rotate camera right
- pitch directly controls vertical aim

### Gun controls

- fire: index-tip to thumb-tip tap distance below `0.04`
- reload: four curled fingers on the active hand
- zoom: index and middle fingers extended while ring and pinky stay folded

### Melee controls

- melee attack: forward wrist depth velocity above `0.55`
- heavy attack: lateral or vertical wrist swing above `0.75`

### Movement controls

- walk: forward torso lean above `0.08`
- run: forward torso lean above `0.15`
- stop: backward lean below `-0.05`
- strafe: side lean above `0.05` left or right
- jump: upward hip velocity spike below `-0.45`
- crouch: knee bend score above `0.22`

For production, these thresholds become player-calibrated values with per-session normalization and accessibility presets.

## 6. Skeletal Mapping and Avatar Mirroring

Implemented in [`src/avatar/retargeter.js`](/Users/drhacker/Documents/AI GAME/src/avatar/retargeter.js).

Pipeline:

1. stabilize human landmarks
2. derive bone directions from joint pairs
3. smooth bone directions to prevent animation snap
4. build IK targets for hands and feet
5. retarget onto the avatar rig inside the engine animation graph

Production extension:

- add foot planting and stride warping
- run look-at constraints using head orientation
- blend between raw retargeted motion and authored combat animations
- preserve contact points for recoil, vaults, climbing, and cover transitions

## 7. SNSX Game AI Design

Implemented in [`src/ai/behavior-tree.js`](/Users/drhacker/Documents/AI GAME/src/ai/behavior-tree.js) and [`src/ai/npc-director.js`](/Users/drhacker/Documents/AI GAME/src/ai/npc-director.js).

### Hybrid decision model

- behavior trees handle explainable combat logic
- adaptive difficulty adjusts aggression, coordination, accuracy, and spawn pressure
- RL or neural policy models should feed scores into the blackboard rather than replacing reliable combat logic outright

### NPC behavior goals

- enemies take cover when weak or low on ammo
- squads assign suppress, flank, and push roles
- civilians flee toward safe zones
- environment directives can escalate weather, soundtrack, and spawn pressure to increase tension

### Production AI upgrade path

- add GOAP or utility AI for richer environment interaction
- plug imitation learning or RL policies into route scoring and peek timing
- train encounter directors using offline telemetry, not raw player video

## 8. Game Mechanics Mapping

Implemented in [`src/gameplay/motion-combat-system.js`](/Users/drhacker/Documents/AI GAME/src/gameplay/motion-combat-system.js).

Core loop:

1. motion pipeline emits stable body and hand landmarks
2. gesture engine emits locomotion state plus discrete combat events
3. retargeter emits avatar pose and IK hints
4. gameplay system converts both into player control state
5. AI director reacts to updated player posture and pressure

Suggested survival-combat systems:

- stamina cost for aggressive leaning and repeated heavy swings
- recoil penalties when head yaw and hand alignment disagree
- stealth modifiers when crouched and motion velocity stays low
- AI threat spikes when the player makes large, fast gestures

## 9. Rendering Architecture

Implemented as profile selection in [`src/rendering/rendering-profiles.js`](/Users/drhacker/Documents/AI GAME/src/rendering/rendering-profiles.js).

### Desktop target

- deferred or clustered hybrid renderer
- dynamic GI
- virtual shadow maps or high-quality cascades
- RT reflections where hardware allows
- animation budget tuned around 30 to 50 active NPCs

### Web target

- clustered forward renderer
- reflection probes instead of expensive RT features
- aggressive LOD and impostors
- reduced NPC budgets and compact post-processing

## 10. Security and Privacy

- process camera frames locally
- never persist raw frames without explicit user consent
- store only derived gameplay telemetry for tuning
- encrypt remote AI telemetry if cloud scoring is enabled
- surface a clear privacy HUD when camera input is active

## 11. Desktop and Web Deployment Plan

### Desktop

- build shared motion and AI core as a native plugin or runtime library
- integrate with Unreal gameplay framework and animation graphs
- expose calibration UI and accessibility profiles
- package with platform-specific renderer backends

### Web

- compile shared inference helpers to WebAssembly if implemented in native code
- keep camera capture and permission handling in the browser shell
- swap heavy AI models for distilled or rule-driven variants
- gate visual features based on WebGPU and hardware concurrency

## 12. What This Repository Delivers

- a stable motion-processing core
- explicit gesture recognition logic
- a retargeting and IK reference
- tactical AI orchestration
- runtime composition in [`src/runtime/snsx-engine.js`](/Users/drhacker/Documents/AI GAME/src/runtime/snsx-engine.js)
- a browser-facing camera session and overlay scaffold in [`src/motion/camera-tracking.js`](/Users/drhacker/Documents/AI GAME/src/motion/camera-tracking.js) and [`web/app.js`](/Users/drhacker/Documents/AI GAME/web/app.js)

The next production milestone is engine integration: move the shared systems into a native module, feed live CV landmarks into the pipeline, and connect avatar output to the engine animation graph and combat state machine.
