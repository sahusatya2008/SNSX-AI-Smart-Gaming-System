function cloneState(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }

  return JSON.parse(JSON.stringify(value));
}

export function createInitialAppState() {
  return {
    session: {
      phase: "idle",
      status: "System idle. Start the session to begin live tracking.",
      privacyMode: "local-only",
      cameraActive: false
    },
    provider: {
      mode: "uninitialized",
      compute: "unknown",
      usingLocalModels: false
    },
    calibration: {
      phase: "idle",
      progress: 0,
      profile: null
    },
    telemetry: {
      fps: 0,
      inferenceMs: 0,
      frameMs: 0,
      trackingHealth: 0
    },
    notices: [],
    error: null
  };
}

export class AppStore {
  constructor(initialState = createInitialAppState()) {
    this.state = cloneState(initialState);
    this.listeners = new Set();
  }

  getState() {
    return this.state;
  }

  setState(updater) {
    const nextState = typeof updater === "function"
      ? updater(this.state)
      : { ...this.state, ...updater };

    this.state = nextState;
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
