# Deployment Plan

## Desktop build targets

- Windows: Unreal Engine package with DirectX 12, hardware ray tracing enabled on supported GPUs
- macOS: Metal-backed renderer path with reduced RT dependence and local CV processing

## Web build targets

- preferred: WebGPU-capable Chromium and Safari Technology Preview class browsers
- fallback: WebGL2 with reduced VFX, smaller NPC budgets, and simplified post-processing

## Packaging strategy

1. shared systems core
   motion smoothing, gesture recognition, retargeting, and AI director logic
2. desktop host
   native engine plugin or standalone app shell
3. web host
   browser camera permission flow, WebGPU renderer, and WASM-compatible logic

## Performance controls

- fixed simulation tick for motion and AI at 60 Hz
- dynamic resolution and LOD scaling for render stress
- separate inference cadence from render cadence when the CV model is expensive
- cap web NPC simulation counts by hardware tier

## Privacy controls

- local camera processing only
- opt-in telemetry for gameplay balancing
- no background camera use
- visible indicator while the camera stream is active
