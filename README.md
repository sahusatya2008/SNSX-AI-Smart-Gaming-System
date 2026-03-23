# SNSX IMMERSIVE-X STAGE I

## Technical Documentation & Developer Guide

---

# Table of Contents

1. [Project Overview](#project-overview)
2. [Developer Information](#developer-information)
3. [System Architecture](#system-architecture)
4. [Core Technologies](#core-technologies)
5. [Motion Tracking Pipeline](#motion-tracking-pipeline)
6. [Gesture Recognition Engine](#gesture-recognition-engine)
7. [AI & NPC Director System](#ai--npc-director-system)
8. [Avatar Retargeting System](#avatar-retargeting-system)
9. [Rendering Architecture](#rendering-architecture)
10. [Installation & Setup](#installation--setup)
11. [Code Deep Dive](#code-deep-dive)
12. [Algorithms & Data Structures](#algorithms--data-structures)
13. [Performance Optimization](#performance-optimization)
14. [Security & Privacy](#security--privacy)
15. [Future Enhancements](#future-enhancements)

---

# Project Overview

**SNSX-IMMERSIVE-X** is a next-generation motion-controlled gaming system that uses computer vision (CV) and artificial intelligence (AI) to create an immersive gaming experience. Instead of using traditional controllers, this system uses your **body movements** and **hand gestures** captured through a camera to control game characters!

## Key Features

```
┌─────────────────────────────────────────────────────────────┐
│                    SNSX IMMERSIVE-X                         │
├─────────────────────────────────────────────────────────────┤
│     Real-time Body Tracking    │     Adaptive AI Enemies    │
│     Hand Gesture Recognition   │     Dynamic Rendering      │
│     Motion-based Locomotion    │     Privacy-First Design   │
│     Gesture-based Combat       │     Desktop & Web Support  │
│     Avatar Mirroring           │    Low Latency Pipeline    │
└─────────────────────────────────────────────────────────────┘
```

## How Does It Work? (Simple Explanation)

Imagine you're playing a video game, but instead of pressing buttons on a controller, you **move your body**! 

1. **Camera** → Captures your body movements
2. **AI Brain** → Understands what each movement means
3. **Game Engine** → Converts movements into game actions
4. **Screen** → Shows your character moving just like you!

---

# Developer Information

## Development Team

```
╔═══════════════════════════════════════════════════════════════╗
║                     DEVELOPMENT TEAM                          ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║     Lead Developer:        Satya Narayan Sahu                 ║
║     Role:                  Core Architecture & AI Systems     ║
║     Responsibilities:      • Motion Pipeline Design           ║
║                            • AI Behavior Trees                ║
║                            • Engine Core Development          ║
║                            • Performance Optimization         ║
║                                                               ║
║     Structural Developer:  Tathoi Mondal                      ║
║     Role:                  Planned Structure                  ║
║     Responsibilities:      • Module Architecture              ║
║                            • Code Organization                ║
║                            • Testing Framework                ║
║                            • Documentation                    ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
```

### Project Information
- **Version**: 0.1.0
- **License**: Private
- **Runtime Targets**: Desktop (Electron) & Web (Browser)
- **Build Tool**: Vite 6.4.1
- **Module Type**: ES Modules

---

# System Architecture

## High-Level Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────┐
│                        SNSX-IMMERSIVE-X ENGINE                     │
└────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                         INPUT LAYER                                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │  Camera   │  │  Pose    │  │  Hand    │  │  Face    │          │
│  │  Capture  │  │  Model   │  │  Model   │  │  Model   │          │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │
└────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                    MOTION INTELLIGENCE LAYER                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │  Kalman  │  │ Temporal │  │ Motion   │  │ Gesture  │          │
│  │  Filter  │  │ Smoother │  │Predictor │  │ Engine   │          │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │
└────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                  GAMEPLAY TRANSLATION LAYER                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │Movement  │  │ Camera   │  │ Combat   │  │ Avatar   │          │
│  │ Control  │  │ Control  │  │ System   │  │Retargeter│          │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │
└────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                       AI WORLD LAYER                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │Behavior  │  │ NPC      │  │Adaptive  │  │ Squad    │          │
│  │  Tree    │  │ Director │  │Difficulty│  │ Tactics  │          │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │
└────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                      RENDERING LAYER                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │Skeletal  │  │ Lighting │  │ Shadows  │  │Post-Proc │          │
│  │Animation │  │ System   │  │ System   │  │ Effects  │          │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘          │
└────────────────────────────────────────────────────────────────────┘
```

## Layered Architecture Explained

### Layer 1: Input Layer 
This layer captures raw data from the camera and runs AI models to detect body parts.

```javascript
// What happens in Input Layer
Camera (Video) → MediaPipe Models → Raw Landmarks
     │                  │                  │
     ▼                  ▼                  ▼
  720p/1080p      Pose/Hand/Face      Joint Positions
   30-60 FPS       Detection          (x, y, z coords)
```

### Layer 2: Motion Intelligence Layer
This layer smooths out the noisy data from cameras and predicts movements.

```javascript
// What happens in Motion Intelligence Layer
Raw Landmarks → Kalman Filter → Temporal Smoother → Stable Points
     │              │                  │                │
     ▼              ▼                  ▼                ▼
  Noisy Data    Remove Jitter     Smooth Motion    Clean Output
```

### Layer 3: Gameplay Translation Layer
This converts stable body positions into game actions like walking, shooting, etc.

```javascript
// What happens in Gameplay Translation Layer
Stable Points → Gesture Engine → Game Actions
     │              │                │
     ▼              ▼                ▼
Body Position   Recognize        Walk/Run/Jump
               Gestures         Fire/Reload/Melee
```

### Layer 4: AI World Layer
This controls NPC behavior, difficulty scaling, and world events.

```javascript
// What happens in AI World Layer
Player Actions → NPC Director → Behavior Trees → NPC Commands
     │              │                │               │
     ▼              ▼                ▼               ▼
Combat Stats    Calculate        Decide NPC       Move/Attack/
               Difficulty        Actions          Take Cover
```

### Layer 5: Rendering Layer
This draws everything on screen with proper lighting, shadows, and effects.

```javascript
// What happens in Rendering Layer
Game State → Render Profile → GPU Commands → Pixels on Screen
     │              │               │              │
     ▼              ▼               ▼              ▼
NPC/Player     Select Quality   Draw Meshes    Beautiful
 Positions     (Ultra/Balanced)  & Effects      Graphics
```

---

# Core Technologies

## Technology Stack

```
┌─────────────────────────────────────────────────────────────┐
│                    TECHNOLOGY STACK                         |
├─────────────────────────────────────────────────────────────┤
│                                                             │
│    RUNTIME ENVIRONMENT                                       │
│     ├── Node.js (Backend/Build)                              │
│     ├── Electron (Desktop App)                               │
│     └── Modern Browser (Web App)                             │
│                                                              |
│    RENDERING                                                 │
│     ├── Three.js (3D Graphics)                               │
│     ├── WebGPU (Modern GPU API)                              │
│     └── WebGL2 (Fallback)                                    │
│                                                              │
│     COMPUTER VISION                                          │
│     ├── MediaPipe Tasks Vision                               │
│     ├── Pose Landmarker (Body Tracking)                      │
│     ├── Hand Landmarker (Hand Tracking)                      │
│     └── Face Landmarker (Head Orientation)                   │
│                                                              │
│     BUILD TOOLS                                              │
│     ├── Vite (Fast Build & Dev Server)                       │
│     ├── ES Modules (Modern JS Modules)                       │
│     └── Bash Scripts (Automation)                            │
│                                                              │
│    TESTING                                                   │
│     └── Node.js Built-in Test Runner                         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Dependencies Explained

```json
{
  "@mediapipe/tasks-vision": "^0.10.33",  // AI models for body/hand/face detection
  "electron": "^41.0.3",                  // Desktop app framework
  "three": "^0.183.2",                    // 3D graphics library
  "vite": "^6.4.1"                        // Build tool & dev server
}
```

### Why These Technologies?

1. **MediaPipe Tasks Vision**: Google's pre-trained AI models that can detect human body poses, hand gestures, and facial landmarks with high accuracy
2. **Electron**: Allows us to create desktop applications using web technologies (HTML, CSS, JS)
3. **Three.js**: Makes 3D graphics programming much easier than using raw WebGL
4. **Vite**: Super fast build tool that makes development experience smooth

---

# Motion Tracking Pipeline

The motion tracking pipeline is the **heart** of our system. It takes raw camera data and converts it into smooth, stable body position data.

## Pipeline Flowchart

```
                         MOTION TRACKING PIPELINE
                                  │
    ┌─────────────────────────────┼─────────────────────────────┐
    │                             │                             │
    ▼                             ▼                             ▼
┌─────────┐               ┌─────────────┐              ┌─────────────┐
│ CAMERA  │               │   MEDIAPIPE │              │   RAW       │
│ CAPTURE │──────────────▶│   MODELS    │─────────────▶│  LANDMARKS  │
│         │               │             │              │             │
│ 720p    │               │ • Pose      │              │ 17 Body     │
│ 30-60fps│               │ • Hand      │              │ 21×2 Hands  │
│ Mirrored│               │ • Face      │              │ 468 Face    │
└─────────┘               └─────────────┘              └─────────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │   KALMAN FILTER │
                                                    │                 │
                                                    │ Removes noise   │
                                                    │ from sensor     │
                                                    │ measurements    │
                                                    └─────────────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │   TEMPORAL      │
                                                    │   SMOOTHER      │
                                                    │                 │
                                                    │ Blends frames   │
                                                    │ for smoothness  │
                                                    └─────────────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │   ONE EURO      │
                                                    │   FILTER        │
                                                    │                 │
                                                    │ Adaptive cutoff │
                                                    │ based on speed  │
                                                    └─────────────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │   MOTION        │
                                                    │   PREDICTOR     │
                                                    │                 │
                                                    │ Fills gaps up   │
                                                    │ to 180ms        │
                                                    └─────────────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │  STABLE OUTPUT  │
                                                    │                 │
                                                    │ Clean, smooth   │
                                                    │ body positions  │
                                                    └─────────────────┘
```

## Body Joints Tracked

We track **17 body joints** for full-body motion capture:

```
                        ┌─────────┐
                        │  HEAD   │
                        └────┬────┘
                             │
                        ┌────┴────┐
                        │  NECK   │
                        └────┬────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
    ┌─────┴─────┐      ┌────┴────┐      ┌─────┴─────┐
    │LEFT       │      │ CHEST   │      │RIGHT      │
    │SHOULDER   │      └────┬────┘      │SHOULDER   │
    └─────┬─────┘           │           └─────┬─────┘
          │            ┌────┴────┐            │
    ┌─────┴─────┐      │ SPINE   │      ┌─────┴─────┐
    │LEFT       │      └────┬────┘      │RIGHT      │
    │ELBOW      │           │           │ELBOW      │
    └─────┬─────┘      ┌────┴────┐      └─────┬─────┘
          │            │ PELVIS  │            │
    ┌─────┴─────┐      └────┬────┘      ┌─────┴─────┐
    │LEFT       │           │           │RIGHT      │
    │WRIST      │     ┌─────┴─────┐     │WRIST      │
    └───────────┘     │           │     └───────────┘
                ┌─────┴───┐ ┌─────┴─────┐
                │LEFT     │ │RIGHT      │
                │HIP      │ │HIP        │
                └────┬────┘ └─────┬─────┘
                ┌────┴────┐ ┌─────┴─────┐
                │LEFT     │ │RIGHT      │
                │KNEE     │ │KNEE       │
                └────┬────┘ └─────┬─────┘
                ┌────┴────┐ ┌─────┴─────┐
                │LEFT     │ │RIGHT      │
                │ANKLE    │ │ANKLE      │
                └─────────┘ └───────────┘
```

## Kalman Filter Algorithm 

The Kalman Filter is a mathematical algorithm that helps us get **accurate measurements** from **noisy sensor data**.

### How Kalman Filter Works (Simple Explanation)

Imagine you're trying to track where a ball is, but your eyes aren't perfect - sometimes you see it slightly off from where it really is. The Kalman Filter helps by:

1. **Predicting** where the ball should be based on its previous position
2. **Measuring** where your eyes see the ball
3. **Combining** the prediction and measurement intelligently

### Kalman Filter Implementation

```javascript
// src/motion/filters.js - ScalarKalmanFilter Class

export class ScalarKalmanFilter {
  constructor({
    processNoise = 0.008,        // How much we expect the value to change
    measurementNoise = 0.12,     // How noisy our sensor is
    estimate = 0,                // Our best guess
    estimationError = 1          // How uncertain we are
  } = {}) {
    this.processNoise = processNoise;
    this.measurementNoise = measurementNoise;
    this.estimate = estimate;
    this.estimationError = estimationError;
    this.initialized = false;
  }

  update(measurement) {
    // Step 1: If first measurement, just use it
    if (!this.initialized) {
      this.estimate = measurement;
      this.initialized = true;
      return this.estimate;
    }

    // Step 2: Predict - increase uncertainty
    this.estimationError += this.processNoise;
    
    // Step 3: Calculate Kalman Gain (how much to trust measurement)
    const kalmanGain = this.estimationError / 
                       (this.estimationError + this.measurementNoise);
    
    // Step 4: Update estimate with new measurement
    this.estimate = this.estimate + 
                    kalmanGain * (measurement - this.estimate);
    
    // Step 5: Update estimation error
    this.estimationError = (1 - kalmanGain) * this.estimationError;
    
    return this.estimate;
  }

  predict() {
    return this.estimate;
  }
}
```

### Kalman Filter Math (For Curious Minds!)

```
Given:
  x = our estimate (best guess)
  P = estimation error (uncertainty)
  Q = process noise (0.008)
  R = measurement noise (0.12)
  z = new measurement from sensor

Algorithm:
  1. Predict:      P = P + Q
  
  2. Kalman Gain:  K = P / (P + R)
  
  3. Update:       x = x + K * (z - x)
  
  4. Error Update: P = (1 - K) * P

Example:
  Previous estimate: x = 0.5
  Uncertainty: P = 0.1
  New measurement: z = 0.52
  
  Step 1: P = 0.1 + 0.008 = 0.108
  Step 2: K = 0.108 / (0.108 + 0.12) = 0.474
  Step 3: x = 0.5 + 0.474 * (0.52 - 0.5) = 0.509
  Step 4: P = (1 - 0.474) * 0.108 = 0.057
  
  Result: estimate = 0.509 (more accurate!)
```

## One Euro Filter Algorithm 

The One Euro Filter is an **adaptive filter** that adjusts its smoothing based on how fast you're moving:

- **Slow movements** → More smoothing (less jitter)
- **Fast movements** → Less smoothing (more responsive)

```javascript
// src/motion/filters.js - OneEuroScalarFilter Class

export class OneEuroScalarFilter {
  constructor({
    minCutoff = 1.1,           // Minimum smoothing
    beta = 0.18,               // Speed sensitivity
    derivativeCutoff = 1.4     // Derivative smoothing
  } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.derivativeCutoff = derivativeCutoff;
    this.valueFilter = new LowPassFilter();
    this.derivativeFilter = new LowPassFilter();
    this.lastRawValue = null;
    this.lastTimestamp = null;
  }

  // Calculate alpha (smoothing factor) based on cutoff frequency
  alpha(deltaSeconds, cutoff) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(deltaSeconds, 1e-6));
  }

  update(value, timestamp) {
    // First time - just initialize
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestamp;
      this.lastRawValue = value;
      return this.valueFilter.update(value, 1);
    }

    // Calculate time delta
    const deltaSeconds = Math.max(
      (timestamp - this.lastTimestamp) / 1000, 
      1 / 240
    );
    
    // Calculate derivative (rate of change)
    const derivative = (value - (this.lastRawValue ?? value)) / deltaSeconds;
    
    // Filter the derivative
    const filteredDerivative = this.derivativeFilter.update(
      derivative,
      this.alpha(deltaSeconds, this.derivativeCutoff)
    );
    
    // Adaptive cutoff: faster movement = higher cutoff = less smoothing
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDerivative);
    
    // Filter the value
    const filteredValue = this.valueFilter.update(
      value, 
      this.alpha(deltaSeconds, cutoff)
    );

    this.lastTimestamp = timestamp;
    this.lastRawValue = value;
    return filteredValue;
  }
}
```

### One Euro Filter Visualization

```
Movement Speed vs Smoothing:

Slow Movement (speed < 0.5):
  ┌────────────────────────────────────┐
  │ Input:  ╭─╮ ╭─╮ ╭─╮              │  (jittery)
  │ Output: ╭───╮╭───╮╭───╮           │  (smooth)
  │         Heavy smoothing applied    │
  └────────────────────────────────────┘

Fast Movement (speed > 2.0):
  ┌────────────────────────────────────┐
  │ Input:  ╭──────────────────╮       │  (fast)
  │ Output: ╭──────────────────╮       │  (responsive)
  │         Minimal smoothing applied  │
  └────────────────────────────────────┘
```

## Stable Joint Tracker 

The Stable Joint Tracker combines all filters to provide stable, reliable joint positions:

```javascript
// src/motion/filters.js - StableJointTracker Class

export class StableJointTracker {
  constructor({
    minConfidence = 0.4,           // Minimum confidence to accept
    maxPredictionWindowMs = 180,   // Max time to predict when hidden
    processNoise = 0.008,          // Kalman process noise
    measurementNoise = 0.12,       // Kalman measurement noise
    smoothingAlpha = 0.55,         // Temporal smoother strength
    euroMinCutoff = 1.05,          // One Euro minimum cutoff
    euroBeta = 0.14,               // One Euro speed sensitivity
    euroDerivativeCutoff = 1.45    // One Euro derivative cutoff
  } = {}) {
    this.minConfidence = minConfidence;
    this.maxPredictionWindowMs = maxPredictionWindowMs;
    this.kalman = new VectorKalmanFilter({ processNoise, measurementNoise });
    this.smoother = new TemporalSmoother(smoothingAlpha);
    this.adaptiveFilter = new VectorOneEuroFilter({
      minCutoff: euroMinCutoff,
      beta: euroBeta,
      derivativeCutoff: euroDerivativeCutoff
    });
    this.predictor = new MotionPredictor();
    this.lastTimestamp = null;
    this.lastVisibleTimestamp = null;
    this.lastStable = null;
  }

  update(rawPoint, confidence = 0, timestamp) {
    const hasMeasurement = rawPoint && confidence >= this.minConfidence;
    let stablePoint = this.lastStable;
    let predicted = false;
    let visible = false;

    if (hasMeasurement) {
      // Pipeline: Kalman → Temporal Smoother → One Euro Filter
      const filtered = this.kalman.update(rawPoint);
      const smoothed = this.smoother.update(filtered, confidence);
      stablePoint = this.adaptiveFilter.update(smoothed, timestamp);
      this.predictor.update(stablePoint, timestamp);
      this.lastVisibleTimestamp = timestamp;
      visible = true;
    } else if (this.lastStable && this.lastVisibleTimestamp !== null) {
      // Joint is hidden - use prediction
      const hiddenDuration = timestamp - this.lastVisibleTimestamp;

      if (hiddenDuration <= this.maxPredictionWindowMs) {
        const prediction = this.predictor.predict(timestamp) ?? this.lastStable;
        const smoothedPrediction = this.smoother.update(prediction, 0);
        stablePoint = this.adaptiveFilter.update(smoothedPrediction, timestamp);
        predicted = true;
        visible = true;
      }
    }

    this.lastStable = clonePoint(stablePoint);
    this.lastTimestamp = timestamp;

    return {
      position: clonePoint(stablePoint),
      confidence: hasMeasurement ? confidence : 0,
      predicted,
      visible,
      velocity: this.predictor.getVelocity()
    };
  }
}
```

### Filter Pipeline Diagram

```
Raw Joint Position (Noisy)
         │
         ▼
┌─────────────────┐
│  Kalman Filter  │  → Removes random noise
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Temporal      │  → Smooths between frames
│   Smoother      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   One Euro      │  → Adaptive based on speed
│   Filter        │
└────────┬────────┘
         │
         ▼
Stable Joint Position (Clean!)
```

---

# Gesture Recognition Engine

The Gesture Engine converts stable body positions into **game actions** like walking, running, shooting, and more!

## Gesture Recognition Flowchart

```
                         GESTURE RECOGNITION
                                  │
    ┌─────────────────────────────┼─────────────────────────────┐
    │                             │                             │
    ▼                             ▼                             ▼
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│   HEAD      │          │   HAND      │          │   BODY      │
│  GESTURES   │          │  GESTURES   │          │  GESTURES   │
└──────┬──────┘          └──────┬──────┘          └──────┬──────┘
       │                        │                        │
       ▼                        ▼                        ▼
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│ • Look Left │          │ • Fire Tap  │          │ • Walk      │
│ • Look Right│          │ • Reload    │          │ • Run       │
│ • Aim Pitch │          │ • Zoom      │          │ • Crouch    │
│             │          │ • Melee     │          │ • Jump      │
│             │          │ • Heavy Hit │          │ • Strafe    │
└─────────────┘          └─────────────┘          └─────────────┘
       │                        │                        │
       └────────────────────────┼────────────────────────┘
                                │
                                ▼
                    ┌─────────────────────┐
                    │   GAME ACTIONS      │
                    │                     │
                    │ Movement: Walk/Run  │
                    │ Combat: Fire/Melee  │
                    │ Camera: Rotate/Aim  │
                    └─────────────────────┘
```

## Head Movement Gestures

```javascript
// Head gesture thresholds
const HEAD_GESTURES = {
  // Yaw (left-right head rotation)
  yaw: {
    rotateLeft: -6,    // yaw < -6 degrees → rotate camera left
    rotateRight: 6     // yaw > 6 degrees → rotate camera right
  },
  
  // Pitch (up-down head tilt)
  pitch: {
    // Direct control of vertical aim
    // -30 degrees = looking up
    // +30 degrees = looking down
  }
};
```

### Head Gesture Visualization

```
                    Yaw (Left-Right)
                    
        ◀── -6° ──── 0° ──── +6° ──▶
        
  Rotate Left    Neutral    Rotate Right
      ◄──────      │      ──────►
                   │
                   │
        Pitch (Up-Down)
        
            +30° ───▶ Looking Up
                   │
             0° ───│─── Neutral
                   │
            -30° ───▶ Looking Down
```

## Hand Gesture Gestures

### Fire Gesture (Tap Detection)

```javascript
// Fire = Touch thumb tip to index tip
function detectFireGesture(hand) {
  const indexTip = hand.landmarks[8];  // Index finger tip
  const thumbTip = hand.landmarks[4];  // Thumb tip
  
  const distance = calculateDistance(indexTip, thumbTip);
  
  // If distance < 0.04, it's a "tap" = FIRE!
  return distance < 0.04;
}
```

### Hand Landmark Indices

```
Hand Landmarks (21 points per hand):

         8   12  16  20
         │   │   │   │
         7   11  15  19
         │   │   │   │
         6   10  14  18
         │   │   │   │
    4─── 5   9   13  17
   ╱
  3
  │
  2
  │
  1
  │
  0 ← Wrist

Index 0:  Wrist
Index 4:  Thumb Tip (used for fire detection)
Index 8:  Index Tip (used for fire detection)
Index 12: Middle Tip
Index 16: Ring Tip
Index 20: Pinky Tip
```

### Reload Gesture (Fist Detection)

```javascript
// Reload = Make a fist (4 fingers curled)
function detectReloadGesture(hand) {
  const curledFingers = countCurledFingers(hand);
  return curledFingers >= 4;
}

function countCurledFingers(hand) {
  const fingers = ["index", "middle", "ring", "pinky"];
  return fingers.filter(finger => !isFingerExtended(hand, finger)).length;
}

function isFingerExtended(hand, fingerName) {
  const wrist = hand.landmarks[0];
  const tip = getFingerTip(hand, fingerName);
  const pip = getFingerPip(hand, fingerName);
  const mcp = getFingerMcp(hand, fingerName);
  
  const tipDistance = distance(tip, wrist);
  const pipDistance = distance(pip, wrist);
  const mcpDistance = distance(mcp, wrist);
  
  // Finger is extended if tip is farther from wrist than pip and mcp
  return tipDistance > pipDistance * 1.08 && tipDistance > mcpDistance * 1.2;
}
```

### Zoom Gesture (Two-Finger Aim)

```javascript
// Zoom = Index and middle extended, ring and pinky curled
function detectZoomGesture(hand) {
  const indexExtended = isFingerExtended(hand, "index");
  const middleExtended = isFingerExtended(hand, "middle");
  const ringExtended = isFingerExtended(hand, "ring");
  const pinkyExtended = isFingerExtended(hand, "pinky");
  
  return indexExtended && middleExtended && !ringExtended && !pinkyExtended;
}
```

## Body Movement Gestures

### Walk/Run Detection

```javascript
// Movement detection based on forward lean
const MOVEMENT_THRESHOLDS = {
  forwardLeanWalk: 0.08,    // Leaning forward > 0.08 = walking
  forwardLeanRun: 0.15,     // Leaning forward > 0.15 = running
  backwardLeanStop: -0.05,  // Leaning back < -0.05 = stopping
  sideLeanThreshold: 0.05   // Leaning sideways > 0.05 = strafing
};

function detectMovement(body) {
  const pelvis = body.pelvis?.position;
  const chest = body.chest?.position;
  
  // Calculate forward lean
  const forwardLean = pelvis.z - chest.z;
  
  if (forwardLean > MOVEMENT_THRESHOLDS.forwardLeanRun) {
    return "run";
  } else if (forwardLean > MOVEMENT_THRESHOLDS.forwardLeanWalk) {
    return "walk";
  } else if (forwardLean < MOVEMENT_THRESHOLDS.backwardLeanStop) {
    return "stop";
  }
  
  return "idle";
}
```

### Movement Visualization

```
Forward Lean Detection:

Standing Straight:
    ┌───┐
    │ O │  ← Head
    ├───┤
    │   │  ← Chest (z = 0)
    │   │
    ├───┤
    │   │  ← Pelvis (z = 0)
    
    Lean = 0 (Neutral)

Walking Forward:
    ┌───┐
    │ O │  ← Head
  ╱ ├───┤
╱   │   │  ← Chest (z = -0.10)
    │   │
    ├───┤
    │   │  ← Pelvis (z = 0)
    
    Lean = 0.10 (Walking!)

Running Forward:
    ┌───┐
    │ O │  ← Head
  ╱╲├───┤
╱   │   │  ← Chest (z = -0.18)
    │   │
    ├───┤
    │   │  ← Pelvis (z = 0)
    
    Lean = 0.18 (Running!)
```

### Jump Detection

```javascript
// Jump = Sudden upward movement of hips
const JUMP_VELOCITY_THRESHOLD = -0.45;

function detectJump(body, previousHipCenter, deltaMs) {
  const currentHip = body.pelvis?.position;
  
  if (!currentHip || !previousHipCenter) {
    return false;
  }
  
  // Calculate vertical velocity (negative = upward)
  const velocityY = ((currentHip.y - previousHipCenter.y) * 1000) / deltaMs;
  
  return velocityY < JUMP_VELOCITY_THRESHOLD;
}
```

### Crouch Detection

```javascript
// Crouch = Knee bend detection
const CROUCH_THRESHOLD = 0.22;

function detectCrouch(body) {
  const kneeBend = computeKneeBend(body);
  return kneeBend > CROUCH_THRESHOLD;
}

function computeKneeBend(body) {
  // Calculate leg lengths
  const leftLegLength = distance(body.leftHip.position, body.leftAnkle.position);
  const rightLegLength = distance(body.rightHip.position, body.rightAnkle.position);
  
  // Calculate thigh lengths
  const leftThighLength = distance(body.leftHip.position, body.leftKnee.position);
  const rightThighLength = distance(body.rightHip.position, body.rightKnee.position);
  
  // Knee bend = 1 - (thigh / full leg)
  const totalLeg = leftLegLength + rightLegLength;
  const totalThigh = leftThighLength + rightThighLength;
  
  return 1 - clamp(totalThigh / Math.max(totalLeg, 0.001), 0, 1);
}
```

---

# AI & NPC Director System

The AI system controls how non-player characters (NPCs) behave in the game world. It uses **Behavior Trees** for decision making and **Adaptive Difficulty** to keep the game challenging.

## Behavior Tree Architecture

```
                         BEHAVIOR TREE STRUCTURE
                                  │
                          ┌───────┴───────┐
                          │   SELECTOR    │  ← Try each child until one succeeds
                          │   (Root)      │
                          └───────┬───────┘
                                  │
        ┌───────────────┬─────────┼─────────┬───────────────┐
        │               │         │         │               │
        ▼               ▼         ▼         ▼               ▼
  ┌──────────┐   ┌──────────┐ ┌────────┐ ┌──────────┐ ┌──────────┐
  │ SEQUENCE │   │ SEQUENCE │ │SEQUENCE│ │ SEQUENCE │ │  ACTION  │
  │ Civilian │   │ Low HP/  │ │ Flank  │ │ Line of  │ │  Patrol  │
  │   Flee   │   │   Ammo   │ │  Role  │ │  Sight   │ │          │
  └────┬─────┘   └────┬─────┘ └───┬────┘ └────┬─────┘ └────┬─────┘
       │              │            │           │            │
       ▼              ▼            ▼           ▼            ▼
  ┌──────────┐   ┌──────────┐ ┌────────┐ ┌──────────┐ ┌──────────┐
  │CONDITION │   │CONDITION │ │CONDITION│ │CONDITION │ │  ACTION  │
  │Is        │   │Health    │ │Has     │ │Has Line  │ │  Patrol  │
  │Civilian? │   │< 35%?    │ │Flank?  │ │of Sight? │ │  Route   │
  └────┬─────┘   └────┬─────┘ └───┬────┘ └────┬─────┘ └──────────┘
       │              │            │           │
       ▼              ▼            ▼           ▼
  ┌──────────┐   ┌──────────┐ ┌────────┐ ┌──────────┐
  │  ACTION  │   │  ACTION  │ │ ACTION │ │  ACTION  │
  │  Flee    │   │ Take     │ │ Flank  │ │Suppress  │
  │          │   │ Cover    │ │        │ │  Fire    │
  └──────────┘   └──────────┘ └────────┘ └──────────┘
```

## Behavior Tree Implementation

```javascript
// src/ai/behavior-tree.js

// Status codes for behavior tree nodes
export const BT_STATUS = {
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  RUNNING: "RUNNING"
};

// Blackboard - shared memory for behavior tree
export class Blackboard {
  constructor(seed = {}) {
    this.state = new Map(Object.entries(seed));
  }

  get(key) {
    return this.state.get(key);
  }

  set(key, value) {
    this.state.set(key, value);
  }
}

// Base Node class
export class Node {
  tick(_context) {
    return BT_STATUS.FAILURE;
  }
}

// Condition Node - checks if something is true
export class Condition extends Node {
  constructor(predicate) {
    super();
    this.predicate = predicate;
  }

  tick(context) {
    return this.predicate(context) ? BT_STATUS.SUCCESS : BT_STATUS.FAILURE;
  }
}

// Action Node - performs an action
export class Action extends Node {
  constructor(handler) {
    super();
    this.handler = handler;
  }

  tick(context) {
    return this.handler(context);
  }
}

// Sequence Node - runs children in order, fails if any child fails
export class Sequence extends Node {
  constructor(children) {
    super();
    this.children = children;
  }

  tick(context) {
    for (const child of this.children) {
      const result = child.tick(context);
      if (result !== BT_STATUS.SUCCESS) {
        return result;  // Return FAILURE or RUNNING
      }
    }
    return BT_STATUS.SUCCESS;
  }
}

// Selector Node - runs children until one succeeds
export class Selector extends Node {
  constructor(children) {
    super();
    this.children = children;
  }

  tick(context) {
    for (const child of this.children) {
      const result = child.tick(context);
      if (result === BT_STATUS.SUCCESS || result === BT_STATUS.RUNNING) {
        return result;
      }
    }
    return BT_STATUS.FAILURE;
  }
}
```

## NPC Combat Behavior Tree

```javascript
// src/ai/npc-director.js

function createCombatTree() {
  return new Selector([
    // Priority 1: Civilians always flee
    new Sequence([
      new Condition(({ npc }) => npc.type === "civilian"),
      new Action(({ context }) => {
        context.command = createCommand("flee", {
          destination: context.blackboard.get("safeZone"),
          urgency: 1
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    
    // Priority 2: Low health/ammo → Take cover
    new Sequence([
      new Condition(({ npc }) => npc.health < 0.35 || npc.ammo < 0.15),
      new Action(({ context }) => {
        context.command = createCommand("take_cover", {
          coverId: context.blackboard.get("bestCover")?.id
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    
    // Priority 3: Flank role → Execute flank
    new Sequence([
      new Condition(({ context }) => context.blackboard.get("role") === "flank"),
      new Condition(({ context }) => Boolean(context.blackboard.get("bestFlank"))),
      new Action(({ context }) => {
        context.command = createCommand("flank", {
          routeId: context.blackboard.get("bestFlank").id
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    
    // Priority 4: Suppress fire
    new Sequence([
      new Condition(({ npc }) => npc.hasLineOfSight),
      new Condition(({ context }) => context.blackboard.get("role") === "suppress"),
      new Action(({ context }) => {
        context.command = createCommand("suppress_fire", {
          targetId: context.blackboard.get("playerId"),
          burstLength: 0.7 + context.blackboard.get("difficulty").aggression * 0.6
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    
    // Priority 5: Burst fire if line of sight
    new Sequence([
      new Condition(({ npc }) => npc.hasLineOfSight),
      new Action(({ context }) => {
        context.command = createCommand("burst_fire", {
          targetId: context.blackboard.get("playerId"),
          precision: context.blackboard.get("difficulty").accuracy
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    
    // Priority 6: Investigate last known position
    new Sequence([
      new Condition(({ context }) => Boolean(context.blackboard.get("lastKnownPlayerPosition"))),
      new Action(({ context }) => {
        context.command = createCommand("investigate", {
          destination: context.blackboard.get("lastKnownPlayerPosition")
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    
    // Default: Patrol
    new Action(({ context }) => {
      context.command = createCommand("patrol", {
        patrolRoute: context.blackboard.get("fallbackRoute")
      });
      return BT_STATUS.SUCCESS;
    })
  ]);
}
```

## Adaptive Difficulty System

The game adjusts difficulty based on player performance:

```javascript
// src/ai/npc-director.js

computeDifficulty(telemetry = {}) {
  // Calculate pressure score (damage dealt + accuracy)
  const pressure = projectScalar(
    (telemetry.damagePerMinute ?? 0) + (telemetry.accuracy ?? 0.4),
    0.4,
    1.6
  );
  
  // Calculate survival dominance
  const survivalDominance = projectScalar(
    telemetry.survivalTimeMinutes ?? 0,
    2,
    15
  );
  
  // Combine into difficulty scalar
  const difficultyScalar = (pressure + survivalDominance) * 0.5;
  
  // Return difficulty parameters
  return {
    aggression: this.config.aggressionFloor + 
                difficultyScalar * (this.config.aggressionCeiling - this.config.aggressionFloor),
    coordination: 0.4 + difficultyScalar * 0.5,
    accuracy: 0.35 + difficultyScalar * 0.45,
    spawnPressure: 0.3 + difficultyScalar * 0.5
  };
}
```

### Difficulty Scaling Visualization

```
Player Performance vs Difficulty:

High Performance (Good player):
  ┌────────────────────────────────────────┐
  │ Difficulty Parameters:                 │
  │ • Aggression:    ████████████ 95%      │
  │ • Coordination:  ██████████ 90%        │
  │ • Accuracy:      ████████ 80%          │
  │ • Spawn Pressure: █████████ 85%        │
  │                                        │
  │ Result: Enemies are SMART & AGGRESSIVE │
  └────────────────────────────────────────┘

Low Performance (Struggling player):
  ┌────────────────────────────────────────┐
  │ Difficulty Parameters:                 │
  │ • Aggression:    ████ 35%             │
  │ • Coordination:  ████ 40%             │
  │ • Accuracy:      ███ 35%              │
  │ • Spawn Pressure: ███ 30%             │
  │                                        │
  │ Result: Enemies are EASIER             │
  └────────────────────────────────────────┘
```

## Squad Role Assignment

```javascript
// src/ai/npc-director.js

assignRoles(npcs, difficulty) {
  const combatants = npcs.filter((npc) => npc.type !== "civilian");
  const sorted = [...combatants].sort((a, b) => a.health - b.health);
  const assignments = new Map();

  // Lowest health → Suppress (defensive)
  if (sorted[0]) {
    assignments.set(sorted[0].id, "suppress");
  }
  
  // Second lowest → Flank or Push (based on coordination)
  if (sorted[1]) {
    assignments.set(sorted[1].id, 
      difficulty.coordination > 0.55 ? "flank" : "push"
    );
  }
  
  // Rest → Push (aggressive)
  for (const npc of combatants) {
    if (!assignments.has(npc.id)) {
      assignments.set(npc.id, "push");
    }
  }
  
  // Civilians → Flee
  for (const npc of npcs.filter((npc) => npc.type === "civilian")) {
    assignments.set(npc.id, "flee");
  }

  return assignments;
}
```

### Squad Tactics Visualization

```
Squad Formation:

           Player (You)
               ◉
               │
    ┌──────────┼──────────┐
    │          │          │
    ▼          ▼          ▼
┌───────┐  ┌───────┐  ┌───────┐
│SUPPRESS│  │ FLANK │  │ PUSH  │
│       │  │       │  │       │
│ Low HP│  │ Med HP│  │ Hi HP │
│       │  │       │  │       │
│ Cover │  │ Side  │  │Frontal│
│ Fire  │  │Attack │  │Assault│
└───────┘  └───────┘  └───────┘

Civilian: → Running to safe zone
```

---

# Avatar Retargeting System

The retargeting system maps your body movements onto a 3D character model.

## Retargeting Pipeline

```
                    AVATAR RETARGETING PIPELINE
                              │
    ┌─────────────────────────┼─────────────────────────┐
    │                         │                         │
    ▼                         ▼                         ▼
┌─────────┐           ┌─────────────┐          ┌─────────────┐
│ STABLE  │           │   BONE      │          │    IK       │
│LANDMARKS│──────────▶│ DIRECTION   │─────────▶│  TARGETS    │
│         │           │ CALCULATION │          │             │
│ 17 Body │           │             │          │ Hands/Feet  │
│ Joints  │           │ From joint  │          │ Positions   │
└─────────┘           │ pairs       │          └─────────────┘
                      └─────────────┘                │
                                                     ▼
                                          ┌─────────────────────┐
                                          │  AVATAR RIG         │
                                          │  ANIMATION          │
                                          │                     │
                                          │ Apply IK solutions  │
                                          │ to character bones  │
                                          └─────────────────────┘
```

## Bone Mapping

```javascript
// src/avatar/retargeter.js

const DEFAULT_BONE_MAP = {
  root:           ["pelvis"],
  spine:          ["pelvis", "spine"],
  chest:          ["spine", "chest"],
  neck:           ["chest", "neck"],
  head:           ["neck", "head"],
  leftUpperArm:   ["leftShoulder", "leftElbow"],
  leftLowerArm:   ["leftElbow", "leftWrist"],
  rightUpperArm:  ["rightShoulder", "rightElbow"],
  rightLowerArm:  ["rightElbow", "rightWrist"],
  leftUpperLeg:   ["leftHip", "leftKnee"],
  leftLowerLeg:   ["leftKnee", "leftAnkle"],
  rightUpperLeg:  ["rightHip", "rightKnee"],
  rightLowerLeg:  ["rightKnee", "rightAnkle"]
};
```

## Two-Bone IK Solver

The Inverse Kinematics (IK) solver calculates how to position limbs to reach targets:

```javascript
// src/avatar/retargeter.js

export function solveTwoBoneIK(root, joint, end, target) {
  if (!root || !joint || !end || !target) {
    return null;
  }

  // Calculate bone lengths
  const upperLength = distance(root, joint);  // e.g., upper arm
  const lowerLength = distance(joint, end);   // e.g., lower arm
  
  // Clamp reach to maximum possible
  const reach = Math.min(
    distance(root, target),
    upperLength + lowerLength
  );
  
  // Calculate extension ratio (0 = fully bent, 1 = fully extended)
  const ratio = reach / Math.max(upperLength + lowerLength, 0.001);

  return {
    root: clonePoint(root),
    joint: clonePoint(joint),
    end: clonePoint(end),
    target: clonePoint(target),
    extension: ratio
  };
}
```

### IK Visualization

```
Two-Bone IK Example (Arm):

Extended Arm (reach = 1.0):
    Shoulder ─────────────── Elbow ─────────────── Hand
         │                      │                      │
         └──────────────────────┴──────────────────────┘
                    Maximum reach

Bent Arm (reach = 0.5):
    Shoulder ─────────── Elbow
         │                  ╲
         │                    ╲
         │                      Hand
         └──────────────────────┘
              Half reach

Fully Bent (reach = 0.2):
    Shoulder
         ╲
           ╲ Elbow
             ╲
               ╲ Hand
```

## Retargeting Output Structure

```javascript
// Output from retargeter.retarget()
{
  timestamp: 1234567890,
  root: { x: 0, y: 0.56, z: -0.08 },
  gaze: {
    head: { x: 0.5, y: 0.16, z: -0.1 },
    yaw: 12,
    pitch: 5,
    roll: 2
  },
  bones: {
    spine: {
      start: { x: 0.5, y: 0.56, z: -0.08 },
      end: { x: 0.5, y: 0.44, z: -0.11 },
      length: 0.12,
      direction: { x: 0, y: -1, z: -0.25 }
    },
    // ... more bones
  },
  ikTargets: {
    leftHand: { x: 0.33, y: 0.48, z: -0.08 },
    rightHand: { x: 0.69, y: 0.42, z: -0.2 },
    leftFoot: { x: 0.46, y: 0.9, z: 0 },
    rightFoot: { x: 0.54, y: 0.9, z: 0 }
  },
  ikSolutions: {
    leftArm: { root, joint, end, target, extension: 0.85 },
    rightArm: { root, joint, end, target, extension: 0.72 },
    leftLeg: { root, joint, end, target, extension: 0.95 },
    rightLeg: { root, joint, end, target, extension: 0.93 }
  }
}
```

---

# Rendering Architecture

The rendering system supports multiple quality levels for different hardware.

## Rendering Profiles

```javascript
// src/rendering/rendering-profiles.js

export const RENDERING_PROFILES = {
  desktopUltra: {
    target: "desktop",
    backend: "directx12-or-vulkan",
    rayTracing: true,
    dynamicLighting: "lumen-or-ddgi",
    shadows: "virtual-shadow-maps",
    reflections: "hybrid-rt",
    particles: "high",
    textureBudgetGb: 8,
    npcBudget: 48,
    postProcessing: "cinematic"
  },
  
  desktopBalanced: {
    target: "desktop",
    backend: "directx12-or-vulkan",
    rayTracing: false,
    dynamicLighting: "screen-space-plus-probes",
    shadows: "cascaded",
    reflections: "ssr-plus-probes",
    particles: "medium",
    textureBudgetGb: 4,
    npcBudget: 28,
    postProcessing: "balanced"
  },
  
  webHigh: {
    target: "web",
    backend: "webgpu",
    rayTracing: false,
    dynamicLighting: "clustered-forward",
    shadows: "pcf",
    reflections: "reflection-probes",
    particles: "medium",
    textureBudgetGb: 2,
    npcBudget: 18,
    postProcessing: "compact"
  },
  
  webFallback: {
    target: "web",
    backend: "webgl2",
    rayTracing: false,
    dynamicLighting: "forward",
    shadows: "single-cascade",
    reflections: "baked",
    particles: "low",
    textureBudgetGb: 1,
    npcBudget: 10,
    postProcessing: "minimal"
  }
};
```

## Profile Selection Logic

```javascript
export function selectRenderingProfile(target = "desktop", capabilities = {}) {
  if (target === "web") {
    // Web: Use WebGPU if available, else WebGL2 fallback
    return capabilities.webgpu 
      ? RENDERING_PROFILES.webHigh 
      : RENDERING_PROFILES.webFallback;
  }

  // Desktop: Use Ultra if high-end hardware
  const desktopBudget = 
    (capabilities.deviceMemory ?? 8) >= 8 && 
    (capabilities.hardwareConcurrency ?? 8) >= 8;
    
  return desktopBudget 
    ? RENDERING_PROFILES.desktopUltra 
    : RENDERING_PROFILES.desktopBalanced;
}
```

## Hardware Capability Detection

```javascript
// Browser capability detection
export function detectBrowserCapabilities() {
  return {
    webgpu: typeof navigator !== "undefined" && "gpu" in navigator,
    webgl2: typeof document !== "undefined" && 
            Boolean(document.createElement("canvas").getContext("webgl2")),
    hardwareConcurrency: typeof navigator !== "undefined" 
      ? navigator.hardwareConcurrency ?? 4 
      : 4,
    deviceMemory: typeof navigator !== "undefined" 
      ? navigator.deviceMemory ?? 4 
      : 4,
    pixelRatio: typeof window !== "undefined" 
      ? window.devicePixelRatio ?? 1 
      : 1
  };
}
```

---

# Installation & Setup

## Prerequisites

```
┌─────────────────────────────────────────────────────────────┐
│                    PREREQUISITES                             │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│    Node.js (v18 or higher)                                 │
│     Download: https://nodejs.org                            │
│                                                               │
│    npm (comes with Node.js)                                │
│                                                               │
│    Git                                                     │
│     Download: https://git-scm.com                           │
│                                                               │
│    Modern Browser (Chrome/Edge/Firefox/Safari)             │
│                                                               │
│   Webcam (for motion tracking)                            │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Installation Steps

```bash
# Step 1: Clone the repository
git clone https://github.com/your-username/snsx-immersive-x.git
cd snsx-immersive-x

# Step 2: Install dependencies
npm install

# Step 3: Download AI models (MediaPipe models)
npm run download:models

# Step 4: Start development server
npm run dev

# For web version:
npm run serve:web

# For desktop version:
npm run desktop:dev
```

## Available Scripts

```json
{
  "dev": "vite",                           // Start dev server
  "build": "vite build",                   // Build for production
  "preview": "vite preview",               // Preview production build
  "desktop": "electron .",                 // Run desktop app
  "desktop:dev": "VITE_DEV_SERVER_URL=http://localhost:5173 electron .",
  "master": "bash ./scripts/master-run.sh",      // Run all tasks
  "download:models": "node scripts/download-models.mjs",
  "test": "node --test",                   // Run tests
  "serve:web": "vite --host 0.0.0.0"      // Serve web version
}
```

## Project Structure

```
snsx-immersive-x/
├── desktop/                    # Electron desktop app
│   ├── main.js                    # Electron main process
│   └── preload.js                 # Preload scripts
│
├── docs/                       # Documentation
│   ├── architecture.md            # System architecture
│   └── deployment.md              # Deployment guide
│
├── public/                     # Static assets
│   └── models/                    # AI models
│       ├── face_landmarker.task
│       ├── hand_landmarker.task
│       └── pose_landmarker_heavy.task
│
├── scripts/                    # Build scripts
│   ├── copy-mediapipe-wasm.mjs
│   ├── download-models.mjs
│   └── master-run.sh
│
├── src/                        # Source code
│   ├── ai/                     # AI systems
│   │   ├── behavior-tree.js       # Behavior tree implementation
│   │   └── npc-director.js        # NPC AI controller
│   │
│   ├── app/                    # Application layer
│   │   ├── main.js                # App entry point
│   │   ├── styles.css             # Global styles
│   │   ├── calibration/           # Calibration system
│   │   ├── render/                # Render components
│   │   ├── session/               # Session management
│   │   ├── simulation/            # World simulation
│   │   ├── store/                 # State management
│   │   ├── ui/                    # UI components
│   │   └── vision/                # Vision providers
│   │
│   ├── avatar/                 # Avatar system
│   │   └── retargeter.js          # Skeletal retargeting
│   │
│   ├── gameplay/               # Gameplay systems
│   │   └── motion-combat-system.js
│   │
│   ├── motion/                 # Motion processing
│   │   ├── camera-tracking.js     # Camera capture
│   │   ├── filters.js             # Signal filters
│   │   ├── gesture-engine.js      # Gesture recognition
│   │   └── pipeline.js            # Motion pipeline
│   │
│   ├── rendering/              # Rendering system
│   │   └── rendering-profiles.js
│   │
│   ├── runtime/                # Engine runtime
│   │   └── snsx-engine.js         # Main engine
│   │
│   └── shared/                 # Shared utilities
│       └── math.js                # Math functions
│
├── tests/                      # Test files
│   ├── calibration.test.js
│   ├── snsx.test.js
│   └── world-simulation.test.js
│
├── web/                        # Web application
│   ├── app.js                     # Web app entry
│   ├── index.html                 # HTML template
│   └── styles.css                 # Web styles
│
├── index.html                     # Main HTML
├── package.json                   # Dependencies
├── vite.config.js                 # Vite configuration
└── README.md                      # This file!
```

---

# Code Deep Dive

## Main Engine (SNSX Engine)

The main engine orchestrates all systems:

```javascript
// src/runtime/snsx-engine.js

export class SNSXImmersiveXEngine {
  constructor({
    target = "desktop",
    motionPipeline = new MotionTrackingPipeline(),
    motionCombatSystem = new MotionCombatSystem(),
    npcDirector = new NPCDirector()
  } = {}) {
    this.target = target;
    this.motionPipeline = motionPipeline;
    this.motionCombatSystem = motionCombatSystem;
    this.npcDirector = npcDirector;
    this.lastTimestamp = null;
  }

  tick(sensorFrame, worldState, capabilities, timestamp) {
    // Step 1: Process raw sensor data through motion pipeline
    const stableFrame = this.motionPipeline.update({
      ...(sensorFrame ?? {}),
      timestamp
    });
    
    // Step 2: Convert stable frame to player state
    const playerState = this.motionCombatSystem.update(stableFrame);
    
    // Step 3: Calculate delta time
    const deltaMs = this.lastTimestamp === null 
      ? 16 
      : Math.max(stableFrame.timestamp - this.lastTimestamp, 1);
    this.lastTimestamp = stableFrame.timestamp;

    // Step 4: Update world state with player position
    const playerPose = stableFrame.root ?? worldState.player.position;
    const updatedWorldState = {
      ...worldState,
      player: {
        ...worldState.player,
        position: playerPose,
        lastKnownPosition: playerPose,
        controlState: playerState.input
      }
    };

    // Step 5: Update NPC AI
    const npcState = this.npcDirector.update(updatedWorldState, deltaMs);
    
    // Step 6: Select rendering profile
    const rendering = selectRenderingProfile(this.target, capabilities);

    return {
      timestamp: stableFrame.timestamp,
      stableFrame,
      playerState,
      npcState,
      rendering,
      diagnostics: {
        inputLatencyBudgetMs: 30,
        trackingHealth: stableFrame.diagnostics.trackingHealth,
        predictedJointCount: stableFrame.diagnostics.predictedJointCount,
        npcCount: updatedWorldState.npcs.length
      }
    };
  }
}
```

## Motion Pipeline

```javascript
// src/motion/pipeline.js

export class MotionTrackingPipeline {
  constructor(config = {}) {
    this.config = config;
    this.trackers = new Map();  // Joint trackers
    this.orientationFilters = {
      yaw: new ScalarKalmanFilter(),
      pitch: new ScalarKalmanFilter(),
      roll: new ScalarKalmanFilter()
    };
  }

  getTracker(key) {
    if (!this.trackers.has(key)) {
      this.trackers.set(key, new StableJointTracker(this.config));
    }
    return this.trackers.get(key);
  }

  update(sensorFrame = {}) {
    const timestamp = sensorFrame.timestamp ?? nowMs();
    const body = {};

    // Process each body joint
    for (const joint of BODY_JOINTS) {
      const rawJoint = sensorFrame.body?.[joint];
      const state = this.getTracker(`body:${joint}`).update(
        rawJoint?.position ?? rawJoint ?? null,
        rawJoint?.confidence ?? sensorFrame.bodyConfidence ?? 0,
        timestamp
      );
      body[joint] = createJointState(state.position, state);
    }

    // Process hands
    const hands = [];
    const handInputs = sensorFrame.hands ?? [];

    for (const handInput of handInputs) {
      const landmarks = [];
      const handedness = handInput.handedness ?? `hand-${hands.length}`;
      
      for (let index = 0; index < HAND_LANDMARK_COUNT; index += 1) {
        const rawLandmark = handInput.landmarks?.[index] ?? null;
        const state = this.getTracker(`hand:${handedness}:${index}`).update(
          rawLandmark,
          handInput.confidence ?? 0,
          timestamp
        );
        landmarks.push(createJointState(state.position, state));
      }

      hands.push({
        handedness,
        confidence: handInput.confidence ?? 0,
        landmarks
      });
    }

    // Process head orientation
    const headOrientation = {
      yaw: this.orientationFilters.yaw.update(sensorFrame.headOrientation?.yaw ?? 0),
      pitch: this.orientationFilters.pitch.update(sensorFrame.headOrientation?.pitch ?? 0),
      roll: this.orientationFilters.roll.update(sensorFrame.headOrientation?.roll ?? 0)
    };

    // Calculate root position (hip center)
    const pelvis = body.pelvis?.position;
    const leftHip = body.leftHip?.position;
    const rightHip = body.rightHip?.position;
    const centerHip = pelvis ?? midpoint(leftHip, rightHip);
    
    // Calculate diagnostics
    const predictedJointCount = Object.values(body)
      .filter((joint) => joint.predicted).length;
    const trackingHealth = average(
      Object.values(body).map((joint) => (joint.visible ? 1 : 0))
    );

    return {
      timestamp,
      body,
      hands,
      headOrientation,
      root: centerHip,
      diagnostics: {
        trackingHealth,
        predictedJointCount,
        activeHands: hands.length
      }
    };
  }
}
```

## Camera Tracking Session

```javascript
// src/motion/camera-tracking.js

export class BrowserCameraTrackingSession {
  constructor({
    videoElement,
    visionProvider,
    onFrame,
    onStatus,
    constraints = DEFAULT_CAMERA_CONSTRAINTS,
    targetFps = 45
  }) {
    this.videoElement = videoElement;
    this.visionProvider = visionProvider;
    this.onFrame = onFrame;
    this.onStatus = onStatus ?? (() => {});
    this.constraints = constraints;
    this.targetFps = targetFps;
    this.stream = null;
    this.running = false;
    this.inferenceInFlight = false;
  }

  async start() {
    // Check for camera API support
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera APIs are not available in this browser.");
    }

    // Get camera stream
    this.stream = await navigator.mediaDevices.getUserMedia(this.constraints);
    this.videoElement.srcObject = this.stream;
    this.videoElement.playsInline = true;
    this.videoElement.muted = true;
    await this.videoElement.play();
    
    // Initialize vision provider
    if (typeof this.visionProvider?.initialize === "function") {
      await this.visionProvider.initialize();
    }
    
    // Detect capabilities and adjust FPS
    this.capabilities = detectBrowserCapabilities();
    const adaptiveTargetFps = this.capabilities.hardwareConcurrency >= 8 
      ? 60 
      : this.capabilities.hardwareConcurrency >= 4 
        ? 50 
        : 42;
    this.minFrameIntervalMs = 1000 / adaptiveTargetFps;
    
    this.running = true;
    this.onStatus("Camera active. Tracking loop started.");
    this.scheduleNextFrame();
  }

  async loop(timestamp) {
    if (!this.running) return;

    // Throttle inference based on target FPS
    if (timestamp - this.lastInferenceTimestamp < this.minFrameIntervalMs) {
      this.scheduleNextFrame();
      return;
    }

    if (!this.inferenceInFlight) {
      this.inferenceInFlight = true;
      this.lastInferenceTimestamp = timestamp;

      try {
        // Run vision inference
        const sensorFrame = await this.visionProvider.estimate(
          this.videoElement, 
          timestamp
        );

        if (sensorFrame) {
          // Adaptive FPS based on inference time
          const inferenceMs = sensorFrame.metrics?.inferenceMs ?? 0;
          if (inferenceMs > 34) {
            this.minFrameIntervalMs = Math.max(this.minFrameIntervalMs, 1000 / 40);
          } else if (inferenceMs < 20) {
            this.minFrameIntervalMs = Math.min(this.minFrameIntervalMs, 1000 / 60);
          }
          
          await this.onFrame(sensorFrame, { capabilities: this.capabilities });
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
```

---

# Algorithms & Data Structures

## Math Utilities

```javascript
// src/shared/math.js

// Constants
export const EPSILON = 1e-6;  // Small number for float comparisons

// Clamp value between min and max
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Linear interpolation
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Vector operations
export function add(a, b) {
  return {
    x: (a?.x ?? 0) + (b?.x ?? 0),
    y: (a?.y ?? 0) + (b?.y ?? 0),
    z: (a?.z ?? 0) + (b?.z ?? 0)
  };
}

export function subtract(a, b) {
  return {
    x: (a?.x ?? 0) - (b?.x ?? 0),
    y: (a?.y ?? 0) - (b?.y ?? 0),
    z: (a?.z ?? 0) - (b?.z ?? 0)
  };
}

export function scale(vector, scalar) {
  return {
    x: (vector?.x ?? 0) * scalar,
    y: (vector?.y ?? 0) * scalar,
    z: (vector?.z ?? 0) * scalar
  };
}

// Dot product
export function dot(a, b) {
  return (a?.x ?? 0) * (b?.x ?? 0) + 
         (a?.y ?? 0) * (b?.y ?? 0) + 
         (a?.z ?? 0) * (b?.z ?? 0);
}

// Vector magnitude (length)
export function magnitude(vector) {
  return Math.sqrt(dot(vector, vector));
}

// Distance between two points
export function distance(a, b) {
  return magnitude(subtract(a, b));
}

// Normalize vector (make unit length)
export function normalize(vector) {
  const length = magnitude(vector);
  if (length < EPSILON) {
    return { x: 0, y: 0, z: 0 };
  }
  return scale(vector, 1 / length);
}

// Smooth step interpolation
export function smoothStep(edge0, edge1, value) {
  const t = clamp((value - edge0) / Math.max(edge1 - edge0, EPSILON), 0, 1);
  return t * t * (3 - 2 * t);
}

// Project scalar to 0-1 range
export function projectScalar(value, min, max) {
  return clamp((value - min) / Math.max(max - min, EPSILON), 0, 1);
}
```

## Data Flow Diagram

```
                        DATA FLOW THROUGH SYSTEM
                                │
    ┌───────────────────────────┼───────────────────────────┐
    │                           │                           │
    ▼                           ▼                           ▼
┌─────────┐              ┌──────────┐              ┌─────────────┐
│ Camera  │              │ Sensor   │              │   Stable    │
│ Frame   │─────────────▶│  Frame   │─────────────▶│   Frame     │
│ (Video) │              │ (Raw)    │              │ (Filtered)  │
└─────────┘              └──────────┘              └─────────────┘
                                                        │
                            ┌───────────────────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │ Player State │
                    │              │
                    │ • Movement   │
                    │ • Combat     │
                    │ • Camera     │
                    │ • Interaction│
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  Avatar Pose │  │  NPC State   │  │   Rendering  │
│              │  │              │  │   Profile    │
│ IK Solutions │  │ • Commands   │  │              │
│ Bone Angles  │  │ • Difficulty │  │ • Quality    │
└──────────────┘  └──────────────┘  └──────────────┘
```

---

# ⚡ Performance Optimization

## Latency Budget

```
┌─────────────────────────────────────────────────────────────┐
│                    LATENCY BUDGET                            │
│                    Target: < 30ms total                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│    Camera Read:          6-10 ms    ████                   │
│    Model Inference:      8-14 ms    ████████               │
│    Smoothing/Gesture:    1-3 ms     ██                     │
│    Gameplay/AI Tick:     2-4 ms     ███                    │
│    Render Submit:        4-8 ms     █████                  │
│  ─────────────────────────────────────────────              │
│  TOTAL:                   21-39 ms   Target: < 30ms        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Adaptive Performance

```javascript
// Adaptive FPS based on hardware
const adaptiveTargetFps = capabilities.hardwareConcurrency >= 8 
  ? 60    // High-end: 60 FPS
  : capabilities.hardwareConcurrency >= 4 
    ? 50    // Mid-range: 50 FPS
    : 42;   // Low-end: 42 FPS

// Adaptive inference throttling
const inferenceMs = sensorFrame.metrics?.inferenceMs ?? 0;
if (inferenceMs > 34) {
  // Inference is slow, reduce FPS
  this.minFrameIntervalMs = Math.max(this.minFrameIntervalMs, 1000 / 40);
} else if (inferenceMs < 20) {
  // Inference is fast, increase FPS
  this.minFrameIntervalMs = Math.min(this.minFrameIntervalMs, 1000 / 60);
}
```

## Memory Management

```javascript
// Efficient joint tracking with Map
this.trackers = new Map();  // O(1) lookup

// Reuse filter instances
this.kalman = new VectorKalmanFilter({ processNoise, measurementNoise });
this.smoother = new TemporalSmoother(smoothingAlpha);
this.adaptiveFilter = new VectorOneEuroFilter({...});

// Limit motion prediction history
constructor(maxHistory = 6) {
  this.maxHistory = maxHistory;
  this.samples = [];
}

update(point, timestamp) {
  this.samples.push({ point: clonePoint(point), timestamp });
  if (this.samples.length > this.maxHistory) {
    this.samples.shift();  // Remove oldest
  }
}
```

---

# Security & Privacy

## Privacy-First Design

```
┌─────────────────────────────────────────────────────────────┐
│                    PRIVACY GUARANTEES                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ✅ Local Processing Only                                   │
│     Camera frames NEVER leave your device                   │
│                                                               │
│  ✅ No Raw Frame Storage                                    │
│     Only derived gameplay data is stored                    │
│                                                               │
│  ✅ Opt-in Telemetry                                        │
│     Gameplay stats for balancing (optional)                 │
│                                                               │
│  ✅ No Background Camera                                    │
│     Camera only active during gameplay                      │
│                                                               │
│  ✅ Visible Camera Indicator                                │
│     Clear HUD when camera is in use                         │
│                                                               │
│  ✅ Encrypted Remote Data                                   │
│     Any cloud data is encrypted                             │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Security Implementation

```javascript
// Camera permission handling
async start() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera APIs are not available in this browser.");
  }

  // Request camera permission
  this.stream = await navigator.mediaDevices.getUserMedia(this.constraints);
  
  // Show camera indicator
  this.onStatus("Camera active. Tracking loop started.");
}

stop() {
  this.running = false;

  // Stop all camera tracks
  if (this.stream) {
    for (const track of this.stream.getTracks()) {
      track.stop();  // Release camera
    }
    this.stream = null;
  }

  // Dispose vision provider resources
  if (typeof this.visionProvider?.dispose === "function") {
    this.visionProvider.dispose();
  }

  this.onStatus("Tracking stopped.");
}
```

---

# Future Enhancements

## Planned Features

```
┌─────────────────────────────────────────────────────────────┐
│                    FUTURE ROADMAP                            │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  🎯 Phase 1: Core Improvements                              │
│     ├── Multi-player support                                │
│     ├── Voice command integration                           │
│     ├── Custom gesture creation                             │
│     └── Accessibility presets                               │
│                                                               │
│  🎯 Phase 2: Advanced AI                                    │
│     ├── Reinforcement learning for NPCs                    │
│     ├── Procedural level generation                         │
│     ├── Emotion recognition                                 │
│     └── Adaptive storytelling                               │
│                                                               │
│  🎯 Phase 3: Platform Expansion                             │
│     ├── Mobile (iOS/Android)                                │
│     ├── VR headset integration                              │
│     ├── AR overlay mode                                     │
│     └── Console support                                     │
│                                                               │
│  🎯 Phase 4: Enterprise Features                            │
│     ├── Analytics dashboard                                 │
│     ├── A/B testing framework                               │
│     ├── Cloud save system                                   │
│     └── Anti-cheat integration                              │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

# Additional Resources

## Related Documentation

- [Architecture Guide](docs/architecture.md) - Detailed system architecture
- [Deployment Guide](docs/deployment.md) - How to deploy the system

## External Resources

- [MediaPipe Documentation](https://developers.google.com/mediapipe) - Computer vision models
- [Three.js Documentation](https://threejs.org/docs/) - 3D graphics library
- [Electron Documentation](https://www.electronjs.org/docs/) - Desktop app framework
- [Vite Documentation](https://vitejs.dev/) - Build tool

## Community & Support

- **Issues**: Report bugs via GitHub Issues
- **Discussions**: Join community discussions
- **Wiki**: Check the wiki for tutorials

---

# License

This project is **private** and proprietary. All rights reserved to Satya Narayan Sahu.

---

# Acknowledgments

Special thanks to:

- **Google MediaPipe Team** for the incredible computer vision models
- **Three.js Community** for the amazing 3D graphics library
- **Electron Team** for making desktop apps accessible
- **Vite Team** for the blazing-fast build tool

---

#  Contact

- **Lead Developer**: Satya Narayan Sahu -> @thesatyaaaaa -> rolexsns@outlook.com 
- **Structural Developer**: Tathoi Mondal  
---
- **Project**: SNSX IMMERSIVE-X STAGE I
- **Version**: 1.1.0
- **Team Mail**: snsx.saachindia@proton.me
---

<div align="center">

**Made with ❤️ by the SNSX Team, SAACH INDIA**

🎮 *Transforming motion into magic* ✨

</div>
