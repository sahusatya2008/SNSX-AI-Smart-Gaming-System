function formatPhase(value) {
  return value
    .split("-")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export class DOMHud {
  constructor(elements) {
    this.elements = elements;
  }

  update({
    appState,
    providerDescriptor,
    engineOutput,
    worldState,
    performanceSnapshot
  }) {
    this.elements.sessionPhase.textContent = formatPhase(appState.session.phase);
    this.elements.providerMode.textContent = providerDescriptor
      ? `${formatPhase(providerDescriptor.mode)} / ${providerDescriptor.compute.toUpperCase()}`
      : "Unavailable";
    this.elements.privacyMode.textContent = appState.session.privacyMode === "local-only"
      ? "Local Only"
      : appState.session.privacyMode;
    this.elements.calibrationPhase.textContent = appState.calibration.phase === "ready"
      ? "Ready"
      : formatPhase(appState.calibration.phase);
    this.elements.cameraStatusText.textContent = appState.session.status;

    this.elements.playerOutput.textContent = JSON.stringify({
      movement: engineOutput?.playerState?.input?.movement ?? null,
      camera: engineOutput?.playerState?.input?.camera ?? null,
      combat: engineOutput?.playerState?.input?.combat ?? null,
      player: worldState?.player ?? null
    }, null, 2);

    this.elements.npcOutput.textContent = JSON.stringify({
      difficulty: engineOutput?.npcState?.difficulty ?? null,
      directives: engineOutput?.npcState?.environmentDirectives ?? null,
      commands: engineOutput?.npcState?.commands?.slice(0, 6) ?? []
    }, null, 2);

    this.elements.diagnosticsOutput.textContent = JSON.stringify({
      fps: Number(performanceSnapshot?.fps ?? 0).toFixed(1),
      inferenceMs: Number(performanceSnapshot?.inferenceMs ?? 0).toFixed(2),
      frameMs: Number(performanceSnapshot?.frameMs ?? 0).toFixed(2),
      trackingHealth: Number(performanceSnapshot?.trackingHealth ?? 0).toFixed(2),
      engine: engineOutput?.diagnostics ?? null,
      rendering: engineOutput?.rendering ?? null
    }, null, 2);

    this.elements.calibrationOutput.textContent = appState.calibration.profile
      ? JSON.stringify(appState.calibration.profile, null, 2)
      : "No profile captured.";
  }
}
