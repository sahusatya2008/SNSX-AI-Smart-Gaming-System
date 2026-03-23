import { BrowserCameraTrackingSession, detectBrowserCapabilities } from "../../motion/camera-tracking.js";
import { createDefaultEngine } from "../../runtime/snsx-engine.js";
import { CalibrationManager } from "../calibration/calibration-manager.js";
import { OverlayRenderer } from "../render/overlay-renderer.js";
import { ThreeSceneRenderer } from "../render/three-scene-renderer.js";
import { PerformanceMonitor } from "./performance-monitor.js";
import { WorldSimulation } from "../simulation/world-simulation.js";
import { AppStore, createInitialAppState } from "../store/app-store.js";
import { DOMHud } from "../ui/dom-hud.js";
import { LiveMediaPipeProvider } from "../vision/live-landmark-provider.js";
import { MockVisionProvider } from "../vision/mock-landmark-provider.js";

export class SNSXSessionController {
  constructor(elements) {
    this.elements = elements;
    this.store = new AppStore(createInitialAppState());
    this.engine = createDefaultEngine({
      target: window.electronAPI ? "desktop" : "web"
    });
    this.calibrationManager = new CalibrationManager();
    this.worldSimulation = new WorldSimulation();
    this.overlayRenderer = new OverlayRenderer(elements.overlayCanvas);
    this.sceneRenderer = new ThreeSceneRenderer(elements.worldCanvas);
    this.performanceMonitor = new PerformanceMonitor();
    this.hud = new DOMHud(elements);
    this.provider = null;
    this.cameraSession = null;
    this.initialized = false;
    this.lastEngineOutput = null;
    this.lastWorldState = this.worldSimulation.getState();
    this.lastPerformanceSnapshot = this.performanceMonitor.getSnapshot();
    this.lastFrameTimestamp = null;
    this.latestCapabilities = detectBrowserCapabilities();
    this.latestRenderSnapshot = null;
    this.renderLoopId = null;
    this.lastHudRenderAt = 0;
    this.hudRenderIntervalMs = 160;
    this.renderFrame = this.renderFrame.bind(this);
  }

  async initialize() {
    if (this.initialized) {
      return;
    }

    this.updateAppState((state) => ({
      ...state,
      session: {
        ...state.session,
        phase: "initializing",
        status: "Loading live landmark runtime."
      }
    }));

    try {
      this.provider = new LiveMediaPipeProvider();
      await this.provider.initialize();
    } catch (error) {
      this.provider = new MockVisionProvider();
      await this.provider.initialize();
      this.updateAppState((state) => ({
        ...state,
        notices: [...state.notices, `Live landmark runtime unavailable, using fallback provider: ${error.message}`]
      }));
    }

    this.cameraSession = new BrowserCameraTrackingSession({
      videoElement: this.elements.videoElement,
      visionProvider: this.provider,
      onStatus: (message) => {
        this.updateAppState((state) => ({
          ...state,
          session: {
            ...state.session,
            status: message
          }
        }));
      },
      onFrame: async (sensorFrame, { capabilities }) => {
        this.handleFrame(sensorFrame, capabilities);
      }
    });

    this.initialized = true;
    this.updateAppState((state) => ({
      ...state,
      session: {
        ...state.session,
        phase: "ready",
        status: "Runtime ready. Start the camera session when you are ready."
      },
      provider: {
        ...state.provider,
        ...this.provider.getDescriptor()
      }
    }));

    this.sceneRenderer.render({
      stableFrame: null,
      playerState: {
        input: {
          camera: { yaw: 0 }
        }
      },
      npcState: null,
      worldState: this.lastWorldState
    });
    this.latestRenderSnapshot = {
      stableFrame: null,
      playerState: {
        input: {
          camera: { yaw: 0 }
        }
      },
      npcState: null,
      worldState: this.lastWorldState
    };
    this.renderHud(true);
  }

  updateAppState(updater) {
    this.store.setState(updater);
    this.renderHud(true);
  }

  renderHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudRenderAt < this.hudRenderIntervalMs) {
      return;
    }

    this.lastHudRenderAt = now;
    this.hud.update({
      appState: this.store.getState(),
      providerDescriptor: this.provider?.getDescriptor?.() ?? null,
      engineOutput: this.lastEngineOutput,
      worldState: this.lastWorldState,
      performanceSnapshot: this.lastPerformanceSnapshot
    });
  }

  startRenderLoop() {
    if (this.renderLoopId !== null) {
      return;
    }

    const tick = () => {
      this.renderFrame();
      this.renderLoopId = requestAnimationFrame(tick);
    };

    this.renderLoopId = requestAnimationFrame(tick);
  }

  stopRenderLoop() {
    if (this.renderLoopId !== null) {
      cancelAnimationFrame(this.renderLoopId);
      this.renderLoopId = null;
    }
  }

  renderFrame() {
    if (!this.latestRenderSnapshot) {
      return;
    }

    this.overlayRenderer.render(
      this.latestRenderSnapshot.stableFrame,
      this.store.getState().calibration
    );
    this.sceneRenderer.render(this.latestRenderSnapshot);
  }

  async start() {
    await this.initialize();

    this.updateAppState((state) => ({
      ...state,
      session: {
        ...state.session,
        phase: "starting",
        status: "Requesting camera access."
      }
    }));

    if (window.electronAPI?.getCameraAccessState) {
      const cameraAccess = await window.electronAPI.getCameraAccessState();

      if (cameraAccess?.status === "denied" || cameraAccess?.status === "restricted") {
        this.updateAppState((state) => ({
          ...state,
          session: {
            ...state.session,
            phase: "permission-blocked",
            status: "Camera access is blocked by macOS. Enable it for Electron in System Settings > Privacy & Security > Camera, then restart the app."
          }
        }));
        return;
      }

      const permissionResult = await window.electronAPI.requestCameraAccess();

      if (!permissionResult?.granted) {
        this.updateAppState((state) => ({
          ...state,
          session: {
            ...state.session,
            phase: "permission-blocked",
            status: permissionResult?.requiresManualEnable
              ? "Camera permission was already denied previously. Enable it in System Settings > Privacy & Security > Camera, then restart the app."
              : "Camera permission was not granted."
          }
        }));
        return;
      }
    }

    await this.cameraSession.start();
    this.startRenderLoop();
    this.updateAppState((state) => ({
      ...state,
      session: {
        ...state.session,
        phase: "running",
        cameraActive: true,
        privacyMode: "local-only",
        status: "Camera active. Motion engine running."
      }
    }));
  }

  stop() {
    this.cameraSession?.stop();
    this.stopRenderLoop();
    this.lastFrameTimestamp = null;
    this.updateAppState((state) => ({
      ...state,
      session: {
        ...state.session,
        phase: "idle",
        cameraActive: false,
        status: "Tracking stopped."
      }
    }));
  }

  startCalibration() {
    const state = this.store.getState();
    if (!state.session.cameraActive) {
      this.updateAppState((currentState) => ({
        ...currentState,
        session: {
          ...currentState.session,
          status: "Start the camera session before calibration."
        }
      }));
      return;
    }

    const calibration = this.calibrationManager.start(performance.now());
    this.updateAppState((currentState) => ({
      ...currentState,
      calibration
    }));
  }

  handleFrame(sensorFrame, capabilities) {
    const frameStart = performance.now();
    const timestamp = sensorFrame.timestamp ?? performance.now();

    if (this.store.getState().calibration.phase === "collecting") {
      const calibrationState = this.calibrationManager.ingest(sensorFrame);

      if (calibrationState.phase === "ready" && calibrationState.profile?.gestureConfig) {
        this.engine.motionCombatSystem.gestureEngine.applyCalibration(
          calibrationState.profile.gestureConfig
        );
      }

      this.updateAppState((state) => ({
        ...state,
        calibration: calibrationState
      }));
    }

    const worldInput = this.worldSimulation.getState();
    const engineOutput = this.engine.tick(
      sensorFrame,
      worldInput,
      capabilities ?? detectBrowserCapabilities(),
      timestamp
    );
    const deltaMs = this.lastFrameTimestamp === null ? 16 : Math.max(timestamp - this.lastFrameTimestamp, 1);
    this.lastFrameTimestamp = timestamp;
    const worldState = this.worldSimulation.step(engineOutput, deltaMs);

    this.lastEngineOutput = engineOutput;
    this.lastWorldState = worldState;
    this.latestCapabilities = capabilities ?? this.latestCapabilities;
    this.latestRenderSnapshot = {
      stableFrame: engineOutput.stableFrame,
      playerState: engineOutput.playerState,
      npcState: engineOutput.npcState,
      worldState
    };
    this.lastPerformanceSnapshot = this.performanceMonitor.pushSample({
      timestamp,
      inferenceMs: sensorFrame.metrics?.inferenceMs ?? 0,
      frameMs: performance.now() - frameStart,
      trackingHealth: engineOutput.diagnostics.trackingHealth
    });

    this.store.setState((state) => ({
      ...state,
      session: {
        ...state.session,
        phase: state.calibration.phase === "collecting" ? "calibrating" : "running",
        cameraActive: true,
        status: "Live tracking active."
      },
      provider: {
        ...state.provider,
        ...this.provider.getDescriptor()
      },
      telemetry: {
        fps: this.lastPerformanceSnapshot.fps,
        inferenceMs: this.lastPerformanceSnapshot.inferenceMs,
        frameMs: this.lastPerformanceSnapshot.frameMs,
        trackingHealth: this.lastPerformanceSnapshot.trackingHealth
      }
    }));
    this.renderHud(false);
  }
}
